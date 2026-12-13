// Standalone pose tools edit the deployed Combine rig, never the Megazord's
// Pose rig. Restore every touched transform before handing it back to the
// mixer, which may skip equal keys or leave an unanimated swivel untouched.
const rad=Math.PI/180
const controls=[
 ['Elbow','forearm','z',1],
 ['Twist','swivel','y',1],
 ['Knee','knee','z',-1]
]
const sides=['R','L']

export function apeEditor(refresh){
 const get=id=>document.getElementById(id)
 const deck=get('apeDeck'),props=get('apeProps'),reset=get('apeReset')
 const fields=controls.map(([key])=>get('ape'+key))
 const buttons=sides.map(side=>get('ape'+side))
 let root,accessories,baseY,joints,side,values
 function draw(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(side===sides[i])))
  props.setAttribute('aria-pressed',String(values.props))
  fields.forEach((input,i)=>{
   const value=values[side][i]
   input.value=value
   input.style.setProperty('--fill',100*(value-input.min)/(input.max-input.min)+'%')
   input.setAttribute('aria-label',buttons[sides.indexOf(side)].textContent+' '+input.dataset.label)
   input.setAttribute('aria-valuetext',value+'°')
   get(input.id+'Value').textContent=value+'°'
  })
 }
 function apply(){
  if(!root)return
  for(const s of sides)joints[s].forEach(({node,rest,axis,sign,initial},i)=>{
   node.quaternion.copy(rest)
   if(values[s][i]!==initial)node.rotation[axis]=sign*values[s][i]*rad
  })
  if(accessories)accessories.visible=values.props
  root.position.y=baseY
  root.updateWorldMatrix(true,true)
  refresh(root)
  draw()
 }
 function neutral(){
  if(!root)return
  values={props:false}
  for(const s of sides)values[s]=joints[s].map(j=>j.initial)
  side='R'
  apply()
 }
 function leave(){
  if(!root)return
  for(const s of sides)for(const {node,rest} of joints[s])node.quaternion.copy(rest)
  root.position.y=baseY
  if(accessories)accessories.visible=false
  root.updateWorldMatrix(true,true)
  root=joints=accessories=null
  deck.hidden=true
 }
 function enter(ape,keep){
  const find=name=>ape.getObjectByName('Ape__'+name)
  // A cached, older model may lack the new hinges.
  if(sides.some(s=>controls.some(([,name])=>!find(name+'_'+s))))return
  root=ape
  baseY=root.position.y
  accessories=find('display_props')
  props.hidden=!accessories
  joints={}
  for(const s of sides)joints[s]=controls.map(([,name,axis,sign])=>{
   const node=find(name+'_'+s)
   // The two palms rest at opposite angles. Display the physical roll,
   // not a relative offset that could exceed the limits of the bearing.
   const initial=Math.round(node.rotation[axis]*sign/rad)
   return {node,rest:node.quaternion.clone(),axis,sign,initial}
  })
  deck.hidden=false
  if(keep&&values)apply()
  else neutral()
 }
 buttons.forEach((button,i)=>button.onclick=()=>{side=sides[i];draw()})
 fields.forEach((input,i)=>input.oninput=()=>{values[side][i]=+input.value;apply()})
 props.onclick=()=>{values.props=!values.props;apply()}
 reset.onclick=neutral
 return {enter,leave}
}

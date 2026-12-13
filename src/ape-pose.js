import {maxElbowBend,setElbowBend} from './ape-elbow.js'

// Standalone pose tools edit the deployed Combine rig, never the Megazord's
// Pose rig. Restore every touched transform before handing it back to the
// mixer, which may skip equal keys or leave an unanimated swivel untouched.
const rad=Math.PI/180
const sides=['R','L']

function bindSide(ape,side){
 const get=joint=>ape.getObjectByName('Ape__'+joint+'_'+side)
 const master=get('master'),forearm=get('forearm'),swivel=get('swivel'),knee=get('knee')
 const nodes=[master,forearm,swivel,knee]
 if(nodes.some(node=>!node))return
 const rest=nodes.map(node=>node.quaternion.clone())
 const restore=()=>nodes.forEach((node,i)=>node.quaternion.copy(rest[i]))
 // Read the total flexion and the signed palm angle from the standing rig.
 const initial=[master.rotation.z+forearm.rotation.z,swivel.rotation.y,-knee.rotation.z]
  .map(angle=>Math.round(angle/rad))
 function apply([bend,twist,leg]){
  restore()
  if(bend!==initial[0])setElbowBend(master,forearm,bend*rad)
  if(twist!==initial[1])swivel.rotation.y=twist*rad
  if(leg!==initial[2])knee.rotation.z=-leg*rad
 }
 return {apply,restore,initial}
}

export function apeEditor(refresh){
 const get=id=>document.getElementById(id)
 const deck=get('apeDeck'),props=get('apeProps'),reset=get('apeReset')
 const fields=['Elbow','Twist','Knee'].map(key=>get('ape'+key))
 fields[0].max=String(Math.round(maxElbowBend/rad))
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
  for(const s of sides)joints[s].apply(values[s])
  if(accessories)accessories.visible=values.props
  root.position.y=baseY
  root.updateWorldMatrix(true,true)
  refresh(root)
  draw()
 }
 function neutral(){
  if(!root)return
  values={props:false}
  for(const s of sides)values[s]=joints[s].initial.slice()
  side='R'
  apply()
 }
 function leave(){
  if(!root)return
  for(const s of sides)joints[s].restore()
  root.position.y=baseY
  if(accessories)accessories.visible=false
  root.updateWorldMatrix(true,true)
  root=joints=accessories=null
  deck.hidden=true
 }
 function enter(ape,keep){
  joints={R:bindSide(ape,'R'),L:bindSide(ape,'L')}
  if(!joints.R||!joints.L)return
  root=ape
  baseY=root.position.y
  accessories=ape.getObjectByName('Ape__display_props')
  props.hidden=!accessories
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

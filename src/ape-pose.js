import {maxElbowBend,maxKneeBend,setElbowBend,setKneeBend} from './ape-elbow.js'

// Standalone pose tools edit the deployed Combine rig, never the Megazord's
// Pose rig. Restore every touched transform before handing it back to the
// mixer, which may skip equal keys or leave an unanimated swivel untouched.
const rad=Math.PI/180
const sides=['R','L']

// At full spread the boot can meet the fist behind a bent knee or in
// front of a raised straight leg. Taper the lift stop over the last few degrees
// of each approach. Keep the requested lift for when the hand clears.
function fittedPose(side,[elbow,twist,knee,swing,lift,thigh]){
 const turn=side==='R'?thigh:-thigh
 const behind=Math.min(10,25-elbow,5-swing,knee-50,5-turn)
 const ahead=Math.min(13,elbow-30,105-elbow,swing-40,30-knee,10+turn)
 const limit=35-Math.max(0,behind,ahead)
 return [elbow,twist,knee,swing,Math.min(lift,limit),thigh]
}

function bindSide(ape,side){
 const get=joint=>ape.getObjectByName('Ape__'+joint+'_'+side)
 const master=get('master'),forearm=get('forearm'),swivel=get('swivel')
 const knee=get('knee'),lower=get('knee_lower')
 const pitch=get('hip_pitch'),spread=get('hip_spread'),thigh=get('hip')
 const nodes=[master,forearm,swivel,knee,lower,pitch,spread,thigh]
 if(nodes.some(node=>!node))return
 const rest=nodes.map(node=>node.quaternion.clone())
 const restore=()=>nodes.forEach((node,i)=>node.quaternion.copy(rest[i]))
 // Both hinge readouts show total bend. Mirror the spread so increasing
 // Lift always opens the selected leg outward from the pelvis.
 const outward=side==='R'?-1:1
 const initial=[
  master.rotation.z+forearm.rotation.z,swivel.rotation.y,-(knee.rotation.z+lower.rotation.z),
  pitch.rotation.z,outward*spread.rotation.x,-thigh.rotation.y
 ].map(angle=>Math.round(angle/rad))
 function apply([bend,twist,leg,swing,lift,roll]){
  restore()
  if(bend!==initial[0])setElbowBend(master,forearm,bend*rad)
  if(twist!==initial[1])swivel.rotation.y=twist*rad
  if(leg!==initial[2])setKneeBend(knee,lower,leg*rad)
  if(swing!==initial[3])pitch.rotation.z=swing*rad
  if(lift!==initial[4])spread.rotation.x=outward*lift*rad
  if(roll!==initial[5])thigh.rotation.y=-roll*rad
 }
 return {apply,restore,initial}
}

export function apeEditor(refresh){
 const get=id=>document.getElementById(id)
 const deck=get('apeDeck'),props=get('apeProps'),reset=get('apeReset')
 const fields=['Elbow','Twist','Knee','Swing','Lift','Thigh'].map(key=>get('ape'+key))
 fields[0].max=String(Math.round(maxElbowBend/rad))
 fields[2].max=String(Math.round(maxKneeBend/rad))
 const buttons=sides.map(side=>get('ape'+side))
 let root,accessories,baseY,joints,side,values
 function draw(){
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(side===sides[i])))
  props.setAttribute('aria-pressed',String(values.props))
  const pose=fittedPose(side,values[side])
  fields.forEach((input,i)=>{
   const value=pose[i]
   input.value=value
   input.style.setProperty('--fill',100*(value-input.min)/(input.max-input.min)+'%')
   input.setAttribute('aria-label',buttons[sides.indexOf(side)].textContent+' '+input.dataset.label)
   const stopped=value!==values[side][i]
   input.setAttribute('aria-valuetext',value+'°'+(stopped?', limited for hand clearance':''))
   get(input.id+'Value').textContent=value+'°'
  })
 }
 function apply(){
  if(!root)return
  for(const s of sides)joints[s].apply(fittedPose(s,values[s]))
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

import {Quaternion,Euler,MathUtils} from 'three'

const r=MathUtils.degToRad
const digits=['Thumb','Index','Middle','Ring','Little']
const both=['R','L']
export const sided=new Set(['Arms','Hands','Legs'])
export const areas={
 Body:{
  'Head & neck':[['head','Head turn',-47,47],['look','Look up',-20,32],['tilt','Head tilt',-18,18],['open','Jaw opening',0,90],['neck','Neck turn',-34,34],['neckLean','Neck lean',-15,19]],
  'Torso':[['waist','Waist twist',-46,46],['lean','Lean forward',-21,30],['bend','Side bend',-18,18]],
  'Pelvis':[['yaw','Pelvis turn',-48,48],['pitch','Pelvis pitch',-24,24],['roll','Pelvis roll',-19,19],['lift','Pelvis lift',-1.5,1.5,'u',.01]]
 },
 Arms:{
  'Shoulder':[['raise','Lift arm',-71,86],['reach','Swing out',-31,64],['twist','Arm twist',-84,84],['guard','Shoulder guard',-12,35]],
  'Elbow':[['elbow','Elbow bend',-80,79],['armTurn','Forearm turn',-65,65]],
  'Wrist':[['flex','Wrist lift',-40,50],['rotate','Wrist twist',-95,95],['wave','Wrist swing',-45,45]]
 },
 Hands:{
  'Hand':[['grip','Grip',0,100,'%'],['spread','Spread fingers',-5,17],['opposition','Oppose thumb',-30,42]],
  'Knuckles':digits.map(name=>[name,name+' curl',-9,92]),
  'Middle joints':digits.map(name=>[name+'Tip',name+(name==='Thumb'?' tip':' bend'),-10,83]),
  'Fingertips':digits.slice(1).map(name=>[name+'Distal',name+' tip',-9,87])
 },
 Legs:{
  'Hip & knee':[['stride','Lift thigh',-41,85],['stance','Leg outward',-10,51],['turn','Turn hip',-36,46],['knee','Knee bend',0,112]],
  'Ankle & toe':[['foot','Lift foot',-38,45],['bank','Ankle roll',-28,28],['steer','Turn ankle',-31,31],['toe','Lift toes',-22,36]]
 },
 Tail:{
  'Whole tail':[['tailLift','Raise tail',-22,64],['tailSweep','Sweep sideways',-87,87]],
  ...Object.fromEntries(Array.from({length:6},(_,i)=>[(i===0?'Base':i===5?'Tip':'Segment '+(i+1)),[['pitch'+i,'Pitch',-34,34],['sweep'+i,'Turn',-45,45]]]))
 }
}
function symmetrical(state){
 const result={}
 for(const [name,value] of Object.entries(state)){
  if(!name.startsWith('_')){result[name]=value;continue}
  for(const side of both)result[name.slice(1)+side]=value
 }
 return result
}
export const presets={
 Stand:{open:9},
 Brace:symmetrical({open:19,_stance:6,_stride:32,_knee:61,_foot:29,_bank:-6,lean:13,look:12,waist:11,head:-14,
   raiseL:-21,raiseR:-32,elbowL:28,elbowR:17,reachL:11,reachR:10,_grip:42,_wave:-15,tailSweep:37,tailLift:8}),
 Roar:symmetrical({open:43,look:15,tilt:-6,waist:13,lean:-8,head:7,raiseR:12,raiseL:-15,elbowR:14,elbowL:18,
    reachL:12,reachR:18,_grip:11,_spread:6,_wave:-7,_stance:5,_stride:11,_knee:22,_foot:11,_bank:-5,
    tailSweep:-42,tailLift:12,sweep3:-10})
}
export function makeRig(model){
 const bind=new Map()
 model.traverse(o=>{if(o.name)bind.set(o.name,{o,q:o.quaternion.clone(),p:o.position.clone()})})
 const jaw0=MathUtils.radToDeg(new Euler().setFromQuaternion(bind.get('Jaw').q).x)
 const scratch=new Euler(),quat=new Quaternion()
 let baseFeet=0
 const feet=['Ankle_R','Ankle_L']
 const sole=()=>{
  model.updateMatrixWorld(true)
  let y=Infinity
  for(const name of feet)bind.get(name).o.traverse(o=>{
   if(!o.isMesh)return
   const p=o.geometry.attributes.position,e=o.matrixWorld.elements
   for(let i=0;i<p.count;i++)y=Math.min(y,e[1]*p.getX(i)+e[5]*p.getY(i)+e[9]*p.getZ(i)+e[13])
  })
  return y
 }
 baseFeet=sole()
 const neutralSoles=Object.fromEntries(feet.map(name=>[name,bind.get(name).o.getWorldQuaternion(new Quaternion())]))
 const apply=(v,plant=false)=>{
  const data={},translation={}
  const val=name=>v[name]||0
  const turn=(name,x=0,y=0,z=0)=>{
   const node=bind.get(name)
   if(!node)throw Error('Missing joint '+name)
   node.o.quaternion.copy(node.q).multiply(quat.setFromEuler(scratch.set(r(x),r(y),r(z),'XYZ')))
   if(Math.max(Math.abs(x),Math.abs(y),Math.abs(z))>.0001)data[name]=[x,y,z]
  }
  turn('Head',-val('look'),val('head'),val('tilt'))
  turn('Neck',val('neckLean'),val('neck'))
  turn('Jaw',(v.open??9)-jaw0)
  turn('Waist',val('lean'),val('waist'),val('bend'))
  turn('Pelvis',val('pitch'),val('yaw'),val('roll'))
  const pelvis=bind.get('Pelvis')
  pelvis.o.position.copy(pelvis.p)
  for(const [side,sign] of [['L',1],['R',-1]]){
   const n=key=>key+'_'+side
   const f=key=>val(key+side)
   turn(n('Mantle'),0,0,sign*f('guard'))
   turn(n('Shoulder'),-f('raise'),sign*f('twist'),-sign*f('reach'))
   const upper=bind.get(n('Shoulder'))
   const slide=.27*MathUtils.smoothstep(Math.max(Math.abs(f('raise')),f('reach'),f('elbow')*.59),9,52)
   upper.o.position.copy(upper.p)
   upper.o.position.z+=slide
   if(slide>.00001)translation[n('Shoulder')]=[0,0,slide]
   turn(n('Elbow'),-f('elbow'))
   turn(n('Forearm'),0,sign*f('armTurn'))
   turn(n('Wrist'),-f('flex'),sign*f('rotate'),-sign*f('wave'))
   for(const [i,name] of digits.entries()){
    const grip=f('grip')/100
    // Absolute finger bases, matching the closure in the Fighting GLB.
    // XZY maps Blender X/Y/Z into glTF X/–Z/Y. Convert back to a local
    // offset for the shared pose export and leave the neutral bind intact.
    const joint=bind.get(n(name))
    const pitch=i?(i-2.5)*(3.6*(1-grip)+f('spread')):-9-25*grip+f('opposition')
    const curl=f(name)+grip*(i?79:53)
    const target=quat.setFromEuler(scratch.set(r(pitch),i?0:r(sign*(7+89*grip)),r(sign*((i?5:12)+curl)),'XZY'))
    const offset=joint.q.clone().invert().multiply(target)
    const a=new Euler().setFromQuaternion(offset,'XYZ')
    const degrees=MathUtils.radToDeg
    if(!grip&&!f(name)&&!(i?f('spread'):f('opposition')))turn(n(name))
    else turn(n(name),degrees(a.x),degrees(a.y),degrees(a.z))
    turn(n(name+'Tip'),0,0,sign*(f(name+'Tip')+grip*(i?87:69)))
    if(i)turn(n(name+'Distal'),0,0,sign*(f(name+'Distal')+grip*70))
   }
   turn(n('Hip'),-f('stride'),sign*f('turn'),sign*f('stance'))
   turn(n('Knee'),f('knee'))
   if(plant){
    // Restore the sole's world orientation after changing hip and knee angles.
    const name=n('Ankle'),ankle=bind.get(name)
    const parent=ankle.o.parent.getWorldQuaternion(new Quaternion())
    const offset=parent.multiply(ankle.q).invert().multiply(neutralSoles[name])
    const e=new Euler().setFromQuaternion(offset)
    v['foot'+side]=-MathUtils.radToDeg(e.x)
    v['steer'+side]=MathUtils.radToDeg(e.y)*sign
    v['bank'+side]=MathUtils.radToDeg(e.z)*sign
   }
   turn(n('Ankle'),-f('foot'),sign*f('steer'),sign*f('bank'))
   turn(n('Toe'),-f('toe'))
  }
  for(let i=0;i<6;i++){
   turn('Tail_0'+(i+1),val('pitch'+i)+val('tailLift')*[.58,.29,.1,.03,0,0][i],
     val('sweep'+i)-val('tailSweep')*[.25,.25,.19,.15,.1,.06][i])
  }
  if(plant&&Number.isFinite(baseFeet))v.lift=Number((baseFeet-sole()).toFixed(5))
  pelvis.o.position.y+=val('lift')
  model.updateMatrixWorld(true)
  return {rotations:data,translation:{Pelvis:[0,val('lift'),0],...translation}}
 }
 return {apply,bind,baseFeet}
}

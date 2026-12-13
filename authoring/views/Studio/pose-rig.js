import {bindDigits} from './digit-rig.js'
import {warriorRig} from './warrior-rig.js'
import * as T from 'three'

export const sides=['R','L']
export const digits=['Index','Middle','Ring','Little','Thumb']
const rad=Math.PI/180
const rot=(x,y,z,order='XYZ')=>new T.Quaternion().setFromEuler(new T.Euler(x*rad,y*rad,z*rad,order))

// Independent component roots in the animated assembly are bound to a
// temporary pose hierarchy at docking time. Preserve every original parent,
// sibling index and local transform to allow frame-accurate scrubbing on exit.
export function poseRig(model,unit,skin){
 const warrior=unit==='Warrior', thunder=unit==='Thunder', tiger=!thunder&&!warrior
 const saved=[],byName=new Map(),controllers=[],targets={},feet=[]
 model.updateMatrixWorld(true)
 model.traverse(o=>{
  if(o!==model) saved.push([o,o.parent,o.position.clone(),o.quaternion.clone(),o.scale.clone()])
  for(const n of [o.name,o.userData.name]) if(n&&!byName.has(n))byName.set(n,o)
 })
 function get(n){return byName.get(n)||byName.get(T.PropertyBinding.sanitizeNodeName(n))}
 function pivot(name,parent,x,y,z,...parts){
  const p=new T.Group();p.name='Pose_'+name
  const point=model.localToWorld(new T.Vector3(x,y,z))
  p.position.copy(parent.worldToLocal(point));parent.add(p)
  for(const obj of parts)if(obj) p.attach(obj)
  return p
 }
 const base=pivot('Base',model,0,0,0,...model.children.slice())
 const drive=(obj,callback)=>{
  if(!obj)return
  const q=obj.quaternion.clone()
  controllers.push(v=>obj.quaternion.copy(q).multiply(callback(v)))
 }
 const tail=get('Gold_tail')
 const shown=tail?.visible
 if(warrior)warriorRig({get,drive,pivot,base,targets,feet,rot,T})
 else{
 const body=thunder?pivot('Chest',base,0,6.18,0,get('Dragon'),get('Lion')):get('Waist_hinge')
 if(thunder&&get('Lion • Chin'))base.attach(get('Lion • Chin'))
 const head=thunder?pivot('Head',body,0,8.317,0,get('Dragon • Warrior helm'),get('Lion • Crown')):get('WarriorLift')
 targets.Body=[head]
 drive(body,v=>rot(v.lean,v.twist,-v.tilt,'YXZ'))
 drive(head,v=>rot(-v.nod,v.turn,-v.roll,'YXZ'))
 if(tiger)drive(get('Tiger_Mandible'),v=>rot(v.jaw,0,0))
 for(const tag of sides){
  const s=tag==='L'?1:-1,drag=name=>get('Dragon • '+name+(s>0?'.001':'')),lion=name=>get('Lion • '+name+' '+s)
  const find=name=>get(name+'_'+tag)
  const shoulder=thunder?drag('shoulder'):find('Shoulder')
  const elbow=thunder?drag('elbow'):find('Elbow')
  const wrist=find('Wrist')||(thunder?drag('wrist'):find('Fist'))
  const hip=thunder?drag('hip'):find('Femur')
  const knee=thunder?drag('knee'):find('Shin')
  const boot=s<0?'Unicorn':'Griffin'
  const ankle=thunder?get(boot):find('Ankle')||find('HockSlide')
  if(thunder){
   for(const [obj,parent] of [[hip,base],[lion('Paw'),shoulder],[lion('Gauntlet'),elbow],[ankle,knee],[get(boot+' • raise chassis'),knee]]){
    if(obj&&parent&&obj.parent!==parent)parent.attach(obj)
   }
   const paired=drag('paired elbow')
   if(paired&&paired.parent!==elbow)drive(paired,v=>rot(-v['elbow'+tag],0,0))
  }
  targets['Arms'+tag]=[shoulder]
  const parts=[]
  function handPart(o){
   if(o===tail)return
   if(o.isMesh)parts.push(o)
   else for(const child of o.children)handPart(child)
  }
  if(wrist)handPart(wrist)
  targets['Hands'+tag]=parts
  targets['Legs'+tag]=[hip]
  const shoulderQ=(v,strength=1)=>rot(-v['reach'+tag]*strength,-s*v['swivel'+tag]*strength,s*v['raise'+tag]*strength,'XZY')
  drive(shoulder,shoulderQ)
  if(tiger&&unit!=='MegaTiger')drive(find('Pauldron'),v=>shoulderQ(v,.73).invert())
  drive(elbow,v=>rot(-v['elbow'+tag],0,0))
  drive(wrist,v=>rot(-v['bend'+tag],-s*v['rollHand'+tag],s*v['tiltHand'+tag],'YXZ'))
  drive(hip,v=>rot(-v['step'+tag],s*v['turnLeg'+tag],s*v['stance'+tag],'XZY'))
  drive(knee,v=>rot(v['knee'+tag],0,0))
  drive(ankle,v=>rot(-v['foot'+tag],s*v['toe'+tag],-s*v['bank'+tag],'YXZ'))
  if(ankle)ankle.traverse(o=>{if(o.isMesh)feet.push(o)})
  for(const digit of digits){
   const thumb=digit==='Thumb'
   const angles=thumb?(thunder?[18,34,30]:[20,40,49]):(thunder?[55,72,61]:[9,79,84])
   for(let j=0;j<3;j++){
    const phalanx=find(digit+'_'+(j+1))
    drive(phalanx,v=>{
     const angle=angles[j]*(1-v[digit+tag]/100)
     if(thumb)return rot(-angle,j?0:s*v['oppose'+tag],0)
     const spread=j?0:(1.5-digits.indexOf(digit))*.55*v['spread'+tag]
     return rot(-spread,0,s*angle)
    })
   }
  }
 }
 }
 const detailed=bindDigits(unit,get,controllers)
 const fingers=!!detailed||skin!=='Classic'&&!!get('Thumb_1_L')&&!!get('Index_1_R')
 // Exact lowest toe vertices prevent floating soles when changing the
 // stance or yaw. No normals, morphs or vertex buffers are rewritten.
 function ground(){
  let y=Infinity
  for(const mesh of feet){
   const m=mesh.matrixWorld.elements,a=mesh.geometry.attributes.position
   for(let i=0;i<a.count;i++)y=Math.min(y,m[1]*a.getX(i)+m[5]*a.getY(i)+m[9]*a.getZ(i)+m[13])
  }
  return Number.isFinite(y)?y:0
 }
 model.updateMatrixWorld(true)
 const y=ground()
 function apply(v){
  if(tail)tail.visible=v.tail!==false
  base.position.y=0
  for(const fn of controllers)fn(v)
  model.updateMatrixWorld(true)
  base.position.y=y-ground()
  model.updateMatrixWorld(true)
 }
 function dispose(){
  if(tail)tail.visible=shown
  for(const [o,parent,p,q,s] of saved){parent.add(o);o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}
  base.removeFromParent();model.updateMatrixWorld(true)
 }
 return {fingers,detailed,apply,dispose,targets,tiger,tail:!!tail}
}

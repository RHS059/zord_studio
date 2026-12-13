import {Vector3,Quaternion,MathUtils} from 'three'
import {wallSet} from './wall-set.js'

const {sin,cos,acos,atan2,hypot,PI}=Math
const {clamp,lerp:mix}=MathUtils
const rad=PI/180
const X=new Vector3(1,0,0),Y=new Vector3(0,1,0),Z=new Vector3(0,0,1)
const turn=(axis,a)=>new Quaternion().setFromAxisAngle(axis,a*rad)
const phase=(a,b,t)=>clamp((t-a)/(b-a),0,1)
const ease=(a,b,t)=>MathUtils.smoothstep(t,a,b)
const pulse=(a,b,c,t)=>ease(a,b,t)*(1-ease(b,c,t))
const g=wallSet.x-.001
const sideways=turn(Y,90)
const apeFacing=turn(X,180)

// Rigid support functions. A rotated bounding box would include empty
// corners at each wheel, palm and shin. Project the actual castings.
function limit(root,side,floor=false){
 root.updateWorldMatrix(true,true)
 let contact=-Infinity
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const m=o.matrixWorld.elements,p=o.geometry.attributes.position
  const k=floor?1:0
  const a=side*m[k],b=side*m[k+4],c=side*m[k+8],d=side*m[k+12]
  for(let i=0;i<p.count;i++){
   const h=a*p.getX(i)+b*p.getY(i)+c*p.getZ(i)+d
   if(h>contact)contact=h
  }
 })
 return contact
}
function profile(node,slide){
 const pts=[],p=new Vector3()
 node.updateWorldMatrix(true,true)
 node.traverse(c=>{
  if(!c.isMesh)return
  const a=c.geometry.attributes.position
  const m=node.matrixWorld.clone().invert().multiply(c.matrixWorld)
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(m)
   pts.push([-p.x,p.y+slide])
  }
 })
 // Keep just the exposed silhouette. Finger vertices, heel bevels and
 // toe plates can differ between the original and weathered castings.
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
 function rim(a){
  const out=[]
  for(const pt of a){
   while(out.length>1&&cross(out.at(-2),out.at(-1),pt)<=0)out.pop()
   out.push(pt)
  }
  return out
 }
 pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1])
 return rim(pts).concat(rim(pts.reverse()))
}

// Solve both the face-normal distance and the tangential position. The
// latter holds the grasp in the same window bay while the body rises.
function plant(edge,span,x,y,pad,pole){
 const toe=Math.max(...edge.map(p=>p[1])),len=hypot(pad,toe)
 const axis=atan2(x,y),d=clamp(hypot(x,y),.001,span+len-.0001)
 const bend=acos(clamp((d*d-span*span-len*len)/(2*span*len),-1,1))*pole
 let a=axis-atan2(len*sin(bend),span+len*cos(bend))
 let b=a+bend-atan2(pad,toe)
 for(let i=0;i<6;i++){
  const s=sin(b),c=cos(b)
  let projected=-Infinity,dx=0
  for(const [u,v] of edge){
   const h=c*u+s*v
   if(h>projected){projected=h;dx=c*v-s*u}
  }
  const ex=x-(span*sin(a)+projected)
  const ey=y-(span*cos(a)+toe*c-pad*s)
  const ax=span*cos(a),ay=-span*sin(a),dy=-toe*s-pad*c
  const det=ax*dy-ay*dx
  if(Math.abs(det)<.0001)break
  a+=clamp((ex*dy-ey*dx)/det,-.06,.06)
  b+=clamp((ey*ax-ex*ay)/det,-.06,.06)
 }
 return [a,b]
}
export function wallRun(bones,read,channels){
 // Include the sliding mantle leaves and the articulated palm meshes.
 // Only the root follows the launch arc. Blend every other animated channel.
 function snapshot(root){
  const saved=[]
  for(const [out] of channels[root.name]){
   if(out!==root.position&&out!==root.quaternion)saved.push([out,out.clone()])
  }
  return u=>{
   for(const [out,value] of saved){
    if(out.isQuaternion)out.slerp(value,u)
    else out.lerp(value,u)
   }
  }
 }
 const {Ape,Wolf}=bones
 read('Ape',140)
 const limbs=['R','L'].map(side=>{
  const shoulder=bones['Ape__shoulder_'+side],fore=bones['Ape__forearm_'+side]
  const hip=bones['Ape__hip_'+side],leg=bones['Ape__shin_'+side]
  const reach=.398
  // Each suit has a different shoulder slide. Measure the deployed pivot
  // in the upright Ape frame so a planted palm cannot push the feet off.
  const pivot=Ape.worldToLocal(shoulder.getWorldPosition(new Vector3())).applyQuaternion(apeFacing)
  return {shoulder,fore,hip,leg,reach,pivot,hand:profile(fore,reach),foot:profile(leg,0)}
 })
 const classic=limbs[0].foot.some(p=>p[0]>.66)
 const climbY=t=>3.43+.112*t+.046*sin(PI*t/5)-.185*pulse(19,23,26,t)+.074*ease(24,26,t)
 function climb(t){
  read('Ape',140)
  const tilt=(17+1.8*sin(t*PI/5)+3*pulse(19,23,26,t)-4*ease(24,26,t))*rad
  const height=climbY(t),depth=1.412+.014*sin(t*.628)-.055*pulse(20,23,26,t)
  Ape.position.set(-g+depth,height,wallSet.z)
  Ape.quaternion.setFromAxisAngle(Z,tilt).multiply(apeFacing)
  // The head looks up the wall before the hips drive off the planted toe.
  bones.Ape__head.quaternion.copy(turn(Z,32+7*pulse(19,23,26,t))).multiply(turn(Y,-41-5*sin(t*PI/10)))
  for(const [i,{shoulder,fore,hip,leg,reach,pivot,hand,foot}] of limbs.entries()){
   const local=t-i*10
   const cycle=Math.floor(local/20),phase=local-20*cycle
   const start=i*10+cycle*20
   const end=phase>10
   const free=end?Math.sin((phase-10)*PI/10)**2:0
   const release=climbY(start+10)-climbY(start)-.54
   const drop=end?mix(release,-.54,ease(10,20,phase)):climbY(t)-climbY(start)-.54
   const x=depth+pivot.x*cos(tilt)-pivot.y*sin(tilt)
   const y=pivot.x*sin(tilt)+pivot.y*cos(tilt)
   const [a,b]=plant(hand,.487,x-.523*free,drop+y-1.028,.125,1)
   shoulder.quaternion.setFromAxisAngle(Z,a+tilt)
   fore.quaternion.setFromAxisAngle(Z,b-a)
   fore.position.set(0,reach,0).applyQuaternion(fore.quaternion).y+=.487
   // Knee pistons compress on the recovery half of each step. The
   // opposite foot takes the load as the new hand closes.
   const step=(phase+10)%20
   const lift=Math.sin(PI*clamp((step-4)/16,0,1))**2*(1-ease(22,26,t))
   const span=classic?.587-.09*lift:.87-.16*lift
   const down=step<=4?1.34+.112*step:mix(1.788,1.34,ease(4,20,step))
   const [u,v]=plant(foot,span,depth+.03*sin(tilt)-(classic?.206:.58)*lift,down-(classic?.21*ease(0,4,step):0),classic?.764:.545,-1)
   hip.quaternion.setFromAxisAngle(Z,u+tilt)
   leg.position.y=span
   leg.quaternion.setFromAxisAngle(Z,v-u)
  }
  Ape.position.x+=limit(Ape,-1)-g
 }
 function runApe(f){
  const q=f-1076,t=phase(1089,1095,f)
  if(f>=1089){
   climb(0)
   if(f>=1095)return
   const pose=snapshot(Ape),p=Ape.position.clone(),r=Ape.quaternion.clone()
   sprintApe(13)
   const y=Ape.position.y
   const blend=ease(0,1,t)
   pose(blend)
   Ape.position.lerp(p,1-(1-t)**1.34)
   Ape.position.y=mix(y,p.y,t)+.55*t*(1-t)
   Ape.quaternion.slerp(r,blend)
   Ape.position.x+=Math.max(0,limit(Ape,-1)-g)
  }else sprintApe(q)
 }
 function sprintApe(q){
  read('Ape',17.15+q*1.668)
  Ape.quaternion.premultiply(turn(Y,-90))
  Ape.position.set(-3.31-.374*q,0,wallSet.z)
  for(const [i,{shoulder,fore,leg}] of limbs.entries()){
   const pump=.5+.5*cos((q-1.5)*PI/6.5+i*PI)
   shoulder.rotateZ(rad*(11+26*pump))
   fore.rotateZ(rad*(9+14*pump))
   fore.position.set(0,.378,0).applyQuaternion(fore.quaternion).y+=.487
   leg.position.y-=.14*pulse(9,12,13.5,q)
  }
  Ape.position.y=limit(Ape,-1,true)
 }
 const hocks=[['Haunch_R','Rear_hock'],['Haunch_L','Rear_hock001']].map(([hip,heel])=>({
  hip:bones[hip],heel:bones[heel],edge:profile(bones[heel],0)
 }))
 function wolfStride(t){
  // The existing gallop has forefoot strikes on 5/7 and rear strikes
  // on 15/17. Turn the local running surface through ninety degrees.
  read('Wolf',5+t*2.5)
  Wolf.quaternion.premultiply(sideways).premultiply(turn(Z,90))
  const suspend=.049*pulse(11,13,15,(5+t*2.5)%20)+.049*pulse(1,3,5,(5+t*2.5)%20)
  Wolf.position.set(0,2.04+t*.347-.16*pulse(14,16,18,t),wallSet.z)
  Wolf.position.x=g-limit(Wolf,1)-suspend
  // Replant the rear paws under the final foreleg catch. A short crouch
  // loads both haunches before they extend and propel the roll.
  if(t>13.6){
   const tilt=new Vector3(1,0,0).applyQuaternion(Wolf.quaternion)
   const bearing=atan2(-tilt.y,-tilt.x)
   for(const [i,{hip,heel,edge}] of hocks.entries()){
    const u=ease(13.6+i*.37,15.88+i*.12,t)
    const p=hip.position.clone().applyQuaternion(Wolf.quaternion).add(Wolf.position)
    const x=heel.position.x,y=heel.position.y
    const [a,b]=plant(edge,hypot(x,y),g-p.x,p.y-(7.42+i*.16),-.324,-1)
    const orient=a-bearing-atan2(-x,y)
    hip.quaternion.slerp(new Quaternion().setFromAxisAngle(Z,orient),u)
    heel.quaternion.slerp(new Quaternion().setFromAxisAngle(Z,b-bearing-orient),u)
   }
   Wolf.position.x-=Math.max(0,limit(Wolf,1)-g)
  }
 }
 function runWolf(f){
  if(f>=1135){
   const t=phase(1135,1143,f)
   if(f>=1143)return wolfStride(0)
   wolfStride(0)
   const aim=snapshot(Wolf),p=Wolf.position.clone(),q=Wolf.quaternion.clone()
   runWolfFloor(1135)
   const y=Wolf.position.y
   const u=ease(0,1,t)
   aim(u)
   Wolf.quaternion.slerp(q,u)
   Wolf.position.lerp(p,t*(1.35-.35*t))
   Wolf.position.y=mix(y,p.y,t*t)
   Wolf.position.y+=Math.max(0,limit(Wolf,-1,true))
   Wolf.position.x-=Math.max(0,limit(Wolf,1)-g)
  }else runWolfFloor(f)
 }
 function runWolfFloor(f){
  const t=f-1076
  const coast=t>17?1-Math.exp(-(t-17)/4):0
  const stride=Math.min(t,17)+4*coast
  read('Wolf',8+2*stride)
  if(t>17){
   const run=snapshot(Wolf),q=Wolf.quaternion.clone()
   read('Wolf',140+20*ease(45,59,t))
   const weight=1-ease(17,26,t)
   run(weight)
   Wolf.quaternion.slerp(q,weight)
   bones.Wolf_head.rotateZ(-rad*16*pulse(19,37,56,t))
  }
  Wolf.quaternion.premultiply(sideways)
  Wolf.position.set(3.10+.18*stride-.57*pulse(30,47,59,t)+.95*ease(49,59,t),0,wallSet.z)
  Wolf.position.y=limit(Wolf,-1,true)
 }
 const cache={}
 function launch(name){
  if(!cache[name]){
   const o=bones[name]
   const ape=name==='Ape'
   if(ape)climb(26)
   else wolfStride(18)
   cache[name]={limbs:snapshot(o),pos:o.position.clone(),q:o.quaternion.clone()}
  }
  return cache[name]
 }
 function flip(name,f,side,at,end,load,shiftZ){
  const start=launch(name),o=bones[name],ape=side<0
  const u=phase(at,end,f),tuck=ease(.16,.84,u)
  const travelSpin=phase(0,.883,u)
  // Build angular momentum over four frames, then check the turn
  // before entering the straight-in guide on the shoulder.
  const spin=travelSpin<.20?travelSpin**2/.32:travelSpin>.8?1-(1-travelSpin)**2/.32:(travelSpin-.1)/.8
  const aim=ease(.52,.93,u)
  read(name,mix(198,277,tuck))
  start.limbs(1-ease(.045,.41,u))
  // Each animal rolls backwards and inverts into the arm as it folds.
  // A pivot inside the chest keeps the long Wolf from orbiting its tail.
  const rest=ape?new Vector3():new Vector3(.565,-1.14,0)
  const from=rest.clone().applyQuaternion(start.q).add(start.pos)
  const destination=rest.clone().add(ape?new Vector3(-1.98,6.48,0):new Vector3(1.39,7.68,0))
  destination.y-=aim*(.127+load)
  destination.z+=aim*(shiftZ-.067)
  o.quaternion.copy(start.q).premultiply(turn(Z,side*(ape?552:540)*spin))
  if(ape)o.quaternion.multiply(turn(Y,180*ease(.26,.84,u)))
  o.quaternion.slerp(new Quaternion(),ease(.82,.907,u))
  const travel=u*(1+.105*(1-u))
  o.position.lerpVectors(from,destination,travel)
  o.position.y+=4*(ape?3.91:2.76)*u*(1-u)
  o.position.z+=.84*Math.sin(PI*u)
  if(!ape)o.position.x+=.24*pulse(.54,.77,.97,u)
  o.position.sub(rest.applyQuaternion(o.quaternion))
  if(u<.52)o.position.x-=side*Math.max(0,limit(o,side)-g)
 }
 return (name,f,load,shiftZ)=>{
  if(name==='Ape'){
   if(f<1095)runApe(f)
   else if(f<1121)climb(f-1095)
   else flip(name,f,-1,1121,1145,load,shiftZ)
  }else if(f<1143)runWolf(f)
  else if(f<1161)wolfStride(f-1143)
  else flip(name,f,1,1161,1184,load,shiftZ)
 }
}

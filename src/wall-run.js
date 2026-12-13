import {Vector3,Quaternion,MathUtils} from 'three'
import {wallSet} from './wall-set.js'
import {setElbowBend,setKneeBend} from './ape-elbow.js'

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
  // Reject parts wholly behind an already measured contact. Use the
  // transformed box only as an upper bound, never as a grip position.
  const bounds=o.geometry.boundingBox
  if(bounds){
   const {min,max}=bounds
   if(a*(a<0?min.x:max.x)+b*(b<0?min.y:max.y)+c*(c<0?min.z:max.z)+d<=contact)return
  }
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
function plant(edge,span,x,y,pad,pole,bridge=0,offset=0){
 const toe=Math.max(...edge.map(p=>p[1])),len=hypot(pad,toe)
 // Seed the two angles at the center of the link, then solve at the
 // two actual pins. The rear hock has no intermediate link.
 const upper=span+bridge*.5,lower=len+bridge*.5
 const axis=atan2(x,y),d=clamp(hypot(x,y),.001,upper+lower-.0001)
 const bend=acos(clamp((d*d-upper*upper-lower*lower)/(2*upper*lower),-1,1))*pole
 let a=axis-atan2(lower*sin(bend),upper+lower*cos(bend))
 let b=a+bend-atan2(pad,toe)
 for(let i=0;i<6;i++){
  const s=sin(b),c=cos(b)
  let projected=-Infinity,dx=0
  for(const [u,v] of edge){
   const h=c*u+s*v
   if(h>projected){projected=h;dx=c*v-s*u}
  }
  // The Master Elbow rotates halfway from shoulder to cuff. Its
  // translation contributes half its derivative to each Jacobian column.
  const m=(a-offset+b)*.5,mx=bridge*sin(m),my=bridge*cos(m)
  const ux=span*sin(a),uy=span*cos(a)
  const ex=x-(ux+mx+projected),ey=y-(uy+my+toe*c-pad*s)
  const ax=uy+my*.5,ay=-ux-mx*.5,dy=-toe*s-pad*c-mx*.5
  dx+=my*.5
  const det=ax*dy-ay*dx
  if(Math.abs(det)<.0001)break
  a+=clamp((ex*dy-ey*dx)/det,-.06,.06)
  b+=clamp((ey*ax-ex*ay)/det,-.06,.06)
 }
 return [a,b]
}

// Find the first point on the actual boot to meet the wall. Both pins,
// hip spread and toe rotation affect the silhouette, so take the profile
// after those movements, with pitch temporarily aligned to world down.
function plantBoot(pitch,lower,tilt,lift){
 pitch.quaternion.setFromAxisAngle(Z,tilt)
 lower.updateWorldMatrix(true,true)
 const origin=pitch.matrixWorld.elements
 const distance=origin[12]+g-.35*lift
 let tangent=1
 lower.traverseVisible(o=>{
  if(!o.isMesh)return
  const m=o.matrixWorld.elements,p=o.geometry.attributes.position
  const dx=origin[12]-m[12],dy=origin[13]-m[13]
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
   const u=dx-m[0]*x-m[4]*y-m[8]*z
   const v=dy-m[1]*x-m[5]*y-m[9]*z
   // u cos(a) + v sin(a) = distance. Keep the smallest tan(a/2)
   // among the reachable vertices, so the rest stay clear of the wall.
   const disc=u*u+v*v-distance*distance
   if(disc>=0&&v>0)tangent=Math.min(tangent,(distance-u)/(v+Math.sqrt(disc)))
  }
 })
 pitch.quaternion.setFromAxisAngle(Z,tilt+2*Math.atan(tangent))
}
export function wallRun(bones,read,channels){
 // Include the telescoping waist sleeves and the articulated palm meshes.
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
  const master=bones['Ape__master_'+side],swivel=bones['Ape__swivel_'+side]
  const pitch=bones['Ape__hip_pitch_'+side],knee=bones['Ape__knee_'+side],lower=bones['Ape__knee_lower_'+side]
  const upper=shoulder.worldToLocal(master.getWorldPosition(new Vector3()))
  const span=hypot(upper.x,upper.y),offset=atan2(-upper.x,upper.y)
  const bridge=fore.position.y,pad=.125-swivel.position.x
  // Each suit has a different shoulder slide. Measure the deployed pivot
  // in the upright Ape frame so a planted palm cannot push the feet off.
  const pivot=Ape.worldToLocal(shoulder.getWorldPosition(new Vector3())).applyQuaternion(apeFacing)
  return {shoulder,master,fore,pitch,knee,lower,span,offset,bridge,pad,pivot,hand:profile(fore,0)}
 })
 const climbY=t=>3.43+.112*t+.046*sin(PI*t/5)-.185*pulse(19,23,26,t)+.074*ease(24,26,t)
 function climb(t){
  read('Ape',140)
  const tilt=(17+1.8*sin(t*PI/5)+3*pulse(19,23,26,t)-4*ease(24,26,t))*rad
  const height=climbY(t),depth=1.412+.014*sin(t*.628)-.055*pulse(20,23,26,t)
  Ape.position.set(-g+depth,height,wallSet.z)
  Ape.quaternion.setFromAxisAngle(Z,tilt).multiply(apeFacing)
  // The head looks up the wall before the hips drive off the planted toe.
  bones.Ape__head.quaternion.copy(turn(Z,32+7*pulse(19,23,26,t))).multiply(turn(Y,-41-5*sin(t*PI/10)))
  for(const [i,{shoulder,master,fore,pitch,knee,lower,span,offset,bridge,pad,pivot,hand}] of limbs.entries()){
   const local=t-i*10
   const cycle=Math.floor(local/20),phase=local-20*cycle
   const start=i*10+cycle*20
   const end=phase>10
   const free=end?Math.sin((phase-10)*PI/10)**2:0
   const release=climbY(start+10)-climbY(start)-.54
   const drop=end?mix(release,-.54,ease(10,20,phase)):climbY(t)-climbY(start)-.54
   const x=depth+pivot.x*cos(tilt)-pivot.y*sin(tilt)
   const y=pivot.x*sin(tilt)+pivot.y*cos(tilt)
   const [a,b]=plant(hand,span,x-.115*free,drop+y-1.028,pad,1,bridge,offset)
   shoulder.quaternion.setFromAxisAngle(Z,a-offset+tilt)
   setElbowBend(master,fore,b-a+offset)
   // The opposite boot takes the load as the new hand closes.
   const step=(phase+10)%20
   const lift=Math.sin(PI*clamp((step-4)/16,0,1))**2*(1-ease(22,26,t))
   setKneeBend(knee,lower,rad*(17+22*lift))
   plantBoot(pitch,lower,tilt,lift)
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
  for(const [i,{shoulder,master,fore}] of limbs.entries()){
   const pump=.5+.5*cos((q-1.5)*PI/6.5+i*PI)
   shoulder.rotateZ(rad*(11+26*pump))
   setElbowBend(master,fore,master.rotation.z+fore.rotation.z+rad*(9+14*pump))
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
    // The haunch now rides the rear body slide. Use the full chain
    // when locating its pivot relative to the wall and planted paw.
    const p=hip.getWorldPosition(new Vector3())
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

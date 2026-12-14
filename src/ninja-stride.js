// Director's run track. The road, score and edit run at their original
// clock. Each foot has a support window inside that clock; time spent
// gathering, stretching and flying is authored separately from support.
import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {setElbowBend,setKneeBend} from './ape-elbow.js'

const {sin,cos,PI}=Math,{clamp,lerp}=MathUtils
const D=PI/180,step=5/24,tau=2*PI
const mix=(a,b,x)=>MathUtils.smoothstep(x,a,b)
const swell=(a,b,c,x)=>mix(a,b,x)*(1-mix(b,c,x))
const mod=(x,p)=>x-p*Math.floor(x/p)
const V=(...args)=>new Vector3(...args)
const rot=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x*D,y*D,z*D,'YXZ'))
const pitch=(o,x)=>o.quaternion.premultiply(rot(x))
const turn=(o,z)=>o.quaternion.premultiply(rot(0,0,z))
const phase=(t,hits)=>{
 const i=Math.max(0,hits.findLastIndex(v=>v<=t)),a=hits[i],b=hits[i+1]
 return {age:t-a,length:b-a,u:(t-a)/(b-a),i}
}
// C1 interpolation between authored contact, passing and recovery poses.
function curve(u,values){
 const n=values.length,k=mod(u,1)*n,i=Math.floor(k),t=k-i
 const a=values[(i+n-1)%n],b=values[i],c=values[(i+1)%n],d=values[(i+2)%n]
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))
}
// Use the actual bevels, not a rotated bounding box, to find the street.
// Called only on the relevant moving castings. World matrices above
// those castings are refreshed even on a direct seek or first frame.
function low(root){
 let y=Infinity
 root.updateWorldMatrix(true,true)
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const m=o.matrixWorld.elements,p=o.geometry.attributes.position
  const a=m[1],b=m[5],c=m[9],d=m[13]
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  const {min,max}=o.geometry.boundingBox
  if(a*(a<0?max.x:min.x)+b*(b<0?max.y:min.y)+c*(c<0?max.z:min.z)+d>=y)return
  for(let i=0;i<p.count;i++){
   const h=a*p.getX(i)+b*p.getY(i)+c*p.getZ(i)+d
   if(h<y)y=h
  }
 })
 return y
}
function seat(root,pads,clearance=0){
 let first=Infinity
 for(const pad of pads)first=Math.min(first,low(pad))
 root.position.y+=clearance-first
}
const apeBeats=[0,9,20,30,41,52]
const teamBeats=[0,9,20,31,41,52,63,74,85,95,106,117,128]
const frogBeats=[-4,18,39,61,83,105,126]
const trackBeats=[137,159,180,202,224]
const sides=[['R',1],['L',-1]]

export function ninjaStride(bones,read,streetTransform){
 const {Ape,Bear,Frog,Wolf,Crane}=bones
 const palms=[bones['Palm_fold_•_R'],bones['Palm_fold_•_L']]
 const heels=[bones['Ankle_•_R'],bones['Ankle_•_L']]
 const boots=sides.map(([side])=>bones['Ape__shin_'+side])
 const wolfFeet=['Carpal_hinge','Carpal_hinge001','Rear_hock','Rear_hock001'].map(n=>bones[n])
 const bootMarks=new Map()
 function marker(boot){
  if(!bootMarks.has(boot)){
   const min=low(boot),p=V(),center=V()
   let count=0
   boot.traverseVisible(o=>{
    if(!o.isMesh)return
    const v=o.geometry.attributes.position
    for(let i=0;i<v.count;i++){
     p.fromBufferAttribute(v,i).applyMatrix4(o.matrixWorld)
     if(p.y<min+.035){center.add(p);count++}
    }
   })
   bootMarks.set(boot,boot.worldToLocal(center.divideScalar(count)))
  }
  return bootMarks.get(boot).clone()
 }
 // Solve a hinge against one coordinate of a foot target. The two axes
 // share a pivot. Re-evaluate their Jacobian after each correction.
 function place(boot,mark,pitchPin,spread,z,x,blend){
  const pose=pitchPin.rotation.z,wide=spread.rotation.x
  const p=V(),d=V(),axis=V()
  for(let i=0;i<4;i++){
   boot.updateWorldMatrix(true,false)
   p.copy(mark).applyMatrix4(boot.matrixWorld)
   d.copy(p).sub(V().setFromMatrixPosition(pitchPin.matrixWorld))
   const dz=axis.set(0,0,1).transformDirection(pitchPin.matrixWorld).cross(d).z
   const dx=axis.set(1,0,0).transformDirection(spread.matrixWorld).cross(d).x
   if(Math.abs(dz)>.001)pitchPin.rotation.z=clamp(pitchPin.rotation.z+(z-p.z)/dz,-64*D,64*D)
   if(Math.abs(dx)>.001)spread.rotation.x=clamp(spread.rotation.x+(x-p.x)/dx,-15.6*D,15.6*D)
  }
  pitchPin.rotation.z=lerp(pose,pitchPin.rotation.z,blend)
  spread.rotation.x=lerp(wide,spread.rotation.x,blend)
 }
 function ape(shot,team,t){
  // Start from the unfolded suit. Neither the forward lean, hips, knee
  // lift nor glove swing are sampled from the old running cycle.
  read('Ape',120)
  const {u,i,length,age}=phase(t,team?teamBeats:apeBeats)
  const beat=(i%2+u)*.5,side=i%2?-1:1
  const load=swell(0,.23,.60,u),kick=swell(.38,.62,1,u)
  const drive=f=>team?mix(52,107,f):mix(6,32,f)
  const sprint=drive(t)
  const lean=13+6*sprint+7*load-4*kick
  const [sx,,sz]=streetTransform(shot,'Ape')
  Ape.position.x+=sx;Ape.position.z+=sz
  for(const boot of boots)marker(boot)
  const x=Ape.position.x+(team?0:.28*(sprint-.5))
  const z=Ape.position.z+(team?.39:.98)*(sprint-.5)
  Ape.position.x=x+.092*sin(tau*(beat+.08))
  Ape.position.z=z
  Ape.quaternion.premultiply(rot(lean,9*cos(tau*beat),4.8*sin(tau*beat)))
  turn(bones.Ape__head,lean-5+3.1*cos(tau*beat*2))
  for(const [suffix,sign] of sides){
   const p=mod(beat+(sign<0?.5:0),1)
   const part=stem=>bones['Ape__'+stem+'_'+suffix]
   const hip=part('hip_pitch'),spread=part('hip_spread'),boot=part('shin')
   hip.rotation.z=D*curve(p,[49,47,39,25,8,-8,-13,-6,12,39,60,59])
   spread.rotation.x=-sign*D*(8+6.2*swell(.32,.69,1,p))
   part('hip').rotation.y=sign*D*(3+7.5*swell(.38,.74,1,p))
   const bend=curve(p,[26,43,48,34,23,27,52,75,83,78,57,33])
   setKneeBend(part('knee'),part('knee_lower'),bend*D)
   // Each boot tracks a street mark through load and toe-off. Blend
   // toward the next mark ahead of time to avoid a contact-frame pop.
   const a=side===sign?age:age-length
   const stop=length*.56
   const weight=mix(-3.8,0,a)*(1-mix(stop,stop+2.7,a))
   if(weight>0){
    const offset=drive(t-a)-sprint
    place(boot,marker(boot),hip,spread,z+.61-step*a+offset*(team?.39:.98),
     x+sign*.52+offset*(team?0:.28),weight)
   }
   const swing=curve(p,[-50,-56,-49,-28,1,23,29,25,15,3,-14,-36])
   turn(part('shoulder'),swing+(sign>0?5:-4))
   const elbow=curve(p,[46,36,35,46,75,101,122,129,118,98,75,56])
   setElbowBend(part('master'),part('forearm'),elbow*D)
   part('swivel').rotation.y=sign*D*(27+38*swell(.17,.65,1,p))
  }
  const flight=clamp((u-.61)/.39,0,1)
  seat(Ape,boots,(.19+.055*sprint)*4*flight*(1-flight))
 }

 function bear(shot,team,t){
  // Each diagonal lands in two beats: the rear pad brakes, then the
  // opposite forepaw loads. Rotate the cast paws around their own soles.
  read('Bear',120)
  const [sx,,sz]=streetTransform(shot,'Bear')
  const mass=team?.74:1,roll=tau*(t-2)/16
  const drive=f=>team?mix(40,95,f):mix(1,45,f)
  const thrust=drive(t)
  const bash=team?0:swell(6,13,24,t)
  const x=Bear.position.x+sx+(team?0:.29*(thrust-.5))
  const z=Bear.position.z+sz+(team?.43:1.13)*(thrust-.5)
  const load=swell(0,2.2,6.5,mod(t-2,8))
  const bounce=swell(.5,6,8,mod(t-2,8))
  const legs=[]
  for(const [suffix,s] of sides)for(const front of [false,true]){
   const j=bones['Bear_•_'+(front?'foreleg_':'haunch_')+suffix]
   const p=j.getWorldPosition(V()).sub(Bear.position)
   const q=j.getWorldQuaternion(new Quaternion())
   const a=mod(t-(front?3:2)-((s<0)===front?0:8),16)
   const swing=clamp((a-5.2)/10.8,0,1)
   const lift=sin(PI*swing)**2
   const reach=(2.55-a+16*mix(0,1,swing))*step
   const center=V(0,front?-1.51:-1.28,front?.35:-.59)
   const angle=-Math.asin(clamp(reach/-center.y,-.74,.74))+(front?-.19:.13)*lift
   const pitchQ=rot(angle/D)
   const pivot=p.add(center).sub(center.applyQuaternion(pitchQ))
   // Keep the toe fixed against the road while the chassis advances.
   // Wide forward rails clear the counter-rotating face carriage.
   const trail=lerp(drive(t-a),drive(t-a+16),mix(0,1,swing))-thrust
   pivot.x=x+(team?0:.29*trail)+(front?-s*1.20:pivot.x)-.05*s*lift
   pivot.z+=z+reach+trail*(team?.43:1.13)
   legs.push({j,pivot,q:q.premultiply(pitchQ),height:(front?.64:.47)*lift})
  }
  Bear.position.x=x+.107*mass*sin(roll)
  Bear.position.y+=.10+.215*bounce-.106*load-.055*bash
  Bear.position.z=z+.055*sin(2*roll)
  Bear.quaternion.premultiply(rot(2.1+5.1*load-3.7*bounce+3.5*bash,3.4*cos(roll),-5*mass*sin(roll-.6)))
  pitch(bones['Bear_•_slide_carriage'],-3.8*load+3.7*bounce)
  pitch(bones['Bear_•_face_slide'],-4-6*bash+2.8*sin(2*roll-.83))
  pitch(bones['Bear_•_jaw'],5+11*bash+4*sin(2*roll-.6))
  pitch(bones['Bear_•_mouth_rail'],4+9*bash+4*sin(2*roll-.7))
  for(const {j,pivot,q,height} of legs){
   j.quaternion.copy(j.parent.getWorldQuaternion(new Quaternion()).invert().multiply(q))
   j.position.copy(j.parent.worldToLocal(pivot.clone()))
   pivot.y+=height-low(j)
   j.position.copy(j.parent.worldToLocal(pivot))
  }
 }

 function wolf(shot,team,t){
  // The chase has nine-frame contacts on asphalt, faster 7 1/8-frame
  // contacts over the bridge, and ten-frame contacts in formation.
  const bridge=shot.id==='wolf-bridge'
  const beat=team?10:bridge?7.125:9
  const age=t-(team?5:bridge?47:3)
  const k=mod(age,beat)/beat,cycle=mod(age,beat*2)/(beat*2)
  const weight=swell(0,.21,.62,k)
  const fly=clamp((k-.59)/.41,0,1)
  const lift=4*fly*(1-fly)
  // Use the original rig's sliding shoulder and leg linkage as a pose
  // library. Delay push, then accelerate tuck and extension in flight.
  const source=5+10*(Math.floor(mod(age,beat*2)/beat)+k-.023*sin(tau*k))
  read('Wolf',source)
  const [sx,,sz]=streetTransform(shot,'Wolf')
  const drive=team?mix(42,105,t):mix(2,34,t)
  const drop=bridge?swell(0,2.1,8,age):0
  if(bridge){
   Wolf.position.x=.24*sin(PI*age/57)
   Wolf.position.z=-1+age*15/57
  }else{
   Wolf.position.x+=sx+(team?0:.42*(drive-.5))
   Wolf.position.z+=sz+(team?.38:.82)*(drive-.5)
  }
  // Do not alter the permanently seated central hinge or the return
  // covers. Put reach in the shoulder, carpal and haunch actuators.
  const flex=sin(tau*cycle),entry=bridge?mix(0,3,age):1
  const pitchDeg=(4.4*cos(tau*cycle-.3)-3.5*weight-4.5*drop)*entry
  Wolf.quaternion.premultiply(rot(pitchDeg,team?0:3.2*sin(tau*cycle),-2.8*flex))
  turn(bones.Wolf_head,entry*(3-pitchDeg*.71-9*weight-5*drop+5*lift))
  turn(bones.Mandible,entry*(-4-12*swell(.02,.26,.57,cycle)-7*drop))
  turn(bones.Tail____dorsal_slot,13*entry*sin(tau*cycle-.9))
  for(const [index,limb] of ['Foreleg_R','Foreleg_L','Haunch_L','Haunch_R'].entries()){
   const front=index<2
   const phase=mod(20*cycle-(front?0:10)-(index%2)*2,20)
   const gather=entry*swell(4,9,14,phase),reach=entry*swell(11,15.8,20,phase)
   const leg=bones[limb],pad=wolfFeet[index]
   turn(leg,front?12*gather-15*reach:16*gather-8*reach)
   turn(pad,front?-23*gather+17*reach:-19*gather+11*reach)
  }
  seat(Wolf,wolfFeet,(bridge?4:0)+(.12+.04*drive)*lift)
 }

 // The rear drive comes from the hip, not a displaced knee or a
 // stretched leg. Counterrotate the linked forelimbs about their own pins.
 function reachFrog(arc,load,tuck){
  const crown=bones.Crown_slide
  pitch(crown,-8*arc+5*load)
  pitch(bones.Mouth_hinge,8*load+4*arc)
  for(const [side] of sides){
   const joint=part=>bones[part+'_•_'+side]
   pitch(joint('Hip'),11*tuck-6*arc)
   pitch(joint('Forelimb'),-16*arc-6*tuck)
   pitch(joint('Elbow'),13*arc-9*tuck)
   pitch(joint('Palm_fold'),9*arc+13*tuck)
  }
 }
 let marks
 function frogRun(shot,team,t){
  // Three bounds replace one suspended float. The published sound
  // contacts are frame 159/163, 180/184 and 202/206 (front/rear).
  if(!marks){
   // Measure the palm-to-heel transfer on this finish. The hip and the
   // forelimb move as one assembly, including the sliding eccentric.
   const pad=(f,j)=>{
    read('Frog',f)
    return j.getWorldPosition(V()).z-Frog.position.z
   }
   const first=pad(18,palms[0]),rear=first-pad(22,palms[0])+pad(22,heels[0])
   marks={first,rear,off:rear-7*step-pad(25,heels[0])}
  }
  const {age,length,i}=phase(t,team?frogBeats:trackBeats)
  const front=team?5:4,release=front+3
  const flight=clamp((age-release)/(length-release),0,1)
  const arc=4*flight*(1-flight),load=swell(0,1.6,front,age)
  const tuck=swell(.21,.61,.92,flight)
  const compress=clamp(age/front,0,1)
  const pose=age<front?18+4*compress:age<release?22+3*(age-front)/3:25+14.6*flight
  read('Frog',pose)
  const [sx,,sz]=streetTransform(shot,'Frog')
  Frog.position.x+=sx+(team?0:.24*arc*(i%2?-1:1))
  const base=Frog.position.z+sz
  if(!team)Frog.position.z+=-7+14*shot.u
  const rise=team?.87:[1.23,1.71,.99,1.49][i]
  Frog.quaternion.premultiply(rot(-.9*load-12*arc*cos(PI*flight),0,arc*(i%2?-3:3)))
  reachFrog(arc,load,tuck)
  // A forward palm lead followed by a rear toe extension. Do not
  // disturb the mating hip carriage or its eccentric ankle linkage.
  seat(Frog,[...palms,...heels],arc*rise)
  if(!team){
   const center=-7+14*(t-age-141)/74+base
   if(age<=release){
    const toe=age<front?palms[0]:heels[0]
    const target=center+(age<front?marks.first:marks.rear)-age*step
    Frog.position.z+=target-toe.getWorldPosition(V()).z
   }else{
    const v=mix(0,1,flight)
    Frog.position.z=center+lerp(marks.off,14*length/74,v)
   }
  }
 }
 function frogLeap(shot){
  const land=shot.id==='frog-land'?.53:.45
  const touch=shot.id==='frog-land'?land:20/45
  const u=shot.u,air=clamp((touch-u)/touch,0,1),away=clamp((u-land-.195)/(.805-land),0,1)
  const arc=sin(PI*air)+sin(PI*away),load=swell(land,land+.066,land+.156,u)
  const pad=u<land+.156?palms[0]:heels[0]
  const pin=pad.getWorldPosition(V()).z
  const fly=air+away
  Frog.quaternion.premultiply(rot(12*air-14*away-.75*load,7*arc,-6*arc))
  reachFrog(arc,load,swell(.14,.56,1,fly))
  Frog.position.x+=.33*arc*(shot.id==='frog-land'?-1:1)
  Frog.position.z+=pin-pad.getWorldPosition(V()).z
  seat(Frog,[...palms,...heels])
  Frog.position.y+=(shot.id==='frog-land'?4.5:3.8)*fly*(2-fly)+.68*arc
 }
 function crane(shot,team,t){
  const u=shot.u
  if(team){
   const bank=tau*(t/106-.14),rise=sin(PI*u)
   Crane.position.set(-3.55+1.13*sin(bank),4.83+.34*cos(bank)+.41*rise,-2.64+.76*sin(.72*bank))
   Crane.quaternion.copy(rot(-6*sin(bank),11*cos(bank),-18*cos(bank)))
  }else if(shot.id==='crane-pass'){
   const climb=swell(.26,.62,1,u)
   Crane.position.x+=1.32*sin(tau*u)
   Crane.position.y+=.82*cos(tau*u)-.29*climb
   Crane.position.z+=1.1*sin(PI*u)
   Crane.quaternion.copy(rot(14*cos(PI*u-.4),18*cos(tau*u),-47+86*mix(.08,.79,u)-21*mix(.78,1,u)))
  }else{
   const flare=swell(0,.43,1,u)
   Crane.position.x+=1.12*flare
   Crane.position.y+=.9*flare
   Crane.quaternion.premultiply(rot(-17*flare,9*flare,27*flare))
  }
  const stroke=sin(tau*(t/24-.13))
  for(const [index,wing] of [bones.Port_sweep,bones.Starboard_sweep].entries()){
   const s=index?1:-1
   wing.quaternion.premultiply(rot(0,s*(6+5.5*stroke),s*5.7*stroke))
  }
 }
 function wolfLeap(shot,t){
  if(t<6)return
  const u=(t-6)/41,air=sin(PI*u),tuck=swell(0,.30,.63,u),stretch=swell(.31,.73,.98,u)
  Wolf.position.x+=.39*air
  Wolf.position.y+=1.08*air
  Wolf.position.z+=.68*sin(tau*u)
  Wolf.quaternion.premultiply(rot(-13*tuck+10*stretch,9*air,-18*tuck+11*stretch))
  turn(bones.Wolf_head,10*tuck-9*stretch)
  for(const [index,n] of ['Foreleg_R','Foreleg_L','Haunch_L','Haunch_R'].entries()){
   const angle=index<2?-19*tuck+23*stretch:15*tuck-22*stretch
   turn(bones[n],angle)
   turn(wolfFeet[index],-.76*angle)
  }
 }
 return shot=>{
  const id=shot.id,t=shot.elapsed*24
  if(id==='team-approach'){
   ape(shot,true,t);bear(shot,true,t);wolf(shot,true,t)
   frogRun(shot,true,t);crane(shot,true,t)
  }else if(id==='ape-run')ape(shot,false,t)
  else if(id==='bear-breach')bear(shot,false,t)
  else if(id==='wolf-run')wolf(shot,false,t)
  else if(id==='wolf-bridge'){
   if(t>=47)wolf(shot,false,t)
   else wolfLeap(shot,t)
  }else if(id==='wolf-roar'){
   const lead=swell(.01,.43,.82,shot.u)
   turn(bones.Wolf_head,-13*lead)
   turn(bones.Tail____dorsal_slot,12*lead)
  }else if(id==='bear-roar'){
   const lead=swell(.02,.43,.87,shot.u)
   pitch(bones['Bear_•_face_slide'],-14*lead)
   pitch(bones['Bear_•_mouth_rail'],9*lead)
  }else if(id==='bear-launch'){
   const drive=swell(1,23,36,t),lift=swell(37,43,51,t)
   pitch(bones['Bear_•_face_slide'],-7*drive)
   Bear.quaternion.premultiply(rot(5*drive-8*lift,3.6*drive,7*lift))
   if(drive>0)seat(Bear,[Bear])
  }else if(id==='frog-rise'){
   const lift=swell(13,22,35,t)
   Frog.position.y+=.125*lift
   Frog.quaternion.premultiply(rot(-8*lift,7*lift,-6*lift))
  }else if(id==='frog-bound'||id==='frog-land')frogLeap(shot)
  else if(id==='frog-track')frogRun(shot,false,shot.clock*24)
  else if(id==='crane-rise'||id==='crane-pass')crane(shot,false,t)
 }
}

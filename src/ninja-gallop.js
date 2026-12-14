// The Wolf actuator rig is mounted across the Blender/export basis:
// its local +Z is the machine's transverse axle (world −X). Rebuild
// all four two-link chains from the standing pose, not the splayed trot.
import {MathUtils,Quaternion,Vector3} from 'three'
import {solo,team,runSpeed,wolfLeap} from './ninja-steps.js'
const {sin,cos,PI}=Math,{clamp,lerp}=MathUtils
const D=PI/180,axle=new Vector3(-1,0,0)
const mix=(a,b,x)=>MathUtils.smoothstep(x,a,b)
const bump=(a,b,c,x)=>mix(a,b,x)*(1-mix(b,c,x))
const world=o=>o.getWorldPosition(new Vector3())
const localAxis=o=>axle.clone().applyQuaternion(o.getWorldQuaternion(new Quaternion()).invert())
const bend=(pin,axis,a)=>pin.quaternion.multiply(new Quaternion().setFromAxisAngle(axis,a))
const speed=.14

// Tabulate a rocker sole directly from its cast mesh. The derivative
// of forward travel under no-slip rolling is the pivot's height above
// the sole. Integrate that radius; the table then maps *distance* back
// to angle, even while transferring between the heel and toe bevels.
function rocker(pad){
 const center=world(pad),v=new Vector3(),profile=new Map()
 pad.traverseVisible(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).sub(center)
   const z=Math.round(v.z*1e5)*1e-5
   if(-v.y>(profile.get(z)??-Infinity))profile.set(z,-v.y)
  }
 })
 const points=[...profile].flat()
 const step=.0025,n=720
 const angle=new Float64Array(n*2+1),height=new Float64Array(n*2+1)
 function support(b){
  const s=sin(b),c=cos(b)
  let h=-Infinity
  for(let i=0;i<points.length;i+=2)h=Math.max(h,c*points[i+1]-s*points[i])
  return h
 }
 const radius=support(0)
 height[n]=radius
 for(const sign of [-1,1]){
  let b=0
  for(let i=1;i<=n;i++){
   const k=n+sign*i,db=sign*step/height[k-sign]
   b+=sign*step/support(b+db*.5)
   angle[k]=b
   height[k]=support(b)
  }
 }
 return (distance,out)=>{
  const f=clamp(n+distance/step,0,2*n-.0001),i=Math.floor(f)
  out.b=lerp(angle[i],angle[i+1],f-i)
  return lerp(height[i],height[i+1],f-i)
 }
}

function chain(root,leg,front,lag){
 const paw=leg.children.find(c=>/^(Carpal_hinge|Rear_hock)/.test(c.name))
 const upper=world(leg),lower=world(paw),relative=lower.clone().sub(upper)
 const span=Math.hypot(relative.z,relative.y),zero=Math.atan2(relative.z,-relative.y)
 const atRest=lower.z-root.position.z
 const aAxis=localAxis(leg),bAxis=localAxis(paw),radius=rocker(paw)
 const state={b:0}
 // For each candidate upper hinge angle, the requested street pin
 // fixes the rolled distance of the paw. Solve height on the elbow-
 // back branch for a foreleg, the knee-forward branch for a haunch.
 function place(h,z,tilt){
  const support=a=>span*cos(a)+radius(z-span*sin(a),state)
  let lo=-1.49,hi=1.49
  for(let i=0;i<15;i++){
   const a=(2*lo+hi)/3,b=(lo+2*hi)/3
   if(support(a)<support(b))lo=a
   else hi=b
  }
  let inner=(lo+hi)*.5,outer=front?-1.52:1.52
  for(let i=0;i<21;i++){
   const m=(inner+outer)*.5
   if(support(m)>h)inner=m
   else outer=m
  }
  const angle=(inner+outer)*.5
  support(angle)
  bend(leg,aAxis,angle-zero-tilt)
  bend(paw,bAxis,state.b-angle+zero)
 }
 return {front,lag,leg,atRest,place}
}

const section=(f,start,end)=>clamp((f-start)/(end-start),0,1)
const {roof,deck,lip,land}=wolfLeap
const deckZ=f=>2.80+(f-lip)*speed
export function wolfZ(f){
 if(f<=roof)return -11.50
 if(f>=deck)return deckZ(f)
 // A higher launch speed bleeds into the deck gallop at exactly .14/f.
 const k=section(f,roof,deck),dz=deckZ(deck)+11.50
 return -11.50+dz*k+(dz-(deck-roof)*speed)*k*(1-k)
}

export function wolfGallop(bones,read,streetTransform){
 const {Wolf}=bones
 let legs
 return (shot,formation,t)=>{
  read('Wolf',120)
  if(!legs){
   Wolf.updateWorldMatrix(true,true)
   legs=[chain(Wolf,bones.Foreleg_R,true,0),chain(Wolf,bones.Foreleg_L,true,2),
    chain(Wolf,bones.Haunch_L,false,0),chain(Wolf,bones.Haunch_R,false,2)]
  }
  const f=formation?t:shot.frame+t
  const [sx,,sz]=streetTransform(shot,'Wolf')
  const padSpeed=formation?runSpeed/24:speed
  const travel=formation?f*padSpeed:wolfZ(f)
  if(formation){Wolf.position.x+=sx;Wolf.position.z+=sz}
  else{Wolf.position.x=.11;Wolf.position.z=travel}
  const neutral=Wolf.position.y
  const jump=!formation&&f<deck,fall=!formation&&f>=lip&&f<land
  // One world trajectory, even as the source shot changes at 417.
  // The heavy ballistic body is independent of leg retraction.
  const air=jump?section(f,roof,deck):fall?section(f,lip,land):0
  const ground=formation||f>=land?0:jump?8:4
  const arc=air*(jump?6.6:2.6)*(1-air)-4*air*air
  const contacts=formation?team.Wolf:solo.Wolf
  let load=0,drive=0
  for(let i=0;i<contacts.length;i+=2){
   const a=contacts[i],b=contacts[i+1]
   load+=bump(a-5,a+4,a+10,f)
   if(b)drive+=bump(b-1,b+4,b+9,f)
  }
  let tilt=(-5.6*load+4*drive)*D
  let drop=.23+.096*load+.10*drive
  if(jump){
   drop=.23*mix(306,roof,f)+.10*bump(306,314,319,f)+.096*load
  }
  // Hold the suspension down after the deck and street landings.
  // Let the shoulders take the impulse before the haunches arrive.
  if(!formation)for(const impact of [deck,land]){
   const age=f-impact
   if(age>0&&age<14){
    const u=clamp(age/4,0,1)
    drop+=.10*u*(2-u)*(1-mix(4,14,age))
   }
  }
  if(jump||fall)tilt+=sin(2*PI*air)*.11
  Wolf.position.y=neutral-drop+ground+arc
  Wolf.quaternion.premultiply(new Quaternion().setFromAxisAngle(axle,tilt))
  bend(bones.Wolf_head,localAxis(bones.Wolf_head),-tilt*.70-.14*load+.13*sin(PI*air))
  bend(bones.Mandible,localAxis(bones.Mandible),-.09*load)
  bend(bones.Tail____dorsal_slot,localAxis(bones.Tail____dorsal_slot),.14*sin(2*PI*air)-.10*drive)
  for(const {front,lag,leg,atRest,place} of legs){
   const joint=world(leg)
   const h=joint.y-ground-arc
   // Pair contacts are staggered two frames. Travel of a planted
   // paw is exactly the opposite of the chassis during the hold.
   let previous,next,release
   function target(frame){
    if(formation)return 9*padSpeed*.5
    if(frame===roof)return 0
    if(frame===379+lag)return .27-lag*speed
    if(frame===386+lag)return (lip-frame)*speed-.64
    return .49
   }
   if(formation){
    const first=front?team.Wolf[0]:team.Wolf[1]
    previous=first+lag+24*Math.floor((f-first-lag)/24)
    next=previous+24;release=previous+9
   }else{
    const first=front?deck:deck+7
    const a=first+lag,b=a+19,c=a+68
    previous=f<a?roof:f<b?a:f<c?b:f<c+20?c:c+20
    next=previous===roof?a:previous===a?b:previous===b?c:previous+20
    release=previous===roof?roof:previous===b?(front?384:lip):previous+7
   }
   const span=next-release,u=section(f,release,next),fling=sin(PI*u)**2
   let reach=target(previous)-padSpeed*clamp(f-previous,0,release-previous)
   const goal=target(next)
   const v=span*padSpeed
   if(span>28){
    // Distance is carried by the root in the free fall. Draw the
    // near paws back first, then reach for the next contact.
    const wind=front?-.30:-.42
    reach=lerp(reach,wind,mix(0,.38,u))
    reach=lerp(reach,goal+.38*4*u*(1-u),mix(.38,.90,u))
   }else{
    reach=lerp(reach,goal,mix(0,1,u))-v*u*(1-u)*(1-2*u)
   }
   const approach=span>28?bump(next-15,next-9,next,f):0
   const lift=.24*fling+(front?.05:.15)*approach
   place(h-lift,atRest+reach-(joint.z-Wolf.position.z),tilt)
  }
 }
}

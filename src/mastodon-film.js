// A second cut of the same street negative. Keep the original road odometer,
// day/night cues, score clock and contact frames. The shot index is also the
// address into filmRoad, so camera subdivisions stay local to their take.
import {Box3, Vector3, MathUtils} from 'three'
import {cameraTools} from './framing.js'
import {beats,foldAt,padFrames,seat} from './mastodon-timing.mjs'

const {lerp:mix,smoothstep:ease,clamp}=MathUtils
const pulse=(f,a,b,c)=>ease(f,a,b)*(1-ease(f,b,c))
const impact=(f,hit)=>f<hit?0:Math.sin((f-hit)*1.32)*Math.exp(-.26*(f-hit))
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const fps=24, speed=5/fps, stride=speed*4*padFrames
const recut={
 arms:{'ape-run':'mastodon-run','wolf-roar':'mastodon-call','wolf-bridge':'mastodon-charge',
  'wolf-run':'mastodon-stride','arms-lock':'mastodon-yoke',
  'ape-glove':'mastodon-grip','wolf-glove':'mastodon-left-grip'},
 cannons:{'ape-glove':'mastodon-catch','wolf-glove':'mastodon-salute'}
}
const appearance={'falcon-sun':'mastodon-march','falcon-pass':'mastodon-track'}
const stops=(mode,label)=>['brake','release','rear-feet','open','roll',label].map((id,i)=>[id,beats[mode][i]])
const events={
 arms:[['trumpet',284],...stops('arms','shoulders'),['yoke',seat],['fist',1216],['left-fist',1247]],
 cannons:[...stops('cannons','shoulders'),['pack',seat],['red',1199],['blue',1201],['left',1246],['right',1253]]
}

export function mastodonCut(reel,mode){
 const arms=mode==='arms'
 const title=arms?{Ape:'Mastodon',Wolf:'Charge',Falcon:'March',Arms:'Brace',Gloves:'Right fist'}:
  {Falcon:'Mastodon',Gloves:'Cannons'}
 const chapters=reel.chapters.map(([name,t])=>[title[name]||name,t])
 chapters.push(['Yoke',909/fps],['Crown',1184/fps],[arms?'Left fist':'Lock',1231/fps])
 chapters.sort((a,b)=>a[1]-b[1])
 function at(time){
  const s=reel.at(time)
  s.mastodon=mode
  s.id=recut[mode][s.id]||appearance[s.id]||s.id
  // The original Wolf crossed a stationary overpass. Preserve zero
  // odometer travel here, with the new gait covering distance in-world.
  if(s.id==='mastodon-charge')s.source=s.t=0
  if(s.id.startsWith('mastodon-')){
   s.actor='Mastodon'
   s.visible=s.frame<696?[]:s.frame<1184?['Frog','Bear','Crane']:null
  }
  if(arms){
   s.visible=(s.visible??['Frog','Bear','Crane']).filter(n=>n!=='Ape'&&n!=='Wolf')
   s.gloves=false
  }
  return s
 }
 const kept=reel.events.filter(e=>!['flyby','red','blue'].includes(e.id)&&
  (!arms||!(/^(ape-|wolf-)/.test(e.id)||e.frame>=267&&e.frame<453)))
 const cues=events[mode].map(([id,frame])=>({id:'mastodon-'+id,frame}))
 const shots=[]
 for(let frame=0;frame<reel.frameCount;){
  const shot=at(frame/fps)
  shots.push(shot)
  frame=shot.endFrame
 }
 return {...reel,shots,chapters,at,events:[...kept,...cues].sort((a,b)=>a.frame-b.frame)}
}

// Clocked gait and asphalt contacts share a distance curve. Do not wrap
// either at the cut to Formation or after its Combine chapter marker.
function ground(f,arms){
 if(arms&&f<49)return {x:0,z:0,d:f*speed,gait:1}
 if(arms&&f>=267&&f<453){
  const q=clamp(f-313,0,22)
  const d=speed*(q*q/44+Math.max(0,f-335))
  return {x:0,z:f<417?d-93*speed:0,d,gait:q/22,call:pulse(f,267,284,318)}
 }
 if(f>=561&&f<822)return {
  x:arms?-.08:-6.03,z:(arms?.38:-.18)+Math.min(0,f-696)*speed,d:(f-561)*speed,gait:1
 }
 if(f>=909&&f<=916)return {x:0,z:-8.17+(f-916)*speed,d:(f-909)*speed,gait:1}
 return null
}

// Provide landing points in *current* street coordinates. Deterministic even
// when scrubbing backwards. Every trunk and leg belongs to the original rig.
function trackDust(f,arms){
 const first=f<49?0:f<453?313:f<822?561:909
 const now=ground(f,arms)
 if(!now&&(f<916||f>946))return []
 const hits=[]
 for(let i=0;i<14;i++){
  const t=f-i*padFrames
  const distance=ground(t,arms)?.d
  if(distance==null)continue
  const n=Math.floor(distance*4/stride+.00001)
  const born=first===313?324+n*padFrames:first+n*padFrames
  if(born<first||born>f+.00001||first===313&&n<4)continue
  const foot=ground(born,arms)
  if(!foot||hits.some(h=>h.born===born))continue
  const move=Math.max(0,Math.min(f,49)-born)*(first===0?speed:0)
   +(first===313?Math.max(0,Math.min(f,453)-Math.max(born,417))*speed:0)
   +(first===561?Math.max(0,Math.min(f,822)-Math.max(born,696))*speed:0)
  // The pylons strike straight down. The contact plume stays at that
  // exact footprint as the street and chassis move past one another.
  const front=n%2===0,sign=n%4===0||n%4===3?1:-1
  hits.push({born,x:foot.x+sign*(front?.747:.832),
   z:foot.z-move+(front?1.258:-1.338),age:Math.max(0,f-born)/fps})
 }
 return hits
}

// A rigid ground pickup. First find the tipped pose in which the actual
// rear skid and the folded bear's front chin reach the street together.
// The loaded pair pivots about that common support, then launches as one.
const road=new Box3()
function settle(root){
 root.updateWorldMatrix(true,true)
 root.position.y-=road.setFromObject(root,true).min.y
}
function pitchAtSeat(rig,bear,mode){
 rig.pose(.78,mode,{lock:[0,0]})
 let lo=0,hi=.25
 const {root}=rig
 for(let i=0;i<18;i++){
  const a=(lo+hi)*.5
  bear.rotation.set(a,0,0)
  bear.position.set(0,0,0)
  settle(bear)
  root.position.set(0,.52,0).applyQuaternion(bear.quaternion).add(bear.position)
  root.quaternion.copy(bear.quaternion)
  root.updateWorldMatrix(true,true)
  if(road.setFromObject(root,true).min.y<0)lo=a
  else hi=a
 }
 return (lo+hi)*.5
}

function pickup(bear,f,pitch){
 if(f<916){settle(bear);bear.updateWorldMatrix(true,true);return}
 const drive=ease(f,952,960),down=ease(f,922,944)
 const lean=pitch*down*(1-drive)-.11*pulse(f,952,956,960)
 bear.rotation.set(lean,0,0)
 bear.position.set(0,0,mix(-.49,-.7,drive))
 settle(bear)
 bear.position.y=mix(bear.position.y,8.35,drive)
 bear.updateWorldMatrix(true,true)
}
// Sample the same joint stops for playback and inter-link clearance.
export function mastodonDeployment(f,mode,curl){
 const start=ground(916,mode==='arms'),fold=foldAt(f,mode)
 const ready=ease(f,1257,1287),brace=pulse(f,1091,1117,1145)
 const punch=pulse(f,1271,1289,1324),salute=ease(f,1310,1325)
 const grip=ease(f,1206,1216)
 const lock=[ease(f,1243,1253),ease(f,1236,1246)]
 const flex=.34*pulse(f,1121,1146,1174)
 const opts={
  gait:1-ease(f,916,919),stride:start.d/stride+.12*ease(f,916,919),
  bend:.145-.025*ease(f,1112,1145)+.057*brace+.06*salute,
  lift:.065*ease(f,1087,1112)+.128*brace+.146*grip+.142*ready+.18*punch-.23*salute,
  elbow:-.15*ease(f,1087,1112)-.169*brace-.21*grip-.29*punch-.11*salute,
  curl:curl??(grip+flex),lock
 }
 if(mode==='arms')opts.leftCurl=curl??(ease(f,1231,1247)+flex)
 return {start,fold,opts}
}
function deploy(rig,bear,pin,f,mode,curl,pitch,holdShield){
 const {start,fold,opts}=mastodonDeployment(f,mode,curl)
 if(mode==='arms'){
  opts.holdShield=holdShield
  // The detached head stays on the street as the Bear rises and braces.
  if(!holdShield&&f>=seat){
   opts.parkRotation=bear.quaternion.clone().invert()
   opts.parkShield=V(5.35,0,-.78).sub(pin).applyQuaternion(opts.parkRotation)
  }
 }
 rig.pose(fold,mode,opts)
 const {root}=rig
 root.position.copy(pin)
 root.quaternion.copy(bear.quaternion)
 if(f<seat){
  const approach=ease(f,930,seat)
  root.position.z=mix(start.z,pin.z,approach)
  root.rotation.set(.39*ease(f,938,942.75)+(pitch-.39)*ease(f,944,948.5),0,0)
  settle(root)
 }
 if(mode==='cannons'&&f>1088){
  // Hold the paired shoulder housings clear of the Ape as it raises
  // its forearm. Keep the shaft seated on both bearing faces.
  const shaft=V(0,.146,-1.12)
  root.position.add(shaft.clone().applyQuaternion(root.quaternion))
  root.rotateX(-.121*ease(f,1088,1118))
  root.position.sub(shaft.applyQuaternion(root.quaternion))
 }
}

export function mastodonStage({model,rig}){
 const bear=model.getObjectByName('Bear'),root=rig.root
 root.name='Mastodon'
 const lens={aspect:1},tools=cameraTools(lens,model)
 const camera=tools.frame,angles={}
 const offset=(p,x,y,z)=>p.clone().add(V(x,y,z))
 return (take,aspect,{curl,holdShield=false}={})=>{
  if(!take){
   root.visible=false
   root.removeFromParent()
   root.position.set(0,0,0)
   root.rotation.set(0,0,0)
   return null
  }
  if(root.parent!==model)model.add(root)
  const {mastodon:mode,id,u}=take,arms=mode==='arms'
  const f=take.frame+take.elapsed*fps
  lens.aspect=aspect
  const step=ground(f,arms)
  if(f>=940&&f<960)angles[mode]??=pitchAtSeat(rig,bear,mode)
  const pitch=f<940?(arms?.189298:.023727):angles[mode]
  if(f>=909&&f<960)pickup(bear,f,pitch)
  const pin=V(0,.52,0).applyQuaternion(bear.quaternion).add(bear.position)
  root.visible=Boolean(step)||f>916&&id!=='frog-rise'
  take.mastodonLens=null
  if(!root.visible)return null
  take.mastodonDust=trackDust(f,arms)
  if(step){
   root.rotation.set(0,0,0)
   root.position.set(step.x,0,step.z)
   rig.pose(0,mode,{stride:step.d/stride,gait:step.gait,trunk:step.call??pulse(f,606,617,667)})
  }else{
   deploy(rig,bear,pin,f,mode,curl,pitch,holdShield)
  }
  root.updateMatrixWorld(true)
  const p=root.position
  const track=(eye,aim,fov,roll=0,safe=1.35)=>camera(offset(p,...eye),offset(p,...aim),fov,roll,safe)
  const contact=(a,b)=>impact(f,a)+impact(f,b)
  let shot=null
  if(id==='mastodon-run'){
   // A passing low dolly, giving the silver treads the first beat.
   shot=track([6.34-3.13*u,.55,6.65+1.94*u],[.11,1.82+.26*u,1.18+.19*u],43-2*u,-1.8+2*u,1.58)
  }else if(id==='mastodon-call'){
   shot=track([-3.4+2.18*u,1.32+.49*u,6.91],[0,2.32+.26*u,2.01],37-3*u,1.4-3*u)
  }else if(id==='mastodon-charge'){
   const pan=ease(u,0,1)
   shot=track([8.14,.54,5.03-6.94*pan],[0,1.78,.95],39+2*u,-2+3*pan,1.7)
  }else if(id==='mastodon-stride'){
   shot=track([-3.2,.55,5.89-u],[0,1.62,2.24],42,-1)
  }else if(id==='mastodon-march'){
   shot=track([arms?-5.75:5.75,.6,-5.67+3.3*u],[0,1.7,-.59],41,1.6-2.2*u)
  }else if(id==='mastodon-track'){
   shot=track([5.46-4.45*u,.58+.22*u,6.86+2.43*u],[0,1.88,1.16],41-.92*u,-1.4+1.8*u,1.44)
  }else if(id==='team-approach'){
   const k=ease(u,0,1)
   shot=camera([arms?1.52-2.17*k:-3.48+3.34*k,.66+.27*u,(arms?17.74:20.3)-1.72*u],
    [arms?.42:-.85,2.53+.19*u,.09],36.9+1.75*u,.69*(1-k),1.84)
  }else if(id==='bear-launch'){
   // Shoulder level reveals the mask's release; go over the hinge line
   // once the folded feet and connected shoulder decks fan out.
   if(f<923){
    const k=ease(f,909,923)
    shot=camera([8.36-.94*k,1.61+3.52*k,-2.64+.67*k],[.22,1.69,-6.73+.42*k],44.5,-1.33+k,1.62)
   }else if(f<941){
    const k=ease(f,923,941)
    shot=camera([7.06-1.65*k,7.81+6.92*k,-15.37-2.74*k],[.89,1.75,-7.72-.48*k],54,1.16-1.86*k,1.73)
   }else{
    const k=ease(f,941,950),rise=ease(f,952,960)
    shot=camera([-3.68+2.11*k,4.58-3.67*k,9.51+.96*k+2.04*rise],[0,3.17-1.29*k+6.41*rise,-2.23+.91*k],
     53+(arms?1.8:5.7)*rise,-1.92+2.4*k+.49*impact(f,seat),1.78)
   }
  }else if(id==='torso-lock'){
   if(f<1028){
    const k=ease(f,995,1028)
    shot=camera([4.44-3.66*k,pin.y+6.21-2.97*k,14.42-.54*k],[.64,pin.y-1.11-.97*k,-.52],
     49.4+2.2*k,1.64-2.81*k,1.68)
   }else{
    const k=ease(f,1028,1076),hit=contact(1040,1045)
    shot=camera([5.43+.83*k,.58+.061*hit,(arms?15.96:18.81)-1.83*k],[.28,(arms?4.38:5.87)+.161*hit,.17],
     49-3.54*k,-1.06+1.32*k+.49*hit,1.72)
   }
  }else if(id==='mastodon-yoke'){
   if(f<1112){
    const k=ease(f,1076,1112)
    shot=camera([4.84-4.84*k,.71+9.86*k,14.48-2.07*k],[.88,pin.y-2.94,.41],49-5*k,.9-.9*k,1.64)
   }else if(f<1147){
    const k=ease(f,1112,1147)
    shot=camera([-3.91+3.1*k,8.72-2.77*k,-13.41+1.16*k],[.68,pin.y-2.43,-.62],43+.96*k,.61-1.11*k,1.73)
   }else{
    const k=ease(f,1147,1184)
    shot=camera([6.27-3.61*k,.87+.77*k,12.22+.68*k],[.81,pin.y-2.81,.17],49-.84*k,-2+2.2*k,1.67)
   }
  }else if(id==='mastodon-catch'){
   const k=ease(f,1205,1231)
   shot=camera([6.73-3.75*k,5.91-4.66*k,11.91+1.92*k],[.52,pin.y+.48,.59],45.1+2*k,-1.91+2.17*k,1.57)
  }else if(arms&&id==='head-lock'){
   const impactY=impact(f,1191)
   const crown=tools.point('Crane')
   shot=camera(offset(crown,.25-.49*u,.32+impactY*.04,6.63-.47*u),offset(crown,0,.07,.11),38,-.7+u,1.34)
  }else if(id==='mastodon-grip'||id==='mastodon-left-grip'){
   const left=id==='mastodon-left-grip'
   const target=tools.point(left?'Mastodon • Left wrist slide':'Mastodon • Right wrist slide')
   const hit=impact(f,left?1247:1216)
   shot=camera(offset(target,left?2.87-1.32*u:-2.87+1.32*u,-1.21+.56*u+.04*hit,2.41),
    offset(target,0,-.24,.05),41,(left?-1:1)*(1.34-2*u)+.49*hit,1.29)
  }else if(id==='mastodon-salute'){
   const k=ease(f,1236,1257),hit=impact(f,1236)+contact(1246,1253)
   shot=camera([-3.42+6.38*k,6.41+.04*hit,12.23-.67*k],
    [.06,pin.y+1.12+.048*hit,1.79],39.7-.4*k,-2.64+3.7*k+.37*hit,1.52)
  }else if(id==='city-reveal'){
   const k=ease(u,0,1)
   shot=camera([-.26+4.06*k,.54+1.5*k,(arms?16.44:17.61)-4.16*k],[arms?.77:0,(arms?4.55:5.44)+1.75*k,.92],43-1.54*k,1.34-2.88*k,1.42)
  }else if(id==='hero-rise'||id==='hero'){
   const v=id==='hero'?1:u,k=1-(1-v)**3,drift=id==='hero'?u:0
   shot=camera([2.67+3.4*k+.41*drift,5.55-4.94*k,4.12+(arms?8.88:11.85)*k+.33*drift],
    [arms?.78:0,mix(pin.y-.38,arms?4.41:5.29,k),.56],34+(arms?10:14)*k-1.15*drift,3.59*(1-k),arms?1.36:1.21)
  }
  take.mastodonLens=shot
  return shot
 }
}

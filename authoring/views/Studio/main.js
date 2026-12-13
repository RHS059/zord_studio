import {poseThunderStance,restoreThunderStance} from '../../../src/thunder-stance.js'
import {finishArmor} from '../../../src/mecha-materials.js'
import {installTigerFeet} from '../../../src/tiger-feet.js'
import {backdrop} from '../backdrop.js'
import {overcastHDR} from '../../../src/mecha-scene.js'
import {poseDragon,restoreDragon} from '../../../src/dragon-pose.js'
import {augmentCompanions,updateCompanions} from '../../../src/companion.js'
import {createStudioPose} from './pose.js'
import {contact} from './contact.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {renderAsset} from '../buffers.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const $=id=>document.getElementById(id), all=sel=>[...document.querySelectorAll(sel)]
const [ranges,index]=JSON.parse($('map').textContent)
const thumbs=JSON.parse($('thumbs').textContent)
const morph='Dragon-Warrior',fps=30,preview=0
// The neck inspection loops the same movement as the Dragon clip. Reusing
// the same scene keeps all rigid pieces aligned.
const liftStart=3.9,liftDuration=.6
const assetName=u=>u==='Neck'?morph:u
const keys={
 Neck:['Neck lift','Neck lift','Ball and guide',-48,10],
 Thunder:['Thunder Megazord','Megazord','Combination',22,5],
 [morph]:['Red Dragon to Warrior','Dragon morph','Transformation',-25,15],
 Dragon:['Red Dragon','Red Dragon','Flight cycle',65,8],
 Warrior:['Red Dragon Warrior','Warrior','Warrior form',22,6],
 Lion:['Lion Thunderzord','Lion','Chest and arms',29,18],
 Unicorn:['Unicorn Thunderzord','Unicorn','Right leg',35,15],
 Griffin:['Griffin Thunderzord','Griffin','Left leg',35,15],
 Firebird:['Firebird Thunderzord','Firebird','Waist',43,22],
 Helmet:['Thunder Helmet','Helmet','Crown',35,6],
 Tiger:['White Tigerzord','Transform','Tiger to Warrior',-44,12],
 MegaTiger:['Mega Tigerzord','Mega Tiger','Combined form',24,6],
 'Tiger-Animal':['White Tigerzord','Tiger','Animal mode',-56,13],
 'Tiger-Warrior':['White Tiger Warrior','Warrior','Warrior mode',-24,6]
}
const scenes={
 Dragon:[[0,'Flight'],[.75,'Rise'],[1.5,'Glide'],[2.25,'Tail sweep']],
 Neck:[[0,'Stowed'],[.3,'Guide'],[liftDuration,'Raised']],
 [morph]:[[0,'Dragon','Dragon form'],[1.5,'Fold','Fold neck and tail'],[2.4,'Arms','Arms lock'],
  [3.8,'Stand','Stand on feet'],[4.5,'Helmet','Helmet raised'],[5.7,'Chest','Chest docks'],[6,'Warrior','Warrior form']],
 Thunder:[[0,'Formation'],[4.45,'Dragon'],[5.68,'Legs'],[8.23,'Firebird'],[10.46,'Lion'],[12,'Combined']],Tiger:[[1,'Tiger'],[26,'Release'],[55,'Hips'],[79,'Claws'],[115,'Fists'],[147,'Face'],[173,'Dock'],[193,'Warrior']].map(([f,n])=>[(f-1)/24,n])}
let data,requested=0,model,mixer,clipAction,active,objects,count,duration=0,time=0,playing=false,rate=1,direction=1,spin=false,angle='hero',dirty=true,loading=false
const faces={
 muzzle:{node:'Dragon_•_snout',unit:'Dragon',title:'Dragon head',detail:'Jaw and horns',yaw:-32,tilt:22,fitHead:true},
 eyes:{route:'dragon-eyes',node:'Dragon_•_snout',unit:'Dragon',title:'Dragon eyes',detail:'Overhead view',yaw:-70,tilt:79,fitHead:true},
 mask:{route:'warrior-face',node:'Dragon_•_Warrior_helm',unit:'Warrior',title:'Warrior face',detail:'Helmet and mask',yaw:-32,tilt:5,fitHead:true},
 hinge:{route:'warrior-neck',node:'Dragon_•_Warrior_helm',unit:'Neck',title:'Neck lift',detail:'Ball and guide',yaw:-52,tilt:12,up:.05,fwd:0,span:2.52},
 profile:{route:'warrior-profile',node:'Dragon',unit:'Warrior',title:'Warrior profile',detail:'Arms swept back',yaw:-83,tilt:6,up:-1.75,fwd:-.235,span:9.2},
 breast:{node:'Dragon',unit:'Warrior',title:'Upper body',detail:'Chest and hips',yaw:-48,tilt:5,up:.28,fwd:0,span:5.6},
 tigerProfile:{route:'tiger-profile',node:'Tiger_Head',unit:'Tiger-Animal',title:'Tiger profile',detail:'Back and legs',yaw:-90,tilt:0,fitFull:true},
 animal:{node:'Tiger_Head',unit:'Tiger-Animal',title:'Tiger face',detail:'Muzzle and jaw',yaw:-31,tilt:9,up:-.135,fwd:.88,span:3.26},
 warrior:{node:'WarriorMask',unit:'Tiger-Warrior',title:'Warrior face',detail:'Mask and crown',yaw:-21,tilt:5,up:0,fwd:.33,span:1.85},
 stance:{route:'warrior-stance',unit:'Warrior',title:'Wide stance',detail:'Both fists forward',yaw:0,tilt:0,preset:'Stance'},
 strike:{route:'warrior-strike',unit:'Warrior',title:'Side strike',detail:'Open palm',yaw:22,tilt:1,preset:'Strike'}
}
const groupOf=u=>u.startsWith('Tiger')||u==='MegaTiger'?'Tiger':'Thunder'
let previewPending=false,closeup='',poseView='',posing=false,editor=null,parts=[],resume=null
let partCenter=new T.Vector3()
const poseUnits=new Set(['Warrior','Thunder','Tiger','Tiger-Warrior','MegaTiger'])
// Parent integration uses the frame name for the first selection so unpacking
// and parsing a large asset cannot miss an early navigation event.
const embedded=window.parent!==window
const inspectRoutes=new Map(Object.entries(faces).filter(([,v])=>v.route).map(([key,v])=>[v.route,key]))
inspectRoutes.set('warrior-hinge','hinge')
let legacyNeck=window.name==='warrior-hinge',raisedCenter
const animalRoutes=new Map([['firebird','Firebird'],['unicorn','Unicorn'],['griffin','Griffin'],['lion','Lion'],['thunder-helmet','Helmet'],['warrior','Warrior']])
const routeFor=new Map([...animalRoutes].map(([key,value])=>[value,key]))
const toUnit=value=>animalRoutes.get(value)||faces[inspectRoutes.get(value)]?.unit||(value==='tiger'?'Tiger':value==='thunder'?'Thunder':value==='dragon'?morph:value==='dragon-flight'?'Dragon':value==='mega-tiger'?'MegaTiger':'')
let stageVisible=true
const automaticFlight=()=>stageVisible&&!matchMedia('(prefers-reduced-motion: reduce)').matches
let initial=toUnit(window.name),initialView=inspectRoutes.get(window.name),notified='',ready=false,selecting='',selectingView=null
if(embedded){
 document.documentElement.classList.add('embedded')
 const tools=$('embedTools')
 tools.append($('fullscreen'))
 window.addEventListener('message',e=>{
  if(e.source!==window.parent)return
  stageVisible=e.data?.visible!==false
  if(!stageVisible){pause();setSpin(false);return}
  const target=toUnit(e.data?.zord),view=inspectRoutes.get(e.data?.zord)??null
  if(!target)return
  legacyNeck=e.data?.zord==='warrior-hinge'
  if(!ready){initial=target;initialView=view;return}
  if(loading&&selecting===target&&selectingView===view)return
  if(view){
   select(target,skin,false,view).catch(err)
   return
  }
  if(!loading&&unit===target&&!posing){
   pause();setSpin(false);closeup=''
   if(target===morph){setTime(preview);previewPending=true;direction=1;playUI()}
   if(target==='Dragon'){playing=automaticFlight();playUI()}
   if(target===morph||target==='MegaTiger')notifyFamily(true)
   resize();home();return
  }
  select(target).catch(err)
 })
}
const params=new URLSearchParams(location.hash.slice(1))
const query=params.get('unit')||location.hash.slice(1)
let unit=initial||toUnit(query)||query||'Tiger'
if(!Object.hasOwn(keys,unit)||!index[assetName(unit)+'-Enamel'])unit='Tiger'
let family=groupOf(unit)
let skin=params.get('skin')||'Enamel'
if(!index[assetName(unit)+'-'+skin])skin='Enamel'
const el=$('scene'),V=T.Vector3,B=T.Box3
function err(e){console.error(e);$('message').hidden=false;$('message').textContent=e.message||String(e)}
window.addEventListener('unhandledrejection',e=>err(e.reason))
window.addEventListener('error',e=>{if(e.error)err(e.error)})
async function unpack(){
 const raw=atob($('data').textContent), bytes=new Uint8Array(raw.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
 $('data').remove();$('map').remove();$('thumbs').remove()
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
 data=new Uint8Array(await new Response(stream).arrayBuffer())
}
const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
el.append(renderer.domElement)
const camera=new T.PerspectiveCamera(22,1,.005,400),scene=new T.Scene()
camera.position.set(6,8,24)
const controls=new OrbitControls(camera,renderer.domElement)
controls.minDistance=.3;controls.maxDistance=160;controls.rotateSpeed=.66;controls.zoomSpeed=.95
controls.enableDamping=true;controls.dampingFactor=.18;controls.maxPolarAngle=Math.PI*.975
controls.addEventListener('change',()=>{dirty=true})
controls.addEventListener('start',()=>{angle='';setSpin(false);markAngles()})
renderer.toneMappingExposure=1.02
renderer.shadowMap.enabled=true
renderer.shadowMap.type=T.PCFSoftShadowMap
renderer.shadowMap.autoUpdate=false
const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
const studioProbe=pmrem.fromScene(room,.018).texture
scene.environment=studioProbe
pmrem.dispose();room.dispose()
function light(x,y,z,c,intensity){const l=new T.DirectionalLight(c,intensity);l.position.set(x,y,z);scene.add(l);return l}
const key=light(-8,23,10,0xfff5e6,1.9)
key.castShadow=true
key.shadow.mapSize.setScalar(1536)
Object.assign(key.shadow.camera,{left:-14,right:14,top:14,bottom:-14,near:.2,far:55})
key.shadow.camera.updateProjectionMatrix()
key.shadow.normalBias=.012;key.shadow.bias=-.00035
const fill=light(6,4,10,0xe3f0ff,.64),rim=light(3,10,-7,0xe3edff,2.9)
const skyFill=new T.HemisphereLight(0xe2eeff,0x534c45,.54)
scene.add(skyFill)
// Use the film's sky for Thunder armor without changing the Tiger setup
// or the separate city backdrop. Reuse the two probes across skin changes.
function lightFamily(thunder){
 renderer.toneMapping=thunder?T.ACESFilmicToneMapping:T.NeutralToneMapping
 scene.environment=thunder?overcastHDR():studioProbe
 scene.environmentIntensity=thunder?.78:.85
 scene.environmentRotation.y=thunder?-.16:.6
 skyFill.visible=thunder
 if(thunder){
  key.position.set(-11,16,9);key.color.set(0xfff6ea);key.intensity=1.74
  fill.position.set(-9,4,-8);fill.color.set(0xe3eeff);fill.intensity=.4
  rim.position.set(8,13,-9);rim.color.set(0xbcd9fa);rim.intensity=2.15
 }else{
  key.position.set(-8,23,10);key.color.set(0xfff5e6);key.intensity=1.9
  fill.position.set(6,4,10);fill.color.set(0xe3f0ff);fill.intensity=.64
  rim.position.set(3,10,-7);rim.color.set(0xe3edff);rim.intensity=2.9
 }
 renderer.shadowMap.needsUpdate=true
}
const floor=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({opacity:.128,color:0x283345,depthWrite:false}))
floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
const updateContact=contact(scene,renderer,floor,512)
const presentScene=backdrop(renderer,camera,scene,controls,floor,()=>{dirty=true})
let tigerFeet
let contactDirty=true
const extent=new B(),tmp=new B()
function seek(t){
 const serpent=(unit==='Dragon'||unit===morph||unit==='Thunder')&&model.getObjectByName('Dragon')
 // Three only rewrites changed tracks. Restore our local offsets before
 // every sample so a camera preflight, paused seek or reverse is identical.
 if(unit==='Thunder')restoreThunderStance(model)
 tigerFeet?.restore()
 if(serpent)restoreDragon(serpent)
 // A clamped one-shot pauses on its last frame. Re-enable it before
 // seeking so the exact Warrior endpoint can be inspected and reversed.
 if(unit==='Neck'&&clipAction){clipAction.paused=false;mixer.setTime(liftStart+T.MathUtils.clamp(t,0,liftDuration))}
 else if(unit===morph&&clipAction){clipAction.paused=false;mixer.setTime(T.MathUtils.clamp(t,0,duration))}
 else if(mixer)mixer.setTime(Math.min(duration-.00001,Math.max(0,t)))
 tigerFeet?.update(unit==='Tiger-Warrior'?8:t)
 if(serpent){
  const start=unit==='Thunder'?.73:0
  const flight=unit==='Dragon'
  poseDragon(serpent,flight?t*2*Math.PI/3:0,flight?1:1-T.MathUtils.smoothstep(t,start,start+.68))
 }
 if(unit==='Thunder'&&!posing)poseThunderStance(model,(t-11.47)/.53)
 measure()
}
function inFrame(mesh){
 if(posing)for(let o=mesh;o;o=o.parent)if(!o.visible)return false
 return true
}
function measure(){
 updateCompanions(model)
 model.updateMatrixWorld(true)
 extent.makeEmpty()
 for(const o of objects)if(inFrame(o))extent.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
}
const directionOf=(az,el)=>new V().setFromSphericalCoords(1,T.MathUtils.degToRad(90-el),T.MathUtils.degToRad(az))
const focus=new V()
function heroDirection(t){
 if(unit===morph){
  const u=T.MathUtils.smoothstep(t,.85,5.3)
  const rise=T.MathUtils.smoothstep(t,.32,1.6),settle=T.MathUtils.smoothstep(t,1.9,3.6)
  return directionOf(-19+39*u,6.5+39*rise-31*settle-5*T.MathUtils.smoothstep(t,3.6,5.8))
 }
 const u=T.MathUtils.smoothstep(t,1.4,6.5)
 return directionOf(-51+27*u,12-5*u)
}
const tracksPose=()=>(unit==='Tiger'||unit===morph)&&angle==='hero'&&!closeup
let dist=10,frames=null,spaces=[0,0],flightGround=-5
function partBounds(){
 const bounds=new B()
 for(const o of parts)if(inFrame(o))bounds.union(tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
 return bounds
}
function fitFrame(dir,sweep){
 const box=parts.length?partBounds():extent
 const center=sweep?.origin?.clone()||box.getCenter(new V()),size=box.getSize(new V())
 const up=new V(0,1,0),right=new V().crossVectors(up,dir).normalize()
 up.crossVectors(dir,right)
 const sy=1/Math.tan(T.MathUtils.degToRad(camera.fov/2)),sx=sy/camera.aspect
 const viewH=el.clientHeight||1
 const px=1.085*sx,py=1.07*sy*viewH/Math.max(1,viewH-spaces[0]-spaces[1])
 let need=0,left=-Infinity,rightEdge=-Infinity,top=-Infinity,bottom=-Infinity
 if(sweep?.origin)({left,rightEdge,top,bottom}=sweep)
 // Project all moving mesh bounds onto the current view and fit all corners.
 const pt=new V()
 for(const obj of parts.length?parts:objects){
  if(!inFrame(obj))continue
  const {min,max}=obj.geometry.boundingBox
  for(let i=0;i<8;i++){
   pt.set((i&1)?max.x:min.x,(i&2)?max.y:min.y,(i&4)?max.z:min.z).applyMatrix4(obj.matrixWorld).sub(center)
   const z=pt.dot(dir),x=pt.dot(right)*px,y=pt.dot(up)*py
   left=Math.max(left,z-x);rightEdge=Math.max(rightEdge,z+x)
   top=Math.max(top,z+y);bottom=Math.max(bottom,z-y)
   need=Math.max(need,z+Math.abs(y),z+Math.abs(x))
  }
 }
 if(sweep)Object.assign(sweep,{origin:center.clone(),left,rightEdge,top,bottom})
 if(sweep||family==='Tiger'||unit===morph||posing){
  // Center the projected silhouette as the long tail swings out of the body.
  center.addScaledVector(right,(rightEdge-left)/2/px).addScaledVector(up,(top-bottom)/2/py)
  need=Math.max((top+bottom)/2,(rightEdge+left)/2)
 }
 center.addScaledVector(up,(spaces[0]-spaces[1])*.5*need/sy/viewH)
 return {center,need,size}
}
function animateCamera(dir){
 if(!duration||posing||unit==='Neck')return null
 const n=Math.round(duration*sampleHz())
 if(unit==='Dragon'){
  // Fit the complete undulation once. Both lens and street stay fixed at
  // the loop seam, including while paused, reversing or adjusting the speed.
  const sweep={}
  let flight,low=Infinity
  for(let i=0;i<30;i++){
   seek(duration*i/30)
   low=Math.min(low,extent.min.y)
   flight=fitFrame(dir,sweep)
  }
  flightGround=low-2.2
  seek(time)
  return Array(n+1).fill(flight)
 }
 const a=Array.from({length:n+1},(_,i)=>{seek(i/sampleHz());return fitFrame(tracksPose()?heroDirection(i/sampleHz()):dir)})
 seek(time)
 // Keep a short look-ahead on framing to avoid popping when bounds trade places.
 return a.map((f,i)=>{
  const section=a.slice(Math.max(0,i-2),i+3)
  const center=new V()
  for(const frame of section)center.add(frame.center)
  center.divideScalar(section.length)
  let need=0
  for(const frame of section)need+=Math.max(frame.need,f.need*.98)
  return {center,need:Math.max(f.need,need/section.length)}
 })
}
const sampleHz=()=>unit===morph?10:5
function frame(){
 const v=time*sampleHz(),i=Math.floor(v),a=frames[i]||frames.at(-1),b=frames[i+1]||a
 return {center:a.center.clone().lerp(b.center,v-i),need:T.MathUtils.lerp(a.need,b.need,v-i)}
}
function floorAt(){
 const size=extent.getSize(new V()),center=extent.getCenter(new V())
 const y=unit==='Dragon'?flightGround:unit==='Firebird'&&skin!=='Classic'&&!model.getObjectByName('Firebird').userData.perched?extent.min.y-2.1:duration&&!posing?Math.min(0,extent.min.y):extent.min.y
 floor.position.y=y-.012
 contactDirty=true
 renderer.shadowMap.needsUpdate=true
}
function faceFrame(dir){
 const spec=faces[closeup]
 if(spec.fitFull)return fitFrame(dir)
 const pivot=model.getObjectByName(spec.node)
 const target=unit==='Neck'?raisedCenter.clone():pivot.getWorldPosition(new V())
 const up=new V(0,1,0)
 const right=new V().crossVectors(up,dir).normalize()
 up.crossVectors(dir,right)
 const sy=1/Math.tan(T.MathUtils.degToRad(camera.fov/2))
 const top=Math.max(spaces[0],innerHeight<491?40:72)
 const bot=spaces[1]
 const free=Math.max(48,el.clientHeight-top-bot)
 if(spec.fitHead){
  // The rear tips of the helm and the moving horns protrude toward the
  // camera. Fit the actual head vertices to the unobstructed viewport.
  const pt=new V(),h=el.clientHeight||1
  const slopeX=camera.aspect/sy*.9
  const slopeY=.9*free/h/sy
  const topY=slopeY-(top-bot)/h/sy,botY=slopeY+(top-bot)/h/sy
  let left=-Infinity,rgt=-Infinity,hi=-Infinity,lo=-Infinity
  const depth=new B()
  pivot.traverse(o=>{
   if(!o.isMesh)return
   const attr=o.geometry.attributes.position
   for(let i=0;i<attr.count;i++){
    pt.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld).sub(target)
    const x=pt.dot(right),y=pt.dot(up),z=pt.dot(dir)
    left=Math.max(left,-x+z*slopeX);rgt=Math.max(rgt,x+z*slopeX)
    hi=Math.max(hi,y+z*topY);lo=Math.max(lo,-y+z*botY)
    depth.expandByPoint(pt)
   }
  })
  const need=Math.max((hi+lo)/(topY+botY),(left+rgt)/(2*slopeX))
  const dz=depth.getCenter(pt).dot(dir)
  target.addScaledVector(right,(rgt-left)/2).addScaledVector(up,(hi-lo+need*(botY-topY))/2).addScaledVector(dir,dz)
  return {center:target,need:need-dz}
 }
 target.x+=spec.dx||0
 target.y+=spec.up
 target.z+=spec.fwd
 const need=.35+.5*spec.span*sy*Math.max(1/camera.aspect,el.clientHeight/free)
 target.addScaledVector(up,(top-bot)*.5*need/sy/el.clientHeight)
 return {center:target,need}
}
function clearFace(){
 if(!closeup)return
 if(unit==='Neck')return select(morph,skin,false,liftStart+time)
 closeup='';markAngles();home()
}
async function inspectFace(name){
 if(loading||!faces[name])return
 if(faces[name].preset||faces[name].fitFull||name==='hinge')return select(faces[name].unit,skin,false,name)
 if(posing)return
 pause();setSpin(false)
 const face=faces[name]
 if(unit==='Tiger'&&groupOf(face.unit)==='Tiger')setTime(name==='animal'?0:duration)
 else if(unit!==face.unit)return select(face.unit,skin,false,name)
 if(family!==groupOf(face.unit)||loading||(!model.getObjectByName(face.node)))return
 closeup=name;home();playUI()
}
// Reference 161750 is posed. Apply the shoulder sweep only in this
// static inspection view. This preserves the original animation.
const restShoulders=new WeakMap()
function profileArms(){
 if(unit!=='Warrior'||posing)return
 model.traverse(o=>{
  if(!o.name.startsWith('Dragon_•_shoulder')||o.name.includes('_slide'))return
  if(!restShoulders.has(o))restShoulders.set(o,o.quaternion.clone())
  o.quaternion.copy(restShoulders.get(o))
  if(closeup==='profile')o.rotateX(T.MathUtils.degToRad(47))
 })
 measure()
}
function home(a=unit==='Dragon'&&!closeup?'side':'hero'){
 if(!model)return
 profileArms()
 if(embedded&&(unit==='Warrior'||unit==='Dragon'||unit==='Tiger-Animal'||unit==='Neck')&&!loading)notifyFamily()
 angle=a
 const pose=faces[closeup]
 const profile=parts.length?[Math.abs(partCenter.x)>.9?Math.sign(partCenter.x)*52:18,8]:poseView?[faces[poseView].yaw,faces[poseView].tilt]:keys[unit].slice(3)
 const [az,elv]=a==='hero'?(pose?[pose.yaw+(unit==='Dragon'?90:0),pose.tilt]:profile):[a==='rear'?180:a==='side'?(closeup==='profile'?-90:90):0,0]
 const dir=tracksPose()?heroDirection(time):directionOf(az,elv)
 frames=pose?null:animateCamera(dir)
 const {center,need}=pose?faceFrame(dir):(frames?frame():fitFrame(dir))
 focus.copy(center);dist=need
 controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,dist)
 camera.lookAt(center);controls.update();floorAt();dirty=true;markAngles()
}
function revealSelection(){
 if(posing)return
 const selected=$('inventory').querySelector((closeup?'[data-inspect]':'[data-unit]')+'[aria-pressed=true]')
 if(selected)selected.scrollIntoView({block:'nearest',inline:innerWidth<=830?'center':'nearest',behavior:'instant'})
}
function resize(){
 const w=el.clientWidth||1,h=el.clientHeight||1
 renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
 renderer.setSize(w,h,false)
 camera.aspect=w/h;camera.updateProjectionMatrix()
 layoutReview(w,h)
 revealSelection()
 if(angle)home(angle)
 else if(model){frames=animateCamera(camera.position.clone().sub(controls.target).normalize());floorAt()}
 dirty=true
}
function layoutReview(w=el.clientWidth||1,h=el.clientHeight||1){
 $('morphReview').hidden=unit!==morph
 document.body.classList.toggle('review',unit===morph)
 document.body.classList.toggle('stackReview',unit===morph&&w<650)
 spaces=[w<581&&innerHeight>490?92:(w<900&&innerHeight>490?72:20),innerHeight>490?62:39]
 if(embedded)spaces[0]=innerHeight<=490?39:(innerWidth<=580?91:62)
 if(posing){
  document.body.classList.toggle('smallPose',w<570)
  document.body.classList.toggle('shortPose',h<326)
  spaces[0]=h<326||innerHeight<=490?45:w<570?88:61
  spaces[1]=innerHeight<=490?43:62
 }
 if(unit===morph)spaces[1]=$('views').offsetHeight+(innerHeight<=490?11:22)
 if(h<spaces[0]+spaces[1]+40)spaces=[0,0]
}
function setTime(t){
 if(!model||!mixer||posing)return
 if(unit==='Neck'){
  time=T.MathUtils.clamp(t,0,duration)
  seek(time);floorAt();tickUI();dirty=true
  if(!time||time===duration)direction=time?-1:1
  return
 }
 clearFace()
 previewPending=false
 time=T.MathUtils.clamp(t,0,duration)
 seek(time)
 const {center,need}=frame()
 const offset=camera.position.clone().sub(controls.target)
 if(tracksPose())offset.copy(heroDirection(time).multiplyScalar(offset.length()))
 controls.target.add(center.clone().sub(focus))
 camera.position.copy(controls.target).addScaledVector(offset,need/dist)
 focus.copy(center);dist=need;floorAt();tickUI();dirty=true
}
function dispose(old){
 const objs=new Set()
 old.traverse(o=>{if(o.isMesh){objs.add(o.material);objs.add(o.geometry);for(const v of Object.values(o.material))if(v?.isTexture)objs.add(v)}})
 for(const obj of objs){obj.dispose()}
}
function refresh(reframe=false){
 if(!posing||!model)return
 measure()
 floorAt()
 if(parts.length){
  const center=partBounds().getCenter(new V()),delta=center.clone().sub(partCenter)
  controls.target.add(delta);camera.position.add(delta);partCenter.copy(center)
 }
 if(reframe)home(angle||'hero')
 dirty=true
}
function focusParts(nodes=[]){
 if(!posing||!model)return
 const visible=new Set()
 for(const node of nodes)node?.traverse(o=>{if(o.isMesh)visible.add(o)})
 parts=[...visible]
 // Fingers can sit directly behind the Firebird shield or the gold tail.
 // Isolate the hand for inspection.
 const hand=parts.length&&nodes.every(node=>node.isMesh)
 for(const mesh of objects)mesh.layers.set(hand&&!visible.has(mesh)?1:0)
 measure();setSpin(false)
 if(parts.length)partBounds().getCenter(partCenter)
 home()
}
function attachEditor(startPose){
 function onPreset(key){
  poseView=key==='Stance'?'stance':key==='Strike'?'strike':''
  angle='hero'
  if(embedded)notifyFamily()
 }
 editor=createStudioPose({panel:$('posePanel'),model,unit,skin,refresh,focus:focusParts,startPose,onPreset})
 measure();floorAt()
}
function releaseEditor(){
 parts=[]
 for(const mesh of objects)mesh.layers.set(0)
 editor?.dispose()
 editor=null
 $('posePanel').replaceChildren()
}
function showPose(active){
 if(!active)poseView=''
 posing=active;document.body.classList.toggle('posing',active)
 $('poseMode').setAttribute('aria-pressed',String(active))
 $('poseText').textContent=active?'Done':'Pose'
 $('poseMode').title=active?'Back to viewer':'Pose this model'
 $('poseTools').hidden=!active
 if(!active)document.body.classList.remove('smallPose','shortPose')
}
async function editPose(){
 if(loading||posing||!poseUnits.has(unit))return
 pause();setSpin(false);closeup=''
 const previous={unit,time}
 if(unit==='Tiger'){
  await select('Tiger-Warrior')
  if(loading||unit!=='Tiger-Warrior')return
 }else if(mixer)setTime(duration)
 if(unit==='Thunder')restoreThunderStance(model)
 profileArms()
 resume=previous
 showPose(true)
 attachEditor();angle='hero';resize()
}
async function exitPose(){
 if(loading||!posing)return
 const back=resume
 resume=null
 releaseEditor();showPose(false)
 if(back?.unit==='Tiger')return select('Tiger',skin,false,back.time)
 time=back?.time??time
 seek(time);angle='hero';resize();sync()
}
async function select(name,variant=skin,keep=false,startAt=null){
 const token=++requested
 const resumeFlight=keep&&playing
 selecting=name;selectingView=startAt;loading=true;pause();setSpin(false)
 $('message').textContent='Loading '+keys[name][1];$('message').hidden=false
 const id=assetName(name)+'-'+variant
 const gltf=await renderAsset(data,ranges,index[id])
 if(token!==requested){dispose(gltf.scene);return}
 if(posing){
  releaseEditor()
  if(!keep){resume=null;showPose(false)}
 }
 if(model){scene.remove(model);mixer?.stopAllAction();dispose(model)}
 model=gltf.scene;scene.add(model);unit=name;skin=variant;active=id
 // Align only the standalone flight scene to the length of the avenue.
 // The local articulated rig and the original transformation axes stay intact.
 if(unit==='Dragon')model.rotation.y=Math.PI/2
 controls.maxDistance=unit==='Dragon'||unit===morph?350:160
 augmentCompanions(model,unit,skin)
 tigerFeet=unit==='Tiger'||unit==='Tiger-Warrior'?installTigerFeet(model.getObjectByName('Tiger')||model):null
 const oldfamily=family
 family=groupOf(unit)
 lightFamily(family==='Thunder'||unit==='MegaTiger')
 if(oldfamily!==family||!$('inventory').children.length)inventory()
 count=0;objects=[]
 model.traverse(o=>{
  if(!o.isMesh)return
  o.geometry.computeBoundingBox()
  finishArmor(o.material,renderer)
  objects.push(o);count+=(o.geometry.index||o.geometry.attributes.position).count/3
  o.castShadow=o.receiveShadow=true
 })
 const clip=gltf.animations[0];mixer=clip||unit==='Dragon'?new T.AnimationMixer(model):null
 duration=unit==='Dragon'?3:clip?.duration||0
 clipAction=clip?mixer.clipAction(clip):null
 if(clipAction){clipAction.setLoop(T.LoopOnce,1);clipAction.clampWhenFinished=true;clipAction.play()}
 if(unit==='Neck'){
  duration=liftDuration
  seek(duration)
  raisedCenter=model.getObjectByName(faces.hinge.node).getWorldPosition(new V())
 }
 if(!keep){
  previewPending=unit===morph&&startAt===null
  closeup=faces[startAt]?.unit===unit?startAt:''
  time=unit==='Neck'?duration:closeup?0:startAt??(unit==='Tiger'||unit==='Dragon'?0:unit===morph?preview:duration)
  direction=unit==='Neck'?-1:1
  if(faces[closeup]?.preset){
   poseView=closeup;closeup='';resume={unit,time:0};showPose(true)
  }
 }
 layoutReview()
 seek(time)
 if(posing){attachEditor(keep?null:faces[poseView]?.preset);home()}
 else if(keep){
  profileArms()
  frames=animateCamera(camera.position.clone().sub(controls.target).normalize())
  if(frames){const p=frame();dist=p.need;focus.copy(p.center)}
  floorAt()
 } else home()
 if(unit==='Dragon'&&!closeup&&stageVisible)playing=keep?resumeFlight:automaticFlight()
 sync();loading=false;dirty=true
 $('message').hidden=true
 notifyFamily((unit===morph||unit==='MegaTiger')&&!keep)
}
function notifyFamily(force=false){
 const activeZord=family.toLowerCase()
 const route=unit==='Neck'&&legacyNeck?'warrior-hinge':faces[closeup||poseView]?.route||routeFor.get(unit)||(unit===morph?'dragon':unit==='Dragon'?'dragon-flight':unit==='MegaTiger'?'mega-tiger':activeZord)
 if(embedded&&(force||notified!==route)){
  notified=route
  window.parent.postMessage({activeZord,route},'*')
 }
}
function inventory(){
 const inv=$('inventory');inv.replaceChildren()
 for(const k in keys){
  if(groupOf(k)!==family||!index[k+'-Enamel'])continue
  const b=document.createElement('button');b.dataset.unit=k;b.title=keys[k][0]
  if(k===morph)b.setAttribute('aria-label','Red Dragon to Warrior transformation')
  const image=thumbs[k]||(k===morph&&thumbs.Dragon)
  b.innerHTML=(image?'<img src="'+image+'" alt="">':'')+'<span>'+keys[k][1]+'<small>'+keys[k][2]+'</small></span>'
  b.onclick=()=>{if(unit!==k||loading||posing)select(k);else{closeup='';home()}}
  inv.append(b)
 }
 {
  const heading=document.createElement('h2');heading.className='small';heading.textContent='Inspect';inv.append(heading)
  for(const [id,spec] of Object.entries(faces)){
   if(groupOf(spec.unit)!==family)continue
   const b=document.createElement('button')
   b.dataset.inspect=id;b.title=spec.title
   b.innerHTML=(thumbs[id]?'<img src="'+thumbs[id]+'" alt="">':'')+'<span>'+spec.title+'<small>'+spec.detail+'</small></span>'
   b.onclick=()=>closeup===id?clearFace():inspectFace(id)
   inv.append(b)
  }
 }
}
function press(sel,value){for(const b of all('[data-'+sel+']'))b.setAttribute('aria-pressed',String(b.dataset[sel]===value))}
function markAngles(){
 press('angle',angle);press('inspect',closeup)
 $('back').hidden=!closeup
 document.body.classList.toggle('detail',!!closeup)
 document.body.classList.toggle('partFocus',parts.length>0)
 $('title').textContent=faces[closeup]?.title||keys[unit][0]
}
function sync(){
 press('family',family);press('unit',assetName(unit));press('skin',skin)
 markAngles()
 revealSelection()
 $('count').textContent=count.toLocaleString('en-US')+' triangles'
 $('poseMode').hidden=!poseUnits.has(unit)
 $('perch').hidden=unit!=='Firebird'||skin==='Classic'
 $('perch').setAttribute('aria-pressed','false')
 $('perch').textContent='Perch'
 $('static').querySelector('span').textContent=unit==='MegaTiger'?'Combined model':'Individual model'
 $('return').textContent=unit==='MegaTiger'?'White Tiger transformation':(unit==='Dragon'||unit==='Warrior')?'View Dragon transformation':'View transformation'
 $('static').hidden=!!duration;$('player').hidden=!duration
 $('scrub').max=Math.round(duration*1000)
 $('marks').replaceChildren()
 for(const [at,label,detail] of (scenes[unit]||[])){
  const b=document.createElement('button');b.textContent=label
  b.title=(detail||label)+' · '+at.toFixed(2)+' s'
  b.style.left=(at*100/duration)+'%'
  b.onclick=()=>{pause();setTime(at);playUI()}
  $('marks').append(b)
 }
 tickUI();playUI()
}
function tickUI(){
 if(!duration)return
 $('scrub').value=Math.round(1000*time)
 $('scrub').style.setProperty('--pos',100*time/duration+'%')
 $('time').innerHTML='<b>'+time.toFixed(2)+'</b> / '+duration.toFixed(2)+'s'
 const m=scenes[unit].findLastIndex(e=>e[0]<=time+.001)
 for(const [i,b] of [...$('marks').children].entries())b.classList.toggle('active',m===i)
 if(unit===morph){
  const current=Math.round(time*fps),last=Math.round(duration*fps)
  const stage=scenes[morph][m][2]
  if($('morphLabel').textContent!==stage)$('morphLabel').textContent=stage
  $('morphStage').selectedIndex=0
  $('morphFrame').textContent='F '+(1+current)+' / '+(1+last)
  $('stepBack').disabled=current===0
  $('stepNext').disabled=current===last
 }
}
function playUI(){
 const title=playing?'Pause':unit==='Dragon'?(direction<0?'Reverse':'Fly'):unit==='Neck'?(direction<0?'Lower':'Raise'):unit===morph?(direction<0?'Reverse':time===duration?'Replay':'Play morph'):(direction>0?(time===duration||!time?'Transform':'Resume'):'Reverse')
 $('play').setAttribute('aria-label',title)
 $('play').innerHTML='<svg viewBox="0 0 24 24"><path d="'+(playing?'M4 3h6v18H4zm10 0h6v18h-6z':(direction>0?'M5 2l16 10L5 22z':'M19 2 3 12l16 10z'))+'"/></svg><span>'+title+'</span>'
 $('reverse').setAttribute('aria-pressed',String(direction<0))
}
function pause(){playing=false;contactDirty=true;dirty=true;playUI()}
function toggle(){
 if(!duration||loading||posing)return
 if(playing)return pause()
 if(unit!=='Neck')clearFace()
 if(direction>0&&(previewPending||time>=duration))setTime(0)
 if(direction<0&&time<=0)setTime(duration)
 playing=true;playUI()
}
function setSpin(v){
 spin=v;controls.autoRotate=spin;controls.autoRotateSpeed=1.6
 $('spin').setAttribute('aria-pressed',String(spin));if(spin){angle='';markAngles()}
}
for(const b of all('[data-family]'))b.onclick=()=>select(b.dataset.family)
for(const b of all('[data-skin]'))b.onclick=()=>select(unit,b.dataset.skin,true)
for(const b of all('[data-angle]'))b.onclick=()=>{setSpin(false);home(b.dataset.angle)}
$('play').onclick=toggle
$('reverse').onclick=()=>{direction*=-1;playUI();if(!playing)toggle()}
$('scrub').oninput=e=>{if(loading)return;pause();setTime(+e.target.value/1000);playUI()}
$('speed').onclick=()=>{rate=rate===1?.5:rate===.5?.25:rate===.25?2:1;$('speed').textContent=rate+'×'}
$('spin').onclick=()=>setSpin(!spin)
$('reset').onclick=$('back').onclick=()=>{setSpin(false);if(closeup)clearFace();else home()}
$('poseMode').onclick=()=>posing?exitPose():editPose()
$('poseClose').onclick=exitPose
$('perch').onclick=()=>{
 if(loading||unit!=='Firebird'||skin==='Classic')return
 const bird=model.getObjectByName('Firebird')
 const down=bird.userData.perched=!bird.userData.perched
 $('perch').setAttribute('aria-pressed',String(down))
 $('perch').textContent=down?'Soar':'Perch'
 measure()
 home(angle)
}
$('return').onclick=()=>unit==='Dragon'||unit==='Warrior'?select(morph,skin,false,unit==='Dragon'?0:6):select(family)
for(const [at,label,detail] of scenes[morph]){
 const o=document.createElement('option')
 o.textContent=detail+' · '+at.toFixed(1)+' s'
 o.value=at
 $('morphStage').append(o)
}
function review(t){
 if(unit!==morph||loading)return
 pause();setTime(t);playUI()
}
$('morphStage').onchange=e=>review(Number(e.target.value))
for(const [id,step] of [['stepBack',-1],['stepNext',1]]){
 $(id).onclick=()=>review((Math.round(time*fps)+step)/fps)
}
$('fullscreen').onclick=async()=>{
 try{if(document.fullscreenElement)await document.exitFullscreen()
 else await document.documentElement.requestFullscreen()}
 catch{$('fullscreen').hidden=true}
}
if(!document.fullscreenEnabled)$('fullscreen').hidden=true
window.addEventListener('keydown',e=>{
 if(e.target.closest('button,input,select,#posePanel')||e.metaKey||e.ctrlKey||e.altKey)return
 if(unit===morph&&['ArrowRight','ArrowLeft'].includes(e.code)){
  e.preventDefault();$(e.code==='ArrowRight'?'stepNext':'stepBack').click()
 }
 if(e.code==='Space'){e.preventDefault();toggle()}
 if(e.key==='r')$('reset').click()
 if(e.key==='f')$('fullscreen').click()
})
let last=0
function draw(now){
 const dt=last?Math.min(.18,(now-last)/1000):0;last=now
 if(playing){
  const next=time+rate*direction*dt
  if(unit==='Dragon')setTime(T.MathUtils.euclideanModulo(next,duration))
  else{setTime(next);if(time<=0||time>=duration)pause()}
 }
 controls.update(dt)
 if(dirty&&!loading){
  if(model)updateCompanions(model)
  if(contactDirty){updateContact(playing);contactDirty=false}
  presentScene();dirty=false
 }
 requestAnimationFrame(draw)
}
async function boot(){
 await unpack()
 resize()
 ready=true
 await select(initial||unit,skin,false,(initial?initialView:inspectRoutes.get(query))??null)
  new ResizeObserver(resize).observe(el)
  requestAnimationFrame(draw)
}
boot().catch(err)

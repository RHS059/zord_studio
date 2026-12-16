import * as T from 'three'
import {city} from './city.js'
import {sky} from './sky.js'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {makeFold} from './rex-fold.js'
import {makeDock} from './rex-dock.js'
import original from './trex.glb'
import a from './trex-a.glb'
import b from './trex-b.glb'

const $=id=>document.getElementById(id)
const renderer=new T.WebGLRenderer({antialias:true,alpha:true})
renderer.setPixelRatio(Math.min(devicePixelRatio,2))
renderer.toneMapping=T.ACESFilmicToneMapping
renderer.toneMappingExposure=1.12
document.body.append(renderer.domElement)
const scene=new T.Scene(),ortho=new T.OrthographicCamera(-5,5,5,-5,.05,100)
const streetCam=new T.PerspectiveCamera(34,1,.04,550)
let cam=streetCam
const skyline=sky(scene,renderer,streetCam),avenue=city(scene,renderer,streetCam)
skyline(15,0);avenue(15,0)
const town=scene.getObjectByName('Downtown avenue'),dome=scene.getObjectByName('Storm ceiling')
const asphalt=scene.getObjectByName('Avenue roadbed').material
asphalt.color.setScalar(.51);asphalt.envMapIntensity=.12
const haze=scene.fog,skyColor=scene.background
const clip=new T.Plane(new T.Vector3(0,0,-1),8.7)
renderer.localClippingEnabled=true
town.traverse(o=>{if(o.isMesh&&o.geometry.type!=='PlaneGeometry')o.material.clippingPlanes=[clip]})
scene.add(new T.HemisphereLight(0xe2eeff,0x534c45,.54))
document.body.classList.add('city')
const controls=new OrbitControls(cam,renderer.domElement)
controls.minDistance=1;controls.maxDistance=48;controls.maxPolarAngle=Math.PI*.5;controls.minZoom=.4;controls.maxZoom=14
const env=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer)
scene.environment=pmrem.fromScene(env,.04).texture
env.dispose();pmrem.dispose()
scene.environmentIntensity=.89
for(const [x,y,z,power,color] of [[5,9,7,2.3,0xffefe2],[-6,3,3,1.3,0xd3e4ff],[2,6,-6,3,0xffffff]]){
 const l=new T.DirectionalLight(color,power)
 l.position.set(x,y,z);scene.add(l)
}
const black=new T.MeshBasicMaterial({color:0})
const shadowMap=document.createElement('canvas')
shadowMap.width=shadowMap.height=256
const ctx=shadowMap.getContext('2d'),gradient=ctx.createRadialGradient(128,128,1,128,128,128)
gradient.addColorStop(0,'#13151d99');gradient.addColorStop(.44,'#23293450');gradient.addColorStop(1,'#23293400')
ctx.fillStyle=gradient;ctx.fillRect(0,0,256,256)
const shadows=new T.Group(),tex=new T.CanvasTexture(shadowMap)
scene.add(shadows)
function contact(x,z,w,h,opacity){
 const p=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex,transparent:true,opacity,depthWrite:false}))
 p.rotation.x=-Math.PI/2;p.position.set(x,-.01,z);shadows.add(p);return p
}
contact(0,-.15,6.3,5.5,.44)
const feet=[-1,1].map(x=>contact(x,.2,2.25,3.9,1))
const mastShadow=contact(0,-8.91,6.2,11,.71)
mastShadow.visible=false
const tip=contact(0,-3.94,1.6,4.7,.68)
let spanX=11,spanY=8
function draw(){
 if(cam===streetCam){
  clip.normal.subVectors(controls.target,cam.position);clip.normal.y=0
  if(clip.normal.lengthSq()<1e-6)clip.normal.set(0,0,-1)
  clip.normal.normalize()
  haze.density=Math.min(.014,.19/Math.max(1,controls.getDistance()))
  if(cam.position.y<.08){cam.position.y=.08;cam.lookAt(controls.target)}
 }
 renderer.render(scene,cam)
}
function resize(updateSurface=true){
 const w=innerWidth,h=innerHeight
 if(!w||!h)return
 const top=document.querySelector('header').getBoundingClientRect().bottom+8
 const bottom=h-document.querySelector('footer').getBoundingClientRect().top+8
 const inset=w>900&&h>590?178:64
 const unit=Math.min(Math.max(h-top-bottom,60)/spanY,(w-inset)/spanX)
 const mid=(top-bottom)/(2*unit)
 if(cam===streetCam){
  cam.aspect=w/h
  cam.fov=T.MathUtils.radToDeg(2*Math.atan(h/(2*unit*(combining?36:14))))
  cam.setViewOffset(w,h,-inset/2,(bottom-top)/2,w,h)
 }else{
  cam.left=-(w+inset)/(2*unit);cam.right=(w-inset)/(2*unit)
  cam.top=h/(2*unit)+mid;cam.bottom=mid-h/(2*unit)
 }
 cam.updateProjectionMatrix();if(updateSurface){renderer.setSize(w,h);draw()}
}
// Project every design onto the same pair of camera axes. Fit the union
// once per preset so switching never recenters or rescales the model.
function frame(side){
 profile=side
 const direction=side?new T.Vector3(1,0,0):cam===ortho?new T.Vector3(-1,0,1).normalize():combining?new T.Vector3(1.45,.32,1).normalize():new T.Vector3(.86,.045,1.1).normalize()
 const right=new T.Vector3(0,1,0).cross(direction).normalize()
 const up=direction.clone().cross(right)
 if(combining){
  // A short look-ahead keeps the moving shield in frame. Smooth the
  // windowed bounds, so playing backwards follows the same camera path.
  const axes=dock.frames.map((_,i)=>{
   const k=cam===streetCam?T.MathUtils.smoothstep(i/(dock.frames.length-1),.67,.99):0
   const view=direction.clone().lerp(new T.Vector3(.39,.105,1).normalize(),k).normalize()
   const right=new T.Vector3(0,1,0).cross(view).normalize()
   return {view,right,up:view.clone().cross(right)}
  })
  const projected=dock.frames.map((points,i)=>{
   const {right,up}=axes[i]
   const box=new T.Box2(),v=new T.Vector2()
   for(const p of points)box.expandByPoint(v.set(p.dot(right),p.dot(up)))
   return box
  })
  const frames=projected.map((box,i)=>{
   const envelope=new T.Box2()
   for(const b of projected.slice(Math.max(0,i-3),i+4))envelope.union(b)
   return envelope
  })
  const path=frames.map((_,i)=>{
   const box=new T.Box2(new T.Vector2(),new T.Vector2())
   for(let j=-2;j<=2;j++){
    const b=frames[T.MathUtils.clamp(i+j,0,frames.length-1)]
    box.min.addScaledVector(b.min,.2)
    box.max.addScaledVector(b.max,.2)
   }
   const c=box.getCenter(new T.Vector2())
   const {right,up,view}=axes[i]
   // Keep the torso centered as the shield sweeps outside the arm.
   const shift=cam===streetCam ? .88*T.MathUtils.smoothstep(i/(frames.length-1),.76,1) : 0
   c.x-=shift
   // Reserve the shifted margin for the shield on narrow screens.
   return {view,target:right.clone().multiplyScalar(c.x).addScaledVector(up,c.y),
           x:(box.max.x-box.min.x)*1.12+2*shift,y:(box.max.y-box.min.y)*1.1}
  })
  dock.camera={path}
  cam.zoom=1;track();controls.update();resize()
  return
 }
 const bounds=new T.Box2(),v=new T.Vector2()
 for(const point of points)bounds.expandByPoint(v.set(point.dot(right),point.dot(up)))
 const center=bounds.getCenter(v)
 spanX=(bounds.max.x-bounds.min.x)*1.14
 spanY=(bounds.max.y-bounds.min.y)*1.1
 controls.target.copy(right).multiplyScalar(center.x).addScaledVector(up,center.y)
 cam.position.copy(controls.target).addScaledVector(direction,cam===streetCam?17:24)
 cam.zoom=1;controls.update();resize()
}
controls.addEventListener('change',draw)
addEventListener('resize',resize)
const points=[]
function prepare(model,key){
 scene.add(model)
 model.visible=false
 model.updateMatrixWorld()
 const extents=new T.Box3().setFromObject(model,true)
 model.traverse(o=>{
  if(!o.isMesh)return
  const position=o.geometry.attributes.position
  for(let i=0;i<position.count;i++)points.push(new T.Vector3().fromBufferAttribute(position,i).applyMatrix4(o.matrixWorld))
 })
 const jaw=model.getObjectByName('Mandible')
 const tail=[]
 model.traverse(o=>{if(/^Tail[._]?[0-9]{2}$/.test(o.name))tail.push(o)})
 tail.sort((a,b)=>a.name.localeCompare(b.name))
 const rest=jaw.rotation.x
 const joint=(key,side)=>model.getObjectByName(key+side)
 const ankle=joint('Ankle','L')
 const ankleHeight=()=>ankle.getWorldPosition(new T.Vector3()).y
 const ground=ankleHeight()
 const fold=key==='trex-a'?makeFold(model):null
 function bend(key,side,radians){
  const master=joint('Master'+key,side)
  if(master)master.rotation.x=radians*.5
  joint(key,side).rotation.x=master?radians*.5:radians
 }
 function pose(){
  const opening=+$('jaw').value-30
  jaw.rotation.x=rest+opening*(key==='trex-a'?(opening<0?(rest-.015)/30:(.145-rest)/70):.0022)
  const angle=+$('elbows').value
  model.position.y=0
  const amount=fold?+$('fold').value/100:0
  $('knees').disabled=amount>0
  $('foldAmount').textContent=Math.round(amount*100)+'%'
  const knee=amount?0:T.MathUtils.degToRad(+$('knees').value)
  // Restore the rest positions of the folding links before applying any
  // manual bend. During contraction the hips stay fixed at mounting height.
  if(fold)fold(0)
  for(const side of ['L','R']){
   bend('Elbow',side,T.MathUtils.degToRad(angle))
   bend('Knee',side,knee)
   joint('Hip',side).rotation.x=-.43*knee
   joint('Ankle',side).rotation.x=-.57*knee
  }
  if(amount)fold(amount)
  else model.position.y=ground-ankleHeight()
  const k=$('tail').value/100*(key === "trex-b" ? .52 : 1)
  tail.forEach((o,i)=>o.rotation.x=k*[.09,.115,.145,.18,.24,.27,.32,.32][i])
  tail[0].rotation.x+=Math.max(0,-model.position.y/(key==='trex-a'?2.65:4))
  feet.forEach((shadow,i)=>{
   const foot=joint('Ankle',i?'L':'R').getWorldPosition(new T.Vector3())
   shadow.material.opacity=1-T.MathUtils.smoothstep(foot.y,ground,ground+.78)
   shadow.visible=shadow.material.opacity>0
   shadow.position.set(foot.x,-.01,foot.z+.2)
  })
  tip.position.z=key==='trex-a'?-3.105:extents.min.z*.73
  tip.material.opacity=(key==="trex-b"?0:.68)*Math.max(0,1-k*6)
  draw()
 }
 return {model,pose}
}
function backdrop(cityMode,side=false){
 cam=cityMode?streetCam:ortho
 controls.object=cam
 controls.maxPolarAngle=cityMode?Math.PI*.5:Math.PI
 town.visible=dome.visible=cityMode
 scene.background=cityMode?skyColor:null
 scene.fog=cityMode?haze:null
 document.body.classList.toggle('city',cityMode)
 $('scene').textContent=cityMode?'Studio':'City'
 frame(side)
}
function ink(enabled){
 if(enabled&&cam===streetCam)backdrop(false,true)
 document.body.classList.toggle('ink',enabled)
 scene.overrideMaterial=enabled?black:null;shadows.visible=!enabled
 $('ink').setAttribute('aria-pressed',String(enabled));draw()
}
// Keep a separate copy of A so scrubbing cannot alter manual poses or the
// rest transforms used by the three-way silhouette comparison.
let dock,combining=false,profile=false
let progress=0,direction=1,ticket=0,lastTime=0
const seconds=16
const phases=[[0,'Ready'],[.001,'Fold legs and tuck claws'],[.18,'Lift Mastodon'],[.32,'Deploy shoulders'],[.40,'Approach mount'],[.48,'Seat shoulders'],[.50,'Lower arms'],[.64,'Open chest'],[.72,'Fold head'],[.86,'Close chest'],[.96,'Deploy horns'],[1,'Combined']]
function buildDock(){
 const group=new T.Group()
 const rex=neutral.clone(true)
 const rig=makeDock(rex,renderer)
 group.add(rex,rig.root)
 group.visible=false
 scene.add(group)
 // Sample both machines, including the moving shield, in world space.
 // Keep only the corners of each part's swept bounds for camera fitting.
 const frames=[]
 for(let i=0;i<=32;i++){
  rig.pose(i/32)
  group.updateMatrixWorld(true)
  const corners=[]
  group.traverse(o=>{
   if(!o.isMesh)return
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   const {min,max}=o.geometry.boundingBox
   for(const x of [min.x,max.x])for(const y of [min.y,max.y])for(const z of [min.z,max.z])
    corners.push(new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld))
  })
  frames.push(corners)
 }
 return {group,rig,frames,rex}
}
// Ease into a closer view after the approach. Manual orbit or zoom takes
// precedence until a new camera preset is selected.
controls.addEventListener('start',()=>{if(combining)dock.camera=null})
function track(){
 if(!dock.camera)return
 const {path}=dock.camera
 const f=progress*(path.length-1),i=Math.min(path.length-2,Math.floor(f))
 const a=path[i],b=path[i+1]
 spanX=T.MathUtils.lerp(a.x,b.x,f-i)
 spanY=T.MathUtils.lerp(a.y,b.y,f-i)
 controls.target.lerpVectors(a.target,b.target,f-i)
 const view=a.view.clone().lerp(b.view,f-i).normalize()
 cam.position.copy(controls.target).addScaledVector(view,cam===streetCam?40:24)
 cam.lookAt(controls.target)
 resize(false)
}
function syncPlay(){
 const b=$('play')
 b.textContent=ticket?'Pause':progress===1&&direction===1?'Replay':'Play'
 b.classList.toggle('playing',!!ticket)
 b.classList.toggle('backward',direction<0)
 $('reverse').textContent=direction===1?'Reverse':'Forward'
 $('reverse').disabled=progress===0
}
function pause(){
 cancelAnimationFrame(ticket)
 ticket=0
 syncPlay()
}
function seek(t){
 progress=T.MathUtils.clamp(t,0,1)
 dock.rig.pose(progress)
 dock.group.updateMatrixWorld(true)
 for(const [i,s] of ['R','L'].entries()){
  const p=dock.rex.getObjectByName('Ankle'+s).getWorldPosition(new T.Vector3())
  feet[i].position.set(p.x,-.01,p.z+.2)
  feet[i].material.opacity=1-T.MathUtils.smoothstep(progress,.02,.22)
  feet[i].visible=feet[i].material.opacity>0
 }
 mastShadow.visible=progress<.42
 mastShadow.material.opacity=.71*(1-T.MathUtils.smoothstep(progress,.20,.42))
 tip.material.opacity=.68*(1-T.MathUtils.smoothstep(progress,0,.28))
 $('progress').value=Math.round(progress*1000)
 let phase=''
 for(const [at,title] of phases)if(progress>=at)phase=title
 if($('phase').textContent!==phase)$('phase').textContent=phase
 $('time').textContent=(progress*seconds).toFixed(1)+' / '+seconds+' s'
 $('progress').setAttribute('aria-valuetext',phase+' '+Math.round(100*progress)+'%')
 syncPlay()
 track()
 draw()
}
function tick(now){
 seek(progress+direction*Math.min(120,now-lastTime)/(seconds*1000))
 lastTime=now
 if(progress===(direction>0?1:0)){direction=1;pause()}
 else ticket=requestAnimationFrame(tick)
}
function play(){
 pause()
 if(progress===1&&direction===1)seek(0)
 if(progress===0&&direction===-1)direction=1
 lastTime=performance.now()
 ticket=requestAnimationFrame(tick)
 syncPlay()
}
function solo(){
 pause()
 if(!combining)return
 combining=false
 dock.group.visible=false
 mastShadow.visible=false
 active.model.visible=true
 $('transport').hidden=true
 $('pose').hidden=false
 $('assembly').hidden=false
 feet.forEach(o=>o.visible=true)
 active.pose()
 frame(profile)
}
function combine(){
 if(!dock)dock=buildDock()
 combining=true
 active.model.visible=false
 dock.group.visible=true
 $('assembly').hidden=$('pose').hidden=true
 $('transport').hidden=false
 direction=1
 dock.camera=null
 seek(0)
 frame(profile)
 play()
 $('play').focus({preventScroll:true})
}
$('play').onclick=()=>ticket?pause():play()
$('reverse').onclick=()=>{direction=progress===0?1:progress===1?-1:-direction;play()}
$('progress').oninput=e=>{pause();direction=1;seek(+e.target.value/1000)}
$('solo').onclick=()=>{solo();$('combine').focus({preventScroll:true})}
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})

const designs={'trex-a':a,'trex-b':b,'trex-original':original}
const buttons=[...document.querySelectorAll('[data-view]')]
let active,neutral,route=window.name
const loader=new GLTFLoader()
Promise.all(Object.entries(designs).map(async ([key,bytes])=>{
 const result=await loader.parseAsync(bytes.buffer,'')
 if(key==='trex-a')neutral=result.scene.clone(true)
 return [key,prepare(result.scene,key)]
})).then(entries=>{
 const models=Object.fromEntries(entries)
 function show(request){
  if(combining)solo()
  route=request==='trex'||models[request]?request:'trex-a'
  active=models[route]||models['trex-a']
  for(const [key,rig] of entries)rig.model.visible=active===rig
  for(const button of buttons)button.setAttribute('aria-pressed',String(active===models[button.dataset.view]))
  $('assembly').hidden=active!==models['trex-a']
  resize()
  active.pose()
  parent.postMessage({activeZord:'trex',route},'*')
 }
 for(const button of buttons)button.onclick=()=>show(button.dataset.view)
 $('combine').onclick=combine
 $('fold').oninput=()=>{if(+$('fold').value)$('knees').value=0;active.pose()}
 document.querySelectorAll('#pose input').forEach(input=>input.oninput=()=>active.pose())
 $('side').onclick=()=>backdrop(false,true)
 $('scene').onclick=()=>{ink(false);backdrop(cam!==streetCam)}
 $('ink').onclick=()=>ink(!scene.overrideMaterial)
 $('reset').onclick=()=>{solo();$('fold').value=0;$('jaw').value=30;$('elbows').value=$('knees').value=$('tail').value=0;ink(false);backdrop(true);active.pose()}
 addEventListener('message',e=>{if(e.source!==parent)return; if(e.data?.visible===false)pause();else if(e.data?.visible&&e.data.zord?.startsWith('trex')){resize();if(!combining||route!==e.data.zord)show(e.data.zord)}})
 frame(false);show(route)
}).catch(error=>{console.error(error);parent.postMessage({activeZord:'trex',route},'*');document.body.textContent='Could not load the T-Rex models. Refresh to retry.'})

import {backdrop} from '../backdrop.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {contact} from './contact.js'

const V=T.Vector3,r=T.MathUtils.degToRad
const viewpoints={hero:[32,7],front:[0,0],side:[90,0],back:[180,3],top:[.001,89.9]}
const dirOf=(yaw,tilt)=>new V().setFromSphericalCoords(1,r(90-tilt),r(yaw))
const clamp=T.MathUtils.clamp

// Compute tight perspective framing for an asymmetric viewport. This includes
// depth per vertex, so a projecting snout or long tail doesn't break side views.
function frame(dir,model,focus,padding,camera,mode){
 const right=new V().crossVectors(camera.up,dir).normalize(), up=new V().crossVectors(dir,right)
 const ky=Math.tan(r(camera.fov/2)),kx=ky*camera.aspect*padding.width
 const kt=ky*padding.top,kb=ky*padding.bottom
 const px=right.clone().addScaledVector(dir,kx),nx=right.clone().addScaledVector(dir,-kx)
 const py=up.clone().addScaledVector(dir,kt),ny=up.clone().addScaledVector(dir,-kb)
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,dMin=Infinity,dMax=-Infinity
 const p=new V()
 const track=focus?model.getObjectByName(focus):model
 if(!track)return null
 track.traverseVisible(o=>{
  if(!o.isMesh)return
  if(mode!=='Dragonzord'&&o.name.startsWith('Dino_')&&Math.abs(o.position.x)>4)return
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
   if(mode!=='Dragonzord'&&Math.abs(p.x)>8.5)continue
   xmin=Math.min(xmin,p.dot(nx))
   xmax=Math.max(xmax,p.dot(px))
   ymin=Math.min(ymin,p.dot(ny))
   ymax=Math.max(ymax,p.dot(py))
   const d=p.dot(dir)
   dMin=Math.min(dMin,d);dMax=Math.max(dMax,d)
  }
 })
 if(!Number.isFinite(xmax))return null
 const d=(dMin+dMax)/2
 const D=Math.max((xmax-xmin)/(2*kx),(ymax-ymin)/(kt+kb),dMax+.06)
 const x=(xmin+xmax)/2,y=(ymax+ymin+(kb-kt)*D)/2
 return {center:dir.clone().multiplyScalar(d).addScaledVector(up,y).addScaledVector(right,x),distance:D-d}
}

export function makeStage(el,onView){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setClearColor(0,0)
 el.append(renderer.domElement)
 const camera=new T.PerspectiveCamera(24,1,.01,190),scene=new T.Scene()
 camera.position.set(7,7,20)
 const orbit=new OrbitControls(camera,renderer.domElement)
 orbit.minDistance=.23;orbit.maxDistance=120;orbit.enableDamping=true;orbit.dampingFactor=.18
 orbit.zoomSpeed=1;orbit.rotateSpeed=.7;orbit.autoRotateSpeed=1.27
 orbit.maxPolarAngle=Math.PI*.97
 renderer.toneMapping=T.NeutralToneMapping;renderer.toneMappingExposure=1.04
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 scene.environment=pmrem.fromScene(room,.027).texture
 scene.environmentIntensity=.81;scene.environmentRotation.y=.67
 pmrem.dispose();room.dispose()
 function lamp(x,y,z,color,power){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l
 }
 const key=lamp(-9,19,11,0xfff6e9,1.82)
 key.castShadow=true;key.shadow.mapSize.setScalar(1536)
 Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:49})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.009;key.shadow.bias=-.00028
 lamp(8,5,12,0xe1eeff,.72)
 lamp(4,13,-8,0xe1eaff,2.79)
 const floor=new T.Mesh(new T.PlaneGeometry(110,110),new T.ShadowMaterial({opacity:.128,color:0x293647,depthWrite:false}))
 floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor)
 const updateContact=contact(scene,renderer,floor,512)
 let model,mode='Dragonzord',dirty=true,shadow=true,angle='hero',focus='',playing=false,track=null,path=null
 function setModel(root,which,seek,ground){
  if(model)scene.remove(model)
  model=root;mode=which;path=seek;track=null;focus='';angle='hero'
  scene.add(model)
  floor.position.y=Number.isFinite(ground)?ground-.002:0
  model.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=true;o.receiveShadow=true
  })
  model.updateMatrixWorld(true)
  setSpin(false)
  changed()
 }
 function changed(){
  dirty=true;shadow=true
 }
 function pose(){
  if(!model)return
  model.updateMatrixWorld(true)
  changed()
  if(focus)home(angle||'current')
 }
 function padding(){
  const w=el.clientWidth,h=el.clientHeight
  const narrow=w<600
  const top=narrow?53:w<840?59:38
  const bot=narrow?52:68
  const m=Math.min(1,h/355)
  return {width:narrow?.91:.9,top:Math.max(.32,1-2*top*m/h),bottom:Math.max(.32,1-2*bot*m/h)}
 }
 function apply(f,dir){
  if(!f)return
  orbit.target.copy(f.center)
  camera.position.copy(f.center).addScaledVector(dir,f.distance)
  camera.lookAt(f.center)
  orbit.update();dirty=true
 }
 function currentDirection(){return camera.position.clone().sub(orbit.target).normalize()}
 function calculate(dir){return frame(dir,model,focus,padding(),camera,mode)}
 function trackAt(t){
  if(!track)return null
  const {frames,dir}=track
  const j=Math.max(1,frames.findIndex(v=>v.time>=t))
  const a=frames[j-1],b=frames[j]
  const mix=clamp((t-a.time)/(b.time-a.time),0,1)
  return {center:a.center.clone().lerp(b.center,mix),distance:T.MathUtils.lerp(a.distance,b.distance,mix),dir}
 }
 function prepare(dir,t){
  if(!path||focus||!angle){track=null;return calculate(dir)}
  const samples=mode==='Fighting'?[0,.7,1.2,1.65,2.05,2.72,3.42,4.45,4.97,6.2,7,7.65,9,10]:
    [0,.68,1.17,1.68,2.09,2.64,3.05,3.64,4.58,5.25,5.86,6.35,7,7.81,9,10]
  const frames=samples.map(time=>{
   path(time)
   const f=calculate(dir)
   return {...f,time}
  })
  const original=frames.map(f=>({...f}))
  for(let i=1;i<frames.length-1;i++){
   const a=original[i-1],b=original[i],c=original[i+1]
   frames[i].center=b.center.clone().multiplyScalar(.6).addScaledVector(a.center,.2).addScaledVector(c.center,.2)
   frames[i].distance=Math.max(a.distance*.94,b.distance,c.distance*.94)*1.035
  }
  track={frames,dir};path(t)
  return trackAt(t)
 }
 let time=0
 function scrub(t){
  time=t;changed()
  if(focus)apply(calculate(currentDirection()),currentDirection())
  else if(track&&angle){const pos=trackAt(time);apply(pos,pos.dir)}
 }
 function setSpin(on){
  orbit.autoRotate=on
  if(on){angle='';track=null}
  onView(angle,on)
 }
 function home(view='hero',newFocus=focus,custom=null){
  const elW=el.clientWidth,elH=el.clientHeight
  if(!model||!elW||!elH)return
  if(focus!==newFocus){
   // Isolate a selected wrist with camera layers. Parent transforms stay live.
   model.traverse(o=>{if(o.isMesh)o.layers.set(newFocus.startsWith('Wrist_')?1:0)})
   if(newFocus.startsWith('Wrist_'))model.getObjectByName(newFocus).traverse(o=>o.layers.set(0))
   changed()
  }
  focus=newFocus
  angle=view==='current'?'':view
  const dir=custom||(angle?dirOf(...(focus&&angle==='hero'?(focus==='Head'&&mode==='Fighting'?[22,1]:focus.startsWith('Wrist_')?[focus.endsWith('_R')?-72:72,17]:[focus.endsWith('_R')?-34:34,8]):viewpoints[angle])):currentDirection())
  const damping=orbit.enableDamping
  orbit.enableDamping=false
  orbit.autoRotate=false;orbit.update()
  apply(prepare(dir,time),dir)
  orbit.enableDamping=damping
  onView(angle,false)
 }
 function resize(){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
  renderer.setSize(w,h,false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  if(model)home(angle||'current')
  dirty=true
 }
 orbit.addEventListener('change',()=>{dirty=true})
 orbit.addEventListener('start',()=>{angle='';track=null;setSpin(false)})
 const presentScene=backdrop(renderer,camera,scene,orbit,floor,()=>{dirty=true})
 function draw(dt=0){
  if(!el.clientWidth||!el.clientHeight)return
  orbit.update(dt)
  if(!dirty)return
  if(shadow){
   updateContact(playing)
   floor.visible=true
   renderer.shadowMap.needsUpdate=true
   shadow=false
  }
  presentScene()
  dirty=false
 }
 return {setModel,pose,resize,home,scrub,draw,setSpin,
   get angle(){return angle},get spin(){return orbit.autoRotate},get focus(){return focus},
   get camera(){return camera},
   activate(on){playing=on;changed()},
 }
}

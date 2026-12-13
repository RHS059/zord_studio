import {backdrop} from '../backdrop.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
import {contact} from './contact.js'

const V=T.Vector3,r=T.MathUtils.degToRad
const viewpoints={hero:[-23,9],front:[0,0],side:[90,0],back:[180,3],top:[.001,89.9]}
const dirOf=(yaw,tilt)=>new V().setFromSphericalCoords(1,r(90-tilt),r(yaw))
const clamp=T.MathUtils.clamp

// Compute tight perspective framing for an asymmetric viewport. This includes
// depth per vertex, so a projecting snout or long tail doesn't break side views.
function frame(dir,model,padding,camera,includeParked){
 const right=new V().crossVectors(camera.up,dir).normalize(), up=new V().crossVectors(dir,right)
 const ky=Math.tan(r(camera.fov/2)),kx=ky*camera.aspect*padding.width
 const kt=ky*padding.top,kb=ky*padding.bottom
 const px=right.clone().addScaledVector(dir,kx),nx=right.clone().addScaledVector(dir,-kx)
 const py=up.clone().addScaledVector(dir,kt),ny=up.clone().addScaledVector(dir,-kb)
 // A donor can drive out of shot without disappearing from the scene.
 // Ease its influence on the view bounds instead of hiding its meshes.
 const bounds=()=>({xmin:Infinity,xmax:-Infinity,ymin:Infinity,ymax:-Infinity,dMin:Infinity,dMax:-Infinity})
 const live=bounds(),departing=new Map()
 const p=new V()
 model.traverseVisible(o=>{
  if(!o.isMesh)return
  let range=live
  if(!includeParked)for(let q=o;q;q=q.parent){
   if(q.userData.parked)return
   const k=q.userData.offstage
   if(k>=1)return
   if(k>0){
    if(!departing.has(q))departing.set(q,bounds())
    range=departing.get(q)
   }
  }
  const a=o.geometry.attributes.position
  let {xmin,xmax,ymin,ymax,dMin,dMax}=range
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
   xmin=Math.min(xmin,p.dot(nx))
   xmax=Math.max(xmax,p.dot(px))
   ymin=Math.min(ymin,p.dot(ny))
   ymax=Math.max(ymax,p.dot(py))
   const d=p.dot(dir)
   dMin=Math.min(dMin,d);dMax=Math.max(dMax,d)
  }
  Object.assign(range,{xmin,xmax,ymin,ymax,dMin,dMax})
 })
 if(departing.size){
  const target={...live}
  for(const [object,range] of departing){
   const weight=object.userData.offstage
   for(const key of Object.keys(live)){
    const edge=T.MathUtils.lerp(range[key],target[key],weight)
    live[key]=/min$/i.test(key)?Math.min(live[key],edge):Math.max(live[key],edge)
   }
  }
 }
 const {xmin,xmax,ymin,ymax,dMin,dMax}=live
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
 const camera=new T.PerspectiveCamera(23,1,.05,280),scene=new T.Scene()
 camera.position.set(7,7,20)
 const orbit=new OrbitControls(camera,renderer.domElement)
 orbit.minDistance=.23;orbit.maxDistance=240;orbit.enableDamping=true;orbit.dampingFactor=.18
 orbit.zoomSpeed=1;orbit.rotateSpeed=.7;orbit.autoRotateSpeed=1.45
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
 let model,dirty=true,shadow=true,angle='hero',playing=false,includeParked=false,endpoint
 function setModel(root){
  if(model)scene.remove(model)
  model=root
  scene.add(model)
  floor.position.y=-.009
  model.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=true;o.receiveShadow=true
  })
  model.updateMatrixWorld(true)
  changed()
 }
 function changed(){
  dirty=true;shadow=true
 }
 function padding(){
  const w=el.clientWidth,h=el.clientHeight
  const small=w<680,low=h<350
  const m=Math.min(1,h/195)
  const top=low?(w<541?55:40):small?(w<445?66:57):80,bot=low?47:small?55:68
  return {width:small?.918:.92,top:Math.max(.32,1-2*top*m/h),bottom:Math.max(.32,1-2*bot*m/h)}
 }
 function apply(f,dir){
  if(!f)return
  orbit.target.copy(f.center)
  camera.position.copy(f.center).addScaledVector(dir,f.distance)
  camera.lookAt(f.center)
  orbit.update(0);dirty=true
 }
 function currentDirection(){return camera.position.clone().sub(orbit.target).normalize()}
 function calculate(dir){return frame(dir,model,padding(),camera,includeParked)}
 function scrub(dt=0){
  if(!model)return
  model.updateMatrixWorld(true)
  changed()
  if(!angle)return
  const dir=currentDirection(),f=calculate(dir)
  if(!f)return
  if(dt>0){
   // Ease inward, but never zoom inside a part's swept silhouette.
   const old=camera.position.distanceTo(orbit.target)
   f.distance=Math.max(f.distance,T.MathUtils.lerp(old,f.distance,1-Math.exp(-12*dt)))
  }
  apply(f,dir)
 }
 function setSpin(on){
  orbit.autoRotate=on
  if(on)angle=''
  onView(angle,on)
 }
 function home(view='hero',all=false,custom=null){
  if(!model||!el.clientWidth||!el.clientHeight)return
  angle=view==='current'?'fit':view
  if(!custom&&view==='hero'&&model.userData.heroDirection)custom=new V(...model.userData.heroDirection).normalize()
  const dir=custom||(view==='current'?currentDirection():dirOf(...viewpoints[view]))
  const damping=orbit.enableDamping
  orbit.enableDamping=false
  orbit.autoRotate=false;orbit.update()
  if(includeParked!==all)shadow=true
  includeParked=all
  model.updateMatrixWorld(true)
  apply(calculate(dir),dir)
  orbit.enableDamping=damping
  onView(angle,false)
 }
 function resize(){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
  renderer.setSize(w,h,false)
  camera.aspect=w/h;camera.updateProjectionMatrix()
  if(model)home((!angle||angle==='fit')?'current':angle,includeParked)
  dirty=true
 }
 orbit.addEventListener('change',()=>{dirty=true})
 orbit.addEventListener('start',()=>{angle='';setSpin(false)})
 const presentScene=backdrop(renderer,camera,scene,orbit,floor,()=>{dirty=true})
 function draw(dt=0){
  if(!el.clientWidth||!el.clientHeight)return
  orbit.update(dt)
  if(!dirty)return
  if(orbit.autoRotate&&model){
   const dir=currentDirection()
   apply(calculate(dir),dir)
  }
  // Keep parked donors intact for Fit all. In the main views, omit them
  // from the drawing and shadow passes as well as the framing calculation.
  const hidden=[]
  if(!includeParked&&model)model.traverseVisible(o=>{
   if(o.userData.parked){hidden.push(o);o.visible=false}
  })
  if(shadow){
   updateContact(playing)
   floor.visible=true
   renderer.shadowMap.needsUpdate=true
   shadow=false
  }
  presentScene()
  for(const o of hidden)o.visible=true
  dirty=false
 }
 return {renderer,setModel,resize,home,scrub,draw,setSpin,
   get angle(){return angle},get spin(){return orbit.autoRotate},get fit(){return includeParked},
   get camera(){return camera},
   activate(on){playing=on;changed()},
 }
}

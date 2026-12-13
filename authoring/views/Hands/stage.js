import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'
const V=T.Vector3,r=T.MathUtils.degToRad
const viewpoints={hero:[24,9],front:[0,0],side:[90,0],back:[180,3],top:[.001,89.9]}
const dirOf=(yaw,tilt)=>new V().setFromSphericalCoords(1,r(90-tilt),r(yaw))
const clamp=T.MathUtils.clamp

// Compute tight perspective framing for an asymmetric viewport. This includes
// depth per vertex, so a projecting thumb or curled finger doesn't break side views.
function frame(dir,models,padding,camera){
 const right=new V().crossVectors(camera.up,dir).normalize(), up=new V().crossVectors(dir,right)
 const ky=Math.tan(r(camera.fov/2)),kx=ky*camera.aspect*padding.width
 const kt=ky*padding.top,kb=ky*padding.bottom
 const px=right.clone().addScaledVector(dir,kx),nx=right.clone().addScaledVector(dir,-kx)
 const py=up.clone().addScaledVector(dir,kt),ny=up.clone().addScaledVector(dir,-kb)
 let xmin=Infinity,xmax=-Infinity,ymin=Infinity,ymax=-Infinity,dMin=Infinity,dMax=-Infinity
 const p=new V()
 for(const track of models)track.traverseVisible(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++){
   p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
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
 const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment()
 scene.environment=pmrem.fromScene(room,.027).texture
 scene.environmentIntensity=.81;scene.environmentRotation.y=.67
 pmrem.dispose();room.dispose()
 function lamp(x,y,z,color,power){
  const l=new T.DirectionalLight(color,power);l.position.set(x,y,z);scene.add(l);return l
 }
 lamp(-9,19,11,0xfff6e9,1.86)
 lamp(8,5,12,0xe1eeff,.71)
 lamp(4,13,-8,0xe1eaff,2.76)
 lamp(-8,-7,-11,0xf5f6ff,.79)
 let models=[],detail=null,side=1,angle='hero',dirty=true
 function setSpin(enabled){
  orbit.autoRotate=enabled
  if(enabled)angle=''
  onView(angle,enabled)
 }
 function home(name=angle,custom=null){
  if(!el.clientWidth||!el.clientHeight||!models.length)return
  angle=name==='ring'&&!detail?'back':name
  const close=angle==='ring'
  const dir=close?new V(-.30*side,-1,-.21).transformDirection(detail.matrixWorld):custom||(!angle?camera.position.clone().sub(orbit.target).normalize():dirOf(viewpoints[angle][0]*side,viewpoints[angle][1]))
  const w=el.clientWidth,h=el.clientHeight,small=w<575||h<450,compare=models.length===2
  const top=compare?(small?55:68):(small?47:34)
  const bottom=compare?(small?72:100):(small?52:72)
  const padding={width:compare?.87:.91,top:Math.max(.38,1-2*top/h),bottom:Math.max(.38,1-2*bottom/h)}
  // The ring sits on the moving wrist. Frame its actual geometry in local
  // orientation so the central opening stays in view during wrist edits.
  const result=close?frame(dir,[detail],{width:.53,top:.44,bottom:.44},camera):frame(dir,models,padding,camera)
  if(!result)return
  orbit.enableDamping=false;setSpin(false);orbit.update()
  orbit.target.copy(result.center)
  camera.position.copy(result.center).addScaledVector(dir,result.distance)
  camera.lookAt(result.center)
  orbit.update()
  orbit.enableDamping=true
  dirty=true
 }
 function resize(){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h)return
  renderer.setPixelRatio(Math.min(2,window.devicePixelRatio))
  renderer.setSize(w,h,false)
  camera.aspect=w/(models.length||1)/h;camera.updateProjectionMatrix()
  home()
 }
 function changed(){
  for(const model of models)model.updateMatrixWorld(true)
  dirty=true
 }
 function setModels(list,s,focusMesh,showBack){
  detail=focusMesh
  if(showBack||(!detail&&angle==='ring'))angle='back'
  for(const model of models)scene.remove(model)
  models=list
  side=s==='R'?-1:1
  for(const model of list)scene.add(model)
  changed()
  resize()
 }
 orbit.addEventListener('change',()=>{dirty=true})
 orbit.addEventListener('start',()=>{angle='';setSpin(false)})
 function draw(dt=0){
  const w=el.clientWidth,h=el.clientHeight
  if(!w||!h||!models.length)return
  orbit.update(dt)
  if(!dirty)return
  // One camera, lights and world origin. The comparison halves therefore
  // share scale, orbit center, projection and illumination during edits.
  renderer.setScissorTest(true)
  for(let i=0;i<models.length;i++){
   const x=Math.floor(w*i/models.length),width=Math.floor(w*(i+1)/models.length)-x
   for(const m of models)m.visible=m===models[i]
   renderer.setViewport(x,0,width,h)
   renderer.setScissor(x,0,width,h)
   renderer.render(scene,camera)
  }
  renderer.setScissorTest(false)
  for(const model of models)model.visible=true
  dirty=false
 }
 return {draw,changed,resize,home,setModels,setSpin,
  get spin(){return orbit.autoRotate},get angle(){return angle},
 }
}

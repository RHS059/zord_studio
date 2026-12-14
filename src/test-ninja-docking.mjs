// Numerical assembly review against the actual packed renders' geometry.
// No GL context: measure couplings, clearance, gaze and lens framing.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Box3,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {filmCamera} from './camera.js'

const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json'),timeline=json('src/timeline.json')
const buffers=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const reel=compileTimeline(timeline)
const hits=Object.fromEntries(reel.events.map(e=>[e.id,e.frame]))
const {body,helmet,landing,burst,seal}=hits
const limbs=[['Ape',-1,[.07,1.20,0],'red'],['Wolf',1,[.52,0,0],'blue']]
const V=(...p)=>new Vector3(...p)
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:data,plugin}=stageViews(catalog,key,buffers)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const pose=choreography(scene,timeline,animations)
 const camera=new PerspectiveCamera(22,16/9,.02,350),lens=filmCamera(camera,scene)
 const node=name=>scene.getObjectByName(name)
 const point=(name,...p)=>V(...p).applyMatrix4(node(name).matrixWorld)
 function sample(frame){
  const shot=reel.at(frame/reel.fps)
  pose(shot,shot.clock)
  scene.updateMatrixWorld(true)
  const cut=lens(shot.t,shot)
  camera.position.copy(cut.position)
  camera.lookAt(cut.target)
  camera.rotateZ(cut.roll)
  camera.fov=cut.fov
  camera.updateMatrixWorld()
  camera.updateProjectionMatrix()
  return cut
 }
 // Offset in the receiving part's own coordinates. A late diagonal
 // correction can pass a single check at frame zero but fail the lead-in.
 const local=(name,p)=>node(name).worldToLocal(p)
 let worst=0,clearance=Infinity
 for(let f=body-2;f<=reel.frameCount;f+=.5){
  sample(f)
  const post=local('Frog',point('Bear')).sub(V(0,2.15,.33))
  if(f<body)assert.ok(Math.hypot(post.x,post.z)<1e-5&&post.y>.05,key+' saddle guide '+f)
  else worst=Math.max(worst,post.length())
  for(const [name,sign,pin] of limbs){
   const age=f-hits[name.toLowerCase()+'-shoulder']
   const delta=local('Bear',point(name,...pin)).sub(V(sign*1.91,.52,0))
   if(age>=-2&&age<0){
    assert.ok(Math.hypot(delta.y,delta.z)<1e-5&&sign*delta.x>.18,key+' diagonal insertion '+f)
   }
   if(age>=0)worst=Math.max(worst,delta.length())
  }
  if(f>=helmet-4){
   const offset=local('Bear',point('Crane')).sub(V(0,1.212,0))
   if(f<helmet)assert.ok(offset.y>.1&&Math.hypot(offset.x,offset.z)<1e-5,key+' head guide '+f)
   else{
    worst=Math.max(worst,offset.length())
    // The square neck post belongs inside its socket. Everything else
    // must stay below the chin, even during the final downward nod.
    let roof=-Infinity
    node('Bear').traverseVisible(o=>{
     if(o.isMesh&&o.name!=='Square_neck_post')roof=Math.max(roof,new Box3().setFromObject(o,true).max.y)
    })
    clearance=Math.min(clearance,new Box3().setFromObject(node('Crane'),true).min.y-roof)
   }
  }
 }
 assert.ok(worst<.00001,key+' seated coupling drift '+worst)
 assert.ok(clearance>.005,key+' chin clearance '+clearance)
 for(const [name,sign,,id] of limbs){
  const hit=hits[name.toLowerCase()+'-shoulder']
  sample(hit)
  const height=point('Bear').y
  sample(hit+4)
  assert.ok(height-point('Bear').y>.12,key+' missing recoil '+name)
  const glove=node(name+'_glove')
  sample(hits[id]+10)
  const p=glove.position.clone(),q=glove.quaternion.clone().normalize()
  for(const age of [-2,-1,-.5,0,1,3,7]){
   sample(hits[id]+age)
   const d=glove.position.clone().sub(p)
   assert.ok(Math.hypot(d.x,d.z)<1e-5&&(age<0?d.y<-.09:d.length()<1e-5),key+' wrist slide '+name)
   assert.ok(glove.quaternion.clone().normalize().angleTo(q)<.00001,key+' wrist alignment '+name)
  }
 }
 // Hold on each seated shoulder through the first response, and keep
 // grips, soles, crossbar and the closing silhouette in safe frame.
 const proj=new Matrix4(),matrix=new Matrix4(),p=V()
 let peak=0
 function inFrame(f,names){
  sample(f)
  proj.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  for(const name of names)node(name).traverseVisible(o=>{
   if(!o.isMesh)return
   matrix.multiplyMatrices(proj,o.matrixWorld)
   const a=o.geometry.attributes.position
   for(let i=0;i<a.count;i++){
    p.fromBufferAttribute(a,i).applyMatrix4(matrix)
    peak=Math.max(peak,Math.abs(p.x),Math.abs(p.y))
   }
  })
  assert.ok(peak<.965,key+' cropped subject '+f+' '+camera.aspect+' peak '+peak)
 }
 for(const aspect of [16/9,1,390/844,.36]){
  camera.aspect=aspect
  for(const [name,sign,,id] of limbs){
   const cut=name.toLowerCase(),hit=hits[cut+'-shoulder']
   for(let i=0;i<(sign<0?5:3);i++){
    assert.equal(sample(hit+i).cut,cut+'-lock')
    const joint=point('Bear',sign*1.43,.49,.69).project(camera)
    assert.ok(Math.hypot(joint.x,joint.y)<.24,key+' off-axis latch '+name)
   }
   for(let f=hits[id]-11;f<hits[id]+15;f++)inFrame(f,[name+'_glove'])
  }
  const full=['Ape','Bear','Wolf','Crane','Frog']
  for(const f of [landing-1,landing,landing+1,seal,seal+4,reel.frameCount])inFrame(f,full)
  for(let f=burst;f<burst+15;f++){
   sample(f)
   for(const side of [-1,1]){
    const tip=point('Bear_•_retracting_crossbar',side*.59,.05,.28).project(camera)
    assert.ok(Math.hypot(tip.x,tip.y)<.78,key+' cropped crossbar '+f)
   }
  }
  const last=sample(burst+15-.00001),rise=sample(burst+15)
  assert.ok(last.position.distanceTo(rise.position)<.001&&last.target.distanceTo(rise.target)<.001)
  sample(reel.frameCount)
  const gaze=V(0,0,1).applyQuaternion(node('Crane').quaternion)
  const sight=camera.position.clone().sub(point('Visor_slide'))
  gaze.y=sight.y=0
  assert.ok(gaze.angleTo(sight)<.12,key+' visor turned away from lens')
 }
 console.log(key,'peak lock drift',worst.toExponential(2),'chin clearance',clearance.toFixed(4),
  'max subject NDC',peak.toFixed(3),'socket, guide, recoil, gaze and framing checks passed')
}

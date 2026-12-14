import {stageViews} from './scene.mjs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'

import {Vector3,PerspectiveCamera,Matrix4,Group} from 'three'
import {filmCamera} from './camera.js'
import {dust} from './dust.js'
import {ninjaRoad,strideDistance} from './sequence.js'
import {falconCut} from './finale.js'

// Skip only the canvas artwork of the unrelated closing sun wheel.
globalThis.Path2D=class {}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({
 canvas:{},createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})
},{get:(o,k)=>o[k]??(()=>{})})})}
const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json')
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const timeline=json('src/timeline.json'),reel=compileTimeline(timeline)
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:parsed,plugin}=stageViews(catalog,key,chunks)
 if(parsed.materials)parsed.materials=parsed.materials.map(()=>({}))
 delete parsed.images
 delete parsed.textures
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(parsed,'')
 const run=choreography(scene,timeline,animations)
 const node=n=>scene.getObjectByName(n), pos=n=>new Vector3().setFromMatrixPosition(node(n).matrixWorld)
 const camera=new PerspectiveCamera(22,1,.02,350)
 const shotCamera=filmCamera(camera,scene)
 const angles=[16/9,1,.45,.36], p=new Vector3(), vp=new Matrix4(), mvp=new Matrix4()
 const effectsRoot=new Group(), update=dust(effectsRoot,null,camera,scene)
 const gravel=effectsRoot.getObjectByName('Asphalt chips'), dustMesh=effectsRoot.getObjectByName('Suspended road dust')
 const distance=ninjaRoad(timeline)
 const runners=['Ape','Frog','Wolf','Bear','Crane']
 for(const [cut,film,first,last] of [['Ninja',reel,696,822],['Falcon',falconCut(reel),556,632]]){
  // Ninja and Falcon now use different gaits. Measure each film's own
  // first 64 source frames, including the untrimmed Falcon pre-roll.
  // Keep the same per-joint tolerance on the continuation of each run.
  const limits=new Map()
  for(let f=696;f<760;f++){
   const s=reel.at(f/24)
   if(cut==='Falcon')s.falconTime=null
   run(s,s.clock)
   scene.traverseVisible(o=>{
    if(o.isMesh)return
    const v=limits.get(o)??{max:0,q:o.quaternion.clone()}
    v.max=Math.max(v.max,o.quaternion.angleTo(v.q))
    v.q.copy(o.quaternion)
    limits.set(o,v)
   })
  }
  assert.equal(Math.round(film.chapters.find(([name])=>name==='Formation')[1]*24),first)
  const speed=cut==='Ninja'?3:5
  const start=distance(film.at(first/24)), traces=[]
  const log={minAdvance:Infinity,maxAdvance:0,peakCameraStep:0,peakAngle:0,peakJoint:'',peakScreen:0}
  for(let f=first;f<last;f++){
   const s=film.at(f/24)
   assert.equal(s.id,'team-approach')
   s.travel=distance(s)
   assert.ok(Math.abs(s.travel-start-speed*(f-first)/24)<1e-7,cut+' street '+f)
   assert.ok(Math.abs(strideDistance(s)-speed*(f-first+(first===556?50:0))/24)<1e-7)
   run(s,s.clock)
   scene.updateMatrixWorld(true)
   const anglesAt=new Map()
   const z=runners.map(n=>pos(n).z+s.travel)
   for(const n of runners)node(n).traverseVisible(o=>{
    if(!o.isMesh)anglesAt.set(o,o.quaternion.clone())
   })
   if(traces.length){
    const prev=traces.at(-1)
    for(const [i,v] of z.entries()){
     const step=v-prev.z[i]
     if(step<log.minAdvance)log.minAdvance=step
     if(step>log.maxAdvance)log.maxAdvance=step
    }
    for(const [joint,q] of anglesAt){
     const angle=q.angleTo(prev.anglesAt.get(joint))
     if(s.source>=64)assert(angle<limits.get(joint).max+.035,joint.name+' stepped at '+f+' by '+angle+' rad, native '+limits.get(joint).max)
     if(angle>log.peakAngle){
      log.peakAngle=angle
      log.peakJoint=joint.name+' at '+f
     }
    }
   }
   const cameras=[]
   for(const aspect of angles){
    camera.aspect=aspect
    const shot=shotCamera(s.t,s)
    if(traces.length)log.peakCameraStep=Math.max(log.peakCameraStep,shot.position.distanceTo(traces.at(-1).cameras[cameras.length]))
    cameras.push(shot.position)
    camera.position.copy(shot.position);camera.lookAt(shot.target);camera.rotateZ(shot.roll)
    camera.fov=shot.fov;camera.updateProjectionMatrix();camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    for(const n of runners)node(n).traverseVisible(o=>{
     if(!o.isMesh)return
     mvp.multiplyMatrices(vp,o.matrixWorld)
     const points=o.geometry.attributes.position
     for(let i=0;i<points.count;i++){
      p.fromBufferAttribute(points,i).applyMatrix4(mvp)
      log.peakScreen=Math.max(log.peakScreen,Math.abs(p.x),Math.abs(p.y))
     }
    })
   }
   if(key==='modernAsset'){
    update(s.t,strideDistance(s),scene,s)
    // Airborne haze is present throughout. Ninja's first frame is
    // exactly the first Ape plant, before it throws any gravel.
    assert(dustMesh.geometry.drawRange.count>0,cut+' haze '+f)
    if(cut==='Ninja'&&f===first)assert.equal(gravel.count,0,'pre-contact chips '+f)
    else assert(gravel.count>0,cut+' chips '+f)
   }
   traces.push({z,cameras,anglesAt})
  }
  // A seek into the run must regenerate exactly the same poses.
  for(let f=last-1;f>=first;f-=7){
   const s=film.at(f/24)
   run(s,s.clock);scene.updateMatrixWorld(true)
   const prev=traces[f-first]
   for(const [o,q] of prev.anglesAt)assert(o.quaternion.equals(q),o.name+' at '+f)
   runners.forEach((n,i)=>assert(Math.abs(pos(n).z+distance(s)-prev.z[i])<1e-7))
  }
  console.log(key,cut,log)
  const delta=(speed-5)/24
  assert(log.minAdvance>.14+delta&&log.maxAdvance<.27+delta,'actor reset')
  assert(log.peakCameraStep<.065,'camera cut')
  assert(log.peakScreen<.998,'cropped formation')
 }
}

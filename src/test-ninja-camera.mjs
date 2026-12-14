// Sample the same release rigs, motion and camera path as #watch-ninja.
// Measure image-space silhouettes instead of assuming that a new lens
// looks different or that a joint at frame center is actually on screen.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {filmCamera} from './camera.js'
import {takes} from './shots.js'
import {wolfLeap} from './ninja-steps.js'

const json=p=>JSON.parse(readFileSync(p))
const timeline=json('src/timeline.json'),reel=compileTimeline(timeline)
const catalog=json('src/scene-index.json')
const packs=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const preference={matches:false}
globalThis.matchMedia=q=>q.includes('reduced-motion')?preference:null
const anchors=[0,9,22,32,47,49,69,93,94,119,139,141,155,159,171,180,190,202,214,215,
 242,257,266,284,311,313,339,355,356,360,378,395,410,416,417,418,425,428,430,435,441,452,460,496,500,509,
 512,539,560,561,604,696,760,821,822,845,850,897,909,946,959,960,973,994,
 1040,1045,1076,1095,1121,1145,1150,1161,1184,1191,1216,1242,1271,1295,1310,1325,1345]

for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:data,plugin}=stageViews(catalog,key,packs)
 delete data.images;delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const run=choreography(scene,timeline,animations)
 const camera=new PerspectiveCamera(22,16/9,.02,350)
 const lens=filmCamera(camera,scene),classic=filmCamera(camera,scene,{...takes})
 const vp=new Matrix4(),mvp=new Matrix4(),point=new Vector3()
 function extent(cut,actor){
  camera.position.copy(cut.position);camera.lookAt(cut.target);camera.rotateZ(cut.roll)
  camera.fov=cut.fov;camera.updateMatrixWorld();camera.updateProjectionMatrix()
  vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  let peak=0
  scene.getObjectByName(actor).traverseVisible(o=>{
   if(!o.isMesh)return
   const a=o.geometry.attributes.position
   mvp.multiplyMatrices(vp,o.matrixWorld)
   for(let i=0;i<a.count;i++){
    point.fromBufferAttribute(a,i).applyMatrix4(mvp)
    peak=Math.max(peak,Math.abs(point.x),Math.abs(point.y))
   }
  })
  return peak
 }
 function pose(f){
  const s=reel.at(f/24)
  run(s,s.clock);scene.updateMatrixWorld(true)
  return s
 }
 let farthest=0
 for(const aspect of [16/9,1,390/844,.36]){
  camera.aspect=aspect
  const previous=new Map()
  for(const f of anchors){
   const s=pose(f)
   preference.matches=false
   const cut=lens(s.t,s)
   previous.set(f,cut)
   // Shared Falcon/Mastodon edits must still resolve the original takes.
   for(const edit of [{falconTime:null},{mastodon:'arms'}]){
    const a={...s,...edit}
    assert.deepEqual(lens(s.t,a),classic(s.t,a))
   }
   if(s.actor==='Falcon')assert.deepEqual(cut,classic(s.t,s))
   for(const quiet of [false,true]){
    preference.matches=quiet
    const c=lens(s.t,s)
    if(quiet&&s.actor!=='Falcon')assert.equal(c.roll,0)
    assert.ok(c.position.y>=.275&&Math.abs(c.position.x)<11.9&&c.fov>0&&c.fov<94)
    // Intentionally cropped shots are the foot insert and the two roars.
    // Formation and assembly have separate, every-frame projection tests.
    if(f>=30&&f<995&&s.actor&&s.actor!=='Falcon'&&!s.id.endsWith('-roar')){
     const edge=extent(c,s.actor)
     farthest=Math.max(farthest,edge)
     assert.ok(edge>0&&edge<1,key+' '+aspect+' f'+f+' quiet='+quiet+' clip '+edge)
    }
   }
  }
  preference.matches=false
  for(const f of anchors.toReversed()){
   const s=pose(f)
   assert.deepEqual(lens(s.t,s),previous.get(f),key+' seek drift '+f)
  }
  const at=f=>previous.get(f).position
  // Human-height shots must remain low in portrait too. No high crane
  // or synthetic camera roll through the formation or planted foot.
  for(const f of [0,22,32,49,69,119,180,395,417,428,509,696,760,821,
   946,973,1045,1076,1095,1121,1161,1271,1325,1345]){
   const c=previous.get(f)
   assert(c.position.y<=.34&&c.roll===0,'high/rolled camera at '+f)
  }
  assert(at(0).x< -3&&at(32).z>3,'missing pavement-to-stride move')
  assert(at(696).distanceTo(at(821))<3.3,'formation lens racing the actors')
  // The art in these shots shares a physical horizon; track both sides
  // of the old f417 edit at every source frame through the landing.
  // Check that the audience sees both ends of the drop simultaneously:
  // use the real landing paw, not the actor origin or a fake guide point.
  pose(wolfLeap.land)
  const contact=new Vector3(0,Infinity,0)
  scene.getObjectByName('Carpal_hinge').traverseVisible(o=>{
   if(!o.isMesh)return
   const a=o.geometry.attributes.position
   for(let i=0;i<a.count;i++){
    point.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
    if(point.y<contact.y)contact.copy(point)
   }
  })
  const edge=new Vector3(.35,4,wolfLeap.edge)
  let last=null,shared=0
  for(let f=313;f<453;f++){
   const s=pose(f),c=lens(s.t,s)
   const peak=extent(c,'Wolf')
   assert(peak<1,key+' '+aspect+' Wolf crop '+f+' '+peak)
   const inFrame=p=>{
    point.copy(p).project(camera)
    return Math.max(Math.abs(point.x),Math.abs(point.y),Math.abs(point.z))<1
   }
   if(f>=wolfLeap.lip&&f<=wolfLeap.land&&inFrame(edge)&&inFrame(contact))shared++
   if(last){
    assert(c.position.distanceTo(last.position)<.13,'eye discontinuity at '+f)
    assert(Math.abs(c.fov-last.fov)<2,'lens discontinuity at '+f)
    const aim=x=>x.target.clone().sub(x.position).normalize()
    assert(aim(c).angleTo(aim(last))<.081,'pan discontinuity at '+f)
   }
   last=c
  }
  assert(shared>=10,key+' '+aspect+' lost simultaneous bridge lip and landing mark '+shared)
  assert(at(355).y>at(360).y&&at(360).y>2.5&&at(395).y===.31,'descending bridge rail')
  assert(at(428).y===at(417).y&&at(430).y<at(428).y,'late weight response')
  assert(at(1045).x<0&&at(1145).y>4&&at(1184).y>4,'missing shoulder reaction angles')
 }
 console.log(key,anchors.length,'camera anchors, 4 aspects, reduced motion, reverse and recut checks; peak solo NDC',farthest.toFixed(3))
}

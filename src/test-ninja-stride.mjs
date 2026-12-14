// Sample actual packed actuator transforms and visible soles, not cues or
// interpolant constants. No screen rendering or image decoder required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {installBearCollars,updateBearCollars} from './bear-collars.js'

const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json'),timeline=json('src/timeline.json')
const packs=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const reel=compileTimeline(timeline)
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:data,plugin}=stageViews(catalog,key,packs)
 delete data.images;delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const run=choreography(scene,timeline,animations),node=n=>scene.getObjectByName(n)
 const point=n=>new Vector3().setFromMatrixPosition(node(n).matrixWorld)
 const floor=n=>new Box3().setFromObject(node(n),true).min.y
 const sample=(f,legacy=false)=>{
  const s=reel.at(f/24)
  // Falcon's untrimmed source frames preserve the previous stride track.
  if(legacy)s.falconTime=null
  run(s,s.clock)
  scene.updateMatrixWorld(true)
 }
 const contacts=[
  ...[0,16,33].map((f,i)=>[f,'Ape__shin_'+(i%2?'L':'R')]),
  ...[155,190].flatMap(f=>[[f,'Palm_fold_•_R'],[f+7,'Ankle_•_R']]),
  ...[360,367,379,386,428,435,448].flatMap((f,i)=>
   [0,2].map(dt=>[f+dt,i%2?(dt?'Rear_hock':'Rear_hock001'):(dt?'Carpal_hinge001':'Carpal_hinge'),f<417?4:0])),
  ...[498,511,524,537,550].flatMap((f,i)=>[
   [f,'Bear_•_haunch_'+(i%2?'L':'R')],[f+1,'Bear_•_foreleg_'+(i%2?'R':'L')]])
 ]
 let error=0
 for(const [f,pad,h=0] of contacts){
  sample(f)
  error=Math.max(error,Math.abs(floor(pad)-h))
  assert.ok(error<.001,key+' missed '+pad+' at '+f)
  const pin=point(pad)
  sample(860);sample(f)
  assert.ok(point(pad).distanceTo(pin)<1e-6,key+' seek drift at '+f)
 }
 // Each palm catch is followed by the ankle push. Neither drifts
 // longitudinally during its hold, and a full flight separates strikes.
 for(const a of [155,190]){
  for(const [pad,start,end] of [['Palm_fold_•_R',a,a+7],['Ankle_•_R',a+7,a+12]]){
   sample(start)
   const z=point(pad).z
   for(let f=start+.25;f<end;f+=.25){
    sample(f)
    assert.ok(Math.abs(point(pad).z+(f-start)*3/24-z)<.00001,key+' Frog slip at '+f)
   }
  }
  sample(a+21)
  assert.ok(floor('Frog')>.55,key+' missing leap after '+a)
 }
 // Check a full cycle and the high-load breach against the working
 // slide lengths on the actual moving paws, not just the bare GLB.
 installBearCollars(scene)
 for(let f=496;f<561;f+=.5){
  sample(f);updateBearCollars(scene)
  for(const side of ['R','L'])for(const part of ['Foreleg trunnion ','Shoulder crosshead ']){
   const o=node(part+side)
   assert.ok(o.visible&&Math.abs(o.scale.x)<1,key+' bearing '+o.name+' at '+f)
  }
 }
 const rows=[
  ['Ape','Ape__shoulder_R',0,49,35],['Frog','Hip_•_R',141,215,60],
  ['Crane','Port_sweep',215,267,6],['Wolf','Carpal_hinge',360,417,20],
  ['Wolf','Haunch_R',417,453,16],['Bear','Bear_•_foreleg_R',496,561,9],
  ['Ape','Ape__hip_pitch_R',696,822,12],['Frog','Knee_•_L',696,822,3],
  ['Bear','Bear_•_haunch_L',696,822,8],['Wolf','Foreleg_L',696,822,5]
 ]
 const deltas=[]
 for(const [actor,joint,start,end,minimum] of rows){
  let sum=0,peak=0
  for(let f=start;f<end;f++){
   sample(f,true)
   const p=point(actor),q=node(joint).quaternion.clone().normalize()
   sample(f)
   peak=Math.max(peak,p.distanceTo(point(actor)))
   sum+=q.angleTo(node(joint).quaternion.clone().normalize())*180/Math.PI
  }
  const mean=sum/(end-start)
  assert.ok(peak>.2&&mean>minimum,key+' unchanged '+actor+' stride at '+start)
  deltas.push(actor+'@'+start+' '+mean.toFixed(1)+'°/'+peak.toFixed(2))
 }
 console.log(key,contacts.length,'contacts, peak error',error.toExponential(2),
  'mean joint angle change/peak body displacement:',deltas.join(', '))
}

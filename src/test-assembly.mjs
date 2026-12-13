// Exercise all frame samples from the packaged assembly animations. Omit maps
// in this CPU check so the GLTFLoader does not need a browser image decoder.
import {stageViews} from './scene.mjs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'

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
 const arms=['Ape','Wolf'].map(name=>[name,scene.getObjectByName(name+'_elbow'),Array.from({length:7},(_,i)=>scene.getObjectByName(name+'_Mantle_'+(i+1)))])
 for(let frame=0;frame<=reel.frameCount;frame++){
  const seconds=frame/reel.fps
  run(reel.at(seconds),seconds)
  for(const [,elbow,leaves] of arms){
   assert(elbow&&leaves.every(Boolean),key+' missing elbow joint or leaf')
   assert(leaves.every(p=>Number.isFinite(p.quaternion.w)),key+' non-finite motion')
  }
 }
 const read=()=>arms.map(([name,elbow,leaves])=>[name,[elbow,...leaves].map(joint=>joint.quaternion.clone().normalize())])
 run(reel.at(55),55)
 const hero=read()
 run(null,55)
 const rest=read()
 for(const [j,[name,posed]] of hero.entries()){
  const d=posed.map((q,i)=>q.angleTo(rest[j][1][i]))
  assert(d[0]>.05,key+' '+name+' static elbow')
  for(let i=1;i<=7;i++)assert(Math.abs(d[i]-i*d[0]/8)<.0005,key+' '+name+' leaf '+i+' out of step at 0:55')
 }
 console.log(key,reel.frameCount,'frames plus 14 swept leaves at 55 s passed')
}

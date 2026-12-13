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
 const get=name=>scene.getObjectByName(name)
 const ape=[get('Ape_elbow'),...Array.from({length:7},(_,i)=>get('Ape_Mantle_'+(i+1)))]
 const upper=get('Wolf_master'),lower=get('Wolf_elbow')
 assert(ape.every(Boolean)&&upper&&lower,key+' missing joint or leaf')
 assert.equal(lower.parent,upper)
 const read=()=>[...ape,upper,lower].map(j=>j.quaternion.clone().normalize())
 for(let frame=0;frame<=reel.frameCount;frame++){
  const seconds=frame/reel.fps
  run(reel.at(seconds),seconds)
  assert(ape.every(p=>Number.isFinite(p.quaternion.w)),key+' non-finite motion')
  assert(Math.abs(upper.rotation.x-lower.rotation.x)<.00001,key+' unequal Master angles at '+frame)
 }
 run(reel.at(55),55)
 const hero=read()
 run(null,55)
 const rest=read()
 const d=hero.map((q,i)=>q.angleTo(rest[i]))
 assert(d[0]>.05,key+' static Ape elbow')
 for(let i=1;i<=7;i++)assert(Math.abs(d[i]-i*d[0]/8)<.0005,key+' Ape leaf '+i+' out of step at 0:55')
 assert(d[8]>.025&&Math.abs(d[8]-d[9])<.00001,key+' static or unequal Wolf pins at 0:55')
 console.log(key,reel.frameCount,'frames with paired Wolf pins and seven Ape leaves passed')
}

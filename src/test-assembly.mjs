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
 const arms=['Ape','Wolf'].map(name=>{
  const upper=get(name+'_master'),lower=get(name+'_elbow')
  assert.ok(upper&&lower&&lower.parent===upper,key+' missing '+name+' Master joint')
  assert.ok(!get(name+'_Mantle_1'),key+' obsolete '+name+' hinge')
  return {name,upper,lower}
 })
 const read=()=>arms.map(({upper,lower})=>[upper,lower].map(j=>j.quaternion.clone().normalize()))
 for(let frame=0;frame<=reel.frameCount;frame++){
  const seconds=frame/reel.fps
  run(reel.at(seconds),seconds)
  for(const {name,upper,lower} of arms){
   assert.ok(Math.abs(upper.rotation.x-lower.rotation.x)<.00001,key+' unequal '+name+' Master angles at '+frame)
  }
 }
 run(reel.at(55),55)
 const hero=read()
 const slides=[]
 get('Ape').traverse(o=>{if(o.userData.elbowDraw)slides.push([o,o.position.y])})
 assert.ok(slides.length>2,key+' missing elbow sleeve channels')
 run(null,55)
 const rest=read()
 arms.forEach(({name},i)=>{
  const [a,b]=hero[i].map((q,j)=>q.angleTo(rest[i][j]))
  assert.ok(a>.025&&Math.abs(a-b)<.00001,key+' static or unequal '+name+' pins at 0:55')
  if(name==='Ape')for(const [slide,bent] of slides){
   const travel=(a+b)*180/Math.PI*.002*slide.userData.elbowDraw
   assert.ok(Math.abs(slide.position.y-bent-travel)<.00001,key+' missing film travel on '+slide.name)
  }
 })
 console.log(key,reel.frameCount,'frames with paired Ape and Wolf pins passed')
}

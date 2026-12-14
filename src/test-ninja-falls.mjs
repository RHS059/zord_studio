// Run from the repository root. Only --bake updates the measured table.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {footfalls} from './ninja-falls.js'
import {wolfLeap} from './ninja-steps.js'

const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json')
const packs=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const timeline=json('src/timeline.json'),reel=compileTimeline(timeline)
const path='src/ninja-footprints.json',rows=footfalls().map(({frame,bone})=>[frame,bone])
const p=new Vector3()
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:data,plugin}=stageViews(catalog,key,packs)
 delete data.images;delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const run=choreography(scene,timeline,animations)
 for(const row of rows){
  const [f,bone]=row,s=reel.at(f/timeline.fps)
  run(s,s.clock);scene.updateMatrixWorld(true)
  const pad=scene.getObjectByName(bone)
  const min=new Box3().setFromObject(pad,true).min.y
  const deck=f>=wolfLeap.deck&&f<wolfLeap.lip
  assert(Math.abs(min-(deck?4:0))<.015,key+' '+bone+' airborne at '+f+' height '+min)
  const patch=new Box3()
  pad.traverseVisible(o=>{
   if(!o.isMesh)return
   const attr=o.geometry.attributes.position
   for(let i=0;i<attr.count;i++){
    p.fromBufferAttribute(attr,i).applyMatrix4(o.matrixWorld)
    if(p.y<=min+.022)patch.expandByPoint(p)
   }
  })
  patch.getCenter(p)
  assert(!deck||p.z<wolfLeap.edge)
  const coords=[p.x,p.z].map(x=>+x.toFixed(3))
  if(key==='enamelAsset')assert.deepEqual(coords,row.slice(4))
  else row.push(...coords)
 }
 console.log(key,rows.length,'measured sole marks')
}
if(process.argv.includes('--bake'))writeFileSync(path,'[\n'+rows.map(r=>' '+JSON.stringify(r)).join(',\n')+'\n]\n')
assert.deepEqual(json(path),rows,'plant table stale: inspect pose and re-run with --bake')

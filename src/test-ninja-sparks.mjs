// Deterministic CPU probes against the actual animated stage. As in the
// landing test, omit material maps and the unrelated sun artwork.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Group,PerspectiveCamera,Vector3,AdditiveBlending,Raycaster} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {filmCamera} from './camera.js'
import {dust} from './dust.js'
import {roadDistance} from './sequence.js'

globalThis.Path2D=class {}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({
 canvas:{},createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})
},{get:(o,k)=>o[k]??(()=>{})})})}
const motion={matches:false}
globalThis.matchMedia=query=>query.includes('reduced-motion')?motion:null
const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json')
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const timeline=json('src/timeline.json'),reel=compileTimeline(timeline)
const hits=Object.fromEntries(timeline.events.map(e=>[e.id,e.frame]))
const locks=['body','ape-shoulder','wolf-shoulder','helmet','red','blue','burst']
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:parsed,plugin}=stageViews(catalog,key,chunks)
 parsed.materials=parsed.materials.map(()=>({}))
 delete parsed.images;delete parsed.textures
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(parsed,'')
 const run=choreography(scene,timeline,animations)
 const camera=new PerspectiveCamera(22,16/9,.02,350),lens=filmCamera(camera,scene)
 const root=new Group(),renderer={domElement:{width:1920},getPixelRatio:()=>1}
 const fx=dust(root,renderer,camera,scene)
 const light=root.getObjectByName('Arc light & hot metal')
 const {position,color,uv}=light.geometry.attributes
 const vertex=i=>new Vector3().fromBufferAttribute(position,i)
 const center=i=>vertex(i*4).lerp(vertex(i*4+2),.5)
 function sample(frame,edit={}){
  // Mimic the real progress → seconds round trip.
  const s=reel.at(frame/reel.frameCount*reel.duration)
  run(s,s.clock);scene.updateMatrixWorld(true)
  const cut=lens(s.t,s)
  camera.position.copy(cut.position);camera.lookAt(cut.target)
  camera.fov=cut.fov;camera.rotateZ(cut.roll||0)
  camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
  fx(s.t,roadDistance(s.t),scene,{...s,...edit})
  const cards=light.geometry.drawRange.count/6
  assert.equal(light.visible,cards>0)
  return cards
 }
 const countTrails=cards=>{
  let n=0
  for(let i=0;i<cards;i++)if(uv.getY(i*4)>.5)n++
  return n
 }
 const snapshot=frame=>{
  const n=sample(frame)
  return [position,color,uv].map(attr=>attr.array.slice(0,n*4*attr.itemSize))
 }
 assert.equal(light.material.blending,AdditiveBlending)
 assert.equal(light.material.depthWrite,false)
 assert.equal(light.material.depthTest,true)
 const ray=new Raycaster()
 const peak={}
 for(const id of locks){
  const f=hits[id],sides=['body','helmet','burst'].includes(id)?2:1
  assert.equal(sample(f-.01),0,id+' premature light')
  assert.equal(sample(f),3*sides,id+' missing contact frame')
  // Check that the glow is over visible geometry, not buried behind armor.
  // At the low waist angle the opposite side can legitimately be hidden.
  const meshes=[]
  scene.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
  let visible=0
  for(let i=0;i<sides;i++){
   const p=center(i*3)
   ray.set(camera.position,p.clone().sub(camera.position).normalize())
   const hit=ray.intersectObjects(meshes,false)[0]
   const ndc=p.clone().project(camera)
   if(Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1&&
     (!hit||hit.distance>=camera.position.distanceTo(p)-.002))visible++
  }
  assert(visible>=(id==='body'?1:sides),key+' '+id+' hidden glow')
  const full=sample(f+3)
  peak[id]=full
  assert.equal(countTrails(full),sides*(id==='body'||id.endsWith('shoulder')?56:40))
  assert(full<position.count/4,id+' batch saturated')
  let length=0
  for(let i=0;i<full;i++){
   assert(color.getW(i*4)>0&&color.getW(i*4)<=1,id+' flash gain')
   if(uv.getY(i*4)>.5)length=Math.max(length,vertex(4*i).distanceTo(vertex(4*i+1)))
  }
  assert(length>(id==='burst' ? .1 : .18),id+' no long trails')
  const a=snapshot(f+2.75)
  sample(hits.body+17);sample(f);sample(f+8)
  assert.deepEqual(snapshot(f+2.75),a,id+' replay or scrubbing drift')
  renderer.domElement.width=480
  assert.equal(countTrails(sample(f+3)),20*sides)
  renderer.domElement.width=1920
  motion.matches=true
  assert.equal(sample(f),sides)
  assert(color.getW(0)<=.2)
  assert.equal(countTrails(sample(f+2)),0)
  motion.matches=false
  for(const edit of [{falconTime:null},{mastodon:'arms'},{mastodon:'cannons'}]){
   assert.equal(countTrails(sample(f+2,edit)),0,id+' leaked into a recut')
  }
 }
 const tail=sample(hits.body+14)
 assert(tail>0&&tail<peak.body/4)
 for(let i=0;i<tail;i++)assert(color.getZ(i*4)<.04,'hot tail did not cool')
 assert.equal(sample(hits.body+20),0)
 assert.equal(sample(hits['ape-shoulder']+6),0)
 assert.equal(sample(hits['wolf-shoulder']+6),0)
 console.log(key,'lock +3f additive cards',peak,'seek, visibility, falloff, low/reduced, recuts passed')
}

// From the project root: node src/test-ape-suit.mjs
// Sample the native Combine clip in 24 fps frames (zero-based). The glove
// travels from Bear and has different hand channels in the pose editor.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Box3,DoubleSide,Quaternion,Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'

const catalog=JSON.parse(readFileSync('src/scene-index.json'))
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const position=o=>new Vector3().setFromMatrixPosition(o.matrixWorld)
const identity=new Quaternion(),unit=new Vector3(1,1,1)
async function load(key){
 const {scene:data,plugin}=stageViews(catalog,key,chunks)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const find=name=>scene.getObjectByName(name)
 const ape=find('Ape'),glove=find('Ape_glove'),suit=[],digest=createHash('sha256')
 function collect(o){
  if(o===glove)return
  if(o.isMesh){
   suit.push(o)
   digest.update(o.geometry.attributes.position.array)
   digest.update(o.geometry.index.array)
  }
  o.children.forEach(collect)
 }
 collect(ape)
 const mixer=new AnimationMixer(scene)
 if(animations.length)mixer.clipAction(animations.find(a=>a.name==='Combine')).play()
 const sample=f=>{mixer.setTime(f/24);scene.updateMatrixWorld(true)}
 sample(0)
 return {key,find,ape,glove,suit,sample,hash:digest.digest('hex')}
}

// Probe both sleeve halves directly in the seated mesh. The axes below are
// measured from Bear, so an offset boot, blocked bore or missing sleeve fails.
function socket({key,find,ape}){
 const seat=position(find('Bear')).add(new Vector3(-1.91,.52,0))
 const pivot=ape.localToWorld(new Vector3(.07,1.2,0))
 assert.ok(pivot.distanceTo(seat)<.001,key+' shoulder registration')
 const meshes=[]
 for(const side of 'LR')find('Ape__shin_'+side).traverseVisible(o=>{
  if(o.isMesh){o.material.side=DoubleSide;meshes.push(o)}
 })
 const ray=new Raycaster(),radii=[]
 for(const depth of [.38,.44,.49]){
  ray.ray.origin.copy(seat).add(new Vector3(depth,0,0))
  for(let i=0;i<24;i++){
   const angle=(i+.5)*Math.PI/12
   ray.ray.direction.set(0,Math.cos(angle),Math.sin(angle))
   const radius=ray.intersectObjects(meshes,false)[0]?.distance
   assert.ok(radius>.15&&radius<.17,key+' sleeve at '+depth+' ray '+i+' radius '+radius)
   radii.push(radius)
  }
 }
 return Math.min(...radii)-.15
}

for(const [key,poseKey] of [['asset','poseAsset'],['modernAsset','modernPose'],['enamelAsset','enamelPose']]){
 const actor=await load(key),poser=await load(poseKey)
 const {ape,find,glove,suit,sample}=actor
 assert.equal(actor.hash,poser.hash,key+' movie and poser use different suit geometry')
 assert.ok(poser.find('Ape_elbow').userData.motion.some(m=>m.key==='elbowR'&&m.r[0]===-1))
 const hatch=find('Ape__dorsal_hatch'),head=find('Ape__head')
 const sliders=['hand','forearm','shoulder','shin'].flatMap(j=>['L','R'].map(s=>find('Ape__'+j+'_'+s)))
 const dimensions=()=>suit.reduce((b,o)=>b.expandByObject(o,true),new Box3()).getSize(new Vector3())
 sample(120)
 const standing=dimensions(),starts=sliders.map(o=>o.position.clone())
 assert.ok(standing.y>4&&standing.x>2,key+' standing proportions')
 for(const side of 'LR'){
  const sole=new Box3().setFromObject(find('Ape__shin_'+side),true).min.y
  assert.ok(Math.abs(sole)<.01,key+' foot '+side+' height '+sole)
 }
 assert.ok(position(head).y>position(ape).y+1.3&&position(glove).distanceTo(position(ape))>5)
 const joints=[]
 ape.traverse(o=>joints.push({o,p:o.position.clone(),q:o.quaternion.clone()}))
 const snapshot=()=>joints.flatMap(({o})=>o.matrixWorld.elements)
 const checkpoints=new Map()
 let previousGap=Infinity
 for(let f=120;f<=330;f+=.5){
  sample(f)
  for(const {o,p,q} of joints){
   assert.ok(o.visible&&o.scale.distanceTo(unit)<1e-6&&Math.abs(o.matrixWorld.determinant()-1)<.0001,key+' non-rigid '+o.name+' at '+f)
   assert.ok(q.angleTo(o.quaternion)<.25&&p.distanceTo(o.position)<(o===glove ? .32 : .1),
             key+' jump on '+o.name+' at '+f)
   p.copy(o.position);q.copy(o.quaternion)
  }
  if([120,203,221,242,281,330].includes(f))checkpoints.set(f,snapshot())
  if(f===221)assert.ok(hatch.quaternion.angleTo(identity)>1.85,key+' hatch stayed closed')
  if(f>=249)assert.ok(hatch.quaternion.angleTo(identity)<.005,key+' hatch unlatched')
  // The final straight stroke begins after the hand has seated.
  if(f>=292){
   const delta=position(find('Bear')).add(new Vector3(-1.98,-.68,0)).sub(position(ape))
   assert.ok(Math.hypot(delta.y,delta.z)<.001&&delta.x>=-.001&&delta.x<=previousGap+.001,
             key+' off-axis shoulder approach at '+f)
   if(f>=315)assert.ok(delta.x<.001,key+' unlatched shoulder at '+f)
   previousGap=delta.x
   assert.ok(glove.position.distanceTo(poser.glove.position)<.001,key+' loose glove at '+f)
  }
  if(f>=293&&key!=='asset'){
   const drift=position(find('Wrist_R')).distanceTo(position(find('Crown_spindle_R')))
   assert.ok(drift<.001,key+' wrist separation '+drift)
  }
 }
 const folded=dimensions()
 assert.ok(folded.y<standing.y-.4&&folded.z<standing.x-.35,key+' arm did not compact')
 assert.ok(position(head).y<position(ape).y&&position(glove).y<position(head).y,key+' arm orientation')
 sliders.forEach((o,i)=>{
  const travel=starts[i].distanceTo(o.position)
  const shoulder=key==='asset'?Math.hypot(.261,.625):Math.hypot(.340,.548)
  const expected=[.31,.483,shoulder,key==='asset' ? .675 : .502][i>>1]
  assert.ok(Math.abs(travel-expected)<.005,key+' '+o.name+' stroke '+travel)
  assert.ok(o.position.distanceTo(poser.find(o.name).position)<.002,key+' unseated '+o.name)
 })
 const clearance=Math.min(socket(actor),socket(poser))
 for(const f of [281,242,221,203,120,330,221]){
  sample(f)
  const expected=checkpoints.get(f)
  assert.ok(snapshot().every((v,i)=>Math.abs(v-expected[i])<.00001),key+' seek drift at '+f)
 }
 const tris=suit.reduce((n,o)=>n+o.geometry.index.count/3,0)
 console.log(key,poseKey,tris,'suit triangles, 421 samples, min radial clearance over nominal pin',clearance.toFixed(5))
}

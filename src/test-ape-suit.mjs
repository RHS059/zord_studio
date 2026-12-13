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
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {maxElbowBend} from './ape-elbow.js'

const timeline=JSON.parse(readFileSync('src/timeline.json'))
const reel=compileTimeline(timeline)
const catalog=JSON.parse(readFileSync('src/scene-index.json'))
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const position=o=>new Vector3().setFromMatrixPosition(o.matrixWorld)
const identity=new Quaternion(),unit=new Vector3(1,1,1)
async function load(key){
 const {scene:data,plugin}=stageViews(catalog,key,chunks)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(({name})=>({name}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const find=name=>scene.getObjectByName(name)
 const ape=find('Ape'),glove=find('Ape_glove'),rack=find('Ape__display_props')
 assert.equal(rack?.visible,false,key+' loose props must start unmounted')
 for(const side of 'LR')assert.equal(find('Ape__red_prop_'+side)?.parent,rack,key+' prop '+side)
 const suit=[],digest=createHash('sha256')
 function collect(o){
  if(o===glove||o===rack)return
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
 return {key,find,ape,glove,rack,suit,sample,scene,animations,hash:digest.digest('hex')}
}

// The angular channels must carry whole downstream parts. Measure the
// knuckles and rotating cuff in their local coordinates, independent of pose.
function envelope(node){
 const bounds=new Box3(),pin=node.matrixWorld.clone().invert(),point=new Vector3()
 node.traverseVisible(o=>{
  if(!o.isMesh)return
  const vertices=o.geometry.attributes.position,relative=pin.clone().multiply(o.matrixWorld)
  for(let i=0;i<vertices.count;i++){
   point.fromBufferAttribute(vertices,i).applyMatrix4(relative)
   if(point.y>-.05)bounds.expandByPoint(point) // exclude the bearing inside the cuff
  }
 })
 return bounds.getSize(point)
}
function checkMechanism({key,find,sample,scene,animations,rack}){
 // Geometry is batched by material on each rigid joint. Ignore subsequent
 // joints so that a longer sleeve cannot mask a missing link or insert.
 function casting(joint,next,paint){
  const result=new Box3()
  for(const o of [joint,...joint.children]){
   if(o!==next&&o.isMesh&&o.material.name===paint)result.union(o.geometry.boundingBox)
  }
  return result
 }
 const limbs=[...'LR'].map(side=>{
  const joint=n=>find('Ape__'+n+'_'+side)
  const fork=joint('fork'),master=joint('master')
  const arm=joint('forearm'),swivel=joint('swivel'),hand=joint('hand'),knee=joint('knee'),shin=joint('shin')
  assert.equal(fork.parent,joint('shoulder'))
  assert.equal(master.parent,fork)
  assert.equal(arm.parent,master)
  const bridge=casting(master,arm,'black')
  assert.ok(arm.position.y>.1&&bridge.min.y<.02&&bridge.max.y>arm.position.y-.02,
   key+' missing Master Elbow bridge '+side)
  for(const [mount,next] of [[fork,master],[arm,swivel]]){
   const insert=casting(mount,next,'white'),wrap=casting(mount,next,'black')
   assert.ok(!insert.isEmpty()&&['x','z'].every(axis=>
    insert.min[axis]>wrap.min[axis]&&insert.max[axis]<wrap.max[axis]),
    key+' uncovered elbow insert on '+mount.name)
  }
  assert.equal(swivel.parent,arm)
  assert.equal(hand.parent,swivel)
  assert.equal(knee.parent,joint('hip'))
  assert.equal(shin.parent,knee)
  assert.equal(joint('socket_shutter').parent,shin)
  // The old fists measured .202 × .242 in Classic, .155 × .196 in Modern.
  const size=envelope(hand)
  assert.ok(size.x>(key==='asset' ? .30 : .24)&&size.z>(key==='asset' ? .33 : .27),
   key+' fist '+side+' too narrow '+size.toArray())
  return {arm,master,swivel,knee,upper:master.position.clone(),lower:arm.position.clone(),peaks:[0,0,0]}
 })
 function inspect(f){
  assert.equal(rack.visible,false,key+' props in motion at '+f)
  for(const {arm,master,swivel,knee,upper,lower,peaks} of limbs){
   const bend=master.rotation.z+arm.rotation.z
   assert.ok(master.position.distanceTo(upper)<.0001&&arm.position.distanceTo(lower)<.0001,
    key+' loose socket at '+f)
   assert.ok(Math.abs(position(master).distanceTo(position(arm))-lower.length())<.0001,
    key+' pin spacing changed at '+f)
   assert.ok(Math.abs(master.rotation.z-arm.rotation.z)<.0001,key+' uneven hinge at '+f)
   const angle=[bend,Math.abs(swivel.rotation.y),-knee.rotation.z]
   for(let i=0;i<3;i++){
    const degrees=angle[i]*180/Math.PI
    assert.ok(degrees>=-.02&&degrees<=[maxElbowBend*180/Math.PI,90,90][i]+.02,key+' out of range at '+f+': '+degrees)
    peaks[i]=Math.max(peaks[i],degrees)
   }
  }
 }
 for(let f=0;f<=330;f+=.5){sample(f);inspect(f)}
 for(const {arm,master,swivel,knee,peaks} of limbs){
  assert.ok(peaks[0]>120&&peaks[1]>50&&peaks[2]>60,key+' missing windup '+peaks)
  for(const j of [master,arm,swivel,knee])assert.ok(j.quaternion.angleTo(identity)<.002,key+' unlocked '+j.name)
 }
 const run=choreography(scene,timeline,animations)
 for(const [first,last,minimum] of [[0,48,115],[1076,1145,90]]){
  for(const limb of limbs)limb.peaks[0]=0
  for(let f=first;f<=last;f+=.25){
   const shot=reel.at(f/24)
   run(shot,shot.clock);scene.updateMatrixWorld(true)
   inspect(f)
  }
  for(const {peaks} of limbs)assert.ok(peaks[0]>minimum,key+' missing film elbow motion at '+first)
 }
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
 const sliders=['hand','shoulder','shin','bicep','piston','fork','socket_shutter','shoulder_carriage'].flatMap(j=>['L','R'].map(s=>find('Ape__'+j+'_'+s)))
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
 ape.traverseVisible(o=>joints.push({o,p:o.position.clone(),q:o.quaternion.clone()}))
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
  const expected=[.297,shoulder,key==='asset' ? .675 : .502,.121,.242,.363,.210,shoulder][i>>1]
  assert.ok(Math.abs(travel-expected)<.005,key+' '+o.name+' stroke '+travel)
  assert.ok(o.position.distanceTo(poser.find(o.name).position)<.002,key+' unseated '+o.name)
 })
 const clearance=Math.min(socket(actor),socket(poser))
 for(const f of [281,242,221,203,120,330,221]){
  sample(f)
  const expected=checkpoints.get(f)
  assert.ok(snapshot().every((v,i)=>Math.abs(v-expected[i])<.00001),key+' seek drift at '+f)
 }
 checkMechanism(actor)
 const tris=suit.reduce((n,o)=>n+o.geometry.index.count/3,0)
 console.log(key,poseKey,tris,'suit triangles, 421 samples, min radial clearance over nominal pin',clearance.toFixed(5))
}

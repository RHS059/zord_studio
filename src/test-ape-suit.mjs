// From the project root: node src/test-ape-suit.mjs
// Sample the native Combine clip in 24 fps frames (zero-based). The glove
// travels from Bear and has different hand channels in the pose editor.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Box3,DoubleSide,Quaternion,Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {maxElbowBend,maxKneeBend} from './ape-elbow.js'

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
 const suit=[]
 function collect(o){
  if(o===glove||o===rack)return
  if(o.isMesh)suit.push(o)
  o.children.forEach(collect)
 }
 collect(ape)
 const mixer=new AnimationMixer(scene)
 if(animations.length)mixer.clipAction(animations.find(a=>a.name==='Combine')).play()
 const sample=f=>{mixer.setTime(f/24);scene.updateMatrixWorld(true)}
 sample(0)
 return {key,find,ape,glove,rack,suit,sample,scene,animations}
}

// The Classic knee piston and gaiter can round by one Blender world-space
// float step (2^-21) along the slide during conversion to local Y. Keep
// every other coordinate, all vertex attributes and topology exact.
function checkCasting(key,a,b){
 const tag=key+' '+a.name
 assert.equal(a.name,b.name,tag)
 assert.equal(a.parent.name,b.parent.name,tag)
 assert.equal(a.material.name,b.material.name,tag)
 const piston=key==='asset'&&/^Ape__knee_lower_[LR]$/.test(a.parent.name)&&
  ['black','rubber'].includes(a.material.name)
 const attributes=g=>({index:g.index,...g.attributes})
 const left=attributes(a.geometry),right=attributes(b.geometry)
 assert.deepEqual(Object.keys(left).sort(),Object.keys(right).sort(),tag)
 for(const [name,x] of Object.entries(left)){
  const y=right[name],label=tag+' '+name
  assert.equal(x.itemSize,y.itemSize,label)
  assert.equal(x.normalized,y.normalized,label)
  assert.equal(x.array.constructor,y.array.constructor,label)
  assert.equal(x.array.length,y.array.length,label)
  if(piston&&name==='position'){
   assert.ok(x.array.every((v,i)=>Object.is(v,y.array[i])||
    (i%3===1&&Math.abs(v-y.array[i])<=2**-21)),label)
  }else{
   const bytes=t=>Buffer.from(t.buffer,t.byteOffset,t.byteLength)
   assert.ok(bytes(x.array).equals(bytes(y.array)),label)
  }
 }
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
  const pitch=joint('hip_pitch'),spread=joint('hip_spread'),thigh=joint('hip'),distal=joint('knee_lower')
  const beam=find('Ape__pelvic_beam')
  assert.ok(beam&&pitch.parent===beam&&spread.parent===pitch&&thigh.parent===spread,
   key+' missing three-axis hip '+side)
  assert.ok(knee.parent===thigh&&distal.parent===knee&&shin.parent===distal,
   key+' missing double knee '+side)
  // The stock hip has 28 units between bearings and 9.75 to each
  // thigh attachment. The fitted cartridge retains its aspect ratio.
  assert.ok(Math.abs(thigh.position.y-9.75*pitch.position.length()/14)<.0001,
   key+' shifted thigh attachment '+side)
  const kneeLink=casting(knee,distal,'black')
  assert.ok(distal.position.y>.15&&kneeLink.min.y<.02&&kneeLink.max.y>distal.position.y-.02,
   key+' missing knee link '+side)
  assert.equal(joint('socket_shutter').parent,shin)
  // The old fists measured .202 × .242 in Classic, .155 × .196 in Modern.
  const size=envelope(hand)
  assert.ok(size.x>(key==='asset' ? .30 : .24)&&size.z>(key==='asset' ? .33 : .27),
   key+' fist '+side+' too narrow '+size.toArray())
  const pins=[master,arm,pitch,spread,thigh,knee,distal].map(o=>[o,o.position.clone()])
  return {arm,master,swivel,knee,distal,pitch,spread,thigh,pins,peaks:[0,0,0,0,0,0]}
 })
 const limits=[maxElbowBend*180/Math.PI,90,maxKneeBend*180/Math.PI,65,16,12]
 const head=find('Ape__head'),saddle=find('Ape__helmet_saddle')
 if(key!=='asset')assert.ok(saddle&&saddle.parent===find('Ape__helmet_lift'),key+' missing helmet support')
 function inspect(f){
  assert.equal(rack.visible,false,key+' props in motion at '+f)
  if(saddle){
   const separation=position(head).distanceTo(position(saddle))
   assert.ok(separation<.004,key+' helmet detached at '+f+' by '+separation)
  }
  for(const {arm,master,swivel,knee,distal,pitch,spread,thigh,pins,peaks} of limbs){
   const bend=master.rotation.z+arm.rotation.z
   for(const [o,p] of pins)assert.ok(o.position.distanceTo(p)<.0001,key+' loose '+o.name+' at '+f)
   for(const [a,b] of [[master,arm],[knee,distal]]){
    assert.ok(Math.abs(position(a).distanceTo(position(b))-b.position.length())<.0001,
     key+' pin spacing changed on '+a.name+' at '+f)
    assert.ok(Math.abs(a.rotation.z-b.rotation.z)<.0001,key+' uneven hinge on '+a.name+' at '+f)
   }
   const angle=[bend,Math.abs(swivel.rotation.y),-knee.rotation.z-distal.rotation.z,
    Math.abs(pitch.rotation.z),Math.abs(spread.rotation.x),Math.abs(thigh.rotation.y)]
   for(let i=0;i<angle.length;i++){
    const degrees=angle[i]*180/Math.PI
    assert.ok(degrees>=-.02&&degrees<=limits[i]+.02,key+' axis '+i+' out of range at '+f+': '+degrees)
    peaks[i]=Math.max(peaks[i],degrees)
   }
  }
 }
 for(let f=0;f<=330;f+=.5){sample(f);inspect(f)}
 for(const {arm,master,swivel,knee,distal,pitch,spread,thigh,peaks} of limbs){
  assert.ok(peaks[0]>120&&peaks[1]>50&&peaks[2]>60,key+' missing windup '+peaks)
  assert.ok(peaks[3]>45&&peaks[4]>10&&peaks[5]>6,key+' inactive hip channel '+peaks)
  for(const j of [master,arm,swivel,knee,distal,pitch,spread,thigh])
   assert.ok(j.quaternion.angleTo(identity)<.002,key+' unlocked '+j.name)
 }
 const run=choreography(scene,timeline,animations)
 for(const [first,last,minimum] of [[0,48,115],[1076,1231,90]]){
  for(const limb of limbs)limb.peaks[0]=0
  for(let f=first;f<=last;f+=.25){
   const shot=reel.at(f/24)
   run(shot,shot.clock);scene.updateMatrixWorld(true)
   inspect(f)
  }
  for(const {peaks} of limbs)assert.ok(peaks[0]>minimum,key+' missing film elbow motion at '+first)
 }
}

// Fire radial rays through both eyes and the center of the solid link.
// The upright waist must be closed on all sides. After extension there
// must be unobstructed sightlines to the same casting from either side.
function checkWaist({key,ape,find,suit},closed){
 const master=find('Ape_master'),elbow=find('Ape_elbow')
 const casting=suit.filter(o=>o===master||o.parent===master&&o!==elbow)
 const ray=new Raycaster(),bounds=new Box3()
 for(const mesh of suit)mesh.material.side=DoubleSide
 for(const mesh of casting)bounds.union(mesh.geometry.boundingBox)
 const size=bounds.getSize(new Vector3())
 assert.ok(size.x>.4&&size.y>.38&&size.z>.5,key+' undersized waist link '+size.toArray())
 const visible=[0,0],a=position(master),b=position(elbow)
 // Check the axis of the mounting sleeve. Both pins share the standard
 // 0.027 Master setback, doubled with the rest of the combined cartridge.
 const center=ape.worldToLocal(position(find('Ape_fork')))
 assert.ok(Math.abs(center.x)<.12&&Math.abs(center.z)<.001,key+' off-center waist '+center.toArray())
 const pins=ape.worldToLocal(a.clone().lerp(b,.5))
 assert.ok(Math.abs(pins.z-.054)<.001&&Math.abs(pins.x-center.x)<.001,key+' offset mounting pins')
 for(const u of [0,.5,1]){
  const target=a.clone().lerp(b,u)
  for(let i=0;i<24;i++){
   const angle=(i+.25)*Math.PI/12
   const dir=ray.ray.direction.set(Math.cos(angle),0,Math.sin(angle)).transformDirection(master.matrixWorld)
   ray.ray.origin.copy(target).addScaledVector(dir,-2)
   const face=ray.intersectObjects(suit,false)[0]
   assert.ok(face&&face.distance<2,key+' open waist '+u+' / '+i)
   if(casting.includes(face.object))visible[Math.cos(angle)>0?0:1]++
  }
 }
 assert.ok(visible.every(n=>closed?n===0:n>=8),key+' waist exposure '+visible+' closed='+closed)
 // Look straight along the narrow seam where Classic's sliding screens
 // meet the inner hatch wall. The return flanges must cover that clearance.
 if(closed&&key==='asset')for(const side of [-1,1])for(const y of [-.49,-.52,-.56]){
  ray.ray.origin.set(-.224,y,2*side).applyMatrix4(ape.matrixWorld)
  ray.ray.direction.set(0,0,-side).transformDirection(ape.matrixWorld)
  const hit=ray.intersectObjects(suit,false)[0]
  assert.ok(hit&&hit.distance<2&&!casting.includes(hit.object),key+' open screen seam '+side+' / '+y)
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
 assert.equal(suit.length,poser.suit.length,key+' movie and pose mesh count')
 suit.forEach((mesh,i)=>checkCasting(key,mesh,poser.suit[i]))
 const fork=find('Ape_fork'),cuff=find('Ape_cuff')
 const pins=['Ape_master','Ape_elbow'].map(find)
 const rails=[fork,cuff]
 for(const {name} of pins)
  assert.ok(poser.find(name).userData.motion.some(m=>m.key==='elbowR'&&m.r[0]===-.5))
 const hatch=find('Ape__dorsal_hatch'),head=find('Ape__head')
 const sliders=['hand','shoulder','shin','bicep','piston','fork','socket_shutter','shoulder_carriage'].flatMap(j=>['L','R'].map(s=>find('Ape__'+j+'_'+s)))
 const dimensions=()=>suit.reduce((b,o)=>b.expandByObject(o,true),new Box3()).getSize(new Vector3())
 sample(0)
 const covers=[['waist_screen_1','y',.19],['waist_screen_2','y',.38],['waist_canopy','x',-.404]]
  .map(([name,axis,stroke])=>{
   const o=find('Ape__'+name)
   assert.ok(o,key+' missing '+name)
   return {o,axis,stroke,start:o.position[axis]}
  })
 sample(48)
 checkWaist(actor,true)
 sample(120)
 checkWaist(actor,true)
 const retracted=rails.map(o=>o.position.clone())
 const sleeves=[]
 for(const [i,prefix] of ['Ape_proximal_','Ape_distal_'].entries()){
  for(const o of rails[i].parent.children)if(o.name.startsWith(prefix)){
   sleeves.push({o,i,y:o.position.y,draw:o.userData.elbowDraw})
  }
 }
 assert.ok(sleeves.length>0,key+' missing waist sleeves')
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
  for(const pin of pins)assert.ok(pin.quaternion.angleTo(identity)<.001,key+' unlocked pin '+pin.name+' at '+f)
  for(const [i,o] of rails.entries()){
   const stroke=retracted[i].y-o.position.y
   const travel=i===0 ? .20 : .22
   assert.ok(stroke>=-.001&&stroke<=travel+.001,key+' overtravel '+o.name+' at '+f)
   if(f<204)assert.ok(Math.abs(stroke)<.001,key+' premature release '+o.name+' at '+f)
   if(f>=232)assert.ok(Math.abs(stroke-travel)<.001,key+' short stroke '+o.name+' at '+f)
  }
  for(const {o,i,y,draw} of sleeves){
   const expected=y+draw*(rails[i].position.y-retracted[i].y)
   assert.ok(Math.abs(o.position.y-expected)<.003,key+' detached sleeve '+o.name+' at '+f)
  }
  for(const {o,axis,stroke,start} of covers){
   const distance=o.position[axis]-start
   if(f<204)assert.ok(Math.abs(distance)<.001,key+' exposed pocket '+o.name+' at '+f)
   // motion.py reduces position keys within .0023. The final key and
   // seated poser must still land at the exact physical stop.
   if(f>=229)assert.ok(Math.abs(distance-stroke)<.0023,key+' jammed waist cover '+o.name+' at '+f)
  }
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
 checkWaist(actor,false)
 checkWaist(poser,false)
 // Compare actual glove bounds. The Ape and Wolf have different wrist
 // origins, and the Classic covers have unequal lengths.
 const hand=o=>new Box3().setFromObject(o,true)
 const level=b=>key==='asset'?b.min.y:b.getCenter(new Vector3()).y
 const heightDifference=Math.abs(level(hand(glove))-level(hand(find('Wolf_glove'))))
 assert.ok(heightDifference<.15,key+' unbalanced combined hands '+heightDifference)
 // Account for the new exposed joint separately from the collapsing
 // limbs. The assembled arm must remain shorter than the upright suit.
 const extension=rails.reduce((n,o,i)=>n+retracted[i].y-o.position.y,0)
 const compression=standing.y-folded.y+extension
 assert.ok(compression>(key==='asset' ? .56 : .86)&&folded.y<standing.y&&folded.z<standing.x-.35,
           key+' arm did not compact '+compression)
 assert.ok(position(head).y<position(ape).y&&position(glove).y<position(head).y,key+' arm orientation')
 sliders.forEach((o,i)=>{
  const travel=starts[i].distanceTo(o.position)
  const shoulder=key==='asset'?Math.hypot(.261,.625):Math.hypot(.340,.548)
  const expected=[.297,shoulder,key==='asset' ? .675 : .502,.121,.242,.363,.210,shoulder][i>>1]
  assert.ok(Math.abs(travel-expected)<.005,key+' '+o.name+' stroke '+travel)
  assert.ok(o.position.distanceTo(poser.find(o.name).position)<.002,key+' unseated '+o.name)
 })
 const clearance=Math.min(socket(actor),socket(poser))
 sample(359.99)
 for(const {o,axis,stroke,start} of covers){
  for(const mounted of [o,poser.find(o.name)]){
   assert.ok(Math.abs(mounted.position[axis]-start-stroke)<1e-5,key+' unseated cover '+o.name)
  }
 }
 for(const f of [281,242,221,203,120,330,221]){
  sample(f)
  const expected=checkpoints.get(f)
  assert.ok(snapshot().every((v,i)=>Math.abs(v-expected[i])<.00001),key+' seek drift at '+f)
 }
 checkMechanism(actor)
 const tris=suit.reduce((n,o)=>n+o.geometry.index.count/3,0)
 console.log(key,poseKey,tris,'suit triangles, 421 samples, min radial clearance over nominal pin',clearance.toFixed(5))
}

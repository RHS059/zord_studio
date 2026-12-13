// Run with node src/test-mastodon-rig.mjs. These checks intentionally
// sample the shipped multi-link rig, without a second proxy animation.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import * as T from 'three'
import {createMastodon} from './mastodon.js'

const renderer={capabilities:{getMaxAnisotropy:()=>8}}
const rig=createMastodon('Modern',renderer)
const all=(root,predicate)=>{
 const matches=[]
 root.traverse(o=>{if(predicate(o))matches.push(o)})
 return matches
}
const feet=all(rig.root,o=>o.name==='Mastodon • sole')
const parts=all(rig.root,o=>o.isMesh)
rig.root.updateMatrixWorld(true)
const byName=name=>rig.root.getObjectByName('Mastodon • '+name)
const cradle=byName('front cradle')
const inventory=all(rig.root,()=>true).map(link=>({
 link,parent:link.parent,geometry:link.geometry,scale:link.scale.clone(),
 determinant:link.matrixWorld.determinant()
}))
const digest=()=>{
 const hash=createHash('sha256')
 for(const {geometry} of parts){
  hash.update(geometry.attributes.position.array)
  if(geometry.index)hash.update(geometry.index.array)
 }
 return hash.digest('hex')
}
const initialShape=digest()
const visibleParts=()=>{
 const seen=[]
 rig.root.traverseVisible(link=>{if(link.isMesh)seen.push(link.uuid)})
 return seen
}
function checkRig(visible){
 const links=all(rig.root,()=>true)
 assert.equal(links.length,inventory.length)
 assert.deepEqual(visibleParts(),visible,'Component appeared or disappeared during transformation')
 for(let i=0;i<links.length;i++){
  const {link,parent,geometry,scale,determinant}=inventory[i]
  assert.ok(link===links[i]&&link.parent===parent&&link.geometry===geometry,'Part replaced or detached at '+link.name)
  assert.ok(link.scale.equals(scale),'Changing scale at '+link.name)
  // The mirrored hand study has negative determinant in one branch.
  // Keep the signed ratio, rejecting any inversion during playback.
  const ratio=link.matrixWorld.determinant()/determinant
  assert.ok(Math.abs(ratio-1)<1e-8,'Volume drift at '+link.name)
 }
}
assert.equal(feet.length,4)
assert.equal(all(rig.root,o=>o.userData.insert).length,2)
assert.equal(all(rig.root,o=>/^Mastodon • trunk [1-5]$/.test(o.name)).length,5)
assert.ok(parts.length<260,'Unexpected split in link batches')
for(const mesh of parts){
 const m=mesh.material
 if(!m.map)continue
 assert.equal(m.map.colorSpace,T.SRGBColorSpace)
 assert.equal(m.metalnessMap.colorSpace,T.NoColorSpace)
 assert.equal(m.roughnessMap.colorSpace,T.NoColorSpace)
 assert.equal(m.roughnessMap.anisotropy,8)
 if(m.roughnessMap.channel===1)assert.ok(mesh.geometry.attributes.uv1)
}
const footBoxes=feet.map(()=>new T.Box3())
const neutralFeet=feet.map(link=>link.matrixWorld.clone())
const lift=feet.map(()=>0)
let samples=0
for(const gait of [0,.5,.8,1])for(let i=0;i<=200;i++){
 rig.pose(0,'arms',{stride:i/200,gait})
 rig.root.updateMatrixWorld(true)
 for(let j=0;j<4;j++){
  const m=feet[j].matrixWorld.elements,base=neutralFeet[j].elements
  // Matrix element 13 is the only degree of freedom in the stamping gait.
  for(let k=0;k<16;k++)if(k!==13)assert.ok(Math.abs(m[k]-base[k])<1e-8,'Foot swing at '+i)
  lift[j]=Math.max(lift[j],m[13]-base[13])
  footBoxes[j].setFromObject(feet[j],true)
 }
 const street=Math.min(...footBoxes.map(b=>b.min.y))
 assert.ok(Math.abs(street)<1e-6,'Floating sole at '+i)
 for(let j=0;j<4;j++)for(let k=j+1;k<4;k++){
  assert.ok(!footBoxes[j].intersectsBox(footBoxes[k]),'Foot overlap at '+i)
 }
 samples++
}
assert.ok(lift.every(stroke=>stroke>.24),'A stamping piston is stuck')
for(const curl of [0,.5,1]){
 rig.pose(1,'arms',{curl,bend:0,lift:0,elbow:0})
 rig.root.updateMatrixWorld(true)
 for(const [side,sign] of [['Left',1],['Right',-1]]){
  const wrist=byName(side+' wrist slide')
  const position=name=>all(wrist,o=>o.name.endsWith(' • '+name))[0].getWorldPosition(new T.Vector3())
  const thumb=position('ThumbTip').sub(position('Wrist'))
  assert.ok(thumb.x*sign<0&&thumb.z>0,'Inverted thumb on '+side)
  assert.ok(position('IndexBase').z>position('LittleBase').z,'Inverted palm on '+side)
  if(curl===1)assert.ok((position('IndexMiddle').x-position('IndexBase').x)*sign<0,'Outward curl on '+side)
 }
}
for(const [mode,holdShield] of [['arms',false],['arms',true],['cannons',false]]){
 const opts={bend:.241,lift:.32,elbow:-.42,curl:.8,holdShield}
 rig.pose(0,mode,opts)
 const visible=visibleParts()
 let latch
 for(let i=0;i<=200;i++){
  const t=i/200
  rig.pose(t,mode,opts)
  rig.root.updateMatrixWorld(true)
  checkRig(visible)
  if(t===.32||t===.78){
   for(const sole of feet){
    const rear=sole.parent.parent.name.includes('Rear')
    const down=new T.Vector3(0,-1,0).transformDirection(sole.matrixWorld)
    const target=t===.32?(rear?[0,0,-1]:[0,-1,0]):[0,0,rear?1:-1]
    assert.ok(down.distanceTo(new T.Vector3(...target))<1e-7,'Incorrect foot fold at '+t)
   }
  }
  if(t===.78)latch=cradle.matrixWorld.clone()
  if(t>.78)assert.ok(latch.equals(cradle.matrixWorld),'Mount slid after forward stop')
 }
 const end=parts.map(m=>m.matrixWorld.clone())
 if(mode==='arms'){
  for(const s of [-1,1]){
   const socket=s>0?rig.left:rig.right
   const pivot=new T.Vector3(-s,0,0).applyMatrix4(socket.matrixWorld)
   assert.ok(pivot.distanceTo(new T.Vector3(s*1.56,0,0))<1e-6,'Socket drift')
  }
 }
 for(const t of [.92,.48,.12,0,.64,1]){
  rig.solo(t,mode,{curl:1-t,trunk:.65,holdShield})
  const bounds=new T.Box3().setFromObject(rig.root,true)
  assert.ok(Math.abs(bounds.min.y)<1e-6,'Solo contact drift')
  checkRig(visible)
 }
 rig.pose(1,mode,opts)
 rig.root.updateMatrixWorld(true)
 end.forEach((m,i)=>assert.ok(parts[i].matrixWorld.equals(m),'Seek-dependent pose'))
}
assert.equal(digest(),initialShape,'Vertex or index buffer modified during animation')
for(const edition of ['Classic','Enamel']){
 const other=createMastodon(edition,renderer)
 for(const mode of ['arms','cannons']){
  const size=new T.Box3().setFromObject(other.pose(1,mode),true)
  const reference=new T.Box3().setFromObject(rig.pose(1,mode),true)
  assert.ok(size.min.distanceTo(reference.min)+size.max.distanceTo(reference.max)<1e-5)
 }
}
console.log('Mastodon rig passed',samples,'piston gait samples, mirrored hand checks, rigid inventory, foot folds, forward latch, three finishes and scrub replay.')

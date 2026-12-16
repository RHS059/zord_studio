// Re-read the exact runtime geometry, without WebGL.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {AnimationMixer, LoopOnce, Vector3} from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
const data=readFileSync(process.argv[2]||'out/Dino-Megazord.glb')
const {scene,animations}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.length),'')
const {first,last,fps}=scene.userData
assert.equal(last,624)
assert.equal(fps,24)
assert.equal(animations.length,1)
assert.ok(!animations[0].tracks.some(t=>t.name.endsWith('.scale')))
const mixer=new AnimationMixer(scene), action=mixer.clipAction(animations[0]).setLoop(LoopOnce,1)
action.clampWhenFinished=true
action.play()
action.paused=true
const units={}, objects={}, draws=[]
let triangles=0
scene.traverse(o=>{
  if (o.userData.unit)units[o.userData.unit]=o
  objects[o.name]=o
  if(!o.isMesh)return
  draws.push(o)
  assert.ok(o.material&&o.geometry.index)
  const indices=o.geometry.index.array
  const pos=o.geometry.getAttribute('position')
  for (const i of indices) assert.ok(i<pos.count)
  triangles+=indices.length/3
})
assert.equal(Object.keys(units).length,7)
const helmet=objects.Rex_Part137_Helmet
const pose=frame=>{
  action.time=(frame-first)/fps
  mixer.update(0)
  scene.updateMatrixWorld(true)
}
function matrices(){
  return draws.flatMap(o=>o.matrixWorld.toArray())
}
const reference=new Map()
const expect=[1,28,73,118,148,168,182,236,248,306,322,350,397,420,462,500,533,551,562,606,616,624]
let drift=0, movement=0, err=0, home
for(let f=first; f<=last;f++){
  pose(f)
  const m=matrices()
  assert.ok(m.every(Number.isFinite))
  if(expect.includes(f))reference.set(f,m)
  if(f>=168){
    for(const [slot,key] of [['triceratops','Rex_KeyL'],['saber','Rex_KeyR']]){
      const target=new Vector3(0,1.55,1.15).applyMatrix4(units[slot].matrixWorld)
      const p=objects[key].getWorldPosition(new Vector3())
      drift=Math.max(drift,target.distanceTo(p))
    }
  }
  if(f>=420&&f<=500){
    const h=units.trex.matrixWorld.clone().invert().multiply(helmet.matrixWorld).toArray()
    home ||= h
    movement=Math.max(movement,...h.map((x,i)=>Math.abs(x-home[i])))
  }
}
for(const f of [...expect].reverse().concat(expect.map((_,i)=>expect[(i*7)%expect.length]))){
  pose(f)
  const r=reference.get(f)
  err=Math.max(err,...matrices().map((x,i)=>Math.abs(x-r[i])))
}
console.log(JSON.stringify({frames:last-first+1,triangles,tracks:animations[0].tracks.length,renderGroups:draws.length,maximumKneeDrift:drift,helmetMovementInTorso:movement,reverseAndSeekDifference:err},null,2))
assert.ok(drift<.00001&&movement<.00001&&err<.00001)

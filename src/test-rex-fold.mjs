// Run from site root with node src/test-rex-fold.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeFold} from './rex-fold.js'

const bytes=readFileSync(new URL('./trex-a.glb',import.meta.url))
const {scene:rex}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'')
rex.updateMatrixWorld(true)
const legs=['L','R'].map(side=>{
 const ankle=rex.getObjectByName('Ankle'+side)
 const hip=rex.getObjectByName('Hip'+side)
 const get=name=>rex.getObjectByName(name+side)
 const carriage=get('Carriage'),bridge=get('MasterKnee'),shin=get('Knee')
 assert(shin.parent===bridge&&bridge.parent===carriage,'Cartridge replaced or disconnected')
 const shutters=['ShutterIn','ShutterOut'].map(id=>get(id))
 return {ankle,hip,bridge,shin,shutters,rocker:get('Rocker'),fork:get('Clevis'),rest:ankle.getWorldPosition(new Vector3()),mount:hip.matrixWorld.clone()}
})
const parts=[]
rex.traverse(o=>parts.push([o,o.scale.clone(),o.visible]))
const snapshot=()=>parts.flatMap(([o])=>o.matrixWorld.elements)
const rest=snapshot()
const pose=makeFold(rex)
const frames=[]
let previous=0
for(let i=0;i<=100;i++){
 pose(i/100)
 rex.updateMatrixWorld(true)
 const lifts=[]
 for(const [o,scale,visible] of parts){
  assert(o.scale.equals(scale)&&o.visible===visible,'Resized or hidden '+o.name)
 }
 for(const {ankle,hip,bridge,shin,shutters,rocker,fork,rest,mount} of legs){
  assert(hip.matrixWorld.equals(mount),'Hip mount moved')
  const opening=Math.abs(shutters[0].position.x-shutters[1].position.x)
  if(i>=11)assert(Math.abs(opening-.664)<1e-6,'Thigh shutters not clear at '+i)
  const a=bridge.rotation.x
  assert(Math.abs(shin.rotation.x-a)<1e-8,'Unequal master split at '+i)
  if(i===100)assert(Math.abs(a-Math.PI/18)<1e-6,'Master pins did not flex')
  const pivot=fork.getWorldPosition(new Vector3())
  const pin=bridge.parent.localToWorld(new Vector3(0,.28,-.106))
  for(const end of [pin,rocker.getWorldPosition(new Vector3())])
   assert(Math.abs(pivot.distanceTo(end)-.429)<1e-5,'Detached knee link at '+i)
  const p=ankle.getWorldPosition(new Vector3())
  const floor=new Box3().setFromObject(ankle,true).min.y
  assert(floor>=-1e-5,'Foot penetrated ground at '+i)
  if(i===0)assert(Math.abs(floor-.004)<1e-4)
  if(i===100)assert(floor>.35,'Foot failed to retract')
  assert(Math.abs(p.x-rest.x)<1e-6,'Feet drifted sideways')
  if(i===100)assert(Math.abs(p.z-rest.z)<.12,'Foot missed its retracted slot')
  lifts.push(p.y-rest.y)
 }
 assert(Math.abs(lifts[0]-lifts[1])<1e-5,'Uneven fold')
 assert(lifts[0]>=previous-1e-5&&lifts[0]-previous<.055,'Discontinuous ankle travel at '+i)
 previous=lifts[0]
 frames.push(snapshot())
}
assert(previous>.9&&previous<1.1,'Incorrect final ankle lift '+previous)
for(let i=100;i>=0;i--){
 pose(i/100)
 rex.updateMatrixWorld(true)
 assert(snapshot().every((v,j)=>Math.abs(v-frames[i][j])<1e-8),'Fold drift at '+i)
}
assert(snapshot().every((v,j)=>Math.abs(v-rest[j])<1e-7),'Fold did not restore the neutral pose')
console.log('101 reversible leg poses passed. Ankle lift',previous)

// Check material contact at both treads and both shoulders. A loose bounding
// box can hide a small gap between the circular plate and the actual faces.
import assert from 'node:assert/strict'
import {Box3,Vector3,Triangle} from 'three'
import {createMastodon} from './mastodon.js'

const rig=createMastodon(),by=name=>rig.root.getObjectByName('Mastodon • '+name)
const tri=new Triangle(),p=new Vector3(),local=new Vector3()
function touches(group,point){
 let gap=Infinity
 group.traverseVisible(o=>{
  if(!o.isMesh)return
  local.copy(point).applyMatrix4(o.matrixWorld.clone().invert())
  const {attributes:{position},index}=o.geometry
  const at=(v,i)=>v.fromBufferAttribute(position,index?index.getX(i):i)
  for(let i=0;i<(index?.count||position.count);i+=3){
   at(tri.a,i);at(tri.b,i+1);at(tri.c,i+2)
   gap=Math.min(gap,tri.closestPointToPoint(local,p).distanceTo(local))
   if(gap<1e-6)break
  }
 })
 assert(gap<1e-6,group.name+' shield gap '+gap)
}
function pose(t,mode,opts){
 rig.pose(t,mode,opts)
 rig.root.updateMatrixWorld(true)
}
for(const mode of ['arms','cannons']){
 for(const stride of [0,.25,.5,.75]){
  pose(0,mode,{stride,gait:1})
  for(const sign of [-1,1]){
   const point=rig.head.localToWorld(new Vector3(sign*.455,-.014,-.144))
   touches(by('linkage'),point)
   touches(by((sign<0?'Right':'Left')+' upper arm'),point)
  }
 }
 const seating=Array.from({length:18},(_,i)=>.712+i*.004)
 for(const t of mode==='arms'?seating:[...seating,.86,1]){
  pose(t,mode)
  for(const sign of [-1,1]){
   const point=by('front cradle').localToWorld(new Vector3(sign*.433,-1.618,.302))
   touches(by('linkage'),point)
   touches(by('Front '+(sign>0?'left':'right')+' thigh'),point)
  }
 }
}
// In ordinary Arms the entire head is free-standing. Moving the two
// grips must not move it, even with a different grounded hand height.
const handle=by('shield handle')
const palm=rig.root.getObjectByName('Mastodon L • Palm grip')
const center=o=>o.getWorldPosition(new Vector3())
const left=name=>rig.root.getObjectByName('Mastodon L • '+name)
const right=name=>rig.root.getObjectByName('Mastodon R • '+name)
assert.equal(by('guard pivot'),undefined)
let parked,openL,openR
for(const curl of [0,.5,1]){
 rig.solo(1,'arms',{curl}).updateMatrixWorld(true)
 assert(Math.abs(new Box3().setFromObject(rig.head,true).min.y)<1e-6)
 assert(Math.abs(new Box3().setFromObject(by('front cradle'),true).min.y)<1e-6)
 assert(center(handle).distanceTo(center(palm))>1)
 if(curl===0){
  parked=center(rig.head)
  openL=left('IndexTip').quaternion.clone()
  openR=right('IndexTip').quaternion.clone()
 }else{
  assert(center(rig.head).distanceTo(parked)<1e-6)
  assert(openL.angleTo(left('IndexTip').quaternion)>.1)
  assert(openR.angleTo(right('IndexTip').quaternion)>.1)
 }
}
// The metal bar runs across the palm. Check actual triangle contact
// with both palm plates and the four pads on the far side of the bar.
// Witness points are in the hand insert's own Mount coordinates, so
// they remain valid when the entire hand and matching bar are resized.
const pads=[
 ['Radial',.127713921,.094970703,-.62835249],
 ['Ulnar',-.127713921,.094970703,-.62835249],
 ['IndexTip',.240338469,.247266065,-.571550824],
 ['MiddleTip',.021948271,.230652925,-.556759338],
 ['RingTip',-.028978754,.225239029,-.553141889],
 ['LittleTip',-.249075008,.234684494,-.559453147]
]
for(let i=0;i<=36;i++){
 const t=i/36
 pose(1,'arms',{lift:.2+.333*t,elbow:-.36-.29*t,holdShield:true,bend:.12+.06*t,curl:t})
 assert(center(handle).distanceTo(center(palm))<1e-6)
 const axis=new Vector3(0,0,1).transformDirection(handle.matrixWorld)
 assert(axis.distanceTo(new Vector3(1,0,0).transformDirection(palm.matrixWorld))<1e-6)
 for(const [part,x,y,z] of pads){
  const point=left('Mount').localToWorld(new Vector3(x,y,z))
  touches(left(part),point)
  touches(handle,point)
 }
}
console.log('Mastodon sockets and forward stops seated. Shield parks independently or seats on both palm plates and four finger pads.')

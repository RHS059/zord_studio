// Check material contact at both treads and both shoulders. A loose bounding
// box can hide a small gap between the circular plate and the actual faces.
import assert from 'node:assert/strict'
import {Vector3,Triangle} from 'three'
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
const foot=by('Rear left thigh').getObjectByName('Mastodon • sole')
for(let i=0;i<=36;i++){
 const t=i/36
 pose(1,'arms',{lift:.2+.333*t,elbow:-.36-.29*t,shield:t,bend:.12+.06*t})
 const pad=foot.localToWorld(new Vector3(.288,-.199,.6325))
 touches(foot,pad)
 touches(by('guard pivot'),pad)
}
console.log('Mastodon shield seated on animal sockets, both forward stops and articulated guard.')

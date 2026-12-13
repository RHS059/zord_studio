import assert from 'node:assert/strict'
import {Matrix4,PerspectiveCamera,Vector3} from 'three'
import {createMastodon} from './mastodon.js'
import {mastodonOrbit} from './mastodon-camera.js'
import {beats,stages,foldAt} from './mastodon-timing.mjs'

const camera=new PerspectiveCamera(),v=new Vector3(),m=new Matrix4(),vp=new Matrix4()
const rig=createMastodon()
for(const [mode,holdShield] of [['arms',false],['arms',true],['cannons',false]]){
 const joints={curl:1,trunk:0,holdShield}
 for(const [index,frame] of beats[mode].entries())
  assert(Math.abs(foldAt(frame,mode)-stages[index])<1e-6)
 for(const [w,h,margin] of [[1440,900,350],[992,644,350],[800,414,210],[360,800,0],[768,1024,0]]){
  const mast={mode,rig},clearance=margin?{margin}:{margin,top:54,bottom:72}
  let prev,step=0,max=0,worst=0,yaw=0
  for(let frame=0;frame<=192;frame++){
   const t=frame/192
   rig.solo(t,mode,joints)
   rig.root.updateMatrixWorld(true)
   const shot=mastodonOrbit(mast,t,joints,w/h,w,h,clearance)
   camera.position.copy(shot.target).addScaledVector(shot.dir,shot.distance)
   camera.lookAt(shot.target);camera.fov=shot.fov;camera.aspect=w/h
   camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
   if(prev){
    step=Math.max(step,camera.position.distanceTo(prev.eye))
    yaw=Math.max(yaw,camera.quaternion.angleTo(prev.q))
   }
   prev={eye:camera.position.clone(),q:camera.quaternion.clone()}
   assert(camera.position.y>.32)
   assert(Math.abs(camera.position.x)<10.5)
   if(frame%3&&!(holdShield&&t>.87))continue
   vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   rig.root.traverseVisible(o=>{
    if(!o.isMesh)return
    m.multiplyMatrices(vp,o.matrixWorld)
    const attr=o.geometry.attributes.position
    for(let i=0;i<attr.count;i++){
     v.fromBufferAttribute(attr,i).applyMatrix4(m)
     const radius=Math.max(Math.abs(v.x)/(1-margin/w),Math.abs(v.y)/(margin?.93:.82))
     if(radius>max){max=radius;worst=frame}
    }
   })
  }
  assert(max<1,'Camera or sidebar cropped '+mode+' at '+w+'x'+h+' frame '+worst)
  assert(step<1.6&&yaw<.11,'Camera jumped during pivot sweep')
  if(mode==='arms'){
   const dir=mast.dolly.bearing(1)
   assert(Math.abs(dir.x)<1e-6&&dir.y<.19,'Final inspection must show both shoulder panels from the front')
  }
  console.log(holdShield?'shield':mode,w,h,'maximum crop fraction',max.toFixed(3),'at sample',worst)
 }
}

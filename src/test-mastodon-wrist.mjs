// Check the packed hands and the silver heel from the actual viewer.
// The cuff turns over the same rigid fist that was inside the animal.
import assert from 'node:assert/strict'
import {Box3,Matrix4,Raycaster,Vector3} from 'three'
import {createMastodon} from './mastodon.js'

const rig=createMastodon()
const by=name=>rig.root.getObjectByName('Mastodon • '+name)
const point=new Vector3(),matrix=new Matrix4(),ray=new Raycaster()
function envelope(part,frame){
 const box=new Box3(),local=frame.matrixWorld.clone().invert()
 part.traverseVisible(o=>{
  if(!o.isMesh)return
  matrix.multiplyMatrices(local,o.matrixWorld)
  const p=o.geometry.attributes.position
  for(let i=0;i<p.count;i++)box.expandByPoint(point.fromBufferAttribute(p,i).applyMatrix4(matrix))
 })
 return box
}
const pose=(t,mode,opts)=>rig.pose(t,mode,opts).updateMatrixWorld(true)
for(const side of ['Left','Right']){
 const cuff=by(side+' forearm'),axle=by(side+' cuff exchange')
 const heel=by(side+' heel casting'),hand=by(side+' wrist slide')
 pose(0,'arms',{curl:0})
 const folded=envelope(hand,cuff),size=folded.getSize(new Vector3())
 // At the animal stop, all fingers must fit between both walls and
 // below the elbow. Guard against bringing back the undersized fist.
 const pocket=new Box3(new Vector3(-.54,-.6,-.62),new Vector3(.54,.61,.58))
 assert(pocket.containsBox(folded),side+' fingers protrude from cuff')
 assert(size.x>.9&&size.y>1.05&&size.z>.9,side+' folded fist too small')
 const inAxle=o=>axle.matrixWorld.clone().invert().multiply(o.matrixWorld)
 const mounted=[heel,hand,by(side+' silver foot return')].map(o=>[o,inAxle(o)])
 for(let i=0;i<=160;i++){
  pose(.75+.25*i/160,'arms',{curl:1})
  for(const [o,rest] of mounted){
   assert(inAxle(o).elements.every((n,j)=>Math.abs(n-rest.elements[j])<1e-7),o.name+' slipped during turnover')
  }
 }
 const deployed=envelope(hand,cuff)
 assert(size.distanceTo(deployed.getSize(new Vector3()))<1e-6,'Fist resized')
 assert(deployed.max.y<-.75&&deployed.min.y<-1.8,side+' hand did not clear the cuff')
 // Cast a grid straight into the underside of each wrist socket.
 // Empty space around a narrow pin cannot satisfy the coverage check.
 ray.far=.4
 const up=new Vector3(0,1,0).transformDirection(cuff.matrixWorld)
 let covered=0,total=0
 for(let i=-9;i<=9;i++)for(let j=-9;j<=9;j++){
  ray.set(cuff.localToWorld(new Vector3(i*.05,-1.1,j*.05)),up)
  if(ray.intersectObject(heel,true).length)covered++
  else assert(ray.intersectObject(axle,true).length,side+' open wrist at '+i+','+j)
  total++
 }
 assert(covered/total>.8,side+' heel leaves an open wrist')
 for(const [t,mode] of [[1,'cannons'],[.78,'arms'],[0,'arms']]){
  pose(t,mode,{curl:0,holdShield:true})
  const stowed=envelope(hand,cuff)
  assert(stowed.min.distanceTo(folded.min)+stowed.max.distanceTo(folded.max)<1e-6,side+' fingers failed to stow')
 }
 console.log(side,'wrist coverage',covered+'/'+total,'and rigid cuff turnover passed.')
}

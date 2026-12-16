// Run from the site root with node src/test-rex-dock.mjs.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {Box3,Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeFold} from './rex-fold.js'
import {makeDock} from './rex-dock.js'
import {checkMastodonFit} from './mastodon-fit-check.mjs'

const data=readFileSync(new URL('./trex-a.glb',import.meta.url))
const {scene:rex}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
const isolated=rex.clone(true),fold=makeFold(isolated)
// Use the as-loaded pose so even an instantaneous correction at t=0 fails.
// Sample all rendered helmet pieces as well as their parent. The two horn
// leaves have independent tracks and are checked separately below.
rex.updateMatrixWorld(true)
const robotHead=rex.getObjectByName('Helmet')
const dinosaurHead=rex.getObjectByName('Skull')
const fixedHead=new Map([[robotHead,robotHead.matrixWorld.clone()]])
rex.getObjectByName('Helmet_shell').traverse(o=>{
 if(o.isMesh)fixedHead.set(o,o.matrixWorld.clone())
})
assert(fixedHead.size>1,'No helmet geometry to check')
function verifyHead(t){
 for(const [o,rest] of fixedHead){
  assert(o.matrixWorld.elements.every((v,i)=>Math.abs(v-rest.elements[i])<1e-7),o.name+' moved at '+t)
 }
}
const {root,pose,mast,mount}=makeDock(rex)
const handle=root.getObjectByName('Mastodon • shield handle')
const palm=root.getObjectByName('Mastodon L • Palm grip')
const center=o=>o.getWorldPosition(new Vector3())
const floor=o=>new Box3().setFromObject(o,true).min.y
const sliders=['L','R'].map(s=>{
 const helmet=rex.getObjectByName('Helmet')
 const horn=rex.getObjectByName('Horn'+s)
 assert.equal(horn.parent,helmet)
 return {helmet,horn,side:s==='L'?1:-1,start:helmet.worldToLocal(center(horn))}
})
const links=[]
for(const rig of [rex,root])rig.traverse(o=>links.push([o,o.scale.clone(),o.visible]))
const snapshot=()=>links.flatMap(([o])=>o.matrixWorld.elements)
// Probe both opposing surfaces at each coupling interface. A simple bounding
// box overlap would accept a broken connection or an embedded pad.
function contact(a,b,x,z){
 for(const [part,d] of [[a,1],[b,-1]]){
  const ray=new Raycaster(new Vector3(x,5.579,z-.003*d),new Vector3(0,0,d),0,.006)
  const hit=ray.intersectObject(part)[0]
  assert(hit&&Math.abs(hit.point.z-z)<1e-5,part.name+' not seated at '+[x,z])
 }
}
const frames=[...new Set([...Array.from({length:41},(_,i)=>i/40),.18,.22,.50,.64,.72,.86,.926,.96,.98,.994,...Array.from({length:21},(_,i)=>.96+i/500),...Array.from({length:23},(_,i)=>i/100)])].sort((a,b)=>a-b)
const forward=new Map()
for(const t of frames){
 pose(t)
 verifyHead(t)
 if(t===0)assert(dinosaurHead.getWorldDirection(new Vector3()).z>.999,'Snout must start facing forward')
 if(t===1)assert(dinosaurHead.getWorldDirection(new Vector3()).y<-.999,'Snout must finish facing down')
 for(const {helmet,horn,side,start} of sliders){
  assert(Math.hypot(horn.rotation.x,horn.rotation.y)<1e-7,'Horn tilted off its groove')
  if(t<=.96)assert(Math.abs(horn.rotation.z)<1e-7,'Horn deployed before the chest closed')
  const sweep=59*Math.PI/180
  const offset=helmet.worldToLocal(center(horn)).sub(start)
  const theta=side*horn.rotation.z
  // The shoe follows the center of the pitched rear channel, including
  // the rise toward the visor. Its two faces stay tangent along the arc.
  assert(Math.abs(side*offset.x-.472*(Math.cos(theta-sweep)-Math.cos(sweep)))<1e-6,'Horn left rail laterally')
  assert(Math.abs(offset.y-.472*(Math.sin(theta-sweep)+Math.sin(sweep)))<1e-6,'Horn lost tangency')
  assert(Math.abs(offset.z+.044*theta/sweep)<1e-6 && theta>=-1e-7 && theta<=sweep+1e-7,'Horn escaped channel')
  if(t===0){
   const shell=new Box3().setFromObject(horn,true)
   assert(Math.max(Math.abs(shell.min.x),Math.abs(shell.max.x))<.26,'Stowed horn breaks helmet silhouette')
   assert(shell.max.z<center(helmet).z,'Horn did not park behind the helmet')
  }
  if(t===1)assert(Math.abs(theta-sweep)<1e-7,'Incomplete horn deployment')
 }
 if(t<=.64)assert(Math.abs(rex.getObjectByName('Chest_hinge').rotation.x)<1e-6,'Chest moved before arms lowered')
 for(const [o,scale,visible] of links)assert(o.visible===visible&&o.scale.equals(scale),o.name+' hidden or resized at '+t)
 for(const part of [rex,root])assert(floor(part)>-1e-5,part.name+' penetrated street at '+t)
 fold(Math.min(1,t/.22))
 isolated.updateMatrixWorld(true)
 for(const side of ['L','R']){
  const foot=rex.getObjectByName('Ankle'+side)
  const expected=isolated.getObjectByName('Ankle'+side)
  assert(foot.matrixWorld.elements.every((v,i)=>Math.abs(v-expected.matrixWorld.elements[i])<1e-6),'Foot missed collapse path at '+t)
  if(t===0)assert(Math.abs(floor(foot)-.004)<1e-4,'Foot lifted before fold at '+t)
  if(t>=.22)assert(floor(foot)>.35,'Foot did not fold')
 }
 checkMastodonFit(mast.root,[rex,mount],'arms',t,false)
 if(t>=.50)for(const x of [-.339,.339]){
  contact(rex,mount,x,-.6495)
  contact(mount,mast.root,x,-1.038513)
 }
 if(t>=.64)assert(center(handle).distanceTo(center(palm))<1e-6,'shield missed grip')
 forward.set(t,snapshot())
}
assert(rex.getObjectByName('Neck').rotation.x>1.56)
assert(Math.abs(rex.getObjectByName('Chest_hinge').rotation.x)<1e-6)
for(const t of frames.reverse()){
 pose(t)
 verifyHead(t)
 const expected=forward.get(t)
 assert(snapshot().every((v,i)=>Math.abs(v-expected[i])<1e-8),'reverse drift at '+t)
}
console.log(frames.length+' reversible poses passed with rigid links, ground clearance, dock contact and shield grip')

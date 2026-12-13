// Inspect the packed viewer assets, not a Blender preview or proxy animation.
// Each Seal carrier L solid is a capped, convex cylinder. Clipping the
// front leg triangles against all its real face planes catches crossing edges
// even if every triangle vertex is outside. No renderer is required.
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Matrix4,Vector3,Plane,Box3,LoopOnce} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'

const index=JSON.parse(readFileSync('src/scene-index.json'))
const banks=index.packs.map(name=>inflateSync(readFileSync('dist/models/'+name)))
const forelegs=['Foreleg_L','Foreleg_R','Carpal_hinge','Carpal_hinge001']
async function load(key){
 const {scene:data,plugin}=stageViews(index,key,banks)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(({name})=>({name}))
 return new GLTFLoader().register(plugin).parseAsync(data,'')
}
function vertices(g){
 const attr=g.getAttribute('position')
 return Array.from({length:attr.count},(_,i)=>new Vector3().fromBufferAttribute(attr,i))
}
function cylinders(node){
 // The blue end face and the machined bearing have separate materials.
 // Reunite only the 16 matching rim points before testing the solid.
 const solids=[],parts=[]
 node.traverse(o=>{
  if(o.isMesh)parts.push({label:o.material.name,v:vertices(o.geometry),ix:[...o.geometry.index.array]})
 })
 const lid=parts.find(o=>o.label==='blue')
 const bearing=parts.find(o=>o.label==='dark • Wolf • plating')
 assert(lid&&bearing&&parts.length===5,'Expected four wrist solids and one blue end face')
 assert.equal(lid.v.length,16)
 assert.equal(lid.ix.length,42)
 const rim=lid.v.map(point=>bearing.v.findIndex(q=>q.equals(point)))
 assert(!rim.includes(-1)&&new Set(rim).size===16,'Blue seal is detached from the wrist rim')
 bearing.ix.push(...lid.ix.map(i=>rim[i]))
 for(const {v,ix,label} of parts){
  if(label===lid.label)continue
  const bounds=new Box3().setFromPoints(v),center=bounds.getCenter(new Vector3()),planes=[]
  for(let i=0;i<ix.length;i+=3){
   const p=new Plane().setFromCoplanarPoints(v[ix[i]],v[ix[i+1]],v[ix[i+2]])
   if(p.distanceToPoint(center)>0)p.negate()
   if(!planes.some(q=>p.normal.distanceTo(q.normal)<1e-5&&Math.abs(p.constant-q.constant)<1e-5))planes.push(p)
  }
  assert(planes.length>=14)
  assert(v.every(pt=>planes.every(p=>p.distanceToPoint(pt)<1e-5)))
  solids.push({planes,bounds,label})
 }
 assert.equal(solids.length,4)
 return solids
}
function penetrates(a,b,c,planes){
 for(const p of planes){
  if(p.distanceToPoint(a)>=0&&p.distanceToPoint(b)>=0&&p.distanceToPoint(c)>=0)return false
 }
 let points=[a,b,c]
 for(const p of planes){
  const next=[]
  let q=points.at(-1),d=p.distanceToPoint(q)
  for(const r of points){
   const e=p.distanceToPoint(r)
   if((d<0)!==(e<0))next.push(q.clone().lerp(r,d/(d-e)))
   if(e<0)next.push(r)
   q=r;d=e
  }
  if(!next.length)return false
  points=next
 }
 return true
}
function makeProbe(scene){
 const shaft=scene.getObjectByName('Seal_carrier_L')
 const solids=cylinders(shaft)
 const legs=[]
 for(const name of forelegs.slice(0,2))scene.getObjectByName(name).traverse(o=>{
  if(o.isMesh){
   const local=vertices(o.geometry)
   legs.push({o,local,world:local.map(v=>v.clone()),ix:o.geometry.index.array})
  }
 })
 assert(legs.length)
 const inverse=new Matrix4(),transform=new Matrix4(),box=new Box3()
 return frame=>{
  shaft.updateWorldMatrix(true,false)
  inverse.copy(shaft.matrixWorld).invert()
  for(const {o,local,world,ix} of legs){
   o.updateWorldMatrix(true,false)
   transform.multiplyMatrices(inverse,o.matrixWorld)
   assert(Math.abs(transform.determinant()-1)<1e-4)
   box.copy(o.geometry.boundingBox).applyMatrix4(transform)
   const possible=solids.filter(s=>s.bounds.intersectsBox(box))
   if(!possible.length)continue
   for(let j=0;j<local.length;j++)world[j].copy(local[j]).applyMatrix4(transform)
   for(const {planes,label} of possible){
    for(let i=0;i<ix.length;i+=3){
     if(penetrates(world[ix[i]],world[ix[i+1]],world[ix[i+2]],planes)){
      assert.fail(o.name+' crosses '+label+' at frame '+frame)
     }
    }
   }
  }
 }
}
for(const finish of ['modern','enamel']){
 const {scene,animations}=await load(finish+'Asset')
 const {scene:poser}=await load(finish+'Pose')
 const mixer=new AnimationMixer(scene),action=mixer.clipAction(animations.find(a=>a.name==='Combine'))
 action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play()
 const probe=makeProbe(scene)
 const frames=new Set([1,96,121,166,180,193,272,315,349,361])
 for(let f=194;f<=252;f+=.125)frames.add(f)
 for(const frame of [...frames].sort((a,b)=>a-b)){
  mixer.setTime((frame-1)/24)
  probe(frame)
 }
 makeProbe(poser)('Pose')
 for(const name of forelegs){
  const a=scene.getObjectByName(name),b=poser.getObjectByName(name)
  assert(a&&b,name+' missing')
  assert(a.position.distanceTo(b.position)<1e-5,name+' translation stop mismatch')
  assert(a.quaternion.clone().normalize().angleTo(b.quaternion.clone().normalize())<1e-5,name+' rotation stop mismatch')
 }
 console.log(finish,frames.size,'samples cleared all wrist solids. Pose and Combine agree.')
}

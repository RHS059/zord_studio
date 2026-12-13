// node src/test-donor-parts.mjs [--mode=13|--mode=5] [--falcon] [--deep]
// Audit the authoring rig with the actual Special bundle in the site manifest.
// Observe meshes independently of helper names and internal accounting.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync,inflateSync} from 'node:zlib'
import {createHash} from 'node:crypto'
import {Worker,isMainThread} from 'node:worker_threads'
import {once} from 'node:events'
import * as T from 'three'
import {specialAsset} from '../authoring/views/Special/stock.js'
import {createAssembly} from '../authoring/views/Special/assembly.js'

// Keep the triangle inventory and repeated comparisons within a small
// heap even when the default Node memory limit is several gigabytes.
if(isMainThread){
 const worker=new Worker(new URL(import.meta.url),{
  argv:process.argv.slice(2),resourceLimits:{maxOldGenerationSizeMb:96,maxYoungGenerationSizeMb:12}
 })
 const [exit]=await once(worker,'exit')
 assert.equal(exit,0)
}
const option=process.argv.find(x=>x.startsWith('--mode='))
const modes=option?[Number(option.slice(7))]:[5,13]
const steps=process.argv.includes('--deep')?360:48
const triangleCount=g=>(g.index?.count??g.attributes.position.count)/3
const donors=new Map(),finishes=new Map()

function geometry(g){
 const digest=createHash('sha256')
 for(const [key,a]of Object.entries({...g.attributes,index:g.index})){
  if(!a)continue
  digest.update(key+':'+a.itemSize+':'+a.normalized)
  digest.update(a.isInterleavedBufferAttribute?a.data.array:a.array)
 }
 return digest.update(JSON.stringify([g.drawRange,g.groups])).digest('hex')
}
function finish(m){
 const color=c=>c?.toArray()
 return JSON.stringify([m.name,color(m.color),color(m.emissive),m.roughness,m.metalness,m.opacity,
  m.transparent,m.vertexColors,m.side,m.emissiveIntensity,m.alphaTest,m.visible,m.colorWrite,
  ...Object.keys(m).filter(k=>m[k]?.isTexture).map(k=>[k,m[k].uuid])])
}

async function rig(){
 const dist=new URL('../dist/',import.meta.url)
 const html=readFileSync(new URL('index.html',dist),'utf8')
 const files=html.match(/id="specialBundle" data-url="([^"]+)"/)?.[1].split(/\s+/)
 assert(files?.length,'Build the Special bundle first')
 const bundle=gunzipSync(Buffer.concat(files.map(file=>readFileSync(new URL(file,dist)))))
 const field=id=>{
  const tag=bundle.indexOf('<script id="'+id+'"'),start=bundle.indexOf('>',tag)+1,end=bundle.indexOf('</script>',start)
  assert(tag>=0&&end>start,'No Special '+id)
  return bundle.toString('ascii',start,end)
 }
 const [index,offsets]=JSON.parse(field('index'))
 const bytes=new Uint8Array(inflateSync(Buffer.from(field('data'),'base64')))
 return createAssembly(async key=>{
  const asset=await specialAsset(bytes,offsets,index,key)
  const scene=asset.scene,mixer=new T.AnimationMixer(scene)
  if(asset.animations[0])mixer.clipAction(asset.animations[0]).play()
  mixer.setTime(0);scene.updateMatrixWorld(true)
  for(const body of scene.children)body.traverse(o=>{
   if(!o.isMesh)return
   const g=o.geometry,m=o.material
   donors.set(o,{body:key+'/'+body.name,g,m,hash:geometry(g),matrix:o.matrixWorld.clone()})
   if(!finishes.has(m))finishes.set(m,finish(m))
  })
  mixer.stopAllAction()
  mixer.uncacheRoot(scene)
  return asset
 })
}

// Hybrid #5 separates individual castings out of Dragonzord's combined
// material batches. At frame zero each panel has a single translation
// away from its original world vertices. Match every ordered vertex and
// normal, consuming each original face at most once.
function faces(g,matrix){
 const {position,normal}=g.attributes,idx=g.index
 const vector=new T.Vector3(),normals=new T.Matrix3().getNormalMatrix(matrix)
 const list=[]
 for(let i=0;i<triangleCount(g)*3;i+=3){
  const face=new Float64Array(18)
  for(let k=0;k<3;k++){
   const j=idx?idx.getX(i+k):i+k
   vector.fromBufferAttribute(position,j).applyMatrix4(matrix).toArray(face,k*6)
   vector.fromBufferAttribute(normal,j).applyNormalMatrix(normals).toArray(face,k*6+3)
  }
  list.push(face)
 }
 return list
}
function verifyBatches(source,batches){
 const eps=.00001
 const ordered=source.sort((a,b)=>a[0]-b[0])
 const used=new Set()
 function lower(x){
  let lo=0,hi=ordered.length
  while(lo<hi){
   const mid=(lo+hi)>>1
   if(ordered[mid][0]<x)lo=mid+1
   else hi=mid
  }
  return lo
 }
 for(const o of batches){
  const panel=faces(o.geometry,o.matrixWorld)
  const first=panel[0]
  function fit(candidate){
   const tx=first[0]-candidate[0],ty=first[1]-candidate[1],tz=first[2]-candidate[2]
   function matches(a,b){
    for(let i=0;i<18;i+=6){
     if(Math.abs(a[i]-b[i]-tx)>eps||Math.abs(a[i+1]-b[i+1]-ty)>eps||Math.abs(a[i+2]-b[i+2]-tz)>eps)return false
     for(let k=i+3;k<i+6;k++)if(Math.abs(a[k]-b[k])>eps)return false
    }
    return true
   }
   if(used.has(candidate)||!matches(first,candidate))return false
   const pending=new Set()
   for(const a of panel){
    const x=a[0]-tx
    let i=lower(x-eps)
    while(i<ordered.length&&ordered[i][0]<=x+eps){
     const b=ordered[i++]
     if(used.has(b)||pending.has(b)||!matches(a,b))continue
     pending.add(b);break
    }
   }
   if(pending.size!==panel.length)return false
   for(const b of pending)used.add(b)
   return true
  }
  assert(ordered.some(fit),o.name+': geometry cannot be traced to unused faces with this finish')
 }
 assert.equal(used.size,source.length,'Some rebatched Dragonzord faces were dropped')
}

let root,set
const seals=['chin bellows','throat saddle','wing bellows L','wing bellows R']
const shared=new Set()
const flexible=new Set()
function rememberFalcon(){
 // These same four moving collars and the center coupler are part of the
 // shared Falcon assembly. Record object identities before either variant.
 set(8,1,true)
 for(const key of [...seals,'medallion socket']){
  const o=root.getObjectByName('Falcon • '+key)
  assert(o?.isMesh,'No shared Falcon '+key)
  shared.add(o)
  if(seals.includes(key))flexible.add(o)
 }
}
function stock(mode,falcon){
 const allowed=mode===5?['Tiger/Tiger','Dragon/Dragonzord']:
  ['Tiger/Tiger','Thunder/Dragon','Thunder/Firebird','Thunder/Lion','Thunder/Unicorn','Thunder/Griffin']
 if(falcon)allowed.push('Falcon/Falcon')
 const roster=new Map(),batches=new Map(),counts={},fittings=new Set(),issues=[]
 set(mode,0,falcon)
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  const part=donors.get(o),tri=triangleCount(o.geometry)
  if(part){
   if(!allowed.includes(part.body)||o.name.startsWith('Dino_'))issues.push('wrong donor '+o.name)
   if(o.geometry!==part.g||o.material!==part.m)issues.push('replacement '+o.name)
   counts[part.body]=(counts[part.body]||0)+tri
  }else if(mode===5&&finishes.has(o.material)&&o.geometry.type==='BufferGeometry'){
   if(!batches.has(o.material))batches.set(o.material,[])
   batches.get(o.material).push(o)
   counts.rebatched=(counts.rebatched||0)+tri
  }else if(falcon&&shared.has(o)){
   fittings.add(o);counts.shared=(counts.shared||0)+tri
  }else if(falcon&&mode===5&&o.name==='Falcon • rear receiver'&&
    o.geometry.type==='RoundedBoxGeometry'&&tri===108&&!fittings.has(o.name)){
   // Only the hybrid needs the additional standoff on the central dock.
   fittings.add(o.name);counts.shared=(counts.shared||0)+tri
  }else issues.push('non-donor '+o.name)
  roster.set(o,{g:o.geometry,m:o.material,hash:part?.hash??geometry(o.geometry),
   paint:finishes.get(o.material)??finish(o.material),flex:flexible.has(o)})
 })
 console.log('#'+mode+(falcon?' with Falcon':''),roster.size,'meshes, triangles',counts)
 assert(!issues.length,issues.length+' provenance failures: '+issues.slice(0,5).join(', '))
 for(const name of allowed)assert(counts[name],name+' missing from formation')
 if(falcon)assert.equal(fittings.size,mode===5?6:5,'Falcon fitting inventory changed')
 for(const [o,p]of donors){
  if((mode===5&&p.body==='Tiger/Tiger')||(falcon&&p.body==='Falcon/Falcon'))
   assert(roster.has(o),'Missing '+p.body+' part '+o.name)
 }
 if(mode===5){
  // No allowed donor is counted twice. The eight Dino placeholders are
  // independent 12-triangle blocks and are not part of the Dragonzord.
  const pool=new Map()
  for(const [o,p]of donors){
   if(p.body!=='Dragon/Dragonzord'||o.name.startsWith('Dino_')||roster.has(o))continue
   assert.equal(geometry(p.g),p.hash,'Mutated original '+o.name)
   if(!pool.has(p.m))pool.set(p.m,[])
   const facesForMaterial=pool.get(p.m)
   for(const f of faces(p.g,p.matrix))facesForMaterial.push(f)
  }
  assert.equal(pool.size,batches.size,'Incomplete Dragonzord material batches')
  for(const [m,list]of batches)verifyBatches(pool.get(m)??[],list)
 }
 return roster
}
const x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3()
function rigid(o){
 const m=o.matrixWorld
 x.setFromMatrixColumn(m,0);y.setFromMatrixColumn(m,1);z.setFromMatrixColumn(m,2)
 return m.elements.every(Number.isFinite)&&m.determinant()>0&&
  Math.max(Math.abs(x.lengthSq()-1),Math.abs(y.lengthSq()-1),Math.abs(z.lengthSq()-1),
   Math.abs(x.dot(y)),Math.abs(y.dot(z)),Math.abs(z.dot(x)))<.00005
}
function verify(mode,falcon){
 const roster=stock(mode,falcon)
 const sample=t=>{
  set(mode,t,falcon)
  const seen=new Set(),paints=new Set()
  root.traverseVisible(o=>{
   if(!o.isMesh)return
   const p=roster.get(o)
   const fail=msg=>assert.fail('#'+mode+' at '+t+' '+o.name+' '+msg)
   if(!p||seen.has(o))fail('appeared or duplicated')
   if(o.geometry!==p.g||o.material!==p.m)fail('swapped a mesh or finish')
   if(o.isInstancedMesh||o.isSkinnedMesh||o.morphTargetInfluences?.some(Boolean))fail('non-rigid draw')
   if(!rigid(o))fail('scale, shear or invalid transform')
   if(!p.flex&&geometry(o.geometry)!==p.hash)fail('modified the rigid casting')
   if(!paints.has(p.m)&&finish(p.m)!==p.paint)fail('changed stock finish')
   for(let a=o;a;a=a.parent)if(a.userData.parked)fail('hidden by stage parking')
   paints.add(p.m);seen.add(o)
  })
  if(seen.size!==roster.size)for(const o of roster.keys())assert(seen.has(o),o.name+' vanished at '+t)
 }
 for(let i=0;i<=steps;i++)sample(i/steps)
 set(8,.72,true)
 for(const t of [1,.83,.37,0])sample(t)
 console.log('#'+mode,'passed',steps+5,'poses including reverse and mode switch')
}
if(!isMainThread){
 globalThis.self=globalThis
 globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})
 const assembly=await rig()
 root=assembly.root
 set=assembly.set
 const falcon=process.argv.includes('--falcon')
 if(falcon)rememberFalcon()
 for(const mode of modes){
  assert([5,13].includes(mode),'Use --mode=5 or --mode=13')
  verify(mode,false)
  if(falcon)verify(mode,true)
 }
}

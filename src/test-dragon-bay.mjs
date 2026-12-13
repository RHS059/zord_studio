// node src/test-dragon-bay.mjs                 — deterministic smoke test
// node src/test-dragon-bay.mjs --deep          — every frame, 842 flight views
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync,createInflate} from 'node:zlib'
import {Readable} from 'node:stream'
import {Worker,isMainThread} from 'node:worker_threads'
import {once} from 'node:events'
import * as T from 'three'
import {renderAsset} from '../authoring/views/buffers.js'
import {augmentCompanions,updateCompanions} from './companion.js'
import {poseDragon,restoreDragon} from './dragon-pose.js'

const deep=process.argv.includes('--deep')
globalThis.self=globalThis
globalThis.createImageBitmap=async()=>({width:1,height:1,close(){}})

// Read the Studio bundles in release order to ignore stale files from
// earlier builds. No model files are written.
async function studio(){
 const dist=new URL('../dist/',import.meta.url)
 const html=readFileSync(new URL('index.html',dist),'utf8')
 const urls=html.match(/id="studioBundle" data-url="([^"]+)"/)?.[1].split(/\s+/)
 assert(urls?.length,'Missing Studio manifest. Build the site before testing.')
 const bundle=gunzipSync(Buffer.concat(urls.map(url=>readFileSync(new URL(url,dist)))))
 function field(id){
  const script=bundle.indexOf('<script id="'+id+'"')
  const start=bundle.indexOf('>',script)+1,end=bundle.indexOf('</script>',start)
  assert(script>=0&&start>0&&end>start,'Missing Studio field '+id)
  return bundle.subarray(start,end)
 }
 const [ranges,index]=JSON.parse(field('map'))
 const bytes=new Uint8Array(Math.max(...ranges.map(([start,size])=>start+size)))
 const data=field('data')
 function *blocks(){
  for(let i=0;i<data.length;i+=65536)yield Buffer.from(data.toString('ascii',i,i+65536),'base64')
 }
 let offset=0
 for await(const chunk of Readable.from(blocks()).pipe(createInflate())){
  bytes.set(chunk,offset)
  offset+=chunk.length
 }
 assert.equal(offset,bytes.length)
 return {bytes,ranges,index}
}

// Test in Dragon's frame. The shutters, snout and crown move independently
// from the housing. All of the housing plates remain parallel to its axes.
function clearance(scene,dragon){
 const bay=[],donors=[]
 scene.traverseVisible(o=>{
  if(!o.isMesh)return
  const g=o.geometry
  g.computeBoundingBox()
  const p={o,box:new T.Box3(),toBay:new T.Matrix4()}
  if(o.userData.dragonBay)bay.push(p)
  else donors.push(p)
 })
 assert(bay.length&&donors.length,'Expected both bay and donor meshes')
 const inverse=new T.Matrix4(),tri=new T.Triangle(),whole=new T.Box3()
 return label=>{
  inverse.copy(dragon.matrixWorld).invert()
  whole.makeEmpty()
  const place=p=>{
   p.toBay.multiplyMatrices(inverse,p.o.matrixWorld)
   p.box.copy(p.o.geometry.boundingBox).applyMatrix4(p.toBay)
  }
  for(const part of bay){
   place(part)
   // Ignore flush contact with the seating face and float32 roundoff.
   part.box.expandByScalar(-.00005)
   assert(!part.box.isEmpty(),label+' degenerate bay part '+part.o.name)
   whole.union(part.box)
  }
  for(let i=0;i<bay.length;i++)for(let j=0;j<i;j++){
   if(bay[i].box.intersectsBox(bay[j].box))assert.fail(label+' '+bay[i].o.name+' overlaps '+bay[j].o.name)
  }
  for(const donor of donors){
   place(donor)
   if(!whole.intersectsBox(donor.box))continue
   const g=donor.o.geometry,p=g.attributes.position,ix=g.index
   let ready=false
   for(const part of bay){
    if(!part.box.intersectsBox(donor.box))continue
    if(!ready){
     donor.verts??=Array.from({length:p.count},()=>new T.Vector3())
     for(let k=0;k<p.count;k++)donor.verts[k].fromBufferAttribute(p,k).applyMatrix4(donor.toBay)
     ready=true
    }
    for(let k=0;k<(ix?.count??p.count);k+=3){
     const v=donor.verts
     tri.a=v[ix?ix.getX(k):k]
     tri.b=v[ix?ix.getX(k+1):k+1]
     tri.c=v[ix?ix.getX(k+2):k+2]
     if(part.box.intersectsTriangle(tri))assert.fail(label+' '+part.o.name+' overlaps '+donor.o.name+' triangle '+k/3)
    }
   }
  }
 }
}

// Parallel rays through the helmet's projected silhouette. Rasterize the
// nearest helmet and occluder depths separately to avoid one scene traversal
// per pixel. A failing ray is confirmed against the original Three meshes.
function exposure(dragon,label){
 const helm=dragon.getObjectByName('Dragon_•_Warrior_helm')
 assert(helm,label+' missing Warrior helmet')
 const head=new Set()
 helm.traverseVisible(o=>head.add(o))
 const center=new T.Box3().setFromObject(helm,true).getCenter(new T.Vector3())
 const N=deep?39:17,mid=(N-1)/2,unit=1.88/N
 const mask=new Float64Array(N*N),walls=new Float64Array(N*N)
 const meshes=[]
 dragon.traverseVisible(o=>{if(o.isMesh&&o.material.visible)meshes.push(o)})
 const points=new Float64Array(3*Math.max(...meshes.map(o=>o.geometry.attributes.position.count)))
 const v=new T.Vector3(),out=new T.Vector3(),right=new T.Vector3(),up=new T.Vector3()
 function project(mesh){
  const depth=head.has(mesh)?mask:walls
  const g=mesh.geometry,p=g.attributes.position,ix=g.index
  const flip=mesh.matrixWorld.determinant()<0?-1:1
  const side=mesh.material.side===T.DoubleSide?0:mesh.material.side===T.BackSide?-flip:flip
  for(let j=0;j<p.count;j++){
   v.fromBufferAttribute(p,j).applyMatrix4(mesh.matrixWorld).sub(center)
   points[3*j]=mid+v.dot(right)/unit
   points[3*j+1]=mid+v.dot(up)/unit
   points[3*j+2]=v.dot(out)
  }
  for(let k=0;k<(ix?.count??p.count);k+=3){
   const i=3*(ix?ix.getX(k):k),j=3*(ix?ix.getX(k+1):k+1),l=3*(ix?ix.getX(k+2):k+2)
   const x=points[i],y=points[i+1],x1=points[j],y1=points[j+1],x2=points[l],y2=points[l+1]
   const xmin=Math.max(0,Math.ceil(Math.min(x,x1,x2))),xmax=Math.min(N-1,Math.floor(Math.max(x,x1,x2)))
   if(xmin>xmax)continue
   const ymin=Math.max(0,Math.ceil(Math.min(y,y1,y2))),ymax=Math.min(N-1,Math.floor(Math.max(y,y1,y2)))
   if(ymin>ymax)continue
   const a=x1-x,b=y1-y,c=x2-x,d=y2-y,area=a*d-b*c
   if(Math.abs(area)<1e-12||area*side<0)continue
   for(let row=ymin;row<=ymax;row++)for(let col=xmin;col<=xmax;col++){
    const u=((col-x)*d-(row-y)*c)/area,w=((row-y)*a-(col-x)*b)/area
    if(u<0||w<0||u+w>1)continue
    const z=points[i+2]*(1-u-w)+u*points[j+2]+w*points[l+2]
    const h=row*N+col
    if(z>depth[h])depth[h]=z
   }
  }
 }
 let views=0,rays=0
 const elevations=deep?Array.from({length:37},(_,i)=>5*i-90):[-90,-60,-40,-30,-25,0,40,60,80,90]
 for(const el of elevations)for(let az=0;az<360;az+=Math.abs(el)===90?360:deep?15:45){
  const a=az*Math.PI/180,e=el*Math.PI/180
  out.set(Math.cos(e)*Math.sin(a),Math.sin(e),Math.cos(e)*Math.cos(a))
  right.set(Math.cos(a),0,-Math.sin(a))
  up.crossVectors(out,right)
  mask.fill(-Infinity);walls.fill(-Infinity)
  for(const o of meshes)project(o)
  let samples=0
  for(let i=0;i<N*N;i++){
   if(mask[i]===-Infinity)continue
   samples++
   if(mask[i]<=walls[i])continue
   const origin=center.clone().addScaledVector(out,18)
    .addScaledVector(right,(i%N-mid)*unit).addScaledVector(up,(Math.floor(i/N)-mid)*unit)
   const hit=new T.Raycaster(origin,out.clone().negate()).intersectObjects(meshes,false)[0]
   if(hit&&head.has(hit.object)){
    const local=dragon.worldToLocal(hit.point.clone()).toArray().map(v=>v.toFixed(4))
    assert.fail(label+' visible '+hit.object.name+' from azimuth '+az+' elevation '+el+' at '+local.join(', '))
   }
  }
  assert(samples>0,label+' empty helmet silhouette')
  rays+=samples;views++
 }
 return {views,rays}
}

async function test({bytes,ranges,index},unit,skin){
 const id=unit+'-'+skin
 const {scene,animations}=await renderAsset(bytes,ranges,index[id])
 const dragon=scene.getObjectByName('Dragon'),flight=unit==='Dragon'
 assert(dragon,id+' has no Dragon')
 if(flight)scene.rotation.y=Math.PI/2
 augmentCompanions(scene,unit,skin)
 const mixer=new T.AnimationMixer(scene),clip=animations[0]
 const duration=flight?3:clip.duration
 const action=clip&&mixer.clipAction(clip)
 if(action){action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()}
 const check=clearance(scene,dragon)
 const frames=Math.round(duration*30)
 let seen,poses=0
 for(let frame=0;frame<=frames;frame+=deep?1:6){
  const time=frame/30
  restoreDragon(dragon)
  if(action)action.paused=false
  mixer.setTime(unit==='Dragon-Warrior'?time:Math.min(duration-.00001,time))
  const start=unit==='Thunder'?.73:0
  poseDragon(dragon,flight?time*2*Math.PI/3:0,flight?1:1-T.MathUtils.smoothstep(time,start,start+.68))
  updateCompanions(scene)
  scene.updateMatrixWorld(true)
  check(id+' frame '+frame)
  if(flight&&frame===0)seen=exposure(dragon,id)
  poses++
 }
 console.log(id,poses,'clear poses',...(seen?[seen.rays,'helmet rays hidden in',seen.views,'views']:[]))
 mixer.stopAllAction()
 mixer.uncacheRoot(scene)
 scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}})
}
// Discard old Three.js objects between cases instead of letting the default
// server-sized Node heap grow to accommodate all nine scenes at once.
if(isMainThread){
 const worker=new Worker(new URL(import.meta.url),{
  argv:process.argv.slice(2),
  resourceLimits:{maxOldGenerationSizeMb:84,maxYoungGenerationSizeMb:12}
 })
 const [code]=await once(worker,'exit')
 assert.equal(code,0)
}else{
 const release=await studio()
 for(const skin of ['Modern','Enamel','Classic']){
  for(const unit of ['Dragon','Dragon-Warrior','Thunder'])await test(release,unit,skin)
 }
}

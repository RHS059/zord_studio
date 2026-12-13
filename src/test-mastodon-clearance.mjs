// Run with node src/test-mastodon-clearance.mjs. Inspect the original
// solids before palette batching erases the boundaries between them.
// Test the two hands and the shield against the rest of the mechanism,
// without treating individual finger bones or tusks as separate links.
import assert from 'node:assert/strict'
import {Box3,Vector3} from 'three'
import {createMastodon} from './mastodon.js'
import {mastodonDeployment} from './mastodon-film.js'

const rig=createMastodon('Enamel',undefined,{batch:false})
const jointNames=new Set([
 'front cradle','wing','shoulder rotor','upper arm','shoulder hood','elbow',
 'rear leg hinge','forearm','cuff exchange','hand axle','silver foot return',
 'heel yoke','sole hinge','power accessory','shield clevis','elbow return',
 ...Array.from({length:10},(_,i)=>'back shutter '+(i+1))
])
const links=[]
function collect(o,link){
 const name=o.name.replace(/^Mastodon • /,'')
 if(jointNames.has(name.replace(/^(Left|Right) /,''))||name.endsWith(' thigh')||o.userData.insert){
  link={name,solids:[],bounds:new Box3()}
  links.push(link)
 }
 if(o.isMesh){
  assert(link,'Unassigned geometry '+o.name)
  const g=o.geometry
  g.computeBoundingBox()
  link.solids.push({o,bounds:new Box3()})
 }
 for(const c of o.children)collect(c,link)
}
collect(rig.root)

// Separating-axis test. A separating plane between the vertex sets
// proves clearance even for concave pieces. Brushed flats and tapered
// parts use their actual vertices, never their enclosing boxes alone.
const tolerance=.00055 // Bearing seating allowance in model units
const axis=new Vector3()
function prepare(part){
 const {geometry:g}=part.o, pos=g.attributes.position
 const points=[],map=new Map(),normals=[],edges=[]
 function direction(v,list){
  if(v.lengthSq()<1e-16)return
  v.normalize()
  if(!list.some(w=>Math.abs(w.dot(v))>1-1e-8))list.push(v)
 }
 for(let i=0;i<(g.index?.count??pos.count);i++){
  const v=new Vector3().fromBufferAttribute(pos,g.index?.getX(i)??i)
  const key=v.toArray().join()
  if(!map.has(key))map.set(key,v)
  points.push(map.get(key))
 }
 for(let i=0;i<points.length;i+=3){
  const a=points[i],b=points[i+1],c=points[i+2]
  const u=b.clone().sub(a),v=c.clone().sub(a)
  direction(u.clone().cross(v),normals)
  direction(u,edges)
  direction(v,edges)
  direction(c.clone().sub(b),edges)
 }
 part.local=[Array.from(map.values()),normals,edges]
 part.world=part.local.map(v=>v.map(()=>new Vector3()))
}
let sample=0
function transform(part){
 if(part.sample===sample)return part.world
 if(!part.local)prepare(part)
 const m=part.o.matrixWorld
 for(let k=0;k<3;k++){
  const src=part.local[k],dst=part.world[k]
  for(let i=0;i<src.length;i++){
   dst[i].copy(src[i])
   if(k===0)dst[i].applyMatrix4(m)
   else dst[i].transformDirection(m)
  }
 }
 part.sample=sample
 return part.world
}
function separated([pa,na,ea],[pb,nb,eb],limit){
 function separates(n){
  let a0=Infinity,a1=-Infinity,b0=Infinity,b1=-Infinity
  for(const p of pa){
   const d=n.dot(p)
   a0=Math.min(a0,d)
   a1=Math.max(a1,d)
  }
  for(const p of pb){
   const d=n.dot(p)
   b0=Math.min(b0,d)
   b1=Math.max(b1,d)
  }
  return a1-b0<limit||b1-a0<limit
 }
 if(na.some(separates)||nb.some(separates))return true
 for(const u of ea)for(const v of eb){
  axis.crossVectors(u,v)
  if(axis.lengthSq()>1e-12&&separates(axis.normalize()))return true
 }
 return false
}
// The hand has recessed castings. Their convex hulls bridge the grooves,
// so a shaft against the palm can overlap that hull while remaining
// outside every triangle. Test each facet against the entire solid shaft.
function clear(a,b,limit=tolerance){
 if(b.o.parent.name==='Mastodon • shield handle')[a,b]=[b,a]
 if(a.o.parent.name!=='Mastodon • shield handle'||
    !/^Mastodon L • (Radial|Ulnar|IndexTip|MiddleTip|RingTip|LittleTip) • /.test(b.o.name))
  return separated(transform(a),transform(b),limit)
 const shaft=transform(a),g=b.o.geometry,pos=g.attributes.position
 const local=a.o.matrixWorld.clone().invert().multiply(b.o.matrixWorld)
 const bounds=a.o.geometry.boundingBox
 const tri=[new Vector3(),new Vector3(),new Vector3()]
 const edges=tri.map(()=>new Vector3()),normal=new Vector3(),box=new Box3()
 for(let i=0;i<(g.index?.count??pos.count);i+=3){
  for(let j=0;j<3;j++){
   tri[j].fromBufferAttribute(pos,g.index?.getX(i+j)??i+j).applyMatrix4(local)
  }
  if(!box.setFromPoints(tri).expandByScalar(-limit).intersectsBox(bounds))continue
  for(const p of tri)p.applyMatrix4(a.o.matrixWorld)
  for(let j=0;j<3;j++)edges[j].subVectors(tri[(j+1)%3],tri[j]).normalize()
  normal.crossVectors(edges[0],edges[1])
  if(normal.lengthSq()<1e-12)continue
  if(!separated(shaft,[tri,[normal.normalize()],edges],limit))return false
 }
 return true
}
// At mechanical stops and during turnover, require contact all the way
// back to the cradle. A gap greater than the same seating allowance
// disconnects a link. Only the shield can leave the assembly.
function check(t,mode,opts,checkSeats=false,frame){
 sample++
 rig.pose(t,mode,opts).updateMatrixWorld(true)
 for(const link of links)link.bounds.makeEmpty()
 for(const {solids,bounds} of links){
  for(const s of solids){
   s.bounds.copy(s.o.geometry.boundingBox).applyMatrix4(s.o.matrixWorld)
   if(checkSeats)s.bounds.expandByScalar(tolerance/2)
   bounds.union(s.bounds)
  }
 }
 const active=links.filter(l=>mode==='cannons'||!/(heel yoke|sole hinge|power accessory)$/.test(l.name))
 const near=checkSeats?active.map(()=>new Set()):null
 for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
  const a=active[i],b=active[j]
  if(!a.bounds.intersectsBox(b.bounds))continue
  for(const u of a.solids)for(const v of b.solids){
   if(!u.bounds.intersectsBox(v.bounds))continue
   if(!clear(u,v))assert.fail(`${mode} t=${t}${frame===undefined?'':' frame='+frame} crossing ${u.o.name} and ${v.o.name}`)
   if(near&&!near[i].has(j)&&!clear(u,v,-tolerance)){
    near[i].add(j)
    near[j].add(i)
   }
  }
 }
 if(near){
  const seated=new Set([active.findIndex(l=>l.name==='front cradle')])
  for(const i of seated)for(const j of near[i]){
   if(active[j].name!=='shield clevis')seated.add(j)
  }
  active.forEach((l,i)=>assert(seated.has(i)||l.name==='shield clevis',
   mode+' t='+t+' detached '+l.name))
 }
}
for(const mode of ['arms','cannons']){
 for(let i=0;i<=32;i++)check(0,mode,{gait:1,stride:i/32},i%8===0)
 for(let i=0;i<=200;i++)check(i/200,mode,{},i%20===0||[32,64,110,156,179].includes(i))
 // Trace the opposite direction with the elbow flexed. Include the
 // forward-facing stop, the shield crossing and the cuff turnover.
 for(let i=80;i>=0;i--)check(i/80,mode,{bend:.18,lift:.32,elbow:-.42,curl:.8})
 if(mode==='arms'){
  for(let i=0;i<=80;i++)check(.78+.22*i/80,mode,{bend:.36,lift:.62,elbow:-.72,curl:.62})
 }
 // The shared film grip cue requests open fingers in both modes. The
 // stowed hand must stay closed until it has cleared the cuff.
 for(let i=0;i<=80;i++)check(1-.22*i/80,mode,{curl:0})
 for(const [a,b] of [[.59,.63],[.765,.79],[.835,.98]]){
  for(let i=0;i<=32;i++)check(a+(b-a)*i/32,mode,{})
 }
}
// Follow both the free-handed film and the optional palm pickup.
// Sample the handle's entry between frames and reverse with the other
// hand open. The deployed shaft must also clear the cuff as it turns.
for(let i=0;i<=64;i++)check(.977+.008*i/64,'arms',{})
for(const opts of [{},{curl:0,bend:.18,lift:.32,elbow:-.42},{bend:.36,lift:.62,elbow:-.72}]){
 for(let i=0;i<=80;i++)check(1-.22*i/80,'arms',{...opts,holdShield:true},i===0)
 for(let i=0;i<=160;i++)check(.96+.04*i/160,'arms',{...opts,holdShield:true})
}
for(let frame=1039;frame<=1345;frame+=frame<1046?1/16:1){
 const {fold,opts}=mastodonDeployment(frame,'arms')
 check(fold,'arms',opts,false,frame)
}
console.log('Mastodon inter-link clearance passed',sample,'poses on',links.length,'assemblies.')

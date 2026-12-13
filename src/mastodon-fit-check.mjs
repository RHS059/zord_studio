// Narrow-phase checks on the shipped mesh triangles. A shoulder can have
// overlapping bounding boxes while the actual bevels still miss each other.
import assert from 'node:assert/strict'
import {Box3,Plane,Triangle,Vector3} from 'three'

const tolerance=.00001,section=new Box3(),impact=new Vector3()
function meshes(root){
 const list=[]
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
  list.push({o,box:o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)})
 })
 return list
}
function facets(part){
 if(part.facets)return part.facets
 const {geometry:g,matrixWorld:m}=part.o
 const p=g.attributes.position
 const v=Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i).applyMatrix4(m))
 const index=g.index?.array
 const triangles=[]
 for(let i=0;i<(index?.length??p.count);i+=3){
  const t=new Triangle(v[index?.[i]??i],v[index?.[i+1]??i+1],v[index?.[i+2]??i+2])
  const plane=t.getPlane(new Plane())
  if(plane.normal.lengthSq()<.99)continue
  triangles.push({t,plane,box:new Box3().setFromPoints([t.a,t.b,t.c])})
 }
 return part.facets=triangles
}
function pierces(edge,face){
 const {a,b,c}=edge.t,{plane,t}=face
 function through(u,v){
  const x=plane.distanceToPoint(u),y=plane.distanceToPoint(v)
  // Flush faces and touching end points are required at a seated bearing.
  if(Math.abs(x)<tolerance||Math.abs(y)<tolerance||x*y>=0)return false
  return t.containsPoint(impact.lerpVectors(u,v,x/(x-y)))
 }
 return through(a,b)||through(b,c)||through(c,a)
}
function contactAt(list,p){
 return list.some(part=>part.box.distanceToPoint(p)<tolerance&&
  facets(part).some(({t,box})=>box.distanceToPoint(p)<tolerance&&
    t.closestPointToPoint(p,impact).distanceTo(p)<tolerance))
}
export function checkMastodonFit(root,donors,mode,frame,seated){
 const mast=meshes(root),cast=donors.flatMap(meshes)
 const label=mode+' at '+frame
 for(const a of mast)for(const b of cast){
  if(!a.box.intersectsBox(b.box))continue
  section.copy(a.box).intersect(b.box)
  const left=facets(a).filter(t=>section.intersectsBox(t.box))
  if(!left.length)continue
  const right=facets(b).filter(t=>section.intersectsBox(t.box))
  for(const x of left)for(const y of right){
   if(!x.box.intersectsBox(y.box))continue
   if(pierces(x,y)||pierces(y,x))assert.fail(label+' crossed '+a.o.name+' and '+b.o.name)
  }
 }
 if(!seated)return
 for(const side of [-1,1]){
  // Anchor on the common metal surface, away from beveled corners.
  const p=mode==='arms'?new Vector3(side*1.304,.19,-1.222):new Vector3(side*1.304,.146,-1.12)
  root.localToWorld(p)
  assert(contactAt(cast,p)&&contactAt(mast,p),label+' open shoulder contact on side '+side)
 }
}

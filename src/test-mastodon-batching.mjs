import assert from 'node:assert/strict'
import {Matrix3,Vector3,SRGBColorSpace,NoColorSpace,NearestFilter} from 'three'
import {createMastodon} from './mastodon.js'
import {finishArmor} from './mecha-materials.js'

// Geometry checks normally inspect the individual solids. The live viewer
// combines these into material batches under each joint. Check the final
// triangles, normals and color lookup, including the mirrored hand inserts.
const renderer={capabilities:{getMaxAnisotropy:()=>8}}
const first=new Vector3(),second=new Vector3(),normal=new Matrix3()
const at=(g,i)=>g.index?.getX(i)??i
const size=g=>g.index?.count??g.attributes.position.count
const kind=m=>m.emissive.getHex()?'eye':m.roughnessMap?.name==='Mastodon • brushed steel'?'grain':'paint'
function compare(o,parts){
 const g=o.geometry,m=o.material,attr=g.attributes
 finishArmor(m,renderer)
 const refs=parts.filter(p=>kind(p.material)===kind(m))
 assert.equal(size(g),refs.reduce((n,p)=>n+size(p.geometry),0),o.name)
 if(m.map){
  assert.equal(m.map.colorSpace,SRGBColorSpace)
  assert.equal(m.metalnessMap.colorSpace,NoColorSpace)
  assert.equal(m.map.minFilter,NearestFilter)
  assert.equal(m.map.magFilter,NearestFilter)
  assert.equal(m.map.image.height,1)
 }
 let k=0
 for(const p of refs){
  const src=p.geometry,original=p.material
  normal.getNormalMatrix(p.matrixWorld)
  const expected=original.color.getHex()
  if(!m.map){
   assert.equal(m.color.getHex(),expected)
   assert.equal(m.emissive.getHex(),original.emissive.getHex())
   assert.equal(m.emissiveIntensity,original.emissiveIntensity)
  }
  for(let i=0;i<size(src);i++,k++){
   const a=at(src,i),b=at(g,k)
   first.fromBufferAttribute(src.attributes.position,a).applyMatrix4(p.matrixWorld)
   second.fromBufferAttribute(attr.position,b).applyMatrix4(o.matrixWorld)
   assert(first.distanceToSquared(second)<1e-12,p.name+' misplaced vertex')
   first.fromBufferAttribute(src.attributes.normal,a).applyNormalMatrix(normal)
   second.fromBufferAttribute(attr.normal,b).transformDirection(o.matrixWorld)
   assert(first.distanceToSquared(second)<1e-11,p.name+' changed normal')
   if(!m.map)continue
   const {width,data}=m.map.image,u=attr.uv.getX(b)*width,index=Math.floor(u)*4
   assert(Math.abs(u%1-.5)<1e-5&&attr.uv.getY(b)===.5,p.name+' invalid swatch')
   assert.equal(data[index]*65536+data[index+1]*256+data[index+2],expected,p.name)
   const orm=m.metalnessMap.image.data
   assert.equal(orm[index+2],Math.round(original.metalness*255))
   if(m.roughnessMap.channel===1){
    const uv=src.attributes.uv
    const x=uv?uv.getX(a):Math.fround(attr.position.getX(b)*2)
    const y=uv?uv.getY(a):Math.fround(attr.position.getZ(b)*2+attr.position.getY(b)*.4)
    assert.equal(attr.uv1.getX(b),x,p.name+' steel U')
    assert.equal(attr.uv1.getY(b),y,p.name+' steel V')
   }else assert.equal(orm[index+1],Math.round(original.roughness*255))
  }
 }
}
const groups=o=>o.children.filter(c=>!c.isMesh)
const meshes=o=>o.children.filter(c=>c.isMesh)
function check(a,b){
 assert.equal(a.name,b.name)
 assert.equal(a.visible,b.visible,a.name)
 const parts=meshes(a),draws=meshes(b)
 assert.equal(draws.reduce((n,o)=>n+size(o.geometry),0),parts.reduce((n,o)=>n+size(o.geometry),0),a.name)
 for(const o of draws)compare(o,parts)
 const x=groups(a),y=groups(b)
 assert.equal(x.length,y.length)
 for(let i=0;i<x.length;i++)check(x[i],y[i])
}
for(const edition of ['Modern','Classic','Enamel']){
 const parts=createMastodon(edition,renderer,{batch:false})
 const viewer=createMastodon(edition,renderer)
 for(const [t,mode,opts] of [[0,'arms',{trunk:1}],[.555,'cannons',{}],
  [1,'arms',{curl:.28}],[1,'arms',{curl:0,holdShield:true}]]){
  for(const rig of [parts,viewer])rig.pose(t,mode,opts).updateMatrixWorld(true)
  check(parts.root,viewer.root)
 }
 console.log(edition,'packed triangles, normals, pigments, metalness and UVs match the source solids.')
}

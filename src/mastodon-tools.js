import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

// The skin, metal and emblems use independent solid layers. All dimensions
// are in the same units as the Ninja shoulder adapter.
export const H=Math.PI*.5
export const mix=T.MathUtils.lerp, ease=(t,a,b)=>T.MathUtils.smoothstep(t,a,b)
const materialTable={
 lacquer:[0x17171a,.37,.365], inset:[0x0d0d0f,.37,.43], crown:[0x29292c,.38,.34],
 socket:[0x1c1c1e,.64,.39], iron:[0x606064,.85,.42], nickel:[0x9e9ea0,.87,.37],
 steel:[0xd0d0d1,.86,.34], silver:[0xf4f3f1,.85,.29], brass:[0xeeb241,.62,.34],
 gold:[0xffd365,.54,.31], red:[0xd41227,.29,.3], crimson:[0xbe1427,.54,.37],
 border:[0xfffdfa,.43,.32],
 eye:[0x13e995,.35,.25], jade:[0x138b5e,.45,.24], abyss:[0x060608,.2,.49]
}
const aliases={Carbon:'lacquer',Core:'inset',Face:'crown',Pin:'nickel',Steel:'steel',Bore:'abyss',Onyx:'socket',Silver:'silver'}
export function metals(edition,renderer){
 const library={},modern=/modern|weather/i.test(edition),classic=/classic/i.test(edition)
 let grain
 if(modern){
  // A shared linear texture modulates steel roughness only. Fine rolled
  // grain follows the UVs, without washing out the paint and enamel.
  const dim=256,data=new Uint8Array(dim*dim*4)
  let seed=3055
  const noise=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296
  for(let y=0;y<dim;y++){
   const brushed=180+noise()*42
   let scratch=0
   for(let x=0;x<dim;x++){
    if(noise()<.002)scratch=-55
    scratch*=.92
    const n=brushed+scratch+noise()*32
    data.set([n,n,n,255],(y*dim+x)*4)
   }
  }
  grain=new T.DataTexture(data,dim,dim,T.RGBAFormat)
  grain.name='Mastodon • brushed steel'
  grain.wrapS=grain.wrapT=T.RepeatWrapping
  grain.magFilter=T.LinearFilter
  grain.minFilter=T.LinearMipmapLinearFilter
  grain.colorSpace=T.NoColorSpace
  grain.generateMipmaps=true
  grain.anisotropy=renderer?.capabilities?.getMaxAnisotropy?.()||1
  grain.needsUpdate=true
 }
 return function material(key){
  key=aliases[key]||key
  if(library[key])return library[key]
  const [color,mt,r]=materialTable[key]||materialTable.socket
  const brushed=mt>=.85
  const mat=new T.MeshStandardMaterial({
   name:'Mastodon • '+key, color,
   metalness:modern?mt:classic?(brushed?.79:.28):(brushed?.4:.1),
   roughness:modern?(brushed?r*1.17:r):classic?r*.95:r*.7,
   roughnessMap:brushed?grain||null:null,
   emissive:key==='eye'?0x00bc61:0,emissiveIntensity:.65
  })
  library[key]=mat
  return mat
 }
}
export function group(parent,name,x=0,y=0,z=0){
 const g=new T.Group()
 g.name='Mastodon • '+name
 g.position.set(x,y,z)
 parent?.add(g)
 return g
}
export function panel(w,h,c=.04){
 const a=w*.5,b=h*.5
 c=Math.min(c,a*.94,b*.94)
 return [[-a+c,b],[a-c,b],[a,b-c],[a,-b+c],[a-c,-b],[-a+c,-b],[-a,-b+c],[-a,b-c]]
}
export function scalePath(path,k,dx=0,dy=0){
 return path.map(([x,y])=>[x*k+dx,y*k+dy])
}
export function kit(material){
 function mesh(p,key,g,x,y,z){
  const m=new T.Mesh(g,material(key))
  m.position.set(x,y,z)
  m.name=p.name+' • '+key
  m.castShadow=m.receiveShadow=true
  p.add(m)
  return m
 }
 function shell(p,key,x,y,z,path,depth,r=.02){
  r=Math.min(r,depth*.39)
  const shape=new T.Shape(path.map(v=>new T.Vector2(...v)))
  const geom=new T.ExtrudeGeometry(shape,{depth:depth-2*r,bevelEnabled:r>0,bevelThickness:r,bevelSize:r,bevelSegments:1,curveSegments:2})
  return mesh(p,key,geom,x,y,z-depth*.5+r)
 }
 function box(p,key,x,y,z,w,h,d,r=.024,c=.03){
  r=Math.min(r,w*.16,h*.16,d*.16)
  return shell(p,key,x,y,z,panel(w-2*r,h-2*r,c),d,r)
 }
 function drum(p,key,x,y,z,r,d,axis='z',n=16,end=r){
  const m=mesh(p,key,new T.CylinderGeometry(end,r,d,n),x,y,z)
  if(axis==='x')m.rotation.z=-H
  if(axis==='z')m.rotation.x=H
  return m
 }
 function face(p,s,name,x=0,y=0,z=0){
  const g=group(p,name,x,y,z)
  g.rotation.y=s*H
  return g
 }
 function pin(p,x,y,z,r=.05){
  drum(p,'socket',x,y,z,r,.024,'z',10)
  drum(p,'nickel',x,y,z+.012,r*.75,.017,'z',6)
  drum(p,'inset',x,y,z+.023,r*.38,.009,'z',6)
 }
 return {box,shell,drum,face,pin,mesh}
}

// Pack all solid pigments into a nearest-filtered, single-row material
// lookup. Baked solid color and ORM use UV0, rolled metal keeps its own
// UV1. Seams remain exact regardless of distance, and each moving piece
// needs at most two draws plus an emissive lens.
export function consolidate(parent,renderer){
 const palette=new Map()
 parent.traverse(o=>{
  if(o.isMesh&&o.material.emissive.getHex()===0&&!palette.has(o.material))palette.set(o.material,palette.size)
 })
 function swatch(key,colorSpace){
  const data=new Uint8Array(palette.size*4)
  for(const [material,i]of palette){
   const rgb=material.color.getHex()
   data.set(key==='color'?[rgb>>16,rgb>>8&255,rgb&255,255]:
    [255,Math.round(material.roughness*255),Math.round(material.metalness*255),255],4*i)
  }
  const map=new T.DataTexture(data,palette.size,1)
  map.name='Mastodon • '+key
  map.colorSpace=colorSpace
  map.anisotropy=renderer?.capabilities?.getMaxAnisotropy?.()||1
  map.needsUpdate=true
  return map
 }
 const map=swatch('color',T.SRGBColorSpace)
 const orm=swatch('plate properties',T.NoColorSpace)
 const batches=new Map()
 function batch(material){
  if(!palette.has(material))return material
  const grain=material.roughnessMap
  if(!batches.has(grain)){
   if(grain)grain.channel=1
   batches.set(grain,new T.MeshStandardMaterial({
    name:grain?'Mastodon • milled':'Mastodon • enamel',
    map,metalness:1,metalnessMap:orm,
    roughness:grain ? .465 : 1,roughnessMap:grain||orm
   }))
  }
  return batches.get(grain)
 }
 function join(link){
  const buckets=new Map()
  for(const child of link.children){
   if(!child.isMesh){join(child);continue}
   const key=batch(child.material)
   if(child.material===key)continue
   const list=buckets.get(key)||[]
   list.push(child)
   buckets.set(key,list)
  }
  for(const [material,meshes] of buckets){
   const allIndexed=meshes.every(m=>m.geometry.index)
   const geometries=meshes.map(m=>{
    m.updateMatrix()
    // Hand geometry is shared between sides. Preserve its source pivot
    // coordinates when inserting independent sets of lookup coordinates.
    const g=m.geometry.index?(allIndexed?m.geometry.clone():m.geometry.toNonIndexed()):m.geometry
    g.applyMatrix4(m.matrix)
    const p=g.getAttribute('position')
    if(m.material.roughnessMap){
     if(g.attributes.uv)g.setAttribute('uv1',g.attributes.uv)
     else{
      const texture=new T.BufferAttribute(new Float32Array(p.count*2),2)
      for(let i=0;i<p.count;i++)texture.setXY(i,p.getX(i)*2,p.getZ(i)*2+p.getY(i)*.4)
      g.setAttribute('uv1',texture)
     }
    }
    const u=(palette.get(m.material)+.5)/palette.size
    const uv=new T.BufferAttribute(new Float32Array(p.count*2),2)
    for(let i=0;i<p.count;i++)uv.setXY(i,u,.5)
    g.setAttribute('uv',uv)
    m.removeFromParent()
    return g
   })
   const joined=new T.Mesh(geometries.length===1?geometries[0]:mergeGeometries(geometries),material)
   joined.name=link.name+' • '+material.name.split(' • ').pop()
   joined.castShadow=joined.receiveShadow=true
   link.add(joined)
  }
 }
 join(parent)
}

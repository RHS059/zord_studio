import * as T from 'three'

// Solid faceted castings. Each articulated body has a single batch per
// finish. The three local profile axes can be permuted by the caller.
export const xy=(u,v,d)=>[u,v,d], yz=(u,v,d)=>[d,u,v], zx=(u,v,d)=>[v,d,u]
const alloy={
 red:0xcc1532, cherry:0x980d2b, coral:0xef293b, wine:0x530f21, black:0x1b202e,
 gold:0xf2af3e, brass:0xb4702c, palegold:0xffdb86, dark:0x364252, iron:0x6f8191,
 steel:0xacaeb2, silver:0xd6e2ed, void:0x090f18, ruby:0xff240c, jade:0x28fbc2,
 blue:0x1552c3, azure:0x419ce8, navy:0x0e2766, yellow:0xffb216, amber:0xab5012, white:0xf5f4e8
}
const {Vector2:V2,Vector3:V3}=T
// Grain runs along the long axis of a locally projected plate. Vary only
// the reflected lobe so distant paint stays clean through the mip chain.
function rolled(paint=false){
 const n=256,bytes=new Uint8Array(n*n*4)
 let seed=817
 const rnd=()=>((seed=Math.imul(48271,seed)>>>0)/4294967296)
 for(let j=0;j<n;j++){
  let base=185+36*rnd()
  for(let i=0;i<n;i++){
   const k=4*(j*n+i)
   const ripple=7*Math.sin(i*.19+j*.25)*Math.sin(j*.08)
   bytes[k]=paint?85+79*rnd():base+22*rnd()
   bytes[k+1]=paint?168+65*rnd()+ripple:base+22*rnd()+9*Math.sin(i*.06+j)
   bytes[k+2]=bytes[k+3]=255
  }
 }
 const tex=new T.DataTexture(bytes,n,n)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.generateMipmaps=tex.needsUpdate=true
 tex.minFilter=T.LinearMipmapLinearFilter
 tex.magFilter=T.LinearFilter
 return tex
}
export function foundry(edition){
 const mats=new Map(),bins=new Map()
 let grain,coating
 const classic=edition==='Classic',modern=edition==='Modern'
 function material(key){
  if(mats.has(key))return mats.get(key)
  const metal=['gold','brass','palegold','iron','steel','silver'].includes(key)
  const m=new T.MeshStandardMaterial({
    name:key+' • Thunder alloy',color:(modern?weathered:alloy)[key]??key,
    metalness:classic?.26:metal?.89:key==='dark'?.59:.19,
    roughness:classic?.3:metal?(modern?.515:.39):modern?.535:.275
  })
  if(metal&&!classic)m.roughnessMap=grain??=rolled()
  if(modern&&!['ruby','jade','void'].includes(key)){
   m.roughnessMap??=coating??=rolled(true)
   m.bumpMap=m.roughnessMap
   m.bumpScale=metal?.025:.011
  }
  if(['ruby','jade'].includes(key)){m.emissive.copy(m.color);m.emissiveIntensity=.56}
  mats.set(key,m)
  return m
 }
 // Use the ring normal to handle mirrored mounting frames and reverse
 // extrusions. A broken profile gets triangulated before the sidewalls.
 function shell(node,key,rings,profile){
  if(!bins.has(node))bins.set(node,new Map())
  const byMat=bins.get(node)
  if(!byMat.has(key))byMat.set(key,[])
  const out=byMat.get(key),n=rings[0].length,a=rings[0],b=rings.at(-1)
  const normal=new V3(),v=new V3(),w=new V3()
  for(let i=0;i<n;i++)normal.add(v.fromArray(a[i]).cross(w.fromArray(a[(i+1)%n])))
  const flip=normal.dot(v.fromArray(b[0]).sub(w.fromArray(a[0])))<0
  const tri=(i,j,k)=>flip?out.push(...i,...k,...j):out.push(...i,...j,...k)
  for(let j=1;j<rings.length;j++)for(let i=0;i<n;i++){
   const u=rings[j-1],t=rings[j],k=(i+1)%n
   tri(u[i],u[k],t[k]);tri(u[i],t[k],t[i])
  }
  if(profile){
   const points=profile.map(([x,y])=>new V2(x,y))
   const reverse=T.ShapeUtils.isClockWise(points)
   for(let [i,j,k] of T.ShapeUtils.triangulateShape(points,[])){
    if(reverse)[j,k]=[k,j]
    tri(a[i],a[k],a[j]);tri(b[i],b[j],b[k])
   }
  }else for(let i=1;i<n-1;i++){tri(a[0],a[i+1],a[i]);tri(b[0],b[i],b[i+1])}
 }
 function plate(node,key,frame,points,base,face,edge=0){
  const [cx,cy]=points.reduce(([x,y],[u,v])=>[x+u/points.length,y+v/points.length],[0,0])
  const ring=(z,f=1)=>points.map(([x,y])=>frame(cx+(x-cx)*f,cy+(y-cy)*f,z))
  shell(node,key,edge?[ring(base),ring(face*.68+base*.32),ring(face,1-edge)]:[ring(base),ring(face)],points)
 }
 function pin(node,key,frame,x,y,r,base,face,n=8){
  const section=d=>Array.from({length:n},(_,i)=>{
   const a=i*2*Math.PI/n
   return frame(x+r*Math.cos(a),y+r*Math.sin(a),d)
  })
  shell(node,key,[section(base),section(face)])
 }
 function loft(node,key,frame,stations){
  shell(node,key,stations.map(([d,x,y,u,v,b=.28])=>{
   const p=u*(1-b),q=v*(1-b)
   return [[-p,-v],[p,-v],[u,-q],[u,q],[p,v],[-p,v],[-u,q],[-u,-q]].map(([a,h])=>frame(x+a,y+h,d))
  }))
 }
 function build(){
  for(const [node,batch] of bins)for(const [key,points] of batch){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(points,3))
   g.computeVertexNormals()
   const mat=material(key)
   if(mat.roughnessMap){
    const uv=[],norm=g.attributes.normal
    for(let i=0;i<norm.count;i++){
     const a=Math.abs(norm.getX(i)),b=Math.abs(norm.getY(i)),c=Math.abs(norm.getZ(i))
     uv.push(points[i*3+(a>b&&a>c?2:0)]*1.13,points[i*3+(b>a&&b>c?2:1)]*1.13)
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
   }
   const mesh=new T.Mesh(g,mat)
   mesh.name=node.name+' • '+key+' casting'
   mesh.userData.companion=mesh.castShadow=mesh.receiveShadow=true
   node.add(mesh)
  }
  bins.clear()
 }
 return {shell,plate,pin,loft,build}
}

// The packed Modern plates carry diffuse abrasion, relief and ORM on one
// registered atlas. Keep its narrow cuts, normals and anisotropic highlights.
// Suppress the broad white wear in albedo without drawing over the logos.
const weathered={
 ...alloy,ivory:0xc5c8c9,inset:0x1d222a,rubber:0x1e2834,pyrite:0xcd9041,green:0x06785e,teal:0x1079a0,orange:0xd7611c,
 red:0xa91728,cherry:0x741426,coral:0xc92330,wine:0x4c1321,
 gold:0xe2a448,brass:0x97612d,palegold:0xf0c374,black:0x252d3c,
 steel:0x89929f,silver:0xc1c9cf,blue:0x165397,yellow:0xdf9725
}
const bare=new Set(['gold','brass','palegold','pyrite','steel','silver','iron','dark'])
function plateShader(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
  #ifdef USE_MAP
   vec3 texel=texture2D(map,vMapUv).rgb;
   float ratio=dot(texel,vec3(.333))/max(.006,dot(diffuse,vec3(.333)));
   float shade=smoothstep(.12,.44,ratio);
   diffuseColor.rgb=mix(diffuse*(.71+.29*shade),min(texel,diffuse*1.36),.185);
  #endif`).replace('#include <roughnessmap_fragment>',`
   #include <roughnessmap_fragment>
   roughnessFactor=clamp(roughnessFactor,.29,.63);`)
}
// Tiger's single color atlas includes exposed steel, stripes and inlaid
// insignia together. Preserve its color blocks and attenuate chipped edges
// by sampling the coarser continuous undercoat beneath each fragment.
function tigerShader(shader){
 shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`
  #ifdef USE_MAP
   vec3 texel=texture2D(map,vMapUv).rgb;
   vec3 enamel=texture2D(map,vMapUv,1.4).rgb;
   diffuseColor.rgb*=mix(enamel,texel,.47);
  #endif`)
}
export function finishThunder(root,edition){
 if(edition!=='Modern')return
 const done=new Set()
 root.traverse(o=>{
  const m=o.material
  if(!o.isMesh||!m?.map||done.has(m))return
  if(m.name==='Tiger • Armor • plating'){
   m.normalScale?.setScalar(.52)
   m.onBeforeCompile=tigerShader
   m.needsUpdate=true
   done.add(m)
   return
  }
  const key=m.name.split(/[ .]/)[0]
  if(!Object.hasOwn(weathered,key)||/\/ Modern|Thunder alloy/.test(m.name))return
  done.add(m)
  m.color.setHex(weathered[key])
  m.metalnessMap=null
  m.metalness=bare.has(key)?.895:.23
  m.normalScale?.setScalar(.53)
  m.onBeforeCompile=plateShader
  m.needsUpdate=true
 })
}

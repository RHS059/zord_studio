import {BufferGeometry, Color, Float32BufferAttribute, Matrix4, Mesh, MeshStandardMaterial} from 'three'

// The forelegs nest behind the chin. The rear legs swing up to become the
// black shoulder castings. Each travels on a sliding crosshead, so the gap
// between the moving socket and its seat changes even in the animal stride.
const fittings=new WeakMap()
const sides=12, arc=2*Math.PI/sides
const ring=Array.from({length:sides},(_,i)=>[Math.cos(i*arc),Math.sin(i*arc)])
const planes=ring.map(([y,z],i)=>{
 const [v,w]=ring[(i+1)%sides]
 return [(y+v)/(1+Math.cos(arc)),(z+w)/(1+Math.cos(arc))]
})
const metal=new MeshStandardMaterial({vertexColors:true,roughness:.39,metalness:.51})
const steel=0x9fa9b8, iron=0x424b5b, brass=0xe0a633, seal=0x202633
// Lathed, stepped end shoes, a silver shaft and a dark guide lip. Only
// the exposed slide between the end shoes changes length.
function collar(parent,name,r){
 const pos=[],col=[],idx=[]
 const profile=[[0,1,iron],[.14,1,steel],[.19,.92,seal],[.25,.90,brass],[.31,.90,iron],
  [.37,.76,steel],[.67,.76,seal],[.73,.88,iron],[.84,.88,steel],[.88,1,iron],[1,1]]
 const vertex=(x,i,rad,c)=>{
  const [y,z]=ring[i%sides]
  pos.push(x,y*rad*r,z*rad*r)
  col.push(c.r,c.g,c.b)
 }
 for(let j=1;j<profile.length;j++){
  const [x0,r0,tint]=profile[j-1],[x1,r1]=profile[j],c=new Color(tint),start=pos.length/3
  for(let i=0;i<sides;i++){vertex(x0,i,r0,c);vertex(x1,i,r1,c)}
  for(let i=0;i<sides;i++){
   const a=start+2*i,b=start+2*((i+1)%sides)
   idx.push(a,b,a+1,b,b+1,a+1)
  }
 }
 for(let end=0;end<=1;end++){
  const a=pos.length/3,c=new Color(iron)
  for(let i=0;i<sides;i++)vertex(end,end?i:sides-i,1,c)
  for(let i=2;i<sides;i++)idx.push(a,a+i-1,a+i)
 }
 const geo=new BufferGeometry()
 geo.setAttribute('position',new Float32BufferAttribute(pos,3))
 geo.setAttribute('color',new Float32BufferAttribute(col,3))
 geo.setIndex(idx);geo.computeVertexNormals();geo.computeBoundingBox()
 const mesh=new Mesh(geo,metal)
 mesh.name=name;mesh.userData.noPick=true
 mesh.visible=false;mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
 return (s,y,z,l,h)=>{
  mesh.visible=h>l+.0001&&Number.isFinite(l+h)
  if(mesh.visible){
   mesh.position.set(s*l,y,z)
   mesh.scale.x=s*(h-l)
   mesh.updateMatrixWorld()
  }
 }
}

// Clip each potential contact triangle to the full polygonal end shoe.
// A single centre ray can miss the beveled inner wall, causing either a
// floating pin or an embedded lip. Reuse the same scratch buffers per rig.
function contactSolver(){
 let a=new Float64Array(48),b=new Float64Array(48)
 return function contact(parts,s,y,z,r,outside,limit=Infinity){
  let stop=outside?Infinity:-Infinity
  for(const {points:p,indices} of parts)for(let i=0;i<indices.length;i+=3){
   const j=3*indices[i],k=3*indices[i+1],l=3*indices[i+2]
   const y1=p[j+1]-y,y2=p[k+1]-y,y3=p[l+1]-y
   if(Math.min(y1,y2,y3)>r||Math.max(y1,y2,y3)<-r)continue
   const z1=p[j+2]-z,z2=p[k+2]-z,z3=p[l+2]-z
   if(Math.min(z1,z2,z3)>r||Math.max(z1,z2,z3)<-r)continue
   const x1=p[j]*s,x2=p[k]*s,x3=p[l]*s
   if(Math.max(x1,x2,x3)<0||Math.min(x1,x2,x3)>limit)continue
   if(outside?Math.min(x1,x2,x3)>=stop:Math.max(x1,x2,x3)<=stop)continue
   a[0]=x1;a[1]=y1;a[2]=z1
   a[3]=x2;a[4]=y2;a[5]=z2
   a[6]=x3;a[7]=y3;a[8]=z3
   let n=9
   for(let h=0;h<planes.length&&n;h++){
    const [v,w]=planes[h]
    let count=0,prev=n-3,d=v*a[prev+1]+w*a[prev+2]-r
    for(let m=0;m<n;m+=3){
     const e=v*a[m+1]+w*a[m+2]-r
     if((d<=0)!==(e<=0)){
      const t=d/(d-e)
      for(let u=0;u<3;u++)b[count++]=a[prev+u]+t*(a[m+u]-a[prev+u])
     }
     if(e<=0){b[count++]=a[m];b[count++]=a[m+1];b[count++]=a[m+2]}
     prev=m;d=e
    }
    const tmp=a;a=b;b=tmp;n=count
   }
   for(let m=0;m<n;m+=3)stop=outside?Math.min(stop,a[m]):Math.max(stop,a[m])
  }
  return stop
 }
}

function stock(part){
 return part.children.filter(o=>o.isMesh&&!o.userData.noPick).map(o=>{
  const a=o.geometry.attributes.position
  const points=new Float32BufferAttribute(new Float32Array(3*a.count),3)
  return {points:points.array,indices:o.geometry.index.array,move(matrix){
   if(a.isInterleavedBufferAttribute){for(let i=0;i<a.count;i++)points.copyAt(i,a,i)}
   else points.array.set(a.array)
   points.applyMatrix4(matrix)
  }}
 })
}
export function installBearCollars(root){
 if(fittings.has(root))return
 const get=name=>root.getObjectByName(name)
 const bear=get('Bear'),frog=get('Frog')
 if(!bear||!frog)return
 const contact=contactSolver(),carriage=get('Bear_•_slide_carriage'),face=get('Bear_•_face_slide')
 const parts=new Map(),mat=new Matrix4()
 function track(part){
  const mesh=stock(part)
  parts.set(part,{mesh,previous:null})
  return mesh
 }
 const shell=[...track(bear),...track(carriage),...track(face)]
 const arms=[],hips=[]
 for(const side of ['L','R']){
  const s=side==='L'?1:-1
  const rear=get('Bear_•_haunch_'+side),front=get('Bear_•_foreleg_'+side)
  const leg=track(front),plate=track(rear),body=[...shell,...leg]
  const bearing=collar(bear,'Shoulder crosshead '+side,.145)
  const hub=collar(bear,'Foreleg trunnion '+side,.089)
  arms.push(()=>{
   const y=.10,z=-.67
   bearing(s,y,z,contact(body,s,y,z,.145,false),contact(plate,s,y,z,.145,true))
   // The forward bearing travels in a short vertical slot as the
   // guide lip crosses the upper edge of the yellow socket.
   const p=front.position.clone().applyMatrix4(carriage.matrix),w=p.z-.28
   let v=p.y+.10
   for(let i=0;i<8;i++,v-=.04){
    const seat=contact(leg,s,v,w,.089,true)
    const base=contact(shell,s,v,w,.089,false,seat)
    if(Number.isFinite(base+seat)&&base+.0001<seat){hub(s,v,w,base,seat);return}
   }
   hub(s,v,w,0,0)

  })
  const hip=get('Hip_•_'+side),slide=collar(frog,'Pelvic cross-slide '+side,.124)
  hips.push(()=>{
   const {x,y,z}=hip.position
   const seated=Math.abs(y+.203)<.001&&Math.abs(z-.767)<.001&&Math.abs(hip.quaternion.y)+Math.abs(hip.quaternion.z)<.001
   slide(s,y,z,.695,seated?x*s-.093:0)
  })
 }
 fittings.set(root,()=>{
  for(const hip of hips)hip()
  let changed=false
  for(const [part,item] of parts){
   mat.identity()
   for(let o=part;o!==bear;o=o.parent){
    o.updateMatrix();mat.premultiply(o.matrix)
   }
   if(item.previous?.equals(mat))continue
   if(!item.previous)item.previous=new Matrix4()
   item.previous.copy(mat)
   for(const m of item.mesh)m.move(mat)
   changed=true
  }
  if(changed)for(const arm of arms)arm()
 })
 updateBearCollars(root)
}
export function updateBearCollars(root){fittings.get(root)?.()}

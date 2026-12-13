import {finishThunder} from './thunder-metal.js'
import {refineBoot} from './thunder-boots.js'
import {refineLion} from './thunder-lion.js'
import {refineFirebird} from './thunder-firebird.js'
import {refineDragon} from './thunder-dragon.js'
import * as T from 'three'
import {installDragonBay} from './dragon-bay.js'
const names=['Lion','Unicorn','Griffin','Firebird']
const rigs=new WeakMap()
export function updateCompanions(root){
 const update=rigs.get(root)
 if(update)for(const step of update)step()
}
// A fitted elastomer between two independent articulated castings. Each
// perimeter sample lands on the two actual surfaces, rather than running
// a post through the middle of the joint when it bends.
function jointSeal(parent,head,skin,label){
 const lower=parent.children.filter(o=>o.isMesh&&!o.userData.companion)
 const upper=head.children.filter(o=>o.isMesh)
 const n=10,rows=9,mesh=new T.BufferGeometry(),points=new T.BufferAttribute(new Float32Array(n*rows*3),3)
 mesh.setAttribute('position',points)
 const faces=[],color=[]
 for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
  const a=j*n+i,b=j*n+(i+1)%n
  if(j<rows-1)faces.push(a,b,b+n,b+n,a+n,a)
  const c=(j===1||j===7)?.47:j%2?.173:.028
  color.push(c*.92,c,c*1.066)
 }
 for(let i=1;i<n-1;i++){const p=n*(rows-1);faces.push(0,i+1,i,p,p+i,p+i+1)}
 mesh.setIndex(faces);mesh.setAttribute('color',new T.Float32BufferAttribute(color,3))
 const o=new T.Mesh(mesh,skin)
 o.name=label+' • flexible socket';o.castShadow=o.receiveShadow=o.userData.companion=true
 parent.add(o)
 const A=new T.Vector3(),B=new T.Vector3(),axis=new T.Vector3(),d=new T.Vector3(),u=new T.Vector3(),v=new T.Vector3()
 const a=new T.Vector3(),b=new T.Vector3(),q=new T.Vector3(),ray=new T.Raycaster(),inverse=new T.Matrix4(),last=new T.Matrix4(),rel=new T.Matrix4()
 function update(){
  parent.updateWorldMatrix(true,false);head.updateWorldMatrix(false,false)
  inverse.copy(parent.matrixWorld).invert();rel.multiplyMatrices(inverse,head.matrixWorld)
  if(rel.equals(last))return
  last.copy(rel)
  for(const m of [...lower,...upper])m.updateWorldMatrix(false,false)
  A.set(0,1.368,.131).applyMatrix4(parent.matrixWorld);B.set(0,.229,.011).applyMatrix4(head.matrixWorld)
  axis.subVectors(B,A).normalize()
  u.set(1,0,0).transformDirection(parent.matrixWorld)
  v.crossVectors(axis,u).normalize()
  for(let i=0;i<n;i++){
   const theta=2*Math.PI*i/n
   d.copy(u).multiplyScalar(.286*Math.cos(theta)).addScaledVector(v,.124*Math.sin(theta))
   ray.set(b.copy(B).add(d),q.copy(axis).negate())
   const p0=ray.intersectObjects(lower,false)[0]
   ray.set(a.copy(A).add(d),axis)
   const p1=ray.intersectObjects(upper,false)[0]
   if(p0)a.copy(p0.point);else a.addScaledVector(axis,.213)
   if(p1)b.copy(p1.point);else b.addScaledVector(axis,-.293)
   for(let j=0;j<rows;j++){
    q.lerpVectors(a,b,j/(rows-1))
    if(j>0&&j<rows-1)q.addScaledVector(d,j%2?.041:-.088)
    q.applyMatrix4(inverse);points.setXYZ(j*n+i,q.x,q.y,q.z)
   }
  }
  points.needsUpdate=true;mesh.computeVertexNormals();mesh.computeBoundingBox();mesh.computeBoundingSphere()
 }
 return update
}
// The original pivots stay with their donor in every assembly. Prepare
// these physical parts before Special records its immutable inventory.
export function prepareThunderStock(root,unit,edition){
 if(edition==='Classic')return
 if(unit==='Thunder')refineDragon(root.getObjectByName('Dragon'),edition,compact)
 const firebird=root.getObjectByName('Firebird')
 if(firebird)rigs.set(root,[refineFirebird(firebird,edition)])
 if(edition!=='Classic')compactArmor(root)
 for(const n of ['Unicorn','Griffin']){
  const b=root.getObjectByName(n)
  if(b)refineBoot(b,edition,root)
 }
 refineLion(root,edition,unit)
}
function compactArmor(root){
 root.traverse(o=>{
  if(!o.isMesh||!/(?:Unicorn|Griffin|Lion)/.test(o.parent.name)||/Fist|Radial|Ulnar|Wrist/.test(o.parent.name))return
  compact(o.geometry,.0325,.8)
 })
}
export function augmentCompanions(root,unit,edition){
 if(!root||rigs.has(root))return
 if(unit==='MegaTiger'||unit==='Thunder'||names.includes(unit)||['Dragon','Dragon-Warrior','Warrior','Helmet','Neck'].includes(unit))finishThunder(root,edition)
 if(unit==='MegaTiger'){prepareThunderStock(root,unit,edition);if(!rigs.has(root))rigs.set(root,[]);return}
 const dragon=root.getObjectByName('Dragon')
 if(dragon){
  refineDragon(dragon,edition,compact)
  const bay=installDragonBay(dragon,edition)
  if(bay)rigs.set(root,[bay])
 }
 const firebird=root.getObjectByName('Firebird')
 if(!names.includes(unit)&&unit!=='Thunder'&&unit!=='Helmet')return
 const classic=edition==='Classic',modern=edition==='Modern',drivers=rigs.get(root)||[]
 if(firebird&&!classic)drivers.push(refineFirebird(firebird,edition))
 rigs.set(root,drivers)
 // Leave the Red Dragon rig, complete hand articulations and material seams
 // alone. Use recovered triangles on sockets and exposed armor edges.
 if(!classic)compactArmor(root)
 const paint=new Map()
 const iron=0x434c5d,black=0x171d28,pit=0x0a0e15,brass=0xc08b32,gold=0xf5bf56,silver=0xc2c9cd
 const red=0xc61524,azure=0x459dd0,ruby=0xff2415
 function finish(c){
  if(!paint.has(c)){
   const mat=new T.MeshStandardMaterial({name:'Thunder inset '+c.toString(16),color:c,metalness:classic?.32:.648,roughness:c===pit?.58:modern?.39:.29})
   if(c===ruby){mat.emissive.setHex(0xff1204);mat.emissiveIntensity=.97}
   paint.set(c,mat)
  }
  return paint.get(c)
 }
 let owner,part
 const put=(n,c,g)=>{
   const o=new T.Mesh(g,finish(c))
   o.name=owner+' • '+n;o.castShadow=o.receiveShadow=o.userData.companion=true
   part.add(o);return o
 }
 // Axes follow the local glTF pivots. Shapes carry an inset return on the
 // outer edge. Back-facing pieces use the opposite winding.
 function plate(n,c,axis,xy,base,top,e=0){
  const pts=xy.map(([x,y])=>new T.Vector2(x,y))
  if(T.ShapeUtils.isClockWise(pts))pts.reverse()
  const N=pts.length,face=T.ShapeUtils.triangulateShape(pts,[]),A=[],idx=[],avg=pts.reduce((s,a)=>s.add(a),new T.Vector2()).divideScalar(N)
  const rings=e?[[base,1],[T.MathUtils.lerp(base,top,.68),1],[top,1-e]]:[[base,1],[top,1]]
  for(let j=0;j<rings.length;j++){
   const [z,f]=rings[j]
   for(let i=0;i<N;i++){
    const {x,y}=avg.clone().lerp(pts[i],f)
    A.push(...(axis===2?[x,y,z]:axis===1?[y,z,x]:[z,x,y]))
    const a=j*N+i,b=j*N+(i+1)%N
    if(j)idx.push(a-N,b-N,b,a-N,b,a)
   }
  }
  const k=(rings.length-1)*N
  for(let [a,b,c0] of face)idx.push(c0,b,a,a+k,b+k,c0+k)
  if(base>top)idx.reverse()
  const temp=new T.BufferGeometry()
  temp.setAttribute('position',new T.Float32BufferAttribute(A,3));temp.setIndex(idx)
  const g=temp.toNonIndexed();temp.dispose();g.computeVertexNormals()
  return put(n,c,g)
 }
 const pad=(n,c,x,y,z,w,h,d)=>{const o=put(n,c,new T.BoxGeometry(w,h,d));o.position.set(x,y,z);return o}
 const pin=(n,c,x,y,z,r,d,axis=0,segments=10)=>{
  const o=put(n,c,new T.CylinderGeometry(r,r,d,segments));o.position.set(x,y,z)
  if(axis===0)o.rotateZ(Math.PI/2);else if(axis===2)o.rotateX(Math.PI/2)
  return o
 }
 for(const n of names){
  owner=n
  const base=root.getObjectByName(n)
  if(!base)continue
  const node=k=>base.getObjectByName(n+'_•_'+k)
  const signs=[-1,1]
  // Keep the source lacquer, but treat polished metal and cut lenses
  // separately. This preserves the wear maps in the weathered edition.
  base.traverse(o=>{
   if(!o.isMesh)return
   const mat=o.material,k=mat.name.split(' ')[0]
   if(k==='ruby'){mat.emissive.setHex(0xf21003);mat.emissiveIntensity=.68}
  })
  if(n==='Griffin'||n==='Unicorn'){
   const griff=n==='Griffin',trim=griff?gold:azure
   const neck=node('lift_neck'),head=node('level_head')
   if(!neck||!head)continue
   if(!classic)refineBoot(base,edition,root)
   const seal=new T.MeshStandardMaterial({name:n+' • graphite throat',vertexColors:true,metalness:.52,roughness:.41,flatShading:true})
   drivers.push(jointSeal(neck,head,seal,n))
   // The boot yoke has an open pass-through for the foot. Keep the
   // apron below the swept radius and fix the axle at its two ends.
   part=neck
   for(const s of signs)pin('pivot washer '+s,iron,.5357*s,0,0,.182,.011,0,6)
   part=node('raise_chassis')
   plate('trunnion shield',black,2,[[-.541,.153],[-.541,.449],[0,.501],[.541,.449],[.541,.153],[.391,.081],[-.391,.081]],.644,.731,.063)
   plate('trunnion trim',trim,2,[[-.472,.17],[-.455,.39],[0,.443],[.455,.39],[.472,.17],[0,.132]],.732,.758)
   plate('trunnion recess',pit,2,[[-.421,.195],[-.41,.355],[0,.391],[.41,.355],[.421,.195],[0,.161]],.76,.789)
   for(let i=0;i<3;i++)pad('socket vane '+i,iron,0,.209+i*.069,.807,.742-i*.026,.03,.036).rotateX(.16)
   const s=griff?1:-1
   pin('axle bezel',iron,.959*s,0,0,.271,.029,0,12)
   pin('axle cap',red,.983*s,0,0,.204,.017,0,12)
   pin('axle hub',brass,1.001*s,0,0,.094,.016,0,8)
  }
  if(n==='Lion'){
   part=base
   // Stepped retaining ring, interrupted by eight flush retaining locks.
   for(let k=0;k<8;k++){
    let a=(k+.5)*Math.PI/4,x=Math.cos(a),y=Math.sin(a)
    const slot=(r,t)=>[x*r+y*t,y*r-x*t]
    plate('dial lock '+k,brass,2,[slot(.629,-.064),slot(.712,-.084),slot(.712,.084),slot(.629,.064)],1.844,1.889,.18)
    pin('dial bolt '+k,black,.671*x,.671*y,1.9,.027,.02,2,6)
   }
   for(const s of signs){
    const mirror=pts=>pts.map(([x,y])=>[s*x,y])
    part=base
    const start=base.children.length
    plate('inner shoulder '+s,black,2,mirror([[1.568,.113],[1.637,.695],[1.777,.695],[1.814,.18]]),.694,.903,.084)
    for(let j=0;j<3;j++)pad('shoulder pleat '+s+' '+j,iron,(1.713-j*.008)*s,.249+j*.158,.922,.152,.076,.034)
    const sleeve=base.children.slice(start).map(p=>[p,p.position.z])
    const paw=node('Paw_'+s)
    drivers.push(()=>{const h=1-T.MathUtils.smoothstep(Math.abs(paw.position.x),2.46,2.562);for(const [o,z] of sleeve){o.position.z=z+.396*h;o.position.x=(o.userData.restX??=o.position.x)-s*.058*h}})
    part=paw
    pad('collar stop '+s,iron,-.531*s,1.997,-.132,.029,.079,.151)
    part=node('Gilt_panel_'+s)
    // A pair of flexible channels behind the gilded pauldron take up
    // the sideways travel between the shield and the arm shell.
    for(let i=0;i<2;i++){
     let m=pad('panel backing '+s+' '+i,black,(i*.269-.13)*s,.278,0,.143,.537,1)
     const shell=part
     drivers.push(()=>{
      const end=.112,start=.723-shell.position.z
      m.position.z=(end+start)/2
      m.scale.z=Math.max(.001,end-start)
     })
    }
    part=node('Gauntlet_'+s)
    // A soft liner at the floor of this cup, inside the parked fist.
    pad('palm stop '+s,iron,-.198*s,-1.542,.34,.146,.028,.105)
    // While the fist is parked, a deep shutter closes over its knuckles.
    // As the gauntlet leaves the vehicle the rear hinge swings right over,
    // and a second hinge counter-rotates the shutter onto the forearm.
    const gauntlet=part
    const elbow=new T.Group(),cover=new T.Group()
    elbow.name='Lion shutter hinge '+s;cover.name='Lion shutter leaf '+s
    gauntlet.add(elbow);elbow.add(cover)
    elbow.position.set(.552*s,-1.769,0);cover.position.set(-.114*s,-.814,0)
    part=elbow
    plate('shutter carrier '+s,black,2,mirror([[-.16,-.778],[-.16,-.182],[-.075,-.066],[-.038,-.091],[-.101,-.178],[-.101,-.752]]),-.419,.419,.045)
    part=gauntlet
    const bearing=pin('shutter rocker '+s,iron,.552*s,-1.769,0,.102,.664,2,8).geometry
    // Flat on the underside bears on the same ground plane as the skids.
    const race=bearing.attributes.position
    for(let i=0;i<race.count;i++)race.setX(i,s*Math.min(s*race.getX(i),.059))
    bearing.computeVertexNormals()
    for(let side of signs){
     const flap=new T.Group()
     flap.name='Lion shutter cheek '+s+' '+side
     const z=.444*side
     flap.position.set(-(side===1?.046:.078)*s,0,z);elbow.add(flap)
     part=flap
     plate('shutter cheek '+s+' '+side,black,2,mirror([[0,-.759],[-.782,-.759],[-.728,-.283],[-.517,-.193],[-.104,-.194],[0,-.209]]),-.012,.012)
     part=elbow
     pad('cheek tie '+s+' '+side,brass,-.096*s,-.774,z,.118,.028,.059)
     drivers.push(()=>{flap.rotation.y=-s*side*Math.PI*.5*T.MathUtils.smoothstep(Math.abs(gauntlet.position.x),1.936,2.09)})
    }
    part=cover
    pin('shutter pivot '+s,brass,0,0,0,.059,.89,2,8)
    plate('shutter '+s,iron,1,[[-.435,-.033],[-.465,-.736],[-.329,-.884],[.329,-.884],[.465,-.736],[.435,-.033]].map(([z,x])=>[z,s*x]),-.055,-.167,.093)
    plate('shutter rim '+s,gold,1,[[-.364,-.112],[-.392,-.699],[-.264,-.815],[.264,-.815],[.392,-.699],[.364,-.112]].map(([z,x])=>[z,s*x]),-.168,-.207,.062)
    plate('shutter grille '+s,black,1,[[-.311,-.196],[-.321,-.672],[-.224,-.756],[.224,-.756],[.321,-.672],[.311,-.196]].map(([z,x])=>[z,s*x]),-.208,-.224)
    for(let j=0;j<4;j++)pad('shutter vent '+s+' '+j,j===3?brass:iron,(-.274-.125*j)*s,-.25,0,.063,.049,.552-j*.024)
    drivers.push(()=>{
     const f=T.MathUtils.smoothstep(Math.abs(gauntlet.position.x),1.545,2.415)
     elbow.rotation.z=s*Math.PI*f
     cover.rotation.z=-s*Math.PI*.5*T.MathUtils.smoothstep(f,.695,.999)
    })
   }
  }
 }
 if(!classic)refineLion(root,edition,unit)
 updateCompanions(root)
}
// Remove redundant edge loops on small cast details. Split normal and UV
// vertices retain their own shading. Reject every collapse which would
// change the topology of the casting or turn an adjacent triangle inward.
export function compact(g,span=.025,maxTilt=.6){
 const pos=g.attributes.position,idx=g.index?.array
 if(!idx||idx.length<60)return 0
 const points=[],lookup=new Map(),v=[],tris=[],adj=[],ordered=[]
 for(let i=0;i<pos.count;i++){
  const p=new T.Vector3().fromBufferAttribute(pos,i)
  const key=Math.round(p.x*1e5)+','+Math.round(p.y*1e5)+','+Math.round(p.z*1e5)
  let k=lookup.get(key);if(k==null){k=points.length;lookup.set(key,k);points.push(p);adj.push(new Set())}
  v.push(k)
 }
 const normal=([a,b,c])=>new T.Vector3().subVectors(points[b],points[a]).cross(new T.Vector3().subVectors(points[c],points[a])).normalize()
 for(let i=0;i<idx.length;i+=3){
   const f=[v[idx[i]],v[idx[i+1]],v[idx[i+2]]];const n=tris.length
   tris.push(f)
   for(let j=0;j<3;j++){
    const a=f[j],b=f[(j+1)%3];adj[a].add(n)
    let d=points[a].distanceToSquared(points[b])
    if(a<b&&d<span*span)ordered.push([d,a,b])
   }
 }
 ordered.sort((a,b)=>a[0]-b[0])
 const locked=new Set(),remap=new Map()
 function collapse(a,b){
  if(locked.has(a)||locked.has(b)||adj[a].size<3||adj[b].size<3)return false
  const fan=new Set(),removed=[]
  for(const t of adj[a]){
   const f=tris[t]
   if(f.includes(b)){removed.push(t)}
   else{
    const next=f.map(k=>k===a?b:k)
    if(normal(f).dot(normal(next))<maxTilt)return false
   }
   for(const k of f)if(k!==a&&k!==b)fan.add(k)
  }
  if(removed.length!==2||normal(tris[removed[0]]).dot(normal(tris[removed[1]]))<.2)return false
  for(const t of adj[b]){
    const f=tris[t];if(f.includes(a))continue
    if(f.every(k=>k===b||fan.has(k)))return false
  }
  for(const t of adj[a]){
   const f=tris[t]
   if(f.includes(b)){
    for(const k of f)if(k!==a)adj[k].delete(t)
    tris[t]=null
   }else{
    f[f.indexOf(a)]=b;adj[b].add(t)
   }
  }
  remap.set(a,b);locked.add(a);locked.add(b);return true
 }
 for(const [_,a,b]of ordered)if(!collapse(a,b))collapse(b,a)
 if(!remap.size)return 0
 const out=[]
 for(let j=0;j<tris.length;j++)if(tris[j])out.push(idx[3*j],idx[3*j+1],idx[3*j+2])
 for(let i=0;i<v.length;i++)if(remap.has(v[i])){
  const q=points[remap.get(v[i])]
  pos.setXYZ(i,q.x,q.y,q.z)
 }
 g.setIndex(out);pos.needsUpdate=true
 return (idx.length-out.length)/3
}

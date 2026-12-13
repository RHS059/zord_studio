import {BufferGeometry,Float32BufferAttribute,Mesh,MeshStandardMaterial} from 'three'

// Measurements are in the authored face slide (+Z is forward). The slide,
// jaw, swinging bit and their animation tracks are shared by all three skins.
const fitted=new WeakSet()
const glass=new MeshStandardMaterial({name:'Bear • ruby optic',color:0xea001b,emissive:0x950009,roughness:.2,metalness:.14})
const gasket=new MeshStandardMaterial({name:'Bear • socket',color:0x1a1117,roughness:.51,metalness:.31})
const steel=new MeshStandardMaterial({name:'Bear • teeth',color:0xdce2e9,roughness:.33,metalness:.87})

function shell(){
 const positions=[],indices=[]
 function triangle(a,b,c){
  const i=positions.length/3
  positions.push(...a,...b,...c)
  indices.push(i,i+1,i+2)
 }
 function bridge(outer,inner,edge=-1,trim){
  for(let i=0;i<outer.length;i++){
   const j=(i+1)%outer.length
   const emit=i===edge?trim.triangle:triangle
   emit(outer[i],outer[j],inner[j])
   emit(outer[i],inner[j],inner[i])
  }
 }
 function cap(points){
  for(let i=2;i<points.length;i++)triangle(points[0],points[i-1],points[i])
 }
 function geometry(){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(positions,3))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingBox()
  return g
 }
 return {bridge,cap,triangle,geometry}
}

function add(parent,part,material){
 const mesh=new Mesh(part.geometry(),material)
 mesh.name=material.name
 mesh.castShadow=mesh.receiveShadow=true
 parent.add(mesh)
}

// Each old black surround shares a primitive with either the throat (PBR)
// or the crown inlay (toy). Keep the original UVs and only retire the two
// isolated five-sided surrounds between these Y stations.
function removeSurround(mesh){
 const g=mesh.geometry.clone(),p=g.attributes.position,idx=g.index.array,keep=[]
 for(let i=0;i<idx.length;i+=3){
  const y=p.getY(idx[i])
  if(y<.34||y>.55)keep.push(idx[i],idx[i+1],idx[i+2])
 }
 g.setIndex(keep)
 mesh.geometry=g
}

function eyes(face,optic,classic){
 const rim=shell(),well=shell(),lenses=shell()
 for(const side of [-1,1]){
  // The temple slopes away from the snout. The cut edge of the cheek
  // returns inward to a dark seat, with the glass behind the entire lip.
  const mirror=points=>side>0?points.reverse():points.map(([x,y,z])=>[-x,y,z])
  const cheek=mirror([[.168,.455,.553],[.491,.472,.419],[.608,.391,.319],[.565,.303,.352],[.289,.276,.628]])
  const path=[[.216,.400],[.465,.450],[.520,.403],[.469,.344],[.311,.336]]
  const ring=(w,h,depth)=>mirror(path.map(([u,v])=>{
   const x=.367+(u-.367)*w,y=.391+(v-.391)*h
   return [x,y,.688-.574*x-.37*(y-.4)+depth]
  }))
  const edge=ring(1.09,1.20,.028),lip=ring(1.05,1.11,.034)
  const seat=ring(.97,.89,.011),lens=ring(.93,.85,0)
  const brow=side>0?3:0
  rim.bridge(cheek,edge,brow,well)
  rim.bridge(edge,lip,brow,well)
  well.bridge(lip,seat)
  well.bridge(seat,lens)
  lenses.cap(lens)
 }
 optic.material=glass
 optic.geometry=lenses.geometry()
 add(face,well,gasket)
 add(face,rim,new MeshStandardMaterial({name:'Bear • cheek plates',color:classic?0xffac07:0xefaa39,metalness:.22,roughness:classic ? .24 : .39}))
}

// Beveled transverse sections progress from the jaw pivot towards the nose.
function casting(part,sections){
 let previous
 for(const [z,w,y,d,x=0] of sections){
  const b=.007
  const row=[[w,y-b,z],[w-b,y,z],[-w+b,y,z],[-w,y-b,z],
   [-w,y-d+b,z],[-w+b,y-d,z],[w-b,y-d,z],[w,y-d+b,z]]
  if(x)for(const v of row)v[0]+=x
  if(previous)part.bridge(previous,row)
  else part.cap(row.slice().reverse())
  previous=row
 }
 part.cap(previous)
}

// The black flexible liner extends up to the hinge. A continuous dark
// bite remains visible even as the mandible rotates away from the skull.
function liner(){
 const inner=shell()
 casting(inner,[[.043,.425,-.014,.054],[.194,.373,-.074,.069],
  [.447,.329,-.139,.075],[.654,.241,-.181,.061],[.756,.191,-.208,.062]])
 return inner.geometry()
}

// Tapered, individually chamfered steel teeth, with roots buried in their
// own jaw. The lower row closes behind the upper and inside the curved bit.
function teeth(upper){
 const teeth=shell()
 function tooth(x,y,z,w,d,h){
  const ring=(f,t)=>{
   const p=[[.8,1],[1,.7],[1,-.7],[.8,-1],[-.8,-1],[-1,-.7],[-1,.7],[-.8,1]]
   const row=p.map(([u,v])=>[x+u*w*f,y+h*t,z+v*d*f])
   return h>0?row:row.reverse()
  }
  const root=ring(1,0),flank=ring(.37,.94),tip=ring(.25,1)
  teeth.bridge(root,flank)
  teeth.bridge(flank,tip)
  teeth.cap(tip)
  teeth.cap(root.reverse())
 }
 if(upper)casting(teeth,[[.527,.301,-.005,.039],[.670,.291,-.015,.044],
  [.876,.204,-.025,.049],[.947,.161,-.035,.036]])
 else casting(teeth,[[.723,.212,-.195,.059],[.798,.194,-.206,.062],[.819,.176,-.215,.045]])
 for(const side of [-1,1]){
  if(upper){
   tooth(side*.153,-.049,.866,.048,.052,-.105)
   tooth(side*.253,-.040,.650,.039,.052,-.074)
  }else{
   tooth(side*.148,-.233,.766,.041,.032,.101)
   casting(teeth,[[.401,.036,-.111,.075,side*.297],
    [.525,.042,-.136,.075,side*.253],[.636,.039,-.163,.071,side*.211],
    [.750,.040,-.192,.068,side*.171]])
   tooth(side*.252,-.161,.521,.037,.041,.086)
  }
 }
 return teeth.geometry()
}

export function installBearFace(root){
 const face=root.getObjectByName('Bear_•_face_slide')
 if(!face||fitted.has(face))return
 const jaw=face.getObjectByName('Bear_•_jaw')
 const find=(part,name)=>part.children.find(o=>o.material?.name===name)
 const classic=!!find(face,'black')
 const optic=find(face,'ruby'),upper=find(face,'ivory'),lower=find(jaw,'ivory')
 removeSurround(find(face,classic?'wine':'void'))
 eyes(face,optic,classic)
 upper.material=lower.material=steel
 upper.geometry=teeth(true)
 lower.geometry=teeth(false)
 find(jaw,'void').geometry=liner()
 fitted.add(face)
}

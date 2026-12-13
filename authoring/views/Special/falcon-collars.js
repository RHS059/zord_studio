import {BufferAttribute,BufferGeometry,Mesh,MeshStandardMaterial,Vector3,MathUtils} from 'three'

const rigs=new WeakMap()
const {lerp,clamp}=MathUtils
// Each sweep is closed, including the end caps. The fixed number of folds
// follows the hinge travel. Only the elastomer changes shape, never the armor.
function gasket(parent,name,n,m){
 const geo=new BufferGeometry(),idx=[],shade=[]
 const attr=new BufferAttribute(new Float32Array((n+1)*(m+1)*6),3)
 geo.setAttribute('position',attr)
 const at=(i,j,k)=>((m+1)*i+j)*2+k
 const quad=(a,b,c,d)=>idx.push(a,b,d,b,c,d)
 for(let i=0;i<=n;i++)for(let j=0;j<=m;j++){
  const a=at(i,j,0),b=at(i+1,j,0),c=b+2,d=a+2
  if(i<n&&j<m){
   quad(a,b,c,d);quad(a+1,d+1,c+1,b+1)
  }
  if(j<m){
   if(!i)quad(a,d,d+1,a+1)
   if(i===n)quad(a,a+1,d+1,d)
  }
  if(i<n){
   if(!j)quad(a,a+1,b+1,b)
   if(j===m)quad(a,b,b+1,a+1)
  }
  for(let k=0;k<2;k++){
   if(i===0||i===n)shade.push(.38,.422,.484)
   else if(i===1||i===n-1)shade.push(.17,.193,.24)
   else if(i%2)shade.push(.022,.03,.046)
   else shade.push(.102,.115,.143)
  }
 }
 geo.setIndex(idx)
 geo.setAttribute('color',new BufferAttribute(new Float32Array(shade),3))
 const obj=new Mesh(geo,new MeshStandardMaterial({
  name:'Falcon • articulated seals',vertexColors:true,metalness:.45,roughness:.49,flatShading:true
 }))
 obj.name='Falcon • '+name
 obj.castShadow=obj.receiveShadow=true
 parent.add(obj)
 return profile=>{
  for(let i=0;i<=n;i++)for(let j=0;j<=m;j++)for(let k=0;k<2;k++){
   const p=profile(i/n,j/m,k,i)
   attr.setXYZ(at(i,j,k),p[0],p[1],p[2])
  }
  attr.needsUpdate=true
  geo.computeVertexNormals();geo.computeBoundingSphere();geo.computeBoundingBox()
 }
}

// The permanent lower neck cowl bridges the notch cut for the sliding
// throat. It cups the outside of the breast, clear of the retracted beak.
function bib(body){
 const update=gasket(body,'throat saddle',8,12)
 update((f,u,k,i)=>{
  const x=2*u-1,x2=x*x
  const z=1.389+.282*f-.066*x2*(1-f)-.023*f*(1-x2)
  return [x*(.18+.194*f),-.468+.038*f+.011*x2+.107*x2*f**4+(i%2?.005:0)-k*.015,z]
 })
}

// Lower lip of the rotating shoulder, sampled every five degrees in the
// axle's transverse plane. The rails separate and yaw independently.
const rim=[-279,-260,-243,-224,-206,-193,-181,-171,-162,-155,-149,-146,-136,-119,-101,-81,-59,-37,-16,4,24,45,56,67,74,78,81,84,86,88]
function wing(body,side){
 const joint=body.getObjectByName('Shoulder_'+(side===1?'L':'R'))
 const update=gasket(body,'wing bellows '+(side===1?'L':'R'),14,10)
 const x=new Vector3(),z=new Vector3()
 return ()=>{
  x.set(1,0,0).applyQuaternion(joint.quaternion)
  z.set(0,0,1).applyQuaternion(joint.quaternion)
  const angle=side*Math.atan2(x.y,Math.hypot(x.x,x.z))*180/Math.PI
  const d=clamp((90+angle)/5,0,rim.length-1),i=Math.min(rim.length-2,Math.floor(d))
  const yaw=side*z.x/z.z,rise=Math.max(0,(angle-15)/40)
  const stop=side*joint.position.x+.001*lerp(rim[i],rim[i+1],d-i)-.009-.014*clamp((-74-angle)/16,0,1)
  update((f,u,k,r)=>{
   const edge=Math.abs(2*u-1)
   const v=side>0?u:1-u
   const zz=-.148+.864*v+.022*(1-2*v)*((r===0||r===14)?1:0)
   const xx=stop+yaw*(zz-joint.position.z)-.035*edge**6
   const y=-.098-.032*Math.sin(f*Math.PI)+.041*rise*f**3
   const pleat=(r%2?.012:0)*Math.sin(f*Math.PI)
   return [side*lerp(.398,xx,f),y+pleat+.014*k,zz]
  })
 }
}
// The chin rocks on the end of a telescoping neck. These are signed
// Z clearances across the width of its jaw at six measured head angles.
// Positions are relative to the neck, so extending it cannot pull a seam.
const jaw=[
 [0,1160,1086,1030,984,959,927,891,856,819,780],
 [12,1123,1078,1041,1003,982,967,943,920,893,847],
 [24,1097,1068,1043,1015,999,982,972,958,940,911],
 [42,1062,1047,1035,1021,1011,1001,992,986,984,973],
 [60,1026,1022,1018,1015,1012,1009,1005,1006,1005,1015],
 [78,981,987,992,998,1002,1006,1011,1016,1025,1045]
]
const throat=[954,953,940,932,914,891,865,840,810,760]
const levels=[-62,-31,-5,25,46,69,95,120,150,200]
function chin(body){
 const neck=body.getObjectByName('Neck'),head=neck.getObjectByName('Head')
 const update=gasket(neck,'chin bellows',10,levels.length-1)
 return ()=>{
  const a=clamp(head.rotation.x*180/Math.PI,0,78)
  const i=jaw.findIndex(row=>row[0]>=a&&row!==jaw[0])
  const l=jaw[i-1],r=jaw[i],q=(a-l[0])/(r[0]-l[0])
  update((f,u,k,row)=>{
   const j=Math.round(u*(levels.length-1))
   const end=lerp(l[j+1],r[j+1],q)
   const z=lerp(throat[j]+4,end-6,f)
   const width=.218+(row%2?-.011:0)-.015*u
   return [(2*k-1)*width,.001*levels[j]-.030,.001*z]
  })
 }
}
export function installFalconCollars(root){
 const body=root.getObjectByName('Falcon')
 if(!body||rigs.has(body))return
 bib(body)
 const drive=[wing(body,1),wing(body,-1),chin(body)]
 rigs.set(body,drive)
 updateFalconCollars(body)
}
export function updateFalconCollars(root){
 const drive=rigs.get(root.getObjectByName('Falcon'))
 if(drive)for(const update of drive)update()
}

// The camera travels up and over the joint line. Crossing high above the
// carapace keeps the feet in sight as they fold behind the two shoulder caps.
// Sample the actual cast in advance to prevent frame-to-frame zoom pumping.
import {CatmullRomCurve3,MathUtils,Matrix4,Vector3} from 'three'
const {smoothstep:ease,clamp,degToRad}=MathUtils
const V=(...args)=>new Vector3(...args)

export function mastodonOrbit(mast,progress,joints,aspect,w,h,clearance){
 const {mode,rig}=mast
 const key=[w,h,mode,clearance.margin,clearance.top,clearance.bottom].join('/')
 if(mast.dolly?.key!==key){
  const aims=[],distances=[],samples=32,v=V(),mat=new Matrix4()
  const fov=36+28*(1-ease(aspect,.5,1.3)),half=.5*degToRad(fov),tangent=Math.tan(half)
  const sx=tangent*aspect*.945*Math.max(.50,1-clearance.margin/w)
  const sy=tangent*Math.min(.85,1-2*Math.max(clearance.top||0,clearance.bottom||0)/h)
  function bearing(t){
   const swing=ease(t,.014,.353),back=ease(t,.354,.804)
   const yaw=degToRad(31+113*swing-144*back)
   const elevation=degToRad(20+17*ease(t,0,.168)+25*ease(t,.298,.55)-30*ease(t,.6,.87)
    -(mode==='arms'?22:0)*ease(t,.8,.994))
   return V().setFromSphericalCoords(1,Math.PI*.5-elevation,yaw)
  }
  for(let i=0;i<=samples;i++){
   const t=i/samples
   rig.solo(t,mode,joints)
   rig.root.updateWorldMatrix(true,true)
   const out=bearing(t),right=V().crossVectors(V(0,1,0),out).normalize()
   const up=V().crossVectors(out,right)
   const view=new Matrix4().makeBasis(right,up,out).transpose()
   let l=-Infinity,r=l,b=l,top=l,far=Infinity,near=-Infinity
   rig.root.traverseVisible(o=>{
    if(!o.isMesh)return
    const p=o.geometry.attributes.position
    mat.multiplyMatrices(view,o.matrixWorld)
    for(let n=0;n<p.count;n++){
     v.fromBufferAttribute(p,n).applyMatrix4(mat)
     l=Math.max(l,v.z-v.x/sx);r=Math.max(r,v.z+v.x/sx)
     b=Math.max(b,v.z-v.y/sy);top=Math.max(top,v.z+v.y/sy)
     far=Math.min(far,v.z);near=Math.max(near,v.z)
    }
   })
   const depth=.5*(far+near)
   aims.push(V().addScaledVector(right,.5*(r-l)*sx).addScaledVector(up,.5*(top-b)*sy).addScaledVector(out,depth))
   distances.push(.5*Math.max(l+r,b+top)-depth)
  }
  const smooth=values=>new CatmullRomCurve3(values.map((v,i)=>{
   const p=V()
   for(let j=-2;j<=2;j++)p.addScaledVector(values[clamp(i+j,0,samples)],(3-Math.abs(j))/9)
   return p
  }),false,'catmullrom')
  const radius=distances.map((d,i)=>V(Math.max(d,...distances.slice(Math.max(0,i-2),i+3)) *1.08))
  mast.dolly={key,bearing,aim:smooth(aims),range:smooth(radius),fov}
  rig.solo(progress,mode,joints)
  rig.root.updateWorldMatrix(true,true)
 }
 const target=mast.dolly.aim.getPoint(progress),distance=mast.dolly.range.getPoint(progress).x
 const eye=mast.dolly.bearing(progress).multiplyScalar(distance).add(target)
 // Pull up for narrow screens so the camera stays in the avenue.
 if(Math.abs(eye.x)>10.4){
  eye.x=clamp(eye.x,-10.4,10.4)
  const y2=distance*distance-(eye.x-target.x)**2-(eye.z-target.z)**2
  if(y2>0)eye.y=target.y+Math.sqrt(y2)
 }
 eye.y=Math.max(eye.y,.34)
 const dir=eye.sub(target)
 return {target,distance:dir.length(),dir:dir.normalize(),fov:mast.dolly.fov}
}

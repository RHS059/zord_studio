/** Match the city action cuts to the shared 24 fps transformation.
 *  Coordinates are in model space. Time is in seconds, including both ends.
 *  Each take is evaluated independently to permit seamless timeline seeking. */
import * as T from 'three'
const V=T.Vector3
const {clamp,lerp,smoothstep,degToRad,radToDeg}=T.MathUtils
const vec=(a,b,k)=>new V(...a).lerp(new V(...b),k)

export function filmCamera(camera,model){
 const bear=model.getObjectByName('Bear')
 const crane=model.getObjectByName('Crane')
 const wolf=model.getObjectByName('Wolf')
 const point=o=>new V().setFromMatrixPosition(o.matrixWorld)
 return seconds=>{
   const t=clamp(seconds,0,15)
   const portion=(a,b)=>(t-a)/(b-a)
   const ease=(a,b)=>smoothstep(t,a,b)
   const shot=(from,to,fov,roll,safeAspect=1.48)=>{
     const aspect=Math.max(.36,camera.aspect)
     const widen=Math.max(1,safeAspect/aspect)
     // Keep the same lateral framing on narrower displays. Restrict the
     // dolly to the open avenue, clear of facades and the moving ground.
     const tangent=Math.tan(degToRad(.5*fov))*widen
     const cap=1.07
     if(tangent>cap){
       const radius=from.distanceTo(to)*tangent/cap
       from.sub(to).multiplyScalar(tangent/cap).add(to)
       from.x=clamp(from.x,-9.86,9.86)
       from.y=Math.max(.45,from.y)
       from.z=to.z+Math.sqrt(Math.max(.01,radius**2-(from.x-to.x)**2-(from.y-to.y)**2))
     }
     return {position:from,target:to,fov:radToDeg(2*Math.atan(Math.min(cap,tangent))),roll:degToRad(roll)}
   }
   if(t<1.30){
     // Skim along the center stripe toward the Ape and leaping Frog.
     const k=portion(0,1.30)
     return shot(vec([-8.3,.57,5.58],[-5.32,.92,6.41],k),
       vec([-4.10,1.92,-.55],[-3.31,2.28,.22],k),50+.5*k,-4+5*k,1.78)
   }
   if(t<2.45){
     // Reverse, holding the running Wolf in the near lane.
     const k=portion(1.30,2.45)
     const shift=(1-smoothstep(camera.aspect,.38,.78))*(1.13-.64*k)
     return shot(vec([9.55,.67,1.53],[8.38,1.05,5.12],k),
       vec([5.5-shift,1.27,-.37],[4.57-shift,1.3,.32],k),52-7*k,4-5*k,1.78)
   }
   if(t<3.55){
     // Crane banks above the convoy. Let the road slide under its wings.
     const k=portion(2.45,3.55)
     const focus=point(crane).lerp(new V(0,2.35,0),.025).add(new V(0,.465,.035))
     return shot(vec([-4.25,8.61,2.93],[2.09,7.1,2.79],k),focus,28+6*k,-6+9*k,.96)
   }
   if(t<5){
     // The formation clears the dust and settles onto its marks.
     const k=ease(3.31,5.16)
     return shot(vec([3.95,1.18,13.4],[-.77,1.05,15.1],k),
       vec([.1,2.61,-.37],[0,2.57,-.4],k),37-3*k,2-2*k,1.74)
   }
   if(t<6.35){
     // Rise with the Bear. Its paws retract as the gauntlets release.
     const k=portion(5,6.35)
     const focus=point(bear).add(new V(0,-.18,.66))
     return shot(vec([6.25,.62,5.8],[5.78,4.75,5.15],k),focus,46+.8*k,-4+3*k,1.15)
   }
   if(t<7.85){
     const k=portion(6.35,7.85)
     return shot(vec([-5.6,.7,6.48],[-1.2,1.43,8.92],k),
       vec([-.76,2.02,.35],[0,3.22,.27],k),44+6*k,3-3*k,1.19)
   }
   if(t<9.73){
     // The center lock. Sweep beneath the descending torso.
     const k=ease(7.49,9.89),body=point(bear)
     return shot(vec([-5.65,4.32,6.15],[-2.73,5.41,5.85],k),
       new V(body.x*.5,lerp(7.19,6.92,k),.32),47-13*k,3-4*k,1.35)
   }
   if(t<11.03){
     const k=portion(9.73,11.03)
     return shot(vec([3.1,2.73,13.3],[-1.7,4.16,13.85],k),
       vec([.21,4.43,-.1],[0,4.88,.33],k),46+.25*k,-2+3*k,1.76)
   }
   if(t<12.30){
     // Glove seats beneath the Wolf.
     const k=portion(11.03,12.30),p=point(wolf)
     return shot(vec([7.83,3.56,4.02],[6.7,4.85,4.12],k),
       new V(.4*p.x+2.71,3.09+1.65*k,.73-.54*k),45-9*k,4-6*k,1.06)
   }
   if(t<13.24){
     const k=portion(12.30,13.24)
     return shot(vec([-2.7,5.15,10.1],[2.14,5.85,9.79],k),
       new V(0,7.07+.17*k,.2),41.7+2.9*k,-2+3*k,1.63)
   }
   if(t<14.55){
     // Head drops onto its bearing. Follow the changing registration plane.
     const k=ease(13.04,14.59),at=point(crane)
     return shot(new V(lerp(-1.47,1.89,k),at.y-.9+.36*k,4.17),
       new V(0,at.y+.57,at.z+.12),33+4*k,-3+5*k,.79)
   }
   // End on the complete silhouette.
   const k=ease(14.55,15.12)
   return shot(vec([3.86,.42,12.95],[5.24,.63,13.48],k),
     new V(0,4.47,.32),42-k,1.25-k,.60)
 }
}

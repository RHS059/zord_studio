// Resolve the common pin of a rigid two-bar linkage in the thigh plane.
function hinge(f,y){
 const a=f-.202,b=y-2.29,r=Math.hypot(a,b)
 const k=Math.sqrt(.429**2-r*r/4)/r
 const z=.202+.5*a-k*b,h=2.29+.5*b+k*a
 return {z,h,upper:-Math.atan2(h-2.29,z-.202),lower:-Math.atan2(y-h,f-z)}
}
export function makeFold(model){
 const slides = ['L','R'].map(s=>{
  const get=k=>model.getObjectByName(k+s)
  const rail=get('Carriage'),foot=get('Ankle'),link=get('Rocker'),fork=get('Clevis')
  const bridge=get('MasterKnee'),shin=get('Knee')
  const shutters=['ShutterIn','ShutterOut'].map((part,index)=>{
   const obj=get(part)
   return {obj,x:obj.position.x,sign:(s==='L'?1:-1)*(index?1:-1)}
  })
  return {shutters,rail,foot,link,fork,bridge,shin,rest:rail.position.clone()}
 })
 const ease=(t,a,b)=>{const u=Math.max(0,Math.min(1,(t-a)/(b-a)));return u*u*(3-2*u)}
 const start=hinge(.27673763036727905-.106,1.68314790725708+.28)
 return function pose(amount){
  const opening=ease(amount,0,.105)
  const t=Math.max(0,(amount-.095)/.905)
  const forward=ease(t,0,.62),rise=ease(t,.58,1)
  const turn=Math.PI/180*(12*ease(t,0,.15)+26*ease(t,.15,.61))
  // Bend the two stock axes equally before the clevis lifts the assembly.
  // The offset between the two pins sweeps a small arc. Compensate at the
  // upper pin to keep the sole level on the original retraction path.
  const half=turn*10/38,liftAngle=turn-2*half
  const lowerPin=slides[0].shin.position
  const dc=Math.cos(turn)-Math.cos(turn-half),ds=Math.sin(turn)-Math.sin(turn-half)
  const dz=.728*forward+lowerPin.z*dc+lowerPin.y*ds
  const dy=lowerPin.y*dc-lowerPin.z*ds+.579*rise-.055*ease(t,0,.15)*(1-ease(t,.24,.4))
  const c=Math.cos(liftAngle),s=Math.sin(liftAngle)
  const end=hinge(.27673763036727905+dz-.106*c+.28*s,1.68314790725708+dy+.106*s+.28*c)
  for(const {shutters,rail,foot,link,fork,bridge,shin,rest} of slides){
   for(const {obj,x,sign} of shutters)obj.position.x=x+sign*.332*opening
   rail.position.copy(rest)
   rail.position.z+=dz
   rail.position.y+=dy
   rail.rotation.x=liftAngle
   bridge.rotation.x=half
   shin.rotation.x=half
   foot.rotation.x=-turn
   link.rotation.x=end.upper-start.upper
   fork.rotation.x=end.lower-start.lower
   fork.position.y=end.h-3.31
   fork.position.z=end.z
  }
 }
}

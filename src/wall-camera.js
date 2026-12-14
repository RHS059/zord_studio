import {Vector3,MathUtils} from 'three'
import {wallSet} from './wall-set.js'

const {smoothstep,lerp}=MathUtils
const V=(x,y,z)=>new Vector3(x,y,z)
const recoil=f=>f<=0?0:Math.sin(f*1.43)*Math.exp(-.28*f)

// These are seven cuts inside one continuous take. Use original shot frames
// for both edits: Falcon shortens the earlier run but retains this passage.
export function wallCamera(r,shot){
 const f=shot.frame+shot.u*(shot.endFrame-shot.frame)
 const frame=(cut,...values)=>({...r.frame(...values),cut})
 if(f<1094){
  // Both animals peel outwards, keeping the loaded leg unit in the middle.
  const u=smoothstep(f,1076,1094)
  return frame('split',[.68-.91*u,.53,19.1+1.56*u],[0,3.58+.48*u,.19],
   34+6*u,.64*(1-u),1.79)
 }
 // Keep the impact and first compression in the same shot. The original
 // one-frame hold could skip Ape's entire latch at a low playback FPS.
 const left=f<(shot.mastodon?1146:1150),side=left?-1:1,name=left?'Ape':'Wolf'
 const begin=left?1094:1146,release=left?1121:1161,close=left?1135:1174
 const center=r.center(name)
 if(f<release){
  // Follow Ape just above its reaching hands. Wolf uses an upward
  // tracking shot on the opposite wall with a lower, faster lens.
  const u=smoothstep(f,begin,release)
  const hem=side*(wallSet.x-1.16)
  const rail=left?3.20+.112*(f-begin):3.63+.352*(f-begin)
  const y=lerp(rail,center.y,.18)
  const focus=V(lerp(center.x,hem,.78),y,center.z*.4)
  if(left){
   const from=V(-8.22-2.92*u,y+1.26+.34*u,5.38-.36*u)
   return frame('ape-climb',from,focus,49+7.85*u,-4.75+5.84*u,.76,wallSet.x-.55)
  }
  const from=V(6.62+2.68*u,Math.max(.49,y-1.85+.81*u),7.25+.37*u)
  return frame('wolf-run',from,focus,48+3*u,5.4-4.6*u,.64)
 }
 if(f<close){
  // From high beside the wall, see the push, the entire turning body
  // and the receiving shoulder some distance below it. No axis crossing.
  const u=smoothstep(f,release,close)
  const phase=(f-release)/(close-release)
  const x=side*lerp(7.61,4.24,phase)
  const y=left?6.83+5.71*phase-3.13*phase*phase:8.99+3.6*phase-2.27*phase*phase
  const aim=V(x+(left?.22:.38),y,.6*phase)
  const from=V(side*(9.65-2.43*u)+(left?3:0),13.96-2.84*u,8.61+1.13*u)
  return frame(left?'ape-flip':'wolf-flip',from,aim,(left?53:49)-4*u,side*(7.6-6.8*u),1.47)
 }
 // Cut back down to human height for the last folds and the hard latch.
 const u=smoothstep(f,close,left?1146:1185)
 const shock=recoil(f-(left?1145:1184))
 const target=V(center.x*.37+side*(2.04-1.08*u),
  lerp(9.21,6.40,u)*.78+.22*center.y+.049*shock,.43*(1-u))
 let fov=35.4-3.4*u
 if(!shot.mastodon){
  // Follow the long arm through its final swing, then stop panning
  // when the bearing meets the torso. Leave the wrist in the frame.
  const hit=left?1145:1184,settle=smoothstep(f,hit-4,hit)
  const guide=r.point('Bear',[side*1.66,.51,.42])
  target.lerp(center,.30*smoothstep(f,close,hit-5)*(1-settle))
  target.lerp(guide,.49*settle)
  fov+=4.6*smoothstep(f,close,hit-4)+1.3*settle
 }
 return frame(left?'ape-lock':'wolf-lock',[side*(6.25-1.24*u)+.046*shock,.51,7.1-.88*u],target,
  fov,side*(1.92-1.4*u+.93*shock),1.19-.31*u)
}

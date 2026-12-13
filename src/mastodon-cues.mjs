import {beats,padFrames} from './mastodon-timing.mjs'
// Source-frame contacts for the two full-length Ninja cuts. Reuse unchanged
// cues directly so a new mix of Ninja carries through to both variants.
export function mastodonCues(ninja){
 function cut(arms){
  // Both alternate cuts tuck the Bear before takeoff, then lift the
  // already-coupled pair. Move its two motors and lunge onto that cut.
  const retime={918:952,997:927,1016:936}
  const events=ninja.filter(c=>{
   const frame=c.at*24
   if(c.id==='Tread-Bear'&&frame>920&&frame<950)return false
   if(c.zord==='Falcon'||(frame>=1205&&frame<1257))return false
   return !arms||(c.zord!=='Ape'&&c.zord!=='Wolf')
  }).map(c=>{
   const newFrame=c.zord==='Bear'&&retime[Math.round(c.at*24)]
   if(newFrame)return {...c,at:newFrame/24}
   if(arms&&c.zord==='Bear'&&c.id==='Lock-Body')return {...c,gain:c.gain*.87}
   // The original Bear, Crane and shared body latches borrow finger
   // recordings. Use neutral actuators here so there are no absent donors.
   if(arms&&c.id.startsWith('Fingers-'))return {...c,id:'Servo-Fold',gain:c.gain*.64}
   return c
  })
  const cue=(frame,id,gain,rate=1,pan=0)=>events.push({at:frame/24,id,zord:'Mastodon',gain,rate,pan})
  // Front pads alternate every half stride. Keep the foot phase through the
  // formation cut, but bring the Mastodon down in the multi-actor mix.
  const side=arms?-.08:-.42
  function walk(start,end,gain){
   for(let i=0;start+2*padFrames*i<end;i++){
    const f=start+2*padFrames*i
    const level=f>=696&&f<822?(arms?.23:.17):gain
    const pan=i%2?-.09:.09
    cue(f,'Tread-Mastodon',level*(i%2?.78:1),[.92,1.03,.97,1.08][i%4],side+pan)
    if(f+padFrames<end)cue(f+padFrames,'Piston-Mastodon',level*.29,i%2?.91:1.04,side-pan)
   }
  }
  if(arms){
   walk(0,49,.4)
   cue(5,'Servo-Core',.23,.76,side)
   cue(269,'Servo-Extend',.21,.76,side)
   cue(284,'Mastodon-Trumpet',.39,1,side)
   cue(322,'Servo-Fold',.18,.88,side)
   walk(334.56,453,.37)
  }
  walk(561,822,.35)
  cue(579,'Servo-Core',.21,.92,side)
  cue(617,'Mastodon-Trumpet',.32,arms?.85:1.02,side)
  cue(673,'Servo-Fold',.21,.77,side)
  const [fold,release,feet,open,roll]=beats[arms?'arms':'cannons']
  // The last stride plants the chassis. The shield unpins, the rear
  // legs stow and the shoulders swivel forward before the Bear lifts.
  walk(909,fold,.31)
  cue(fold,'Servo-Extend',.235,.92,-.12)
  cue(release,'Servo-Fold',.23,.85,-.14)
  cue(feet,'Servo-Core',.23,.96,.18)
  cue(open,'Servo-Extend',.21,1.22,-.31)
  cue(roll,'Servo-Fold',.23,1.13,.31)
  cue(950,'Lock-Body',.58,.91)
  if(arms){
   cue(995,'Servo-Extend',.235,.84,-.13)
   cue(1016,'Servo-Core',.29,.92,.24)
   // Duck these two contacts under the simultaneous Bear chest latch.
   cue(1045,'Lock-Shoulders',.267,.89,-.37)
   cue(1045,'Lock-Shoulders',.246,1.08,.37)
   cue(1206,'Servo-Fold',.24,1.11,-.4)
   cue(1216,'Lock-Seal',.56,1.14,-.4)
   cue(1231,'Servo-Extend',.25,1.12,.37)
   cue(1247,'Lock-Body',.6,1.06,.39)
   cue(1278,'Servo-Extend',.22,.91,-.32)
  }else{
   cue(1045,'Lock-Seal',.36,.89,.22)
   // Fists close during the helmet shot in this version.
   events.push({at:1199/24,id:'Lock-Red',zord:'Ape',gain:.29,pan:-.4},
               {at:1201/24,id:'Lock-Blue',zord:'Wolf',gain:.29,pan:.4})
   cue(1238,'Servo-Extend',.21,1.36,-.38)
   cue(1246,'Lock-Shoulders',.6,.94,-.38)
   cue(1253,'Lock-Shoulders',.6,1.04,.38)
  }
  return events.sort((a,b)=>a.at-b.at)
 }
 return {mastodon:cut(true),'mastodon-cannons':cut(false)}
}

// Generate two mono voices once, on demand. The horn's split octave,
// breath and steel footfall all go through the same actor gain as the
// mechanical sprite. A fixed noise seed keeps scrub and replay identical.
export const mastodonRate=48000
export function mastodonSounds(){
 const {sin,exp,PI}=Math
 const tau=2*PI
 let seed=17824,air=0,phase=0
 function render(duration,sample){
  const sound=new Float32Array(mastodonRate*duration)
  let peak=0
  for(let i=0;i<sound.length;i++){
   seed=Math.imul(seed,1664525)+1013904223|0
   const t=i/mastodonRate
   sound[i]=sample(t,seed/2147483648)*Math.min(1,t/.002,(duration-t)/.05)
   peak=Math.max(peak,Math.abs(sound[i]))
  }
  // Match the existing FX sprite's -2.5 dBFS peak.
  for(let i=0;i<sound.length;i++)sound[i]*=.75/peak
  return sound
 }
 const call=render(1.65,(t,n)=>{
  air+=.19*(n-air)
  const swell=(1-exp(-t*12))*exp(-Math.max(0,t-.94)*6)
  const flutter=sin(tau*6*t+.35*sin(tau*2.8*t))
  const pitch=88+139*swell+21*sin(PI*2.35*t)+swell*(6*flutter+8*air)
  phase+=tau*pitch/mastodonRate
  const horn=sin(phase+1.65*swell*sin(phase*2)+.08*flutter)+.35*sin(3.012*phase)
  return swell*(1+.15*flutter)*(.69*horn+.29*sin(.498*phase)+.33*air)
 })
 let grit=0
 const tread=render(.65,(t,n)=>{
  grit+=.1*(n-grit)
  const shock=sin(tau*(47*t+1.65*(1-exp(-54*t))))+.37*sin(tau*106*t)
  const plate=sin(tau*438*t)+.7*sin(tau*779*t)+.4*sin(tau*1277*t)
  return shock*exp(-9*t)+.96*grit*exp(-12*t)+.24*plate*exp(-28*t)+.43*n*exp(-88*t)
 })
 // Lighter rear pads interleave with the weight of the front pair.
 const piston=render(.164,(t,n)=>{
  grit+=.18*(n-grit)
  const impact=(.73*sin(tau*87*t)+.37*sin(tau*213*t))*exp(-39*t)
  return impact+(n-grit)*.38*exp(-57*t)+.34*grit*exp(-24*t)
 })
 return {'Mastodon-Trumpet':call,'Tread-Mastodon':tread,'Piston-Mastodon':piston}
}

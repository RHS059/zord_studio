import {ninjaRoad} from './sequence.js'
import {compileTimeline} from './timeline.mjs'
import {wolfLeap} from './ninja-steps.js'
import {footfalls} from './ninja-falls.js'
import bearMarks from './bear-gen2-footprints.json' with {type:'json'}
import marks from './ninja-footprints.json' with {type:'json'}
import timeline from './timeline.json' with {type:'json'}

// A street mark is fixed in odometer space, not to a moving paw. The
// viaduct and the asphalt below it share a stopped street, not a rolling
// source clip. Sample by film time so pause, slow playback and seeks agree.
const edit=compileTimeline(timeline),road=ninjaRoad(timeline)
const shots=new Map()
for(const [i,hit] of footfalls().entries()){
 const s=edit.at(hit.frame/edit.fps)
 if(!shots.has(s.id))shots.set(s.id,[])
 shots.get(s.id).push({...hit,mark:marks[i],distance:road(s),phase:i*7})
}
const clamp=x=>Math.min(1,Math.max(0,x))
const ramp=x=>{x=clamp(x);return x*x*(3-2*x)}

export function groundStrikes({smoke,rubble,rock,tone,right,randomSeed}){
 const rand=randomSeed(64101)
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 const grit=Array.from({length:32},(_,i)=>{
  const angle=2*Math.PI*(i*.618+rand()*.077)
  return {x:Math.cos(angle),z:Math.sin(angle),delay:i%4?rand()*.044:0,
   speed:.49+rand()*.87,size:.56+rand()*.64,up:.64+rand()*.85,tint:.3+rand()*.41,q:i%4}
 })
 // A negative result tells dust.js to keep the source or recut FX.
 return (shot,classic,gen2=false)=>{
  const events=shots.get(shot.id)
  if(!events)return -1
  const frame=shot.clock*edit.fps,distance=shot.travel??road(shot)
  const span=Math.max(.001,Math.hypot(right.x,right.z)),rx=right.x/span,rz=right.z/span
  const low=reduced?.matches
  let count=0
  for(const hit of events){
   const dt=(frame-hit.frame)/edit.fps
   const deck=hit.deck,power=hit.power
   if(frame-hit.frame<1e-7||dt>.95||deck&&frame>=wolfLeap.lip)continue
   // The second carriage has a shorter wheelbase. Its sampled sole
   // centers use the same .022 contact band, on the same shot clock.
   const alt=gen2&&hit.bone.startsWith('Bear_')&&bearMarks[hit.frame]
   const mark=alt||hit.mark,m=(classic?0:2)+(alt?0:2)
   const x=mark[m],z=mark[m+1]+hit.distance-distance
   const y=deck?4:0
   const settle=deck?1-ramp((frame-wolfLeap.lip+3)/3):1
   const density=deck ? .26 : shot.id==='team-approach' ? .28 : .39
   const strength=density*settle*(low ? .46 : 1)
   const volume=(deck ? .34 : 1)*power
   const energy=1-Math.exp(-5*dt),weight=ramp(dt*25)*(1-ramp(dt/(deck ? .27 : .76)))
   const size=(.25+energy*.67)*volume
   // Even the shadow on the last plate stops short of the broken edge.
   const limit=deck?wolfLeap.edge-.012:Infinity
   smoke.card(x,y+(deck ? .006 : -.008),Math.min(z,limit-size),size,0,0,0,0,size,
    .044,.042,.038,weight*strength,hit.phase%4)
   // Push out, then settle into a low skirt. The lower edge stays on the
   // surface rather than following the limb or floating on a lens tilt.
   const puffs=low?3:deck?5:power>1.2?16:9
   for(let i=0;i<puffs;i++){
    const p=grit[(i+hit.phase)%grit.length],a=dt-p.delay
    const age=a/((deck ? .26 : .64)*p.size)
    if(age<=0||age>=1)continue
    const reach=(1-Math.exp(-5.8*a))*volume,spread=reach*p.speed
    const w=(.15*volume+.57*reach)*p.size
    const h=(.035*volume+.31*reach)*(1-age*.68)*p.up
    const px=x+spread*p.x
    const pz=Math.min(z+spread*p.z*.81,limit-Math.abs(rz)*w)
    const alpha=strength*ramp(a*24)*(1-ramp(age))
    smoke.card(px,y+h,pz,rx*w,0,rz*w,0,h,0,.44,.399,.34,alpha,p.q)
   }
   // Bridge: a thin scuff only, never a suspended spray of asphalt.
   if(deck||low||dt>.75)continue
   const pieces=power>1.2?25:power>.9?13:7
   for(let i=0;i<pieces&&count<rubble.instanceMatrix.count;i++){
    const p=grit[(i+hit.phase)%grit.length],a=dt-p.delay
    if(a<=0)continue
    const up=p.up*power,flight=up/7.8,t=Math.min(a,flight)
    const shrink=1-ramp((a-.31)/.37)
    if(!shrink)continue
    const r=p.size*.028*power*shrink,d=(2.2*t+.22*(a-t))*p.speed*power
    rock.position.set(x+p.x*d,r*.89+t*(up-7.8*t),z+p.z*d)
    rock.scale.set(r*.83,r*.64,r)
    rock.rotation.set(p.tint+10*t,t*12,p.speed+t*6)
    rock.updateMatrix()
    rubble.setColorAt(count,tone.setRGB(p.tint,p.tint*.97,p.tint*.91))
    rubble.setMatrixAt(count++,rock.matrix)
   }
  }
  return count
 }
}

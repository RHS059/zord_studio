// Augment, never replace, the sprite contacts. Read the film clock and the
// stereo position from the cue sheet. The spring catch at peak compression
// is deliberately later than the initial impact and is not pitch shifted.
export const contactRate=24000
export function ninjaContacts(cues){
 const contacts=[]
 // Sprite ID, mixer bus, timbre, root Hz, catch delay (24 fps), sparks, level, dip.
 function seat(id,zord,name,hz,frames,grains,gain,duck){
  const cue=cues.find(c=>c.id===id&&c.zord===zord&&c.at>(contacts.at(-1)?.at??-1))
  if(cue)contacts.push({at:cue.at,pan:cue.pan,zord,id:'Seat-'+name,hz,frames,grains,gain,duck})
 }
 seat('Lock-Body','Bear','body',49,4,34,.51,.25)
 seat('Lock-Shoulders','Ape','ape',61.74,4.5,28,.72,.23)
 seat('Lock-Shoulders','Wolf','wolf',73.42,4.5,21,.74,.21)
 seat('Lock-Helmet','Crane','helmet',110,3,16,.55,.19)
 seat('Lock-Red','Ape','red',65.41,3,25,.67,.21)
 seat('Lock-Blue','Wolf','blue',87.31,3,24,.68,.21)
 // The last Frog footfall compresses the entire rig, not a single step.
 if(contacts.at(-1)?.id==='Seat-blue')seat('Tread-Frog','Frog','load',43.65,0,0,.84,.17)
 seat('Lock-Burst','shared','burst',55,3,42,.48,.24)
 seat('Lock-Seal','shared','seal',41.2,2,0,.33,.22)
 return contacts
}

// One cached mono buffer per joint, routed through its original actor bus.
// Frequencies follow the low notes of the score. No running oscillators,
// frame callbacks or random state to reconstruct when seeking into a tail.
export function renderContact({hz,frames,grains,id}){
 const {sin,exp,PI}=Math,tau=2*PI,rate=contactRate
 const seal=id==='Seat-seal',duration=seal ? .76 : .52
 const pcm=new Float32Array(duration*rate)
 let seed=Math.round(hz*1000)
 function random(){
  seed=Math.imul(seed,1664525)+1013904223|0
  return (seed>>>0)/4294967296
 }
 // Sliding bass region with an audible upper partial for small speakers.
 // Exponential pitch drop, integrated in cycles to avoid frequency steps.
 for(let i=0;i<pcm.length;i++){
  const t=i/rate
  const phase=tau*hz*(t+.041*(1-exp(-t*33)))
  pcm[i]=(sin(phase)+.46*sin(phase*2)+.24*sin(phase*4.13)*exp(-t*22))
   *exp(-t*(frames?13:9))*Math.min(1,t/.006)
 }
 function ring(at,freq,volume,decay){
  const start=Math.round(at*rate)
  // Recurrence for a decaying sinusoid; two trig calls per grain.
  const angle=tau*freq/rate,r=exp(-1/(decay*rate))
  const a=2*r*Math.cos(angle),b=r*r
  let prev=0,sample=volume*r*sin(angle)
  for(let i=start+1;i<Math.min(pcm.length,start+decay*rate*7);i++){
   pcm[i]+=sample*Math.min(1,(i-start)/(.0015*rate))
   const next=a*sample-b*prev
   prev=sample;sample=next
  }
 }
 if(frames){
  const at=frames/24,pitch=220+hz*2
  // Two slightly offset teeth: a hard stop and a shorter return click.
  ring(at,pitch,.87,.044)
  ring(at,pitch*3.41,.58,.025)
  ring(at,pitch*7.18,.39,.016)
  ring(at+.025,pitch*2.34,.55,.019)
  ring(at+.025,pitch*5.13,.38,.012)
 }
 // Sparse, decelerating showers rather than a continuous white noise wash.
 for(let n=0;n<grains;n++){
  const age=(n+random())/grains
  const at=.008+.415*age**1.48
  const pitch=1850+random()*3250
  const volume=(.34+.47*random())*(1-age*.53)*Math.min(1,at/.075)
  ring(at,pitch,volume,.003+random()*.007)
  ring(at,pitch*1.53,volume*.68,.002)
 }
 if(seal){
  // Resolve into the E/B already present on the last chord.
  ring(.085,659.26,.31,.15)
  ring(.14,987.77,.21,.12)
 }
 let peak=0
 for(let i=0;i<pcm.length;i++){
  pcm[i]*=Math.min(1,(pcm.length-1-i)/(.035*rate))
  peak=Math.max(peak,Math.abs(pcm[i]))
 }
 for(let i=0;i<pcm.length;i++)pcm[i]*=.74/peak
 return pcm
}

// Linear gain breakpoints relative to the first audible sample. Dips do not
// overlap: even the tight Wolf → Crane pair is seven frames apart. Recover
// the interpolated gain, not the attack, on a scrub or a live level change.
export function scoreDips(contacts,elapsed,volume){
 const points=[[0,1]]
 for(const {at,zord,duck} of contacts){
  const time=at-elapsed,low=1-duck*volume(zord)
  if(time<=-.232||low===1)continue
  const curve=[[time-.024,1],[time,low],[time+.095,low],[time+.232,1]]
  for(const [i,[t,gain]] of curve.entries()){
   if(t<=0)continue
   if(i&&curve[i-1][0]<=0){
    const [before,value]=curve[i-1]
    points[0][1]=value+(gain-value)*(-before)/(t-before)
   }
   points.push([t,gain])
  }
 }
 return points
}

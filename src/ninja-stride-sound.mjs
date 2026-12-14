// Only the untrimmed Ninja cut uses the new running rigs. Keep the original
// sheet intact: the other edits still build their own cues from it.
import {solo,team,wolfLeap} from './ninja-steps.js'

const fps=24,formation=696
export function strideCues(sheet){
 const cues=sheet.filter(({at,zord,id})=>{
  const f=Math.round(at*fps)
  if(zord in team&&f>=formation&&f<822)return !id.startsWith('Tread-')
  if(zord==='Ape'&&f<49)return id!=='Tread-Ape'&&id!=='Servo-Fold'
  if(zord==='Frog'&&f>=141&&f<215)return id!=='Tread-Frog'
  if(zord==='Bear'&&f>=496&&f<561)return id!=='Tread-Bear'
  return zord!=='Wolf'||f<313||f>=453
 })
 function add(frame,zord,id,gain,rate,pan,duration){
  // Don't let the last paw ring into a new camera cut.
  const cut=frame>=formation?822:frame>=496?561:frame>=313?453:frame>=141?215:49
  cues.push({at:frame/fps,zord,id,gain,rate,pan,duration:Math.min(duration??Infinity,(cut-frame)/fps)})
 }
 for(const group of [solo,team]){
  const wide=group===team,start=wide?formation:0
  group.Ape.forEach((f,i)=>{
   const side=i%2?-1:1,pan=wide?.095+.03*side:.035+.10*side
   add(start+f,'Ape','Tread-Ape',wide?.216:.405,.92+.04*side,pan)
   if(!wide&&i)add(f,'Ape','Servo-Fold',.131,1.23,pan)
  })
  // Keep the original two solo Frog impact/croak pairs. The subsequent
  // bounds, and every formation bound, load palms then heels.
  group.Frog.forEach((f,i)=>{
   if(!wide&&i<2)return
   const pan=wide?.46:i===2?.22:-.12
   add(start+f,'Frog','Tread-Frog',wide?.217:.385,.96,pan)
   add(start+f+7,'Frog','Tread-Frog',wide?.16:.24,.84,pan-.04)
  })
  group.Bear.forEach((f,i)=>{
   const pan=wide?-.24+(i%2?-.03:.03):.36-.135*i
   add(start+f,'Bear','Tread-Bear',wide?.205:.36,i%2?.89:.96,pan)
   // The opposite front paw settles one frame after the rear pad.
   add(start+f+1,'Bear','Tread-Bear',wide?.085:.14,1.22,pan+.04,.19)
  })
 }
 team.Wolf.forEach((f,i)=>add(formation+f,'Wolf','Tread-Wolf',i%2?.15:.19,i%2?.85:.97,-.49-(i%2)*.06,.24))

 const {roof,deck,lip,land}=wolfLeap
 const wolf=(f,id,gain,rate,pan,duration)=>add(f,'Wolf',id,gain,rate,pan,duration)
 wolf(roof-6,'Servo-Fold',.175,1.34,.24)
 wolf(roof,'Tread-Wolf',.42,.81,.26)
 wolf(roof+8,'Servo-Extend',.15,1.08,.19)
 wolf(deck-9,'Fingers-Wolf',.135,.91,.13,.32)
 // Resonant steel on the deck, short dry pads on the street. All contacts
 // follow the motion rig; playbackRate changes attack color, not spacing.
 solo.Wolf.forEach((f,i)=>{
  const rear=i%2===1,bridge=f<lip
  const pan=bridge?.16-.005*(f-deck):-.08-.006*(f-land)
  if(bridge)wolf(f,'Wolf-Deck',f===deck?.53:.28,rear?.83:1,pan)
  wolf(f,'Tread-Wolf',f===land?.23:f===deck?.49:rear?.38:.42,rear?.79:.96,pan)
 })
 wolf(lip,'Wolf-Deck',.42,1.15,.02,.23)
 // The first moving part heard in the drop is the folding knee. The
 // descending air cuts away at front contact, ahead of the hind landing.
 wolf(lip,'Wolf-Air',.35,1,.01,(land-lip)/fps)
 wolf(lip+2,'Servo-Fold',.145,.92,.02,.48)
 wolf(land-11,'Servo-Extend',.20,1.02,-.06,.45)
 wolf(land,'Ninja-Landing',.57,.91,-.08)
 wolf(land+2,'Fingers-Wolf',.21,.83,-.09,.19)
 wolf(land+9,'Wolf-Snarl',.285,1.19,-.14,.64)
 return cues.sort((a,b)=>a.at-b.at)
}

// Cache two compact mono textures. The existing actor envelope, mixer,
// gesture gate and transport handle both just like entries in the sprite.
export const strideRate=22050
export function strideSounds(){
 const {sin,exp,PI}=Math,tau=2*PI
 function render(seconds,sample){
  const pcm=new Float32Array(Math.round(seconds*strideRate))
  let peak=0
  for(let i=0;i<pcm.length;i++){
   const t=i/strideRate
   pcm[i]=sample(t,t/seconds)*Math.min(1,t/.002,(seconds-t)/.035)
   peak=Math.max(peak,Math.abs(pcm[i]))
  }
  for(let i=0;i<pcm.length;i++)pcm[i]*=.72/peak
  return pcm
 }
 // A broad plate rings longer than the short bright joint transient.
 const deck=render(.44,t=>
  (sin(tau*126*t)+.6*sin(tau*287*t))*exp(-10*t)
  +(.83*sin(tau*917*t)+.46*sin(tau*1583*t)+.36*sin(tau*2503*t))*exp(-29*t))
 let seed=28311,low=0,mid=0
 const air=render((wolfLeap.land-wolfLeap.lip)/fps,(t,u)=>{
  seed=Math.imul(seed,1664525)+1013904223|0
  const n=seed/2147483648
  low+=.027*(n-low)
  mid+=(.14+.39*u)*(n-mid)
  return (.60*low+.4*mid)*(1+.09*sin(tau*5*t))*u**.76
 })
 return [['Wolf-Deck',deck],['Wolf-Air',air]]
}

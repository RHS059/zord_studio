import {strideCues,strideSounds,strideRate} from './ninja-stride-sound.mjs'
import {ninjaContacts,renderContact,contactRate,scoreDips} from './ninja-sound.mjs'
import {mastodonCues,mastodonRate,mastodonSounds} from './mastodon-cues.mjs'

// One context and one sample clock for the three aligned stems and the FX
// sprite. Every source starts at its position in the current film. Finish
// changes touch only the two drum gains, including during an active effect.
export function soundtrack(audio,duration,blocked,position,device,cues,samples){
 const variants=mastodonCues(cues.ninja||[])
 const contacts=ninjaContacts(cues.ninja||[])
 const tracks={...cues,...variants}
 if(contacts.length)tracks.ninja=[...strideCues(cues.ninja),...contacts]
 let generated,accents,updateDips
 function prepareVoices(entries,rate){
  const bank={}
  for(const [id,pcm] of entries){
   const buffer=ctx.createBuffer(1,pcm.length,rate)
   buffer.getChannelData(0).set(pcm)
   bank[id]={buffer,start:0,duration:buffer.duration}
  }
  return bank
 }
 const urls=['music','rock','amen','effects'].map(k=>audio.dataset[k])
 const active=new Set(),levels=new Map(),buses=new Map()
 let ctx,master,rock,amen,buffers,loading,start=null,token=0,modern=true
 const level=key=>levels.get(key)??1
 const actor=zord=>'actor:'+(zord||'shared')
 function fade(node,value){
  const now=ctx.currentTime
  node.gain.cancelScheduledValues(now)
  node.gain.setTargetAtTime(value,now,.008)
 }
 function setLevel(key,value){
  if(!Number.isFinite(value))return
  levels.set(key,Math.max(0,Math.min(1,value)))
  if(buses.has(key))fade(buses.get(key),level(key))
  if(key==='effects'||key.startsWith('actor:'))updateDips?.()
 }
 function select(edition){
  modern=edition==='Modern'
  audio.dataset.drums=modern?'amen':'rock'
  if(rock){fade(rock,Number(!modern));fade(amen,Number(modern))}
 }
 function mute(on){
  audio.muted=on
  if(master)fade(master,on?0:1)
 }
 function gain(parent,value=1){
  const node=ctx.createGain()
  node.gain.value=value
  node.connect(parent)
  return node
 }
 function bus(key,parent=master){
  if(!buses.has(key))buses.set(key,gain(parent,level(key)))
  return buses.get(key)
 }
 function initialize(){
  ctx=device()??new AudioContext({sampleRate:48000})
  // Catch peak transients when several heavy parts lock on the same beat.
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-2
  limiter.knee.value=0
  limiter.ratio.value=20
  limiter.attack.value=.002
  limiter.release.value=.12
  limiter.connect(ctx.destination)
  master=gain(limiter,audio.muted?0:1)
  bus('music')
  rock=gain(bus('rock'),Number(!modern))
  amen=gain(bus('amen'),Number(modern))
  bus('effects')
 }
 function preload(){
  if(loading)return loading
  try{
   if(!ctx)initialize()
   loading=Promise.all(urls.map(async(url,i)=>{
    const r=await fetch(url)
    if(!r.ok)throw Error('Score unavailable')
    const data=await ctx.decodeAudioData(await r.arrayBuffer())
    if(i<3&&Math.abs(data.duration-duration)>.12)throw Error('Score duration mismatch')
    return data
   })).then(data=>{buffers=data}).catch(e=>{loading=null;throw e})
   return loading
  }catch(e){return Promise.reject(e)}
 }
 function voice(buffer,output,temporary=[]){
  const source=ctx.createBufferSource()
  source.buffer=buffer
  source.connect(output)
  active.add(source)
  source.onended=()=>{
   source.onended=null
   source.disconnect()
   for(const node of temporary)node.disconnect()
   active.delete(source)
  }
  return source
 }
 // Playback-local gain stages leave user levels, FX and drum selection
 // independent. Dropping an actor's gain also removes its score dips.
 function shade(stems,when,elapsed){
  const nodes=stems.map(node=>gain(node))
  function schedule(live=false){
   const now=ctx.currentTime
   const begin=live?Math.max(when,now+.008):when
   const points=scoreDips(contacts,elapsed+begin-when,zord=>level('effects')*level(actor(zord)))
   for(const [i,node] of nodes.entries()){
    const param=node.gain
    if(live){
     const current=param.value
     param.cancelScheduledValues(now)
     param.setValueAtTime(current,now)
    }
    for(const [time,value] of points){
     // Give the score a little more space than the rhythm section.
     const amount=i?1-(1-value)*.72:value
     if(time===0&&!live)param.setValueAtTime(amount,begin)
     else param.linearRampToValueAtTime(amount,begin+time)
    }
   }
  }
  schedule()
  updateDips=()=>schedule(true)
  return nodes
 }
 function pause(){
  ++token
  updateDips=null
  for(const source of active){source.stop();source.onended?.()}
  start=null
 }
 function effects(film,when,elapsed,length){
  for(const cue of tracks[film]||[]){
   const sample=samples[cue.id]??generated?.[cue.id]??accents?.[cue.id]
   if(!sample)continue
   const {at,rate=1,pan=0,gain:value=1}=cue
   // Resume overlapping cues at the correct sample even when pitched.
   // Clip on the film clock to prevent bleed into the next sprite entry.
   const skipped=Math.max(0,elapsed-at)
   const remaining=Math.min(sample.duration/rate,cue.duration??Infinity,length-at)-skipped
   if(remaining<1/48000)continue
   const begin=when+Math.max(0,at-elapsed),end=begin+remaining
   const channel=bus(actor(cue.zord),bus('effects'))
   const envelope=gain(channel,0)
   const edge=Math.min(.004,remaining/3)
   envelope.gain.setValueAtTime(0,begin)
   envelope.gain.linearRampToValueAtTime(value,begin+edge)
   envelope.gain.setValueAtTime(value,end-edge)
   envelope.gain.linearRampToValueAtTime(0,end)
   const nodes=[envelope]
   let dest=envelope
   if(pan&&ctx.createStereoPanner){
    dest=ctx.createStereoPanner()
    dest.pan.value=pan
    dest.connect(envelope)
    nodes.push(dest)
   }
   const hit=voice(sample.buffer??buffers[3],dest,nodes)
   hit.playbackRate.value=rate
   hit.start(begin,sample.start+skipped*rate)
   hit.stop(end)
  }
 }
 async function play(seconds,film,origin){
  pause()
  const request=token
  try{
   const ready=preload()
   await Promise.all([ready,ctx?.resume()])
   if(request!==token)return
   if(variants[film]&&!generated)generated=prepareVoices(Object.entries(mastodonSounds()),mastodonRate)
   const enhance=film==='ninja'&&contacts.length>0
   if(enhance&&!accents){
    accents={...prepareVoices(contacts.map(c=>[c.id,renderContact(c)]),contactRate),
             ...prepareVoices(strideSounds(),strideRate)}
   }
   const offset=Math.max(origin,Math.min(duration,Math.max(seconds,position())))
   if(offset>=duration)return
   const when=ctx.currentTime+.018
   start=when-offset
   const stems=[bus('music'),rock,amen]
   const outputs=enhance?shade(stems,when,offset-origin):stems
   for(const [i,node] of outputs.entries()){
    const stem=voice(buffers[i],node,enhance?[node]:[])
    stem.start(when,offset,duration-offset)
   }
   effects(film,when,offset-origin,duration-origin)
  }catch(e){if(request===token){pause();blocked()}}
 }
 function time(){
  return start===null?null:Math.min(duration,Math.max(0,ctx.currentTime-start))
 }
 // Unlock while the initiating gesture is still active on mobile.
 function unlock(){ctx?.resume().catch(()=>{})}
 function actors(film){
  return [...new Set((tracks[film]||[]).map(c=>c.zord).filter(k=>k&&k!=='shared'))]
 }
 return {select,mute,play,pause,preload,time,unlock,level,setLevel,actors,actor,get suspended(){return ctx?.state==='suspended'}}
}

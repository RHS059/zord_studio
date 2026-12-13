// Both cuts use the unshortened 24 fps Ninja score. Check contact times and
// run the real scheduler against a deterministic graph, including seek tails.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {mastodonCues,mastodonRate,mastodonSounds} from './mastodon-cues.mjs'
import {soundtrack} from './soundtrack.mjs'
import {Clock} from './test-audio.mjs'
import {compileTimeline} from './timeline.mjs'

const read=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const {fps,duration}=compileTimeline(read('timeline.json'))
const original=read('cues.json'),samples=read('effects.json'),bank=mastodonSounds()
const routes=mastodonCues(original.ninja)
const near=(a,b)=>assert(Math.abs(a-b)<1/mastodonRate,a+' != '+b)
const loads=[]
globalThis.fetch=async url=>{loads.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}}
const audio={muted:false,dataset:{music:'music',rock:'rock',amen:'amen',effects:'fx'}}
const ctx=new Clock()
const player=soundtrack(audio,duration,()=>assert.fail('Transport blocked'),()=>0,()=>ctx,original,{...samples})
const generated=new Map()
for(const [id,pcm] of Object.entries(bank)){
 const peak=pcm.reduce((a,b)=>Math.max(a,Math.abs(b)),0)
 near(peak,.75)
 samples[id]={start:0,duration:pcm.length/mastodonRate}
}
assert.deepEqual(mastodonSounds(),bank)
assert.equal(fps,24)
assert.deepEqual(original,read('cues.json'))
assert(!player.actors('ninja').includes('Mastodon'))

for(const [film,cues] of Object.entries(routes)){
 const arms=film==='mastodon'
 const actors=['Bear','Crane','Frog','Mastodon']
 if(!arms)actors.push('Ape','Wolf')
 assert.deepEqual(player.actors(film).sort(),actors.sort())
 assert(cues.every(c=>samples[c.id]&&c.at>=0&&c.at<duration&&c.gain>0&&c.gain<=1))
 assert(!cues.some(c=>/Falcon/.test(c.id)))
 if(arms)assert(!cues.some(c=>/Ape|Wolf/.test(c.id)))
 else{
  const wall=c=>c.at*fps>=1076&&c.at*fps<=1184&&(c.zord==='Ape'||c.zord==='Wolf')
  assert.deepEqual(cues.filter(wall),original.ninja.filter(wall))
 }
 const contacts=arms?
  [[284,'Mastodon-Trumpet'],[995,'Servo-Extend'],[1016,'Servo-Core'],[1045,'Lock-Shoulders'],
   [1216,'Lock-Seal'],[1247,'Lock-Body']]:
  [[1045,'Lock-Seal'],[1199,'Lock-Red','Ape'],[1201,'Lock-Blue','Wolf'],
   [1246,'Lock-Shoulders'],[1253,'Lock-Shoulders']]
 const marks=[
  [909,'Tread-Mastodon'],[911.64,'Piston-Mastodon'],[914.28,'Tread-Mastodon'],
  [916,'Servo-Extend'],[922,'Servo-Fold'],[930,'Servo-Core'],[938,'Servo-Extend'],
  [946,'Servo-Fold'],[950,'Lock-Body'],[927,'Servo-Fold','Bear'],[936,'Servo-Core','Bear'],
  [952,'Bear-Lunge','Bear'],[1040,'Ninja-Landing','Frog'],[1045,'Lock-Body','Bear'],
  [1191,'Lock-Helmet','Crane'],...contacts]
 assert(!cues.some(c=>c.zord==='Mastodon'&&c.id==='Ninja-Landing'))
 assert(!cues.some(c=>c.id==='Tread-Bear'&&c.at*fps>=920&&c.at*fps<950))
 assert(!cues.some(c=>c.zord==='Mastodon'&&c.at*fps>=1076&&c.at*fps<1198))
 for(const [frame,id,zord='Mastodon'] of marks)
  assert.equal(cues.filter(c=>c.id===id&&c.zord===zord&&Math.abs(c.at*fps-frame)<.0001).length,
   id==='Lock-Shoulders'&&arms?2:1,film+' '+id+' '+frame)
 const locks=cues.filter(c=>c.zord==='Mastodon'&&c.id==='Lock-Shoulders')
 assert.deepEqual(locks.map(c=>Math.sign(c.pan)),[-1,1])
 const march=cues.filter(c=>c.id==='Tread-Mastodon'&&c.at*fps>=561&&c.at*fps<822)
 const rear=cues.filter(c=>c.id==='Piston-Mastodon'&&c.at*fps>=561&&c.at*fps<822)
 assert.equal(rear.length,49)
 rear.forEach((c,i)=>near(c.at,march[i].at+2.64/fps))
 assert.equal(march.length,50)
 march.forEach((c,i)=>near(c.at,(561+5.28*i)/fps))

 // Schedule every voice, then seek into the generated horn, a pitched
 // footstep and both latches. No source may outlive this cut or the seek.
 for(const elapsed of [0,617/fps+.3,march[25].at+.052,922.2/fps,950.5/fps,1045.25/fps,...locks.map(c=>c.at+.061),duration-.13]){
  const before=Clock.voices.length
  await player.play(elapsed,film,0)
  const [music,rock,amen,...voices]=Clock.voices.slice(before)
  for(const stem of [music,rock,amen]){
   near(stem.time,music.time)
   near(stem.offset,elapsed)
   near(stem.duration,duration-elapsed)
  }
  const end=c=>Math.min(duration,c.at+Math.min(c.duration??Infinity,samples[c.id].duration/(c.rate??1)))
  const live=cues.filter(c=>end(c)-elapsed>=1/mastodonRate)
  assert.equal(voices.length,live.length)
  player.setLevel(player.actor('Mastodon'),.36)
  player.setLevel('effects',.77)
  voices.forEach((voice,i)=>{
   const c=live[i],rate=c.rate??1
   near(voice.time,music.time+Math.max(0,c.at-elapsed))
   near(voice.offset,samples[c.id].start+rate*Math.max(0,elapsed-c.at))
   near(voice.end,music.time+end(c)-elapsed)
   near(voice.playbackRate.value,rate)
   if(c.pan)near(voice.next.pan.value,c.pan)
   const envelope=c.pan?voice.next.next:voice.next
   near(envelope.gain.events[1][0],c.gain)
   near(envelope.next.gain.value,c.zord==='Mastodon'?.36:1)
   near(envelope.next.next.gain.value,.77)
   if(bank[c.id]){
    if(!generated.has(c.id)){
     assert.deepEqual(voice.buffer.getChannelData(0),bank[c.id])
     generated.set(c.id,voice.buffer)
    }
    assert.equal(generated.get(c.id),voice.buffer)
   }
  })
  ctx.currentTime=music.time+.025
  const t=player.time(),count=Clock.voices.length
  for(const finish of ['Classic','Modern','Enamel','Modern']){
   player.select(finish)
   near(player.time(),t)
   assert.equal(Clock.voices.length,count)
   assert(!voices.some(v=>v.off||v.stopped))
   near(rock.next.gain.value,finish==='Modern'?0:1)
   near(amen.next.gain.value,finish==='Modern'?1:0)
  }
  player.pause()
  assert(Clock.voices.slice(before).every(v=>v.stopped&&v.off))
 }
 console.log(film,cues.length,'cues passed with synchronized contacts, seeks, edition swaps and isolated levels.')
}
assert.equal(generated.size,3)
assert.deepEqual(loads,['music','rock','amen','fx'])

// Run with node src/test-ninja-sound.mjs. Use the production transport and
// actual cue sheet, not wall-clock timers or a separate copy of the edit.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {contactRate,ninjaContacts,renderContact,scoreDips} from './ninja-sound.mjs'
import {soundtrack} from './soundtrack.mjs'
import {Clock} from './test-audio.mjs'
const read=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const cues=read('cues.json'),samples=read('effects.json')
const {fps,events,frameCount}=read('timeline.json'),duration=frameCount/fps
const contacts=ninjaContacts(cues.ninja)
const near=(a,b)=>assert(Math.abs(a-b)<1/48000,a+' != '+b)
const marks=['body','ape-shoulder','wolf-shoulder','helmet','red','blue','landing','burst','seal']
assert.equal(contacts.length,marks.length)
assert.deepEqual(contacts.filter(c=>c.grains).map(c=>c.zord),['Bear','Ape','Wolf','Crane','Ape','Wolf','shared'])
assert.deepEqual(contacts.map(c=>c.frames),[4,4.5,4.5,3,3,3,0,3,2])
const full=()=>1,points=scoreDips(contacts,0,full)
assert(points.every(([t,v],i)=>v>=.75&&v<=1&&(!i||t>points[i-1][0])))
assert.deepEqual(scoreDips(contacts,0,()=>0),[[0,1]])
for(const [i,c] of contacts.entries()){
 near(c.at,events.find(e=>e.id===marks[i]).frame/fps)
 const pcm=renderContact(c)
 assert.deepEqual(pcm,renderContact(c))
 assert(pcm.every(Number.isFinite))
 near(pcm.reduce((peak,s)=>Math.max(peak,Math.abs(s)),0),.74)
 near(pcm[0],0);near(pcm.at(-1),0)
 assert(c.at+pcm.length/contactRate<=duration)
 // Check for actual catch and late shower energy, not just cue metadata.
 const power=(start,end)=>pcm.slice(start*contactRate,end*contactRate).reduce((x,v)=>x+v*v,0)
 if(c.frames)assert(power(c.frames/fps,c.frames/fps+.03)>4,c.id)
 if(c.grains)assert(power(.32,.42)>.14,c.id)
 const gain=offset=>scoreDips(contacts,c.at+offset,full)[0][1]
 near(gain(-.012),1-c.duck/2)
 near(gain(.04),1-c.duck)
 near(gain((.095+.232)/2),1-c.duck/2)
 near(gain(.24),1)
}
const requests=[]
globalThis.fetch=async url=>{requests.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}}
const ctx=new Clock(),audio={dataset:{music:'m',rock:'r',amen:'a',effects:'fx'},muted:false}
const mix=soundtrack(audio,duration,()=>assert.fail('blocked'),()=>0,()=>ctx,cues,samples)
const play=async (at,film='ninja')=>{
 const n=Clock.voices.length
 await mix.play(at,film,0)
 return Clock.voices.slice(n)
}
const all=await play(0)
const added=voices=>voices.filter(v=>v.buffer.sampleRate===contactRate)
const layers=added(all)
assert.equal(layers.length,contacts.length)
for(const [i,v] of layers.entries()){
 const c=contacts[i]
 near(v.time-all[0].time,c.at)
 near(v.end-v.time,v.buffer.duration)
 near(v.offset,0)
 near(v.next.pan?.value??0,c.pan??0)
 near(v.playbackRate.value,1)
 const envelope=c.pan?v.next.next:v.next
 near(envelope.gain.events[1][0],c.gain)
 const sprite=all.find(x=>x.buffer!==v.buffer&&Math.abs(x.time-v.time)<1/48000&&x.offset>0)
 assert(sprite,c.id)
 assert.equal(envelope.next,c.pan?sprite.next.next.next:sprite.next.next)
}
const [music,rock,amen]=all
const automation=()=>music.next.gain.events
near(automation()[2][0],1-contacts[0].duck)
near(automation()[2][1],layers[0].time)
near(rock.next.gain.events[2][0],1-contacts[0].duck*.72)
mix.select('Classic');near(rock.next.next.gain.value,1);near(amen.next.next.gain.value,0)
mix.select('Modern');near(rock.next.next.gain.value,0);near(amen.next.next.gain.value,1)
mix.mute(true);near(music.next.next.next.gain.value,0)
mix.mute(false);near(music.next.next.next.gain.value,1)
ctx.currentTime=layers[0].time+.05
const before=automation().length
mix.setLevel('actor:Bear',0)
near(automation()[before+1][0],1)
near(automation()[before+2][1],layers[1].time-.024)
mix.setLevel('effects',0)
near(automation().at(-1)[0],1)
near(automation().at(-1)[1],ctx.currentTime+.008)
mix.setLevel('actor:Bear',1);mix.setLevel('effects',1)
mix.pause()
assert(all.every(v=>v.stopped&&v.off))
assert([music,rock,amen].every(v=>v.next.off))
const pending=mix.play(0,'ninja',0)
mix.pause()
await pending
assert.equal(Clock.voices.length,all.length,'stale resume')
for(const [i,c] of [...contacts.entries()].reverse()){
 for(const age of [.055,.34]){
  const resumed=await play(c.at+age)
  const tail=added(resumed).find(v=>v.buffer===layers[i].buffer)
  assert(tail,c.id)
  near(tail.time,resumed[0].time)
  near(tail.offset,age)
  near(tail.end-tail.time,tail.buffer.duration-age)
  // The Wolf tail overlaps the following helmet contact.
  const current=contacts.find(x=>x.at<=c.at+age&&x.at+.095>c.at+age)
  near(resumed[0].next.gain.events[0][0],1-(current?.duck??0))
 }
}
assert.equal(added(await play(duration-.03)).length,0)
assert.deepEqual(added(await play(0)).map(v=>v.buffer),layers.map(v=>v.buffer))
for(const film of ['falcon','thunder','tiger','mega-tiger','mastodon','mastodon-cannons']){
 const voices=await play(0,film)
 assert.equal(added(voices).length,0,film)
 assert.equal(voices[0].next.gain.events.length,0,film)
}
mix.pause()
assert.deepEqual(requests,['m','r','a','fx'])
assert.deepEqual(cues,read('cues.json'))
console.log('Ninja: nine synchronized contacts, seven showers, actor-aware dips, drum swaps, reverse seeks, cancellation, replay, and six unmodified alternate mixes passed.')

// Check the original timeline and the shorter Falcon cut through the same
// transport used by the film viewer, including seeks into pitched impacts.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compileTimeline} from './timeline.mjs'
import {falconCut} from './finale.js'
import {soundtrack} from './soundtrack.mjs'
import {Clock} from './test-audio.mjs'

const load=name=>JSON.parse(readFileSync(new URL(name,import.meta.url)))
const timeline=load('timeline.json'),cues=load('cues.json'),samples=load('effects.json')
const original=compileTimeline(timeline)
const hits=Object.fromEntries(original.events.map(e=>[e.id,e.frame]))
const start=timeline.shots.find(s=>s.id==='arms-lock').frame
const end=timeline.shots.find(s=>s.id==='city-reveal').frame
const near=(a,b)=>assert(Math.abs(a-b)<1/48000,'Unsynchronized cue '+a+' vs '+b)
const ctx=new Clock(),audio={muted:false,dataset:{music:'a',rock:'b',amen:'c',effects:'d'}}
globalThis.fetch=async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)})
const player=soundtrack(audio,original.duration,()=>assert.fail('Transport blocked'),()=>0,()=>ctx,cues,samples)
let reference
for(const [name,reel] of [['ninja',original],['falcon',falconCut(original)]]){
 const armTime=reel.chapters.find(([key])=>key==='Arms')[1]
 const frame=t=>reel.at(t).clock*reel.fps
 near(frame(armTime)/reel.fps,start/reel.fps)
 const section=cues[name].filter(c=>frame(c.at)>=start-.0001&&frame(c.at)<end-.0001)
 const normalized=section.map(({at,...c})=>[Math.round(frame(at)*1000),c])
 if(reference)assert.deepEqual(normalized,reference)
 reference=normalized
 const shoulderHits=section.filter(c=>c.id==='Lock-Shoulders')
 assert.deepEqual(shoulderHits.map(c=>c.zord),['Ape','Wolf'])
 const required=[
  ...[1,2,3].map(i=>['ape-grip-'+i,'Ape','Tread-Ape']),
  ...[1,2,3,4,5].map(i=>['wolf-paw-'+i,'Wolf','Tread-Wolf']),
  ['ape-kick','Ape','Ninja-Landing'],['wolf-kick','Wolf','Ninja-Landing'],
  ['ape-shoulder','Ape','Lock-Shoulders'],['wolf-shoulder','Wolf','Lock-Shoulders'],
  ['helmet','Crane','Lock-Helmet'],['red','Ape','Lock-Red'],['blue','Wolf','Lock-Blue']
 ]
 for(const [mark,zord,sound] of required){
  const matching=section.filter(c=>c.id===sound&&c.zord===zord&&Math.abs(frame(c.at)-hits[mark])<.0001)
  assert.equal(matching.length,1,name+' '+mark)
  const cue=matching[0]
  if(zord!=='Crane')assert.equal(Math.sign(cue.pan),zord==='Ape'?-1:1)
  const elapsed=.055
  const before=Clock.voices.length
  await player.play(cue.at+elapsed,name,0)
  const voices=Clock.voices.slice(before)
  const offset=samples[sound].start+elapsed*(cue.rate??1)
  const voice=voices.slice(3).find(v=>Math.abs(v.offset-offset)<1/48000)
  assert(voice,name+' missing on scrub into '+mark)
  near(voice.time,voices[0].time)
  if(cue.pan)near(voice.next.pan.value,cue.pan)
  const bus=cue.pan?voice.next.next.next:voice.next.next
  player.setLevel(player.actor(zord),.35)
  near(bus.gain.value,.35)
  player.setLevel(player.actor(zord),1)
  player.pause()
  assert(voices.every(v=>v.stopped&&v.off))
 }
 console.log(name,section.length,'wall and assembly cues,',required.length,'timed contacts and scrub checks passed')
}

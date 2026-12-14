// Compare the actual audible cut against the same paw contacts the rig uses.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {solo,team,wolfLeap} from './ninja-steps.js'
import {strideCues,strideSounds,strideRate} from './ninja-stride-sound.mjs'
import {soundtrack} from './soundtrack.mjs'
import {Clock} from './test-audio.mjs'
const load=file=>JSON.parse(readFileSync(new URL(file,import.meta.url)))
const sheet=load('cues.json'),samples=load('effects.json')
const {fps,frameCount,shots}=load('timeline.json')
const now=strideCues(sheet.ninja)
const {deck,land,lip,roof}=wolfLeap
const form=shots.find(s=>s.id==='team-approach')
const frame=c=>Math.round(c.at*fps)
const near=(a,b)=>assert(Math.abs(a-b)<1/48000,a+' != '+b)
const treads=(name,wide=false)=>now.filter(c=>c.id==='Tread-'+name&&frame(c)<form.endFrame&&
 (wide?frame(c)>=form.frame:frame(c)<form.frame)).map(frame)
for(const wide of [false,true]){
 const group=wide?team:solo,base=wide?form.frame:0
 const beats=(actor,extra=[])=>group[actor].flatMap(f=>[base+f,...extra.map(d=>base+f+d)])
 assert.deepEqual(treads('Ape',wide),beats('Ape'))
 assert.deepEqual(treads('Bear',wide),beats('Bear',[1]))
 assert.deepEqual(treads('Frog',wide),beats('Frog',[7]).slice(wide?0:4))
 assert.deepEqual(treads('Wolf',wide),wide?beats('Wolf'):[roof,...beats('Wolf')])
}
const wolf=now.filter(c=>c.zord==='Wolf'&&frame(c)>=313&&frame(c)<453)
const marks=id=>wolf.filter(c=>c.id===id).map(frame)
assert.deepEqual(marks('Wolf-Deck'),[...solo.Wolf.filter(f=>f<lip),lip])
assert.deepEqual(marks('Wolf-Air'),[lip])
assert.deepEqual(marks('Ninja-Landing'),[land])
assert(!wolf.some(c=>c.id.startsWith('Frog-')))
assert.deepEqual(wolf.filter(c=>frame(c)>lip&&frame(c)<land).map(c=>c.id),['Servo-Fold','Servo-Extend'])
assert(wolf.some(c=>frame(c)===land+2&&c.id==='Fingers-Wolf'))
assert.deepEqual(now.filter(c=>frame(c)>=form.endFrame),sheet.ninja.filter(c=>frame(c)>=form.endFrame))
assert.deepEqual(sheet,load('cues.json'))
const bank=Object.fromEntries(strideSounds())
assert.deepEqual(Object.fromEntries(strideSounds()),bank)
for(const pcm of Object.values(bank)){
 near(pcm.reduce((peak,s)=>Math.max(peak,Math.abs(s)),0),.72)
 assert(pcm.every(Number.isFinite))
}
const wind=bank['Wolf-Air'],slice=Math.floor(wind.length/4)
const power=part=>part.reduce((sum,v)=>sum+v*v,0)
assert(power(wind.slice(-slice))>power(wind.slice(0,slice))*5)

const loads=[]
globalThis.fetch=async url=>{loads.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}}
const ctx=new Clock(),audio={dataset:{music:'m',rock:'r',amen:'a',effects:'fx'},muted:false}
const mix=soundtrack(audio,frameCount/fps,()=>assert.fail('blocked'),()=>0,()=>ctx,sheet,samples)
async function play(f,film='ninja'){
 const n=Clock.voices.length
 await mix.play(f/fps,film,0)
 return Clock.voices.slice(n)
}
const added=v=>v.buffer.sampleRate===strideRate
const voices=await play(0),beds=voices.filter(added)
const air=beds.find(v=>v.buffer.duration>1)
near(air.time-voices[0].time,lip/fps)
near(air.end-voices[0].time,land/fps)
near(beds[0].time-voices[0].time,deck/fps)
assert.equal(beds.length,marks('Wolf-Deck').length+1)
assert.equal(voices.slice(0,3).filter(v=>v.duration===frameCount/fps).length,3)
mix.setLevel('actor:Wolf',.37)
for(const c of wolf){
 const source=voices.find(v=>Math.abs(v.time-voices[0].time-c.at)<1/48000&&
  (bank[c.id]?added(v)&&v.buffer.duration===bank[c.id].length/strideRate:Math.abs(v.offset-samples[c.id].start)<1/48000))
 assert(source,c.id+' '+frame(c))
 near(source.playbackRate.value,c.rate)
 near(source.next.pan.value,c.pan)
 near(source.next.next.next.gain.value,.37)
}
mix.pause()
assert(voices.every(v=>v.stopped&&v.off))
for(const f of [land+2,land,land-3,lip+1,deck,0]){
 const active=await play(f)
 const breeze=active.find(v=>v.buffer===air.buffer)
 assert.equal(!!breeze,f<land)
 if(breeze){
  near(breeze.time-active[0].time,Math.max(0,lip-f)/fps)
  near(breeze.offset,Math.max(0,f-lip)/fps)
  near(breeze.end-active[0].time,(land-f)/fps)
 }
}
for(const edit of ['falcon','thunder','tiger','mega-tiger','mastodon','mastodon-cannons']){
 const alternate=await play(0,edit)
 assert(!alternate.some(added))
}
mix.pause()
assert.deepEqual(loads,['m','r','a','fx'])
console.log('Ninja solo and formation treads, deck, uninterrupted descent, deployed landing, rear catch, reverse seeks, actor gain and six untouched cuts passed.')

// Exercise production edition handlers against a deterministic Web Audio graph.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {soundtrack} from './soundtrack.mjs'
import {Clock} from './test-audio.mjs'
import {compileTimeline} from './timeline.mjs'
const reel=compileTimeline(JSON.parse(readFileSync('src/timeline.json')))
const main=readFileSync('src/main.js','utf8')
const fragment=(a,b)=>main.slice(main.indexOf(a),main.indexOf(b,main.indexOf(a)))
const voices=Clock.voices,loads=[]
const flush=()=>new Promise(resolve=>setImmediate(resolve))
const near=(x,y)=>assert(Math.abs(x-y)<.000001,x+' != '+y)
globalThis.AudioContext=Clock
globalThis.fetch=async url=>{loads.push(url);return {ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}}
const button=()=>({setAttribute(k,v){this[k]=v},querySelector(){return this}})
const score={...button(),dataset:{music:'music.mp3',rock:'rock.mp3',amen:'amen.mp3',effects:'fx.mp3'},muted:false,removeAttribute(){}}
const nodes={score,sound:button(),filmEdition:button(),classic:button(),modern:button(),enamel:button()}
const noop=()=>{}
const sandbox={
 $:k=>nodes[k],filming:false,cinematic:true,reel,soundtrack,
 cues:{ninja:[{at:.8,id:'hit',zord:'Ape',rate:1.2,gain:.7,pan:-.25},{at:3,id:'latch',duration:.32}],tiger:[{at:.15,id:'hit',zord:'White Tiger'}]},
 samples:{hit:{start:5,duration:2.4},latch:{start:9,duration:1.2}},
 filmMixer:()=>({select:noop}),filmId:'ninja',earlyAudio:null,
 original:reel,production:null,notice:{textContent:''},syncRoute:noop,audioStart:()=>reel.duration-sandbox.reel.duration,playing:false,busy:false,edition:'Modern',posing:false,progress:0,
 editions:{Modern:{assembly:true},Classic:{assembly:true},Enamel:{assembly:true}},
 renderer:{shadowMap:{}},dirty:false,stalls:0,console,quality:noop,chrome:noop,
 transport:noop,leaveTake:noop,prepareTake:noop,assignAnimation:noop,
 docked:null,releaseFalcon:noop,mast:null,releaseMastodon:noop,
 loadAnimation:async()=>{},performance,loading(){throw Error('film must not freeze')},
 seek(p){sandbox.progress=p}
}
const mod=runInNewContext([
 fragment("const score=$('score')",'function chrome()'),
 fragment('function toggle(on)','function refreshBird('),
 fragment('async function changeEdition(choice)','if(editions[edition].pose)'),
 '({trackMix,toggle,changeEdition})'
].join('\n'),sandbox)
await mod.trackMix.preload()
mod.toggle(true)
await flush()
const context=Clock.active
assert.equal(voices.length,5)
const [music,rock,amen,hit,latch]=voices
for(const v of [music,rock,amen]){near(v.time,music.time);near(v.offset,0);near(v.duration,reel.duration)}
near(hit.time,music.time+.8);near(hit.offset,5);near(hit.end,hit.time+2)
near(hit.next.pan.value,-.25);near(hit.playbackRate.value,1.2)
near(hit.next.next.gain.events[1][0],.7)
near(latch.end,latch.time+.32)
const master=music.next.next
assert.equal(rock.next.next.next,master)
assert.equal(amen.next.next.next,master)
assert.equal(hit.next.next.next.next,latch.next.next.next)
assert.equal(latch.next.next.next.next,master)
for(const [key,bus,value] of [['music',music.next,.87],['rock',rock.next.next,.72],['amen',amen.next.next,.58],
 ['effects',latch.next.next.next,.4],['actor:Ape',hit.next.next.next,.26],['actor:shared',latch.next.next,.17]]){
 mod.trackMix.setLevel(key,value)
 near(bus.gain.value,value)
}
near(rock.next.gain.value,0)
context.currentTime=1.31
const before=mod.trackMix.time()
for(let i=0;i<30;i++){
 if(i===10||i===25)nodes.sound.onclick()
 await nodes.filmEdition.onclick()
 assert.equal(mod.trackMix.time(),before)
 assert.equal(sandbox.playing,true)
 assert.equal(score.dataset.drums,i%2?'amen':'rock')
 assert.equal(master.gain.value,i>=10&&i<25?0:1)
 near(rock.next.gain.value,i%2?0:1);near(amen.next.gain.value,i%2?1:0)
 near(rock.next.next.gain.value,.72);near(amen.next.next.gain.value,.58)
 near(hit.next.next.next.gain.value,.26)
 assert.equal(voices.length,5)
 assert(!voices.some(v=>v.stopped))
}
let complete
sandbox.editions.Classic.assembly=false
sandbox.loadAnimation=()=>new Promise(r=>{complete=r})
const pending=nodes.filmEdition.onclick()
assert.ok(sandbox.playing&&!sandbox.busy)
await nodes.filmEdition.onclick()
complete();await pending
assert.equal(sandbox.edition,'Modern')
mod.toggle(false)
assert(voices.every(v=>v.stopped&&v.off))
sandbox.seek(1.3/reel.duration)
await mod.changeEdition('Enamel')
assert.equal(nodes.filmEdition.textContent,'Enamel · Rock')
assert.equal(mod.trackMix.time(),null)
mod.toggle(true)
await flush()
const [restart,,,resumed,future]=voices.slice(5)
near(restart.offset,1.3)
near(resumed.time,restart.time)
near(resumed.offset,5+.5*1.2)
near(resumed.end,restart.time+1.5)
near(future.time,restart.time+1.7)
await nodes.filmEdition.onclick()
await nodes.filmEdition.onclick()
assert.equal(sandbox.edition,'Enamel')
assert.equal(voices.length,10)
mod.toggle(false)
sandbox.seek(.73);mod.toggle(true);await flush()
assert.equal(voices.length,13,'completed effects must stay silent')
near(voices.at(-1).offset,.73*reel.duration)
mod.toggle(false)
sandbox.reel={duration:32};sandbox.filmId='tiger';sandbox.seek(0)
mod.toggle(true);await flush()
const tigerStart=voices[13]
near(tigerStart.offset,reel.duration-32)
near(voices.at(-1).time,tigerStart.time+.15)
context.currentTime+=31.968
near(mod.trackMix.time()-reel.duration+32,31.95)
await nodes.filmEdition.onclick()
assert.equal(voices.length,17)
assert.equal(voices.at(-1).stopped,undefined)
assert.deepEqual(loads,['music.mp3','rock.mp3','amen.mp3','fx.mp3'])
mod.toggle(false)
mod.toggle(true);mod.toggle(false);await flush()
assert.equal(voices.length,17,'late decode must not restart a paused film')
console.log('Three synchronized stems, 30 live finish swaps, level isolation, mute, paused scrub, overlapping FX, short Tiger offset and stale load cancellation passed.')

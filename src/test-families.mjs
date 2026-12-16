import assert from 'node:assert/strict'
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
import {setTimeout as delay} from 'node:timers/promises'
const code=readFileSync('src/families.js','utf8')
const tabs=[...readFileSync('src/template.html','utf8').matchAll(/<button data-zord="([a-z-]+)"/g)].map(x=>x[1])
assert.deepEqual(tabs,['ninja','falcon','dino','thunder','tiger','dragonzord','hands','hips','special'])
function create(hash='',slow='',ready=true){
 const deferred=[],calls=[]
 const events={},requests=[],location={hash:'#'+hash},classes=new Set(),frames=[]
 const history={replaceState(_,title,h){location.hash=h}}
 const buttons=tabs.map(zord=>({dataset:{zord},addEventListener(e,f){this[e]=f},setAttribute(k,v){this[k]=v}}))
 const controls={getAttribute:()=>null}
 const dinos=['trex','mastodon'].map(dino=>({dataset:{dino},addEventListener(e,f){this[e]=f},setAttribute(k,v){this[k]=v}}))
 const ids={
  dinoBar:{querySelectorAll:()=>dinos},
  poseMode:{disabled:false},go:{dataset:{},click(){}},
  familyBar:{querySelectorAll:()=>buttons},familyStudio:{prepend:f=>frames.push(f)},familyStatus:{},startFilm:{},
  trexBundle:{dataset:{url:'trex'}},hipsBundle:{dataset:{url:'hips'}},specialBundle:{dataset:{url:'special'}},dragonzordBundle:{dataset:{url:'dragonzord'}},handsBundle:{dataset:{url:'hands'}},studioBundle:{dataset:{url:'studio'}},studioPlay:controls,orbit:controls
 }
 const document={
  body:{classList:{toggle:(key,on)=>on?classes.add(key):classes.delete(key),contains:key=>classes.has(key)}},
  createElement:()=>({hidden:false,contentWindow:{messages:[],postMessage(m){this.messages.push(m)}}}),
  getElementById:n=>ids[n],querySelector:()=>({}),querySelectorAll:()=>[]
 }
 const window={addEventListener:(k,f)=>events[k]=f,filmMeta:ready?{}:null,openNinja(){calls.push('ninja')},openFalcon(){},openMastodon(name){this.mastodonView=name}}
 const delayed=Promise.withResolvers()
 const fetch=async key=>{
  requests.push(key)
  if(key===slow)await delayed.promise
  return new Response(gzipSync('<html>'+key+'</html>'))
 }
 runInNewContext(code,{requestAnimationFrame:fn=>deferred.push(fn),document,window,location,history,fetch,Blob,Response,Uint8Array,DecompressionStream,TextDecoder,atob,console,MutationObserver:class{observe(){}}})
 return {calls,finishBoot(){window.filmMeta={};deferred.splice(0).forEach(f=>f())},mastodon:()=>window.mastodonView,start:()=>{ids.startFilm.onclick();return ids.go.dataset},resume:detail=>events.returnToStudio({detail}),frames,requests,location,classes,delayed,status:ids.familyStatus,active:()=>buttons.filter(b=>b['aria-pressed']==='true').map(b=>b.dataset.zord),
  select:n=>dinos.find(b=>b.dataset.dino===n).click(),
  click:n=>buttons.find(b=>b.dataset.zord===n).click(),jump(n){location.hash='#'+n;events.hashchange()},
  ack(frame,activeZord,route=activeZord){events.message({source:frame.contentWindow,data:{activeZord,route}})},
  async wait(i){const until=Date.now()+5000;while(Date.now()<until&&frames.length<=i)await delay(2);assert(frames[i],'stage did not mount for '+location.hash);return frames[i]}
 }
}
for(const n of ['ninja','ape','ape-arm','blue-wolf','wolf-arm','falcon','film','assembly','watch','classic','neck','socket','classic-neck','classic-socket'])assert.deepEqual(create(n).requests,[])
for(const n of ['firebird','lion','unicorn','griffin','warrior','thunder-helmet','dragon','dragon-eyes','warrior-profile','warrior-face','warrior-neck','warrior-hinge','warrior-stance','warrior-strike','thunder','mega-tiger','tiger-profile','tiger']){
 const c=create(n),f=await c.wait(0),key=n.includes('tiger')?'tiger':'thunder'
 assert.deepEqual(c.requests,['studio']);assert.equal(f.name,n);assert.deepEqual(c.active(),[key]);c.ack(f,key,n);assert(c.status.hidden)
}
const combos=create('special'),formation=await combos.wait(0)
assert.equal(formation.name,'special')
assert.deepEqual(combos.requests,['special'])
combos.ack(formation,'special')
assert(combos.status.hidden)
combos.click('ninja')
assert(formation.hidden)
assert.equal(formation.contentWindow.messages.at(-1).visible,false)
combos.click('special')
assert.equal(formation.contentWindow.messages.at(-1).visible,true)
assert.equal(combos.frames.length,1)
const jaw=create('dragonzord-jaw'),jawFrame=await jaw.wait(0)
assert.equal(jawFrame.name,'dragonzord-jaw')
assert.deepEqual(jaw.active(),['dragonzord'])
assert.deepEqual(jaw.requests,['dragonzord'])
jaw.ack(jawFrame,'dragonzord','dragonzord-jaw')
assert(jaw.status.hidden)
jaw.ack(jawFrame,'dragonzord')
assert.equal(jaw.location.hash,'#dragonzord')
jaw.jump('dragonzord-jaw')
assert.equal(jawFrame.contentWindow.messages.at(-1).zord,'dragonzord-jaw')
jaw.jump('tiger-profile')
const tiger=await jaw.wait(1)
assert.equal(tiger.name,'tiger-profile')
assert.deepEqual(jaw.active(),['tiger'])
jaw.ack(tiger,'tiger','tiger-profile')
assert(jaw.status.hidden)
for(const route of ['ape','ape-arm','blue-wolf','wolf-arm'])for(const ready of [false,true]){
 const view=create('special','',ready)
 const special=await view.wait(0)
 view.jump(route)
 view.finishBoot()
 assert.deepEqual(view.calls,[],route+' was reset to assembly')
 assert(special.hidden)
 assert.deepEqual(view.active(),['ninja'])
}
jaw.jump('warrior-neck')
assert.deepEqual(jaw.active(),['thunder'])
assert.equal(tiger.contentWindow.messages.at(-1).zord,'warrior-neck')
const c=create('dragonzord'),dz=await c.wait(0)
assert.deepEqual(c.requests,['dragonzord']);assert.equal(dz.name,'dragonzord');assert.equal(dz.srcdoc,'<html>dragonzord</html>')
c.ack(dz,'dragonzord');assert(c.status.hidden);assert(c.classes.has('usingStudio'))
c.click('thunder')
const st=await c.wait(1);assert.equal(st.name,'thunder');assert(dz.hidden);assert.equal(dz.contentWindow.messages.at(-1).visible,false)
c.ack(st,'thunder');c.ack(st,'thunder','warrior-face');assert.equal(c.location.hash,'#warrior-face')
c.jump('dragonzord');assert(st.hidden&&!dz.hidden);assert.equal(dz.contentWindow.messages.at(-1).visible,true)
c.ack(st,'thunder','warrior-profile');assert.equal(c.location.hash,'#dragonzord')
c.click('falcon');assert(!c.classes.has('usingStudio'));assert(dz.hidden&&st.hidden)
c.click('dragonzord');assert.equal(c.frames.length,2);assert.deepEqual(c.requests,['dragonzord','studio'])
const hip=create('hips'),workbench=await hip.wait(0)
assert.deepEqual(hip.requests,['hips'])
assert.deepEqual(hip.active(),['hips'])
assert.equal(workbench.name,'hips')
hip.ack(workbench,'hips')
assert(hip.status.hidden)
hip.click('hands')
assert(workbench.hidden)
assert.equal(workbench.contentWindow.messages.at(-1).visible,false)
hip.click('hips')
assert.equal(hip.location.hash,'#hips')
assert(!workbench.hidden)
assert.equal(workbench.contentWindow.messages.at(-1).visible,true)
assert.deepEqual(hip.requests,['hips','hands'])
const h=create('hands'),hand=await h.wait(0)
assert.deepEqual(h.requests,['hands']);assert.equal(hand.name,'hands');assert.equal(hand.srcdoc,'<html>hands</html>')
h.ack(hand,'hands');assert(h.status.hidden);assert.deepEqual(h.active(),['hands'])
h.click('dragonzord');const dragon=await h.wait(1)
assert(hand.hidden&&!dragon.hidden);assert.equal(hand.contentWindow.messages.at(-1).visible,false)
h.ack(dragon,'dragonzord');h.jump('warrior-strike')
const warrior=await h.wait(2)
assert.equal(warrior.name,'warrior-strike');assert(!warrior.hidden&&hand.hidden&&dragon.hidden)
h.ack(warrior,'thunder','warrior-strike');assert.deepEqual(h.active(),['thunder'])
h.jump('warrior-hinge');assert.equal(warrior.contentWindow.messages.at(-1).zord,'warrior-hinge')
h.ack(warrior,'thunder','warrior-hinge');h.jump('hands');h.ack(warrior,'thunder','warrior-stance')
assert.equal(h.location.hash,'#hands');assert.equal(hand.contentWindow.messages.at(-1).visible,true)
assert.deepEqual(h.requests,['hands','dragonzord','studio'])
assert(warrior.hidden&&!hand.hidden&&dragon.hidden)
const d=create('dragonzord','dragonzord');d.click('tiger');await d.wait(0);d.delayed.resolve()
await delay(70)
assert.equal(d.frames.length,1);assert.equal(d.frames[0].name,'tiger');assert.deepEqual(d.active(),['tiger'])
console.log('Passed lazy route, navigation, iframe reuse, stale message and delayed-load checks.')

for(const current of ['ninja','falcon','thunder','tiger','mega-tiger','warrior-stance','dragon-flight','special','hips']){
 const sample=create(current)
 const trigger=sample.start()
 assert.equal(trigger.screening,['special','hips'].includes(current)?'ninja':['warrior-stance','dragon-flight'].includes(current)?'thunder':current)
 assert.equal(trigger.origin,current)
 assert.equal(trigger.autoplay,'true')
 assert(!sample.classes.has('usingStudio'))
 sample.resume(current)
 assert.equal(sample.location.hash,'#'+current)
}
console.log('Context-sensitive Films button and studio return links passed.')

const flight=create('dragon-flight'),dragonFrame=await flight.wait(0)
assert.equal(dragonFrame.name,'dragon-flight')
assert.deepEqual(flight.active(),['thunder'])
flight.ack(dragonFrame,'thunder','dragon-flight')
flight.jump('dragon')
assert.equal(dragonFrame.contentWindow.messages.at(-1).zord,'dragon')
flight.ack(dragonFrame,'thunder','dragon')
assert.equal(flight.location.hash,'#dragon')
flight.ack(dragonFrame,'thunder','dragon-flight')
assert.equal(flight.location.hash,'#dragon-flight')
flight.click('ninja')
assert(dragonFrame.hidden&&dragonFrame.contentWindow.messages.at(-1).visible===false)
assert.deepEqual(flight.requests,['studio'])
console.log('Dragon flight, return to the Warrior morph and hidden-stage pause passed.')

const special=create('special-13'),frame=await special.wait(0)
assert.equal(frame.name,'special-13')
assert.deepEqual(special.active(),['special'])
special.ack(frame,'special','special-13')
for(let id=1;id<=13;id++){
 const name='special-'+id
 special.jump(name)
 assert.equal(frame.contentWindow.messages.at(-1).zord,name)
 special.ack(frame,'special',name)
 assert.equal(special.location.hash,'#'+name)
 assert.deepEqual(special.active(),['special'])
}
special.ack(frame,'special','special-4')
assert.equal(special.location.hash,'#special-4')
special.click('ninja')
assert(frame.hidden&&frame.contentWindow.messages.at(-1).visible===false)
special.click('special')
assert(!frame.hidden&&frame.contentWindow.messages.at(-1).visible===true)
assert.deepEqual(special.requests,['special'])
for(const hash of ['special-0','special-14','special-4x'])assert.deepEqual(create(hash).requests,[])
console.log('All Special combination deep links, button navigation and stage reuse passed.')

for(const name of ['mastodon','mastodon-arms','mastodon-cannons','ninja-arms','ninja-cannons']){
 const sample=create(name)
 assert.deepEqual(sample.active(),['dino'])
 const trigger=sample.start()
 assert.equal(trigger.screening,name.endsWith('cannons')?'mastodon-cannons':'mastodon')
 assert.equal(trigger.origin,name)
 sample.resume(name)
 assert.equal(sample.location.hash,'#'+name)
 assert.deepEqual(sample.requests,[])
 sample.click('falcon')
 sample.jump(name)
 assert.equal(sample.mastodon(),name)
 assert.deepEqual(sample.active(),['dino'])
}
console.log('Mastodon views, both Ninja combinations and film return links passed.')
const rex=create('trex'),rexFrame=await rex.wait(0)
assert.deepEqual(rex.requests,['trex'])
assert.deepEqual(rex.active(),['dino'])
rex.ack(rexFrame,'trex')
assert(rex.status.hidden)
rex.click('ninja')
assert(rexFrame.hidden)
rex.click('dino')
assert.equal(rex.frames.length,1)
assert(!rexFrame.hidden)

for(const variant of ['trex-a','trex-b','trex-original']){
 const c=create(variant), f=await c.wait(0)
 c.ack(f,'trex',variant)
 assert.deepEqual(c.active(),['dino'])
 assert(c.status.hidden)
 c.select('mastodon')
 assert.equal(c.mastodon(),'mastodon')
 assert(f.hidden)
 c.select('trex')
 assert(!f.hidden)
 assert.equal(f.contentWindow.messages.at(-1).zord,variant)
 c.ack(f,'trex','trex-b')
 assert.equal(c.location.hash,'#trex-b')
}
console.log('Dino selector, shared T-Rex frame and comparison routes passed.')

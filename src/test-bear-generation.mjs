// Run via the real controller harness, e.g.
// BEAR_TEST=swap node src/test-films.mjs '#bear'
// BEAR_TEST=saved node src/test-films.mjs '#bear'
// BEAR_TEST=link node src/test-films.mjs '#watch-ninja?public'
// BEAR_TEST=other node src/test-films.mjs '#watch-falcon?public'
import assert from 'node:assert/strict'
import {Vector3} from 'three'
import {solo,team,runSpeed} from './ninja-steps.js'
const key='zord-studio.bear-generation'
const values=new Map()
let loads=0,release,fail=false
export function setup(mode){
 if(mode==='saved')values.set(key,'2')
 globalThis.localStorage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)}
 location.search=mode==='link'||mode==='other'?'?bear=gen2':''
 const fetch=globalThis.fetch
 globalThis.fetch=async (url,...args)=>{
  if(url.includes('bear-gen2-')){
   ++loads
   if(fail)return new Response(null,{status:503})
   if(mode==='swap'&&loads===2)await new Promise(done=>{release=done})
  }
  return fetch(url,...args)
 }
}
const minY=link=>{
 const v=new Vector3()
 let minimum=Infinity
 link.traverseVisible(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++)minimum=Math.min(minimum,v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).y)
 })
 return minimum
}
export async function check(api,$,mode){
 const get=(name,root=api.state.model)=>root.getObjectByName(name)
 function original(){
  assert(!get('Bear Gen 2'))
  assert(get('Bear_1').visible)
 }
 function revised(root=api.state.model){
  const body=get('Bear Gen 2',root)
  assert(body?.parent===get('Bear',root))
  assert.equal(body.parent.children.filter(o=>o===body).length,1)
  let bones=0,plates=0
  body.traverse(o=>{if(o.isBone)bones++})
  body.traverseVisible(o=>{if(o.isMesh)plates++})
  assert.equal(bones,18)
  assert(plates>30)
  assert(!get('Bear_1',root).visible)
  assert(!get('Square_neck_post',root).visible)
  for(const name of ['Bear_•_haunch_R','Bear_•_haunch_L','Bear_•_slide_carriage'])
   get(name,root).traverse(o=>{if(o.isMesh)assert(!o.visible,o.name)})
  return body
 }
 const pose=()=>get('G2_Front_shoulderL').rotation.x
 const frame=f=>api.seek(f/24/api.state.reel.duration)
 if(mode==='other'){
  assert.equal(loads,0)
  original()
  console.log('No Gen 2 fetch or substitution outside Ninja')
  return
 }
 if(mode==='link'){
  assert(api.state.cinematic&&api.state.playing)
  frame(498);revised();assert(get('Bear').visible)
  frame(1045);assert(get('Gen2 connectors').visible)
  frame(1325);revised()
  api.seek(0)
  assert.equal(loads,1)
  console.log('Public Ninja deep link: Gen 2 retained through movie')
  return
 }
 if(mode==='saved'){
  revised();assert.equal(loads,1)
  assert.equal($('bearGen2').getAttribute('aria-pressed'),'true')
  console.log('Saved Gen 2 restored on cold start')
  return
 }
 assert.equal(api.state.selected,2)
 assert.equal(loads,0)
 assert(!$('bearGeneration').hidden)
 original()
 // Failed transfer must leave a working Gen 1, and an immediate change
 // of mind while the retry is pending must win over the late response.
 fail=true
 await $('bearGen2').click()
 original()
 assert(!$('bearStatus').hidden)
 assert(!values.has(key))
 fail=false
 const late=$('bearGen2').click()
 assert.equal($('bearGeneration').getAttribute('aria-busy'),'true')
 await $('bearGen1').click()
 release();await late
 original()
 assert.equal(values.get(key),'1')
 await $('bearGen2').click()
 assert.equal(values.get(key),'2')
 const actor=revised()
 assert.deepEqual(api.state.stops.map(o=>o.textContent),['Beast','Torso'])
 assert(Math.abs(minY(actor))<.001)
 const a=pose()
 $('slider').value=5000
 $('slider').oninput()
 assert.equal(api.state.selected,2)
 assert.equal(api.state.progress,.5)
 const mid=pose()
 $('studioPlay').click()
 assert(api.state.playing)
 api.tick(performance.now()+400)
 assert(api.state.progress>.57&&api.state.selected===2)
 $('studioPlay').click()
 api.state.stops.at(-1).click()
 const b=pose()
 assert(Math.abs(a)<1e-6&&mid>a&&mid<b&&b>1)
 for(const edition of ['Classic','Enamel','Modern']){
  await api.changeEdition(edition)
  assert.equal(api.state.edition,edition)
  assert.equal(revised(),actor)
  assert.equal(pose(),b)
 }
 api.openModel(0)
 api.seek(.2);assert(Math.abs(minY(revised()))<.001)
 api.seek(1);assert.equal(pose(),b)
 const carrier=get('Bear').matrixWorld.clone()
 await $('bearGen1').click()
 original()
 assert(carrier.equals(get('Bear').matrixWorld))
 await $('bearGen2').click()
 assert.equal(revised(),actor)
 await api.enterPose()
 assert(api.state.posing)
 assert.equal(revised(api.state.poseRig),actor)
 await api.changeEdition('Classic')
 assert.equal(revised(api.state.poseRig),actor)
 api.exitPose()
 await api.screen('ninja',false)
 for(const edition of ['Classic','Modern','Enamel']){
  await api.changeEdition(edition)
  frame(498);const swing=pose()
  frame(511);assert(Math.abs(pose()-swing)>.4)
  let marks=0
  for(const [base,events] of [[0,solo.Bear],[696,team.Bear]]){
   for(const [i,hit] of events.entries())for(const front of [true,false]){
    const side=front===(i%2===0)?'L':'R'
    const name='G2_'+(front?'Front_foot':'Hind_toe')+side
    const start=base+hit+(front?1:0)
    frame(start)
    assert(get('Bear').visible)
    const pad=get(name)
    assert(Math.abs(minY(pad))<.001,name+' misses street at '+start)
    const p=pad.getWorldPosition(new Vector3())
    frame(start+3)
    const delta=pad.getWorldPosition(new Vector3()).sub(p)
    assert(Math.abs(delta.z+3*runSpeed/24)<.001&&Math.abs(delta.x)<.001,name+' slips at '+start)
    marks++
   }
  }
  frame(946);assert(Math.abs(minY(actor))<.001)
  frame(950);assert(minY(actor)>.4)
  frame(995);assert.equal(pose(),a)
  frame(1020);assert(pose()>a&&pose()<b)
  for(const f of [1045,1145,1271,1325]){
   frame(f);assert.equal(revised(),actor)
   assert(get('Bear').visible&&get('Gen2 connectors').visible)
   assert.equal(pose(),b)
   assert(Math.abs(actor.position.y+1.285)<1e-6)
  }
  frame(1329)
  const crane=get('Crane').matrixWorld.clone()
  frame(1328);frame(1329);frame(1329)
  assert(get('Crane').matrixWorld.equals(crane),'head tilt accumulated on seek')
  console.log(edition+': '+marks+' loaded pad contacts, lift, lock and final pose passed')
 }
 for(const other of ['falcon','mastodon','mastodon-cannons']){
  await api.screen(other,false);api.seek(.75)
  assert.equal(api.state.filmId,other)
  original()
 }
 await api.screen('ninja',false);frame(1325)
 assert.equal(revised(),actor)
 api.studio()
 await $('bearGen1').click()
 original()
 assert.equal(values.get(key),'1')
 assert.equal(loads,2,'retry and one successful transfer only')
 console.log('Switching, cancel, retry, solo playback, Pose, assembly, other reels and Gen 1 restore passed')
}

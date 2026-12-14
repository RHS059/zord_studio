// Real film controller, scene data, chapters, lighting, cameras and rig evaluation.
// Only the GPU, media decoding and input devices are stubbed for Node.
import {build} from 'esbuild'
import {Box3,Raycaster,Vector3} from 'three'
import {Clock} from './test-audio.mjs'
import {readFileSync as read,statSync} from 'node:fs'
import assert from 'node:assert/strict'
const bearTest=process.env.BEAR_TEST?await import('./test-bear-generation.mjs'):null
const catalog=JSON.parse(read('src/scene-index.json'))
const sizes=catalog.packs.map(p=>statSync('dist/models/'+p).size)
const index=read('dist/index.html','utf8')
const original=read('src/main.js','utf8')
const noop=()=>{}
const mockStage=`
function createStage(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(22,1,.02,350),size=new T.Vector2()
 camera.position.set(6,9,24)
 const controls={target:new T.Vector3(),update(){},addEventListener(){},getDistance(){return 20}}
 const renderer={
  getContext(){return {readPixels(){}}},getPixelRatio(){return 1},setPixelRatio(){},setRenderTarget(){},getRenderTarget(){},
  setSize(w,h){size.set(w,h)},getSize(t){return t.copy(size)},getDrawingBufferSize(t){return t.copy(size)},
  capabilities:{getMaxAnisotropy(){return 4}},shadowMap:{},render(scene){this.lastScene=scene;scene.updateMatrixWorld(true)}
 }
 const shadow=new T.Object3D()
 return {scene,camera,controls,renderer,shadow}
}`
const code=original.slice(0,original.indexOf('function createStage()'))+mockStage+
  original.slice(original.indexOf('// Estimate each'),original.lastIndexOf('watchRelease()')).replace(' function tick(now){',`
 globalThis.controller={screen,seek,changeEdition,play,studio,resize,enterPose,exitPose,tick,openModel,
   get state(){return {edition,filmId,model,production,feature,playing,progress,camera,stops,cinematic,posing,poseRig,selected,groups,rendered:renderer.lastScene,status:notice.textContent,reel}}}
 function tick(now){`)+ '\nglobalThis.start=boot'
const bundle=await build({stdin:{contents:code,resolveDir:process.cwd()+'/src'},bundle:true,write:false,format:'iife',define:{__PACK_SIZES__:JSON.stringify(sizes)}})
const elements=new Map()
const canvas=new Proxy({
 createLinearGradient:()=>({addColorStop:noop}),createRadialGradient:()=>({addColorStop:noop}),
 measureText:s=>({width:s.length*6}),getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
},{get:(o,p)=>o[p]??noop})
class Element{
 attributes={};htmlFor={};style={setProperty:noop};dataset={};children=[];clientWidth=1600;clientHeight=900;value='';hidden=true
 classList=Object.assign(new Set(),{add(...keys){for(const key of keys)Set.prototype.add.call(this,key)},toggle(k,v){if(v)this.add(k);else this.delete(k)},remove(...args){for(const k of args)this.delete(k)},contains(k){return this.has(k)}})
 addEventListener(){}
 append(...nodes){this.children.push(...nodes)}
 appendChild(node){this.append(node)}
 replaceChildren(...nodes){this.children=nodes}
 querySelector(s){return $(this.id+s)}
 querySelectorAll(){return []}
 setAttribute(k,v){this.attributes[k]=v}
 getAttribute(k){return this.attributes[k]}
 removeAttribute(k){delete this.attributes[k]}
 contains(x){return x===this||this.children.some(el=>el.contains?.(x))}
 getContext(){return canvas}
 get selectedOptions(){return [{textContent:this.value}]}
 focus(){} blur(){}
 click(){return this.onclick?.()}
}
function $(key){
 if(!elements.has(key))elements.set(key,Object.assign(new Element(),{id:key}))
 return elements.get(key)
}
const fetchBlob=globalThis.fetch
const voices=Clock.voices,errors=[],keyListeners=[]
Object.assign(globalThis,{
 window:globalThis,self:globalThis,innerWidth:1600,innerHeight:900,
 location:{hash:process.argv[2]||'#watch'},history:{replaceState(_s,_empty,hash){location.hash=hash}},
 document:{documentElement:new Element(),getElementById:$,createElement:()=>new Element(),body:$('body'),querySelector:$,querySelectorAll:()=>[],addEventListener:(id,f)=>{if(id==='keydown')keyListeners.push(f)}},
 dispatchEvent:noop,addEventListener:noop,requestAnimationFrame:noop,matchMedia:()=>({matches:false}),
 Path2D:class{},MutationObserver:class{observe(){}},ResizeObserver:class{observe(){}},createImageBitmap:async()=>({width:64,height:64}),
 async fetch(url,...rest){
  if(url.startsWith('blob:'))return fetchBlob(url,...rest)
  return new Response(read('dist/'+url))
 },
 AudioContext:Clock
})
for(const id of ['score','studioBundle']){
 const html=index.split('id="'+id+'"')[1].split('>')[0]
 for(const [,key,value] of html.matchAll(/data-(\w+)="([^"]+)"/g))$(id).dataset[key]=value
}
const error=console.error
console.error=(...args)=>{errors.push(...args);error(...args)}
// The public watch gate runs in the document head before the viewer bundle.
const publicLink=new URLSearchParams(location.hash.split('?')[1]).has('public')
if(publicLink){
 const head=read('src/template.html','utf8').split('id="familyBar"')[0]
 new Function(head.match(/<script>([\s\S]*?)<\/script>/)[1])()
 assert(document.documentElement.classList.contains('public-loading'))
}
new Function(bundle.outputFiles[0].text)()
if(bearTest)bearTest.setup(process.env.BEAR_TEST)
const route=location.hash
await start()
const api=controller
if(bearTest){
 await bearTest.check(api,$,process.env.BEAR_TEST)
 assert.equal(errors.length,0)
 if(!publicLink)process.exit(0)
}
if(route.startsWith('#watch')){
 assert(api.state.cinematic)
 assert.equal(api.state.filmId,/^#watch-(mastodon-cannons|mastodon|tiger|thunder|mega-tiger|falcon)/.exec(route)?.[1]||'ninja')
 if(publicLink){
  assert(api.state.playing&&api.state.rendered,'public watch should render and start immediately')
  assert(!document.documentElement.classList.contains('public-loading'))
  assert(document.documentElement.classList.contains('public-watch'))
  assert.equal(location.hash,route)
  assert.equal(api.state.edition,route.includes('-classic')?'Classic':route.includes('-enamel')?'Enamel':'Modern')
  assert(!$('sound').hidden&&!$('mixButton').hidden)
  const muted=!!$('score').muted
  $('sound').click()
  assert.equal($('score').muted,!muted)
  $('mixButton').click()
  assert(!$('mixer').hidden)
  const [,volume,label]=$('mixLevels').children[0].children
  volume.value='37';volume.oninput()
  assert.equal(label.value,'37%')
  for(let i=0;i<2;i++)for(const handler of keyListeners)handler({key:'Escape',target:document.body,preventDefault:noop})
  assert($('mixer').hidden&&api.state.cinematic&&api.state.playing)
  $('go').click()
  assert(!api.state.playing)
  api.seek(1)
  $('go').click()
  assert(api.state.playing&&api.state.progress===0)
  assert.equal(errors.length,0)
  console.log(route,'public playback, replay, controls and audio passed')
  process.exit(0)
 }
 assert(!api.state.playing)
}else if(route==='#ninja')assert(!api.state.cinematic)
if(['#ape','#ape-arm','#blue-wolf','#wolf-arm'].includes(route)){
 const animal=route.includes('wolf')?'Wolf':'Ape'
 for(const skin of ['Modern','Classic','Enamel','Modern']){
  await api.changeEdition(skin)
  assert.equal(api.state.edition,skin)
  if(!route.endsWith('-arm')){
   const {selected,groups,model,cinematic,posing}=api.state
   assert.ok(!posing&&!cinematic&&model.visible)
   assert.equal(groups[selected]?.name,animal)
   assert.deepEqual([...actors(model).keys()],[animal],skin+' solo '+animal)
   continue
  }
  assert(api.state.posing&&!api.state.cinematic)
  for(const joint of [animal+'_master',animal+'_elbow']){
   const pin=api.state.poseRig.getObjectByName(joint)
   assert.ok(Math.abs(pin.rotation.x+32.5*Math.PI/180)<1e-5,skin+' '+joint+' inspection angle')
  }
  if(animal==='Ape'){
   const {poseRig,camera}=api.state
   const upper=poseRig.getObjectByName('Ape_master'),lower=poseRig.getObjectByName('Ape_elbow')
   const meshes=[]
   poseRig.traverseVisible(o=>{if(o.isMesh)meshes.push(o)})
   for(const pin of [upper,lower]){
    const dir=pin.getWorldPosition(new Vector3()).sub(camera.position).normalize()
    const hit=new Raycaster(camera.position,dir).intersectObjects(meshes,false)[0]
    assert.ok(hit?.object.parent===upper,skin+' obscured pin '+pin.name)
   }
  }
 }
 if(api.state.posing)api.exitPose()
}
const mastViews=['mastodon','mastodon-arms','mastodon-cannons','ninja-arms','ninja-cannons']
if(mastViews.includes(route.slice(1)))assert.equal(window.mastodonView,route.slice(1))
function actors(set){
 const names=new Map()
 set.traverseVisible(o=>{
  if(!/^(Mastodon|Bear|Frog|Crane|Ape|Wolf|Ape_glove|Wolf_glove)$/.test(o.name))return
  assert(!names.has(o.name),'Duplicate '+o.name)
  names.set(o.name,o)
 })
 return names
}
function joined(names,arms,label){
 for(const key of ['Mastodon','Bear','Frog','Crane'])assert(names.has(key),label+' missing '+key)
 for(const key of ['Ape','Wolf','Ape_glove','Wolf_glove'])assert.equal(names.has(key),!arms,label+' '+key)
}
const flush=()=>new Promise(resolve=>setImmediate(resolve))
for(const id of ['ninja','mastodon','mastodon-cannons','falcon','thunder','tiger','mega-tiger','ninja']){
 await api.screen(id,false)
 assert.equal(api.state.status,'')
 assert.equal(api.state.filmId,id)
 assert.equal(filmMeta.frameCount,id==='tiger'?768:1345)
 assert.equal(api.state.stops.length,api.state.reel.chapters.length)
 for(const skin of ['Modern','Classic','Enamel']){
  await api.changeEdition(skin)
  assert.equal(api.state.edition,skin)
  const {model,production,feature,camera}=api.state
  assert.equal(model.visible,!production)
  if(production)assert.equal(production.root.parent,feature.set)
  const support=[]
  feature.set.traverse(o=>{if(o.isMesh&&o.name.startsWith('Shoulder crosshead ')&&o.userData.noPick)support.push(o)})
  if(!production)assert(support.length>0,'Bear supports missing')
  if(id.startsWith('mastodon')){
   const label=skin+' '+id,arms=id==='mastodon'
   const latches=[909,916,922,930,938,946,950,952,959,995,1016,1040,1045]
   const frames=arms?[0,284,625,793,...latches,1083,1145,1174,1216,1247,1345]:
                     [0,407,625,793,...latches,1090,1161,1198,1205,1236,1246,1253,1345]
   // Seek from both directions. Every visible part must return to the
   // same world-space position and orientation, even during the fold.
   const seen=new Map()
   for(const f of [...frames,...frames.reverse()]){
    api.seek(f/filmMeta.frameCount)
    api.tick(performance.now())
    const names=actors(feature.set)
    if(arms)for(const key of ['Ape','Wolf','Ape_glove','Wolf_glove'])assert(!names.has(key),label+' '+key+' visible at '+f)
    if(f>=1253)joined(names,arms,label)
    const rig=names.get('Mastodon')
    if(!arms&&(f<561||f>=822&&f<909)){
     assert(!rig,label+' unexpected Mastodon at '+f)
     continue
    }
    assert(rig,label+' missing Mastodon at '+f)
    if(arms&&f>=1045){
     const shield=rig.getObjectByName('Mastodon • shield clevis')
     assert(Math.abs(new Box3().setFromObject(shield,true).min.y)<1e-6,label+' shield left street')
    }
    const matrices=new Map()
    rig.traverseVisible(o=>{
     if(!o.isMesh)return
     const matrix=o.matrixWorld.elements
     assert(matrix.every(Number.isFinite),o.name+' invalid at '+f)
     matrices.set(o,matrix.slice())
     if(seen.has(f)){
      const expected=seen.get(f).get(o)
      assert(expected&&matrix.every((x,i)=>Math.abs(x-expected[i])<1e-5),label+' '+o.name+' reverse seek at '+f)
     }
    })
    assert(matrices.size>0,label+' empty Mastodon at '+f)
    if(seen.has(f))assert.equal(matrices.size,seen.get(f).size)
    seen.set(f,matrices)
   }
  }else if(id==='ninja'||id==='falcon'){
   api.seek(1)
   api.tick(performance.now())
   const names=actors(feature.set)
   assert(names.has('Ape')&&names.has('Wolf')&&!names.has('Mastodon'),skin+' '+id+' cast restoration')
  }
  if(id==='thunder'||id==='mega-tiger'){
   // Verify both on-screen models, including the change of cast between
   // the airborne Firebird and the armored Mega Tiger forearm.
   const label=skin+' '+id
   const sample=f=>{api.seek(f/filmMeta.frameCount);api.tick(performance.now())}
   let donor
   for(const f of id==='thunder'?[65,1078,1344,65]:[918,1232,1344,918]){
    sample(f)
    const parts=[]
    production.root.traverseVisible(o=>{
     if(o.isMesh&&(o.parent.name==='Firebird'||o.parent.name.startsWith('Firebird_•_'))){
      assert(o.matrixWorld.elements.every(Number.isFinite),label+' invalid wing')
      parts.push([o.parent.name,o.material.name,(o.geometry.index||o.geometry.attributes.position).count])
     }
    })
    assert(parts.length,label+' missing Firebird at '+f)
    if(skin!=='Classic'){
     assert(parts.some(([,m])=>m.includes('Thunder alloy')),label+' missing Firebird casting')
     donor??=parts.sort()
     assert.deepEqual(parts.sort(),donor,label+' changed donor at '+f)
    }
   }
   if(id==='mega-tiger'&&skin!=='Classic'){
    const socket=production.root.getObjectByName('Unicorn • flexible socket')
    sample(768)
    const rest=socket.geometry.attributes.position.array.slice()
    sample(791)
    assert.notDeepEqual(socket.geometry.attributes.position.array,rest,label+' frozen neck socket')
    sample(768)
    assert.deepEqual(socket.geometry.attributes.position.array,rest,label+' neck socket reverse seek')
   }
  }
  if(id==='thunder'){
   let triangles=0
   const cast=production.root.children.find(o=>o.getObjectByName('Dragon'))
   cast.traverse(o=>{
    if(!o.isMesh)return
    triangles+=(o.geometry.index||o.geometry.attributes.position).count/3
    if(o.userData.dragonReturn||o.userData.companion)support.push(o)
   })
   assert(triangles<=100000,skin+' Thunder has '+triangles+' triangles')
   assert(!support.some(o=>o.userData.dragonReturn),'Unexpected alternate Dragon spine')
   const dragon=cast.getObjectByName('Dragon')
   const joint=name=>dragon.getObjectByName('Dragon_•_'+name)
   api.seek(180/filmMeta.frameCount)
   api.tick(performance.now())
   const local=o=>dragon.worldToLocal(o.getWorldPosition(o.position.clone()))
   const snout=local(joint('snout')),tail=local(joint('tail_blade'))
   assert(snout.x-tail.x>10 && Math.abs(snout.y)<1.6 && Math.abs(tail.y)<1.6,skin+' Dragon profile')
   for(const end of ['','001']){
    for(const prefix of ['','paired_']){
     assert(local(joint(prefix+'wrist'+end)).y>local(joint(prefix+'elbow'+end)).y,skin+' raised claw')
    }
   }
   const front=dragon.getObjectByName('Belly shutter 8 R')
   const rear=dragon.getObjectByName('Rear well liner')
   const seal=dragon.getObjectByName('Dragon • retractable neck collar')
   const helm=joint('Warrior_helm')
   assert(front&&rear&&seal?.visible&&helm?.visible,skin+' Dragon storage and flexible neck')
   const home=front.position.clone()
   assert(home.y>1.36&&home.x<.23&&local(helm).y<.25,skin+' stored helmet')
   for(const f of [897,180,1184,180]){
    api.seek(f/filmMeta.frameCount)
    api.tick(performance.now())
    if(f===180)assert(front.position.distanceTo(home)<1e-6,skin+' shutter reverse seek')
    else assert(front.position.y<-.5&&front.position.x>.33&&Math.abs(local(helm).y-(f===897?1.562:1.437))<.002,skin+' shutter parked for Warrior')
   }
   assert(support.some(o=>o.userData.companion),'Thunder animal fittings missing')
  }
  if(id==='tiger'||id==='mega-tiger'){
   const tiger=production.root.children.find(o=>o.getObjectByName('HockSlide_R'))
   const sample=f=>{api.seek(f/filmMeta.frameCount);api.tick(performance.now())}
   const point=name=>{
    const part=tiger.getObjectByName(name)
    return part.getWorldPosition(part.position.clone())
   }
   sample(0)
   const home=point('HindPad_R')
   const planted=new Map()
   for(const f of [618,647,752,...(id==='mega-tiger'?[1000]:[])]){
    sample(f)
    for(const [side,sign] of [['R',-1],['L',1]]){
     const shin=tiger.getObjectByName('Shin_'+side)
     const pad=point('HindPad_'+side)
     assert(Math.abs(new Box3().setFromObject(shin,true).min.y)<.001,skin+' Tiger support at '+f)
     if(f===618)continue
     assert(sign*pad.x>1.45&&pad.z>1.52,skin+' extended and splayed Warrior boot '+side)
     if(!planted.has(side))planted.set(side,pad)
     assert(planted.get(side).distanceTo(pad)<.001,skin+' Tiger foot drift at '+f)
    }
   }
   sample(0)
   assert(point('HindPad_R').distanceTo(home)<1e-6,skin+' Tiger foot reverse seek')
  }
  if(process.env.EVERY_FRAME&&skin==='Modern'){
   for(let n=0;n<=filmMeta.frameCount;n++){
    api.seek(n/filmMeta.frameCount)
    api.tick(performance.now())
    assert(camera.matrixWorld.elements.every(Number.isFinite)&&camera.projectionMatrix.elements.every(Number.isFinite))
    assert(camera.fov>0&&camera.fov<170)
    if(id==='mastodon'){
     const names=actors(feature.set)
     for(const key of ['Ape','Wolf','Ape_glove','Wolf_glove'])assert(!names.has(key),key+' visible at '+n)
    }
    for(const o of support){
     assert(o.matrixWorld.elements.every(Number.isFinite))
     if(o.visible&&(o.userData.dragonReturn||o.userData.companion))
      assert(o.geometry.attributes.position.array.every(Number.isFinite),o.name)
    }
   }
  }
  assert.equal($('score').dataset.drums,skin==='Modern'?'amen':'rock')
  for(const [w,h] of [[1600,900],[390,844]]){
   Object.assign($('stage'),{clientWidth:w,clientHeight:h})
   api.resize()
   for(const mark of [...api.state.reel.chapters.map(([,s])=>s/api.state.reel.duration),.99999,.75,.5,.9,1,0]){
    api.seek(mark)
    api.tick(performance.now())
    assert.equal(camera.aspect,w/h)
    assert(camera.matrixWorld.elements.every(Number.isFinite)&&camera.projectionMatrix.elements.every(Number.isFinite))
    assert(camera.fov>0&&camera.fov<170)
   }
  }
 }
 api.seek(.3)
 api.play()
 await flush()
 const stems=voices.filter(v=>!v.stopped&&v.duration)
 assert.equal(stems.length,3)
 assert(voices.filter(v=>!v.stopped&&!v.duration).length>0)
 const levels=$('mixLevels')
 $('mixButton').click()
 assert(!$('mixer').hidden)
 const rows=Object.fromEntries(levels.children.filter(l=>l.children.length).map(l=>[l.children[0].textContent,l.children]))
 assert(rows['All effects']&&rows['Shared']&&rows['Rock drums']&&rows['Amen drums'])
 if(id.startsWith('mastodon')){
  assert.equal(!!rows.Ape,id==='mastodon-cannons')
  assert.equal(!!rows.Wolf,id==='mastodon-cannons')
 }
 const who=id.startsWith('mastodon')?'Mastodon':id==='thunder'?'Red Dragon':id.includes('tiger')?'White Tiger':'Ape'
 assert(rows[who],id+' missing '+who+' slider')
 const [,adjust,amount]=rows[who]
 adjust.value='31';adjust.oninput()
 assert.equal(amount.value,'31%')
 assert.equal(rows['Rock drums'][0].children[0].textContent,'Active')
 assert.equal(rows['Amen drums'][0].children[0].textContent,'Off')
 const elapsed=api.state.reel.duration*.3
 assert(Math.abs(stems.at(-1).offset-(1345/24-api.state.reel.duration+elapsed))<.001)
 Clock.active.currentTime+=1
 api.tick(performance.now())
 const now=api.state.progress
 assert(now>.3)
 const count=voices.length
 await $('filmEdition').click()
 assert.equal(api.state.progress,now)
 assert.equal(api.state.playing,true)
 assert.equal(voices.length,count)
 assert.equal(api.state.edition,'Modern')
 assert.equal(rows['Amen drums'][0].children[0].textContent,'Active')
 assert.equal(rows['Rock drums'][0].children[0].textContent,'Off')
 assert.equal(amount.value,'31%')
 $('resetMixer').click()
 assert.equal(amount.value,'100%')
 for(const handler of keyListeners)handler({key:'Escape',target:adjust,preventDefault:noop})
 assert($('mixer').hidden&&api.state.cinematic&&api.state.playing)
 api.play()
 assert(!api.state.playing)
 api.state.stops[1].click()
 assert(Math.abs(api.state.progress-api.state.reel.chapters[1][1]/api.state.reel.duration)<.001)
 console.log(id,filmMeta.frameCount,api.state.stops.length,'chapters, all camera samples and live swaps passed')
}
await Promise.all([api.screen('mega-tiger',true),api.screen('falcon',false)])
assert.equal(api.state.filmId,'falcon')
assert(!api.state.playing)
api.studio()
assert(!api.state.cinematic&&api.state.model.visible)
for(const skin of ['Classic','Enamel','Modern']){
 await api.changeEdition(skin)
 await api.enterPose()
 assert(api.state.posing)
 api.tick(performance.now())
 api.exitPose()
 api.openModel(0)
 $('dockFalcon').click()
 assert.equal($('dockFalcon').getAttribute('aria-pressed'),'true')
 $('dockFalcon').click()
 assert.equal($('dockFalcon').getAttribute('aria-pressed'),'false')
}
function checkView(view){
 api.tick(performance.now())
 assert.equal(window.mastodonView,view)
 // Direct animal and arm links use Studio. Film routes start in City.
 // Inspect the scene submitted to the renderer in either environment.
 const {model,rendered,camera}=api.state,names=actors(rendered)
 assert(names.has('Mastodon'),view)
 assert.equal(model.visible,view.startsWith('ninja-'))
 if(model.visible)joined(names,view==='ninja-arms',view)
 assert(camera.position.toArray().every(Number.isFinite)&&camera.projectionMatrix.elements.every(Number.isFinite))
 assert.equal($('mastShield').hidden,!view.endsWith('-arms'))
}
function checkShield(view,held){
 checkView(view)
 assert.equal($('mastShield').getAttribute('aria-pressed'),String(held))
 assert.equal($('mastJointName').textContent,held?'Right grip':'Grip')
 const rig=actors(api.state.rendered).get('Mastodon')
 const point=name=>rig.getObjectByName(name).getWorldPosition(rig.position.clone())
 const gap=point('Mastodon • shield handle').distanceTo(point('Mastodon L • Palm grip'))
 assert(held?gap<1e-6:gap>1,view+' hand-to-handle gap '+gap)
}
for(const skin of ['Classic','Enamel','Modern']){
 await api.changeEdition(skin)
 for(const view of mastViews){
  window.openMastodon(view)
  checkView(view)
 }
 for(const [btn,view] of [['mastSolo','mastodon-cannons'],['mastAnimal','mastodon'],['mastArms','mastodon-arms'],['mastJoined','ninja-arms'],['mastCannons','ninja-cannons']]){
  $(btn).click()
  checkView(view)
 }
 $('mastSolo').click()
 $('mastArms').click()
 checkShield('mastodon-arms',false)
 $('mastShield').click()
 checkShield('mastodon-arms',true)
 api.seek(.4)
 assert($('mastShield').hidden)
 api.seek(1)
 checkShield('mastodon-arms',true)
 $('mastJoined').click()
 checkShield('ninja-arms',true)
 for(const curl of ['0','100']){
  $('mastCurl').value=curl
  $('mastCurl').oninput()
  checkShield('ninja-arms',true)
 }
 $('mastShield').click()
 checkShield('ninja-arms',false)
 $('mastShield').click()
 $('mastCannons').click()
 $('mastArms').click()
 checkShield('ninja-arms',false)
 api.openModel(0)
 api.tick(performance.now())
 assert(!window.mastodonView)
 const names=actors(api.state.rendered)
 assert(!names.has('Mastodon')&&names.has('Ape')&&names.has('Wolf'))
}
console.log('Mastodon studio routes, buttons, both cast changes and all three finishes passed.')
assert.equal(errors.length,0)
console.log('Route',route,'and studio return passed.')

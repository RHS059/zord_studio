import * as T from 'three'
import {renderAsset} from '../buffers.js'
import {makeStage} from './stage.js'
import {areas,sided,makeRig,presets} from './rig.js'

const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const embedded=window.parent!==window
const jawRoute='dragonzord-jaw',jawStart=4.95,jawEnd=6.37
let initialJaw=(embedded?window.name:location.hash.slice(1))===jawRoute
let jawMode=false,jawPlaying=false
const thumbs=JSON.parse($('thumbs').textContent)
const [index,offsets]=JSON.parse($('index').textContent)
const clamp=T.MathUtils.clamp
let visible=true,ready=false,working=true
let motion=false,rate=1,forward=true,playing=false,time=0
let view,rig,model,action,mixer,data,asset='Dragonzord',clip='Fighting'
let seq=0,loadToken=0
const loaded={},history=[]
const forms={Fighting:'Fighting Mode',Mega:'Mega Dragonzord'}
const context={Body:['Head','Head'],Arms:['Arm','Mantle_'],Hands:['Hand','Wrist_'],Legs:['Leg','Hip_'],Tail:['Tail','Tail_01']}
let tab='Body',side='R',mirror=false,sliders=[],preset='Stand',state={...presets.Stand}

function showPress(button,flag){button.setAttribute('aria-pressed',String(flag))}
function pressed(key,value){
 for(const button of all('[data-'+key+']'))showPress(button,button.dataset[key]===value)
}
function el(parent,tag,cls='',value=''){
 const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=value;parent.append(e);return e
}
function button(parent,key,id,title,callback,preview=''){
 const b=el(parent,'button');b.dataset[key]=id
 if(preview&&thumbs[preview]){
  const pic=el(b,'img');pic.alt='';pic.src=thumbs[preview]
 }
 el(b,'span','',title)
 b.onclick=callback
 return b
}
function message(label,error=false){
 $('loading').hidden=!label
 $('loading').querySelector('span').textContent=label
 $('retry').hidden=!error
}
function announce(){
 if(embedded&&ready&&visible)window.parent.postMessage({activeZord:'dragonzord',route:jawMode?jawRoute:'dragonzord'},'*')
}
function fail(e){console.error(e);message(e?.message||String(e),true);ready=true;announce()}
$('retry').onclick=()=>location.reload()
if(embedded){
 document.body.classList.add('embed')
 window.addEventListener('message',e=>{
  if(e.source!==window.parent||!['dragonzord',jawRoute].includes(e.data?.zord))return
  visible=e.data.visible!==false
  if(!visible){play(false);view?.setSpin(false);return}
  initialJaw=e.data.zord===jawRoute
  if(!data)return
  if(initialJaw)return enterJaw()
  if(jawMode)return load('Dragonzord')
  announce()
 })
}else $('headerTools').append($('tools'))
window.addEventListener('unhandledrejection',e=>fail(e.reason))
window.addEventListener('error',e=>{if(e.error)fail(e.error)})
window.addEventListener('visibilitychange',()=>{if(document.hidden)play(false)})
async function unpack(){
 const raw=atob($('data').textContent)
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
 $('data').remove();$('index').remove();$('thumbs').remove()
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
 data=new Uint8Array(await new Response(stream).arrayBuffer())
}
function cameraUI(angle,spin){
 pressed('angle',angle)
 showPress($('spin'),spin)
}
function focusUI(){
 const label=context[motion?'Body':tab][0]
 $('focus').querySelector('span').textContent=view.focus?'Full model':label
 const text=view.focus?'View full model':'Inspect '+label.toLowerCase()
 $('focus').title=text;$('focus').setAttribute('aria-label',text)
 showPress($('focus'),!!view.focus)
 document.body.classList.toggle('inspect',!!view.focus)
}
function focusNode(){
 const group=motion?'Body':tab
 return context[group][1]+(sided.has(group)?side:'')
}
function home(angle='hero',focus=view.focus){
 if(jawMode&&!focus){
  play(false);jawMode=false;showPress($('jaw'),false);jawUI();announce()
 }
 view.home(angle,focus);focusUI()
}
// Scrub the authored jaw movement on the full Fighting clip. The visor stays
// rigidly attached to its surface. The rest of the timeline remains usable.
function jawUI(){
 const text=jawMode?(jawPlaying?'Pause':time>=(jawStart+jawEnd)/2?'Raise jaw':'Lower jaw'):'Jaw'
 const label=jawMode?text:'Inspect the battle face on the lower jaw'
 $('jaw').textContent=text
 $('jaw').title=label
 $('jaw').setAttribute('aria-label',label)
}
function enterJaw(){
 if(!motion||asset!=='Fighting'||working)return load('Fighting',true)
 play(false)
 jawMode=true
 showPress($('jaw'),true)
 seek(jawEnd)
 home('hero','Head')
 announce()
}
function playJaw(){
 if(working)return
 if(!jawMode)return enterJaw()
 if(playing)return play(false)
 forward=time<(jawStart+jawEnd)/2
 seek(clamp(time,jawStart,jawEnd))
 play(true,true)
}
function mark(){
 const key=JSON.stringify(state)
 if(key===history.at(-1)?.key)return
 history.push({state:{...state},key,preset})
 if(history.length>70)history.shift()
 $('undo').disabled=false
}
function refresh(){
 for(const {name,key,input,out,min,max,unit,step} of sliders){
  const v=state[key]||0
  const pct=n=>100*(n-min)/(max-min)+'%'
  input.value=v;out.textContent=(step<1?v.toFixed(2):Math.round(v))+unit
  input.setAttribute('aria-valuetext',out.textContent)
  input.style.setProperty('--lo',pct(Math.min(v,0)))
  input.style.setProperty('--hi',pct(Math.max(v,0)))
 }
 $('undo').disabled=!history.length
 $('rest').disabled=preset==='Stand'
 pressed('preset',preset)
}
function updatePose(planted=false,fit=false){
 if(motion||!rig)return
 rig.apply(state,planted)
 view.pose();refresh()
 if(fit)home(view.angle||'current')
}
function presetPose(name,record=true){
 if(motion||working)return
 if(record)mark()
 preset=name;state={...presets[name]}
 updatePose(true,true)
}
function undo(){
 if(motion||!history.length)return
 const entry=history.pop()
 state=entry.state;preset=entry.preset
 updatePose(false,false)
}
function drawFields(){
 const area=$('sliders');area.replaceChildren()
 sliders=[]
 const paired=sided.has(tab)
 $('sides').hidden=!paired
 pressed('group',tab);pressed('side',side);showPress($('link'),mirror)
 for(const [title,rows] of Object.entries(areas[tab])){
  el(area,'h2','',title)
  const grid=el(area,'div','fields')
  for(const [name,label,min,max,unit='°',step=1] of rows){
   const row=el(grid,'div','field'),key=name+(paired?side:'')
   const caption=el(row,'label','',label),out=el(row,'output'),input=el(row,'input')
   Object.assign(input,{id:'rig-'+key,type:'range',min,max,step})
   input.dataset.joint=key
   input.setAttribute('aria-label',(paired?(side==='R'?'Right ':'Left '):'')+label)
   caption.htmlFor=input.id;out.setAttribute('for',input.id)
   let edited=false
   function move(v){
    if(!edited)mark()
    edited=true
    preset='';state[key]=v
    if(paired&&mirror)state[name+(side==='R'?'L':'R')]=v
    updatePose()
   }
   input.oninput=()=>move(Number(input.value))
   input.onchange=input.onblur=()=>{edited=false}
   input.ondblclick=()=>{move(presets.Stand[key]||0);edited=false}
   sliders.push({name,key,input,out,min,max,unit,step})
  }
 }
 area.scrollTop=0
 if(view.focus)home('hero',focusNode())
 focusUI();refresh()
}
function drawModes(){
 for(const name of Object.keys(presets))button($('presets'),'preset',name,name,()=>presetPose(name),name)
 for(const key of Object.keys(areas))button($('groups'),'group',key,key,()=>{tab=key;drawFields()})
 for(const [key,title] of Object.entries(forms)){
  const b=button($('forms'),'form',key,title,()=>load(key),key)
  b.title='Transform into '+title
 }
}
function drawSequence(){
 $('stages').replaceChildren()
 $('marks').replaceChildren()
 const steps=[[0,'Dragonzord'],[1,'Release'],[3,'Fold arms'],[5,asset==='Mega'?'Extend':'Lower jaw'],[7,'Combine'],[10,'Lock']]
 for(const [i,[t,title]] of steps.entries()){
  const b=button($('stages'),'stage',String(t),title,()=>{
   play(false);seek(t)
   if(t===0)forward=true
   playbackUI()
  })
  b.prepend(el(document.createDocumentFragment(),'i','',String(i+1)))
  el(b,'small','',t+' s')
  if(t!==0&&t!==10)el($('marks'),'i').style.left=t*10+'%'
 }
}
function playbackUI(){
 if(!motion)return
 if(jawMode)jawUI()
 $('time').innerHTML='<b>'+time.toFixed(1)+'</b> / 10 s'
 $('scrub').value=Math.round(time*1000)
 $('scrub').setAttribute('aria-valuetext',time.toFixed(2)+' seconds')
 $('scrub').style.setProperty('--pos',time*10+'%')
 $('frame').textContent='Frame '+(1+Math.round(time*30))+' / 301'
 const active=[0,1,3,5,7,10].filter(t=>time>=t).at(-1)
 pressed('stage',String(active))
 const label=playing?'Pause':(time>=10&&forward||time<=0&&!forward)?'Replay':'Play'
 $('play').querySelector('span').textContent=label
 $('play').setAttribute('aria-label',label)
 $('play').title=label+' (Space)'
 $('play').querySelector('path').setAttribute('d',playing?'M6 4h4v16H6zm8 0h4v16h-4z':'M7 4 20 12 7 20Z')
 $('speed').textContent=rate+'×'
 showPress($('reverse'),!forward)
 $('prev').disabled=time===0;$('next').disabled=time===10
}
function play(on,part=false){
 if(!motion||on&&working)return
 if(on){
  if(time>=10&&forward)seek(0)
  if(time<=0&&!forward)seek(10)
 }
 playing=on;jawPlaying=part&&on;view.activate(on)
 playbackUI()
}
let parked=[]
function sample(t){
 if(!action)return
 action.paused=false
 mixer.setTime(clamp(t,0,10))
 model.updateMatrixWorld(true)
 for(const o of parked)o.visible=Math.abs(o.matrixWorld.elements[12])<12
}
function seek(t){
 if(!motion||!action)return
 time=clamp(t,0,10);sample(time);view.scrub(time);playbackUI()
}
function step(d){
 play(false);seek((Math.round(time*30)+d)/30)
}
async function load(name,reveal=false){
 const token=++loadToken
 play(false);working=true
 jawMode=reveal;showPress($('jaw'),jawMode);jawUI()
 $('posePanel').inert=true;$('transformPanel').inert=true
 message('Loading '+(forms[name]||'Dragonzord'))
 if(!loaded[name])loaded[name]=await renderAsset(data,offsets,index[name])
 if(token!==loadToken)return
 const gltf=loaded[name]
 asset=name;motion=name!=='Dragonzord'
 if(motion)clip=name
 document.body.classList.toggle('transform',motion)
 $('transformPanel').hidden=!motion;$('posePanel').hidden=motion;$('player').hidden=!motion
 pressed('mode',motion?'transform':'pose');pressed('form',name)
 if(model)model.traverse(o=>o.layers.set(0))
 model=gltf.scene
 if(mixer)mixer.stopAllAction()
 mixer=action=null
 time=0;forward=true
 if(motion){
  parked=[]
  model.traverse(o=>{
   if(o.name.startsWith('Dino_')||o.name==='Tail_01'||o.name==='Breast')parked.push(o)
  })
  mixer=new T.AnimationMixer(model)
  const anim=gltf.animations[0]
  if(!anim||Math.abs(anim.duration-10)>.02)throw Error('Missing transformation')
  action=mixer.clipAction(anim);action.setLoop(T.LoopOnce,1);action.clampWhenFinished=true;action.play()
  sample(0)
  drawSequence()
 }else{
  if(!rig)rig=makeRig(model)
  rig.apply(state)
 }
 let tris=0
 model.traverse(o=>{if(o.isMesh)tris+=(o.geometry.index||o.geometry.attributes.position).count/3})
 $('count').textContent=(motion?forms[name]:'Classic skin')+'  ·  '+tris.toLocaleString('en-US')+' triangles'
 view.setModel(model,name,motion?sample:null,motion?0:rig.baseFeet)
 view.scrub(0);view.resize();focusUI()
 if(!motion)refresh()
 else playbackUI()
 message('');working=false;ready=true
 $('posePanel').inert=false;$('transformPanel').inert=false
 if(reveal)enterJaw()
 else announce()
 view.draw()
}
function bindUI(){
 for(const b of all('[data-mode]'))b.onclick=()=>{const target=b.dataset.mode==='transform'?clip:'Dragonzord';if(target!==asset||working)load(target)}
 for(const b of all('[data-side]'))b.onclick=()=>{side=b.dataset.side;drawFields()}
 for(const b of all('[data-angle]'))b.onclick=()=>home(b.dataset.angle)
 $('jaw').onclick=playJaw
 $('focus').onclick=()=>home('hero',view.focus?'':focusNode())
 $('link').onclick=()=>{mirror=!mirror;showPress($('link'),mirror)}
 $('undo').onclick=undo
 $('rest').onclick=()=>presetPose('Stand')
 $('full').onclick=async()=>{
  if(document.fullscreenElement)await document.exitFullscreen()
  else await document.documentElement.requestFullscreen()
 }
 if(!document.fullscreenEnabled)$('full').hidden=true
 $('spin').onclick=()=>view.setSpin(!view.spin)
 $('fit').onclick=()=>home('hero','')
 $('play').onclick=()=>play(!playing)
 $('speed').onclick=()=>{rate=({1:.5,.5:.25,.25:1.5,1.5:1})[rate];playbackUI()}
 $('reverse').onclick=()=>{forward=!forward;playbackUI()}
 $('scrub').oninput=e=>{play(false);seek(Number(e.currentTarget.value)/1000)}
 $('prev').onclick=()=>step(-1)
 $('next').onclick=()=>step(1)
 document.addEventListener('keydown',e=>{
  if(e.target.tagName==='INPUT'||!ready)return
  if(e.code==='KeyZ'&&(e.ctrlKey||e.metaKey)){e.preventDefault();undo()}
  else if(e.code==='KeyF'&&!e.ctrlKey&&!e.metaKey)home('hero','')
  else if(e.code==='Escape'&&view.focus)home('hero','')
  else if(motion){
   if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();play(!playing)}
   else if(e.code==='ArrowLeft')step(-1)
   else if(e.code==='ArrowRight')step(1)
  }
 })
}
let last=0
function tick(now){
 const dt=Math.min(.12,(now-last)/1000);last=now
 if(visible&&!document.hidden){
  if(playing&&motion&&!working){
   const end=jawPlaying?jawEnd:10,start=jawPlaying?jawStart:0
   seek(clamp(time+dt*rate*(forward?1:-1),start,end))
   if((forward&&time>=end)||(!forward&&time<=start))play(false)
  }
  if(!working)view.draw(dt)
 }
 requestAnimationFrame(tick)
}
async function boot(){
 message('Loading Dragonzord')
 view=makeStage($('scene'),cameraUI)
 drawModes();drawFields();bindUI()
 await unpack();await load(initialJaw?'Fighting':'Dragonzord',initialJaw)
  new ResizeObserver(()=>view.resize()).observe($('scene'))
  requestAnimationFrame(tick)
}
boot().catch(fail)

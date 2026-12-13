import * as T from 'three'
import {specialAsset} from './stock.js'
import {finishArmor} from '../../../src/mecha-materials.js'
import {makeStage} from './stage.js'
import {modes,createAssembly} from './assembly.js'

const $=id=>document.getElementById(id), all=sel=>Array.from(document.querySelectorAll(sel))
const embedded=window.parent!==window
const formation=key=>modes.find(m=>key==='special-'+m.id)
let route=embedded&&formation(window.name)?window.name:'special'
const thumbs=JSON.parse($('thumbs').textContent)
const [index,offsets]=JSON.parse($('index').textContent)
const clamp=T.MathUtils.clamp
let visible=true,ready=false
let motion,mode,scene,time=1,rate=1,forward=true,playing=false,last=0,flight=null,showFalcon=true
let view,data

function pressed(b,value){b.setAttribute('aria-pressed',String(value))}
function msg(label,error=false){
 $('loading').hidden=!label
 $('loading').querySelector('span').textContent=label
 $('retry').hidden=!error
}
function announce(){
 if(embedded&&ready&&visible)window.parent.postMessage({activeZord:'special',route},'*')
}
function fail(e){console.error(e);msg(e?.message||String(e),true);ready=true;announce()}
$('retry').onclick=()=>location.reload()
if(embedded){
 document.body.classList.add('embed')
 window.addEventListener('message',e=>{
  if(e.source!==window.parent||!e.data)return
  const requested=formation(e.data.zord)
  if(e.data.zord!=='special'&&!requested)return
  visible=e.data.visible!==false
  if(!visible){if(ready&&view){freeze();view.setSpin(false)}return}
  route=e.data.zord
  if(ready&&view&&mode&&requested&&requested!==mode)pick(requested)
  if(view)requestAnimationFrame(()=>view.resize())
  announce()
 })
}else{ $('headerTools').append($('tools'));$('camera').remove() }
window.addEventListener('unhandledrejection',e=>fail(e.reason))
window.addEventListener('error',e=>{if(e.error)fail(e.error)})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&view&&ready)freeze()})
async function unpack(){
 const raw=atob($('data').textContent)
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
 $('data').remove();$('index').remove();$('thumbs').remove()
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
 data=new Uint8Array(await new Response(stream).arrayBuffer())
}
function el(parent,name,text=''){
 const node=document.createElement(name)
 node.textContent=text
 parent.append(node)
 return node
}
const triangle='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M8 1.7 15 14H1z"/></svg>'
function cameraUI(angle,spin){
 for(const b of all('[data-angle]'))pressed(b,b.dataset.angle===angle)
 pressed($('spin'),spin)
 pressed($('fit'),!!view?.fit&&angle==='fit')
}
const summaries=[
 'Dino team armor','Right shoulder cannon','Right shoulder cannon','Lion crest · Firebird wings',
 'Gold mantles · Tail bracer','Dino team armor','Lion legs · Griffin and Unicorn arms','White Tiger backplate',
 'Lion backplate','Dragonzord mantle','Armored Tiger','Five-color test host',
 'Dragon forearm · Lion claw'
]
function modeUI(){
 $('modes').replaceChildren()
 for(const m of modes){
  const b=el($('modes'),'button');b.dataset.mode=m.id;b.title=m.title+' · '+m.detail
  el(b,'i',String(m.id).padStart(2,'0'))
  const img=el(b,'img');img.alt='';if(thumbs[m.id])img.src=thumbs[m.id]
  const name=el(b,'span',m.title)
  el(name,'small',summaries[m.id-1])
  b.onclick=()=>{route='special-'+m.id;pick(m);announce()}
 }
 if(thumbs.falcon)$('falconPic').src=thumbs.falcon
 $('falconPic').hidden=!thumbs.falcon
}
function alignMode(){
 const b=$('modes').querySelector('[aria-pressed=true]')
 if(b)b.scrollIntoView({behavior:'instant',block:'nearest',inline:'center'})
}
function mountUI(){
 const title=mode.title.replace(/ \+ Falcon$/,'')+(showFalcon?' + Falcon':'')
 $('top').querySelector('h1').textContent=title
 $('falcon').setAttribute('aria-checked',String(showFalcon))
 // #11 starts assembled. The only animation is Falcon's approach.
 const idle=mode.id===11&&!showFalcon&&!flight
 $('idle').hidden=!idle
 $('transport').hidden=idle
 $('stages').hidden=idle
 $('status').textContent=flight?(showFalcon?'Docking…':'Releasing…'):showFalcon?'Attached at final stage':'Detached'
}
function updateCount(){
 let n=0;scene.traverseVisible(o=>{if(o.isMesh)n+=(o.geometry.index||o.geometry.attributes.position).count/3})
 $('count').innerHTML=triangle+Math.round(n).toLocaleString('en-US')+' triangles'
 mountUI()
}
function stageUI(){
 $('stages').replaceChildren()
 $('marks').replaceChildren()
 mode.stages.forEach((name,i)=>{
  if(i===4&&showFalcon)name='Dock Falcon'
  if(!showFalcon&&mode.falcon&&mode.id!==5){
   if(i===4)name='Complete'
   if(mode.id===8&&i===3)name='Warrior ready'
   if(mode.id===11)name='Mega Tiger'
  }
  const b=el($('stages'),'button')
  b.dataset.stage=i
  const t=i/(mode.stages.length-1)
  b.title=name+' · '+(mode.duration*t).toFixed(1)+' s'
  el(b,'i',String(i+1).padStart(2,'0'))
  el(b,'span',name)
  b.onclick=()=>{freeze();seek(t)}
  if(i&&t!==1)el($('marks'),'i').style.left=t*100+'%'
 })
}
function playUI(){
 const b=$('play'),label=playing?'Pause':forward&&time>=1?'Replay':'Play'
 b.title=label+' (Space)'
 b.setAttribute('aria-label',label)
 b.querySelector('path').setAttribute('d',playing?'M6 4h4v16H6zm8 0h4v16h-4z':forward?'M7 4 20 12 7 20Z':'M17 4 4 12 17 20Z')
 b.querySelector('span').textContent=label
 pressed($('reverse'),!forward)
 $('speed').textContent=rate+'×'
 $('prev').disabled=time<=0
 $('next').disabled=time>=1
 $('scrub').value=Math.round(time*10000)
 $('scrub').style.setProperty('--pos',time*100+'%')
 $('time').innerHTML='<b>'+(time*mode.duration).toFixed(1)+'</b> / '+mode.duration+' s'
 const stop=Math.floor(time*(mode.stages.length-1)+.0001)
 for(const b of all('[data-stage]'))pressed(b,Number(b.dataset.stage)===stop)
}
function set(t,progress){
 time=clamp(t,0,1)
 motion.set(mode.id,time,progress!==undefined||showFalcon,progress)
 scene.updateMatrixWorld(true)
}
function seek(t,dt=0,progress){
 set(t,progress)
 view.scrub(dt)
 playUI()
}
function freeze(){
 playing=false
 if(flight){flight=null;seek(time);updateCount()}
 view.activate(false)
 playUI()
}
function pick(m){
 flight=null;playing=false;forward=true;mode=m
 showFalcon=!!m.falcon
 $('top').querySelector('h1').textContent=m.title
 $('description').textContent=m.detail
 $('current').textContent=String(m.id).padStart(2,'0')+' / '+modes.length
 for(const b of all('[data-mode]'))pressed(b,Number(b.dataset.mode)===m.id)
 alignMode()
 stageUI()
 set(1)
 view.activate(false)
 // Keep the head clear of the folded Tiger on the right shoulder.
 scene.userData.heroDirection=(m.id===2||m.id===3)?[.8,.22,1.8]:null
 view.home('hero')
 playUI()
 updateCount()
 if(!embedded)try{history.replaceState(null,'','#mode-'+m.id)}catch{}
}
function dock(toggle){
 freeze()
 showFalcon=toggle;stageUI()
 if(time===1&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
  flight={progress:0}
  if(!view.angle)view.home('current')
  view.activate(true)
  seek(1,0,toggle?0:1)
  last=performance.now()
 }else seek(time)
 updateCount()
}
function step(n){
 if(!$('idle').hidden)return
 freeze()
 seek((Math.round(time*mode.duration*30)+n)/(mode.duration*30))
}
function togglePlay(){
 if(!$('idle').hidden)return
 if(playing)return freeze()
 if(flight)freeze()
 if(!view.angle)view.home('current')
 if(forward&&time===1)seek(0)
 if(!forward&&time===0)seek(1)
 playing=true;last=performance.now();view.activate(true);playUI()
}
function tick(now){
 const dt=Math.max(0,Math.min(.125,(now-last)/1000));last=now
 if(visible&&!document.hidden){
  if(playing){
   seek(time+(forward?1:-1)*dt*rate/mode.duration,dt)
   if(forward?time>=1:time<=0){freeze();updateCount()}
  }else if(flight){
   flight.progress=Math.min(1,flight.progress+dt/1.96)
   const t=showFalcon?flight.progress:1-flight.progress
   seek(1,dt,t)
   if(flight.progress===1){freeze();updateCount()}
  }
  view.draw(dt)
 }
 requestAnimationFrame(tick)
}
function wire(){
 $('launch').onclick=()=>{
  freeze();showFalcon=true;stageUI();forward=true;seek(0);updateCount();togglePlay()
 }
 $('play').onclick=togglePlay
 $('reverse').onclick=()=>{forward=!forward;playUI()}
 $('prev').onclick=()=>step(-1)
 $('next').onclick=()=>step(1)
 $('speed').onclick=()=>{const opts=[1,1.5,2,.25,.5];rate=opts[(opts.indexOf(rate)+1)%opts.length];playUI()}
 $('scrub').oninput=e=>{const t=Number(e.target.value)/10000;freeze();seek(t)}
 $('fit').onclick=()=>view.home('current',true)
 $('fit').title='Fit all parts, including parked sections (F)'
 $('fit').setAttribute('aria-label','Fit all parts')
 $('spin').onclick=()=>view.setSpin(!view.spin)
 $('falcon').onclick=()=>dock(!showFalcon)
 $('full').onclick=async()=>{
  try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}
  catch{msg('Fullscreen unavailable');setTimeout(()=>msg(''),1500)}
 }
 for(const b of all('[data-angle]'))b.onclick=()=>view.home(b.dataset.angle)
 document.addEventListener('keydown',e=>{
  if(!visible||e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='INPUT')return
  if(e.code==='Space'&&e.target.tagName!=='BUTTON'){e.preventDefault();togglePlay()}
  if(e.code==='ArrowLeft'||e.code==='ArrowRight'){e.preventDefault();step(e.code==='ArrowLeft'?-1:1)}
  if(e.code==='KeyF')view.home('current',true)
 })
}
async function init(){
 msg('Loading formations…')
 await unpack()
 view=makeStage($('scene'),cameraUI)
 motion=await createAssembly(async key=>{
  const gltf=await specialAsset(data,offsets,index,key)
  gltf.scene.traverse(o=>{if(o.isMesh){o.castShadow=o.receiveShadow=true;finishArmor(o.material,view.renderer)}})
  return gltf
 })
 scene=motion.root;data=null
 modeUI()
 view.setModel(scene)
 view.resize()
 const choice=embedded?formation(route)?.id:Number(location.hash.replace('#mode-',''))
 pick(modes.find(x=>x.id===choice)||modes.find(x=>x.id===5)||modes[0])
 wire()
 new ResizeObserver(()=>{view.resize();alignMode()}).observe($('scene'))
 view.draw()
 msg('');ready=true;announce()
requestAnimationFrame(tick)
}
init().catch(fail)

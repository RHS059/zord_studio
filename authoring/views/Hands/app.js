import * as T from 'three'
import {renderAsset} from '../buffers.js'
import {makeStage} from './stage.js'
const $=id=>document.getElementById(id)
const all=selector=>Array.from(document.querySelectorAll(selector))
const embedded=window.parent!==window
const thumbs=JSON.parse($('thumbs').textContent)
const [index,offsets,controls]=JSON.parse($('index').textContent)
const clamp=T.MathUtils.clamp
let ready=false,visible=true,view,data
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
 if(embedded&&ready&&visible)window.parent.postMessage({activeZord:'hands',route:'hands'},'*')
}
function fail(e){console.error(e);message(e?.message||String(e),true);ready=true;announce()}
$('retry').onclick=()=>location.reload()
if(embedded){
 document.body.classList.add('embed')
 window.addEventListener('message',e=>{
  if(e.source!==window.parent||e.data?.zord!=='hands')return
  visible=e.data.visible!==false
  if(!visible){view?.setSpin(false);return}
  announce()
 })
}else $('headerTools').append($('tools'))
window.addEventListener('unhandledrejection',e=>fail(e.reason))
window.addEventListener('error',e=>{if(e.error)fail(e.error)})
window.addEventListener('visibilitychange',()=>{if(document.hidden)view?.setSpin(false)})
async function unpack(){
 const raw=atob($('data').textContent)
 const bytes=new Uint8Array(raw.length)
 for(let i=0;i<bytes.length;i++)bytes[i]=raw.charCodeAt(i)
 $('data').remove();$('index').remove();$('thumbs').remove()
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
 data=new Uint8Array(await new Response(stream).arrayBuffer())
}
function cameraUI(angle,spin){
 document.body.classList.toggle('detail',angle==='ring')
 pressed('angle',angle)
 showPress($('spin'),spin)
}
const variants=[...new Set(Object.keys(controls).map(s=>s.split('-')[0]))]
const names={Master:'Master',RedWarrior:'Red Warrior',ThunderLion:'Thunder Lion',Ninja:'Ninja',Mastodon:'Mastodon',Dragonzord:'Dragonzord'}
const rigs=new Map()
let variant='Master',side='L',alt='RedWarrior',part='Wrist',compare=false,cover=true
let rig,base,pose='Open',state={},rendered={},transition=null,loadID=0
const undo=[]
function makeRig(id,model){
 const group=new T.Group()
 group.rotation.x=Math.PI/2
 group.add(model)
 const spec=controls[id],back=model.getObjectByName('DorsalCover')
 const channels=spec.channels.map(c=>{
  const node=model.getObjectByName(c.node)
  if(!node)throw new Error('Missing pivot '+c.node+' in '+id)
  return {...c,node,axis:new T.Vector3(...c.axis)}
 })
 const pivots=[...new Set(channels.map(c=>c.node))]
 const q=new T.Quaternion()
 const halves=spec.split?['Radial','Ulnar'].map(k=>{
  const obj=model.getObjectByName(k)
  return {obj,rest:obj.position.clone(),delta:new T.Vector3(...spec.split[k])}
 }):[]
 function apply(pose){
  for(const p of pivots)p.quaternion.identity()
  for(const c of channels)c.node.quaternion.multiply(q.setFromAxisAngle(c.axis,T.MathUtils.degToRad(pose[c.key]??0)))
  for(const h of halves)h.obj.position.copy(h.rest).addScaledVector(h.delta,pose.Split??0)
  if(back)back.visible=cover
 }
 let ring=null
 if(id.startsWith('ThunderLion-'))model.traverse(o=>{
  if(o.isMesh&&o.material.name==='Gold')ring=o
 })
 return {id,model,spec,group,apply,back,ring}
}
async function load(id){
 if(!rigs.has(id))rigs.set(id,renderAsset(data,offsets,index[id]).then(g=>makeRig(id,g.scene)))
 return rigs.get(id)
}
function title(){
 const left=side==='L'
 const name=variant==='Ninja'?'Ninja · '+(left?'Wolf':'Ape'):names[variant]
 document.querySelector('h1').textContent=name
 $('count').textContent=(left?'Left hand':'Right hand')+'  ·  '+rig.spec.channels.length+' controls'
 $('captions').hidden=!compare
 $('selectedCaption').textContent=name
 $('compare').title=compare?'Close comparison':'Compare with '+(variant==='Master'?names[alt]:'master hand')
 showPress($('compare'),compare)
 $('variant').value=variant
 pressed('variant',variant);pressed('side',side)
}
function apply(p){
 rig.apply(p);if(compare)base.apply(p)
 rendered={...p}
 view.changed()
}
function animate(now){
 if(!transition)return
 const {from,t0,waypoint,cross}=transition
 const f=clamp((now-t0)/(waypoint?550:340),0,1)
 if(f>=1){transition=null;apply(state);view.home();return}
 const p={...state}
 let a=from,b=state,t=f
 if(waypoint){
  if(f<cross){b=waypoint;t=f/cross}
  else{a=waypoint;t=(f-cross)/(1-cross)}
 }
 for(const k of Object.keys(p))p[k]=T.MathUtils.lerp(a[k]||0,b[k],t*t*(3-2*t))
 apply(p)
}
function update(smooth=false,fit=false){
 refresh()
 transition=null
 if(smooth&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
  // Keep the thumb outside the closing fingers until the fist is formed.
  const fist=rig.spec.poses.Fist
  const wasClosed=Object.keys(fist).every(k=>fist[k]===rendered[k])
  const closing=Object.keys(fist).every(k=>fist[k]===state[k])
  const waypoint=wasClosed!==closing?{...fist,ThumbSwing:55,ThumbLift:69,ThumbRoll:69,ThumbTip:16}:null
  transition={from:rendered,t0:performance.now(),waypoint,cross:closing?.65:.35}
 }else{apply(state);if(fit)view.home()}
}
function rememberPose(){
 const item={pose,state:{...state}}
 if(JSON.stringify(undo.at(-1))===JSON.stringify(item))return
 undo.push(item)
 if(undo.length>50)undo.shift()
 $('undo').disabled=false
}
function preset(which){
 rememberPose();pose=which;state={Split:0,...rig.spec.poses[which]}
 update(true,true)
}
function edit(key,value){
 state[key]=value
 const exact=Object.entries(rig.spec.poses).find(([name,p])=>Object.keys(state).every(k=>(p[k]??0)===state[k]))
 pose=exact?exact[0]:''
 update(false)
}
function sliderEvents(input,key,scale=1){
 let editing=false
 input.oninput=()=>{if(!editing){rememberPose();editing=true}edit(key,+input.value/scale)}
 input.onchange=()=>{editing=false;if(view.angle)view.home()}
 input.ondblclick=()=>{rememberPose();edit(key,rig.spec.poses.Open[key]??0);view.home()}
}
function fill(input,value){
 input.value=value
 const zero=clamp((0-input.min)/(input.max-input.min)*100,0,100)
 const percent=(value-input.min)/(input.max-input.min)*100
 input.style.setProperty('--lo',Math.min(percent,zero)+'%')
 input.style.setProperty('--hi',Math.max(percent,zero)+'%')
 input.parentNode.querySelector('output').value=value+(input.id==='percent'?'%':'°')
}
function refresh(){
 $('undo').disabled=!undo.length
 pressed('pose',pose);pressed('part',part)
 $('current').textContent=pose?'':'Custom'
 $('split').textContent=state.Split?'Rejoin':'Split hand'
 fill($('percent'),Math.round((state.Split||0)*100))
 for(const input of all('[data-joint]'))fill(input,state[input.dataset.joint])
}
function sliders(name){
 part=name
 $('sliders').replaceChildren()
 for(const c of rig.spec.channels.filter(c=>c.group===name)){
  const f=el($('sliders'),'div','field')
  const id='control-'+c.key
  el(f,'label','',c.label).htmlFor=id
  el(f,'output').setAttribute('for',id)
  const input=el(f,'input')
  Object.assign(input,{type:'range',min:c.min,max:c.max,id,step:1})
  input.dataset.joint=c.key
  input.setAttribute('aria-label',name+' '+c.label)
  sliderEvents(input,c.key)
 }
 refresh()
}
async function select(name=variant,hand=side,comparison=compare){
 const token=++loadID
 if(name==='Master')comparison=false
 const id=name+'-'+hand
 const [selected,ref]=await Promise.all([load(id),comparison?load('Master-'+hand):null])
 if(token!==loadID)return
 const showBack=name==='ThunderLion'&&variant!==name
 if(variant!==name||side!==hand)undo.length=0
 transition=null
 variant=name;side=hand;compare=comparison
 rig=selected;base=ref
 if(variant!=='Master')alt=variant
 if(pose&&!rig.spec.poses[pose])pose='Open'
 if(pose)state={Split:0,...rig.spec.poses[pose]}
 else if(!rig.spec.split)state.Split=0
 rig.apply(state);if(compare)base.apply(state)
 rendered={...state}
 $('ring').hidden=!rig.ring||compare
 view.setModels(compare?[rig.group,base.group]:[rig.group],side,compare?null:rig.ring,showBack)
 $('poses').replaceChildren()
 for(const key of Object.keys(rig.spec.poses))if(key!=='Split')button($('poses'),'pose',key,key,()=>preset(key))
 $('redPanel').hidden=!rig.spec.split;$('coverPanel').hidden=!rig.back
 $('extras').hidden=!rig.spec.split&&!rig.back
 $('cover').checked=cover
 title();sliders(part)
}
function bind(){
 for(const key of variants){
  el($('variant'),'option','',names[key]).value=key
  button($('variants'),'variant',key,names[key],()=>select(key),key)
 }
 $('variant').onchange=e=>select(e.target.value)
 for(const k of ['Wrist','Thumb','Index','Middle','Ring','Little'])button($('groups'),'part',k,k,()=>sliders(k))
 for(const b of all('[data-side]'))b.onclick=()=>select(variant,b.dataset.side)
 $('compare').onclick=()=>select(variant==='Master'?alt:variant,side,!compare)
 $('split').onclick=()=>{
  rememberPose()
  if(state.Split){state.Split=0;if(pose==='Split')pose='Open'}
  else{state.Split=1;pose=pose==='Open'?'Split':''}
  update(true,true)
 }
 sliderEvents($('percent'),'Split',100)
 $('cover').onchange=e=>{cover=e.target.checked;update(false,true)}
 $('rest').onclick=()=>preset('Open')
 $('undo').onclick=()=>{
  if(!undo.length)return
  const p=undo.pop();pose=p.pose;state=p.state;update(false,true)
 }
 $('full').hidden=!document.fullscreenEnabled
 $('full').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{$('full').hidden=true}
 }
 for(const b of all('[data-angle]'))b.onclick=()=>view.home(b.dataset.angle)
 $('fit').onclick=()=>view.home(view.angle==='ring'?'back':view.angle)
 $('spin').onclick=()=>view.setSpin(!view.spin)
 window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.metaKey){
   if(e.key.toLowerCase()==='z'){e.preventDefault();$('undo').click()}
  }else if(e.key.toLowerCase()==='f'&&e.target.tagName!=='SELECT')$('fit').click()
 })
}
async function boot(){
 message('Loading hands…')
 view=makeStage($('scene'),cameraUI)
 await unpack()
 bind()
 await select()
 view.draw()
 ready=true;announce();message('')
 new ResizeObserver(()=>view.resize()).observe($('scene'))
 let then=performance.now()
 function tick(now){
  if(visible&&!document.hidden){animate(now);view.draw(Math.min(.08,(now-then)/1000))}
  then=now;requestAnimationFrame(tick)
 }
 requestAnimationFrame(tick)
}
boot().catch(fail)

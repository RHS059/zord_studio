import {renderAsset} from '../buffers.js'
import {makeStage} from '../Hands/stage.js'
import {bindHip,poses} from './rig.js'

const $=id=>document.getElementById(id)
const angles=document.querySelectorAll('[data-angle]')
const press=(element,on)=>element.setAttribute('aria-pressed',String(on))
let ready=false,visible=true,view

function announce(){
 if(window!==parent&&visible&&ready)parent.postMessage({activeZord:'hips',route:'hips'},'*')
}
window.addEventListener('message',event=>{
 if(event.source!==parent||event.data?.zord!=='hips')return
 visible=event.data.visible!==false
 if(!visible)view?.setSpin(false)
 else announce()
})
document.addEventListener('visibilitychange',()=>{if(document.hidden)view?.setSpin(false)})

async function load(){
 const [index,ranges]=JSON.parse($('index').textContent)
 const bytes=Uint8Array.from(atob($('data').textContent),c=>c.charCodeAt(0))
 $('data').remove()
 $('index').remove()
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate'))
 const data=new Uint8Array(await new Response(stream).arrayBuffer())
 return (await renderAsset(data,ranges,index.Master)).scene
}

function controls(rig){
 let pose={...poses.Reference},diagram=false
 const history=[],fields=[]
 function remember(){
  history.push({...pose})
  if(history.length>50)history.shift()
 }
 function update(fit=false){
  rig.apply(pose)
  view.changed()
  if(fit)view.home()
  $('undo').disabled=!history.length
  for(const b of $('poses').children)
   press(b,rig.channels.every(({key})=>pose[key]===poses[b.textContent][key]))
  for(const {input,value,key} of fields){
   const deg=pose[key]
   input.value=deg
   value.value=deg+'°'
   input.setAttribute('aria-valuetext',value.value)
   const percent=n=>100*(n-input.min)/(input.max-input.min)+'%'
   input.style.setProperty('--lo',percent(Math.min(deg,0)))
   input.style.setProperty('--hi',percent(Math.max(deg,0)))
  }
 }
 for(const [name,values] of Object.entries(poses)){
  const button=document.createElement('button')
  button.textContent=name
  button.onclick=()=>{
   if(button.getAttribute('aria-pressed')==='true')return
   remember();pose={...values};update(true)
  }
  $('poses').append(button)
 }
 for(const {axis,key,label,side,min,max} of rig.channels){
  const field=document.createElement('div'),name=document.createElement('label')
  const input=document.createElement('input'),value=document.createElement('output')
  field.className='field'
  name.textContent=axis+' · '+label
  Object.assign(input,{type:'range',id:'hip-'+key,min,max,step:1})
  input.dataset.joint=key
  input.setAttribute('aria-label',(side==='R'?'Right':'Left')+' '+axis+' '+label)
  name.htmlFor=input.id
  value.setAttribute('for',input.id)
  field.append(name,value,input)
  $(side).append(field)
  fields.push({input,value,key})
  let editing=false
  input.oninput=()=>{
   if(!editing){remember();editing=true}
   pose[key]=+input.value
   update()
  }
  input.onchange=()=>{editing=false;if(view.angle)view.home()}
  input.ondblclick=()=>{remember();pose[key]=0;update(true)}
 }
 $('diagram').onclick=()=>{
  diagram=!diagram
  press($('diagram'),diagram)
  $('key').hidden=!diagram
  rig.setDiagram(diagram)
  view.changed()
 }
 $('reset').onclick=()=>{remember();pose={...poses.Reference};update(true)}
 $('undo').onclick=()=>{if(history.length){pose=history.pop();update(true)}}
 $('spin').onclick=()=>view.setSpin(!view.spin)
 $('fit').onclick=()=>view.home()
 for(const button of angles)button.onclick=()=>view.home(button.dataset.angle)
 $('full').hidden=!document.fullscreenEnabled
 $('full').onclick=async()=>{
  try{
   if(document.fullscreenElement)await document.exitFullscreen()
   else await document.documentElement.requestFullscreen()
  }catch{$('full').hidden=true}
 }
 window.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey){
   if(event.key.toLowerCase()==='z'){event.preventDefault();$('undo').click()}
  }else if(event.key.toLowerCase()==='f')view.home()
 })
 update()
}

// Keep the two Eevee views available on devices without WebGL 2.
// This mode never advertises a live pose or leaves inert sliders on screen.
function showStills(){
 const images=JSON.parse($('thumbs').textContent)
 const image=document.createElement('img')
 document.body.classList.add('stills')
 $('scene').replaceChildren(image)
 $('status').textContent='Static Eevee render. Enable WebGL 2 to pose the hip.'
 function show(diagram){
  press($('diagram'),diagram)
  $('key').hidden=!diagram
  image.src=diagram?images.diagram:images.graphite
  image.alt=diagram?'Color-coded hip with the left thigh raised':'Graphite master hip in the reference pose'
 }
 show(false)
 $('diagram').onclick=()=>show($('diagram').getAttribute('aria-pressed')!=='true')
 ready=true;announce()
}

async function boot(){
 const scene=await load()
 const rig=bindHip(scene)
 // Frame the millimetre master within the existing hand workbench camera.
 // This display scale is constant and outside all six articulated nodes.
 scene.scale.setScalar(.1)
 try{
  view=makeStage($('scene'),(angle,spin)=>{
   press($('spin'),spin)
   for(const button of angles)press(button,button.dataset.angle===angle)
  })
 }catch(error){
  if(/webgl/i.test(String(error)))return showStills()
  throw error
 }
 $('thumbs').remove()
 controls(rig)
 view.setModels([scene],'L')
 view.draw()
 new ResizeObserver(()=>view.resize()).observe($('scene'))
 $('status').hidden=true
 ready=true;announce()
 let previous=performance.now()
 function frame(t){
  if(visible&&!document.hidden)view.draw(Math.min(.08,(t-previous)/1000))
  previous=t
  requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
}
boot().catch(error=>{
 console.error(error)
 $('status').textContent='Could not display the hip. Check WebGL 2 and reload the viewer.'
 ready=true;announce()
})

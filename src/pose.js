import * as T from 'three'

const $=id=>document.getElementById(id)
const pressed=(el,b)=>el.setAttribute('aria-pressed',String(b))
const sideName={R:'Right',L:'Left'}
const groups=['Body','Arms','Hands','Legs']
const degree=Math.PI/180
function button(parent,label,onClick,title){
 const btn=document.createElement('button')
 btn.textContent=label
 if(title)btn.title=title
 parent.append(btn)
 btn.onclick=onClick
 return btn
}
function label(parent,name,css){
 const a=document.createElement(name)
 if(css)a.className=css
 parent.append(a)
 return a
}
export function poseEditor(rig,refresh,focus){
 let {controls,presets=[]}=rig.getObjectByName('Rig').userData.pose
 let mapping=Object.fromEntries(controls.map(m=>[m.key,m]))
 let base=Object.fromEntries(controls.map(m=>[m.key,m.value??0]))
 const moving=[],history=[]
 let initial={...base,...presets.find(p=>/^neutral$/i.test(p.name))?.values}
 let fingers=controls.filter(c=>/Curl[RL]$/.test(c.key))
 let signature=Object.fromEntries(controls.filter(c=>c.unit==='%').map(c=>[c.key,initial[c.key]]))
 let transition=null
 const gripDigits=()=>fingers.filter(c=>c.key.endsWith(side))
 const gripControl=mapping.grip={key:'grip',label:'Grip',min:0,max:100,unit:'%',value:0}
 let handMemory={},restoreDigits=false
 function gripValue(){
  const long=gripDigits()
  return Math.round(long.reduce((a,c)=>a+values[c.key],0)/long.length)
 }
 let values={...initial}, tab=0, side='R', linked=false, widgets=new Map(), gestures=[]
 const visibleGroup=()=>tab===0?['Head','Body']:[sideName[side]+' '+groups[tab].slice(0,-1).toLowerCase()]
 const panel=$('posePanel')
 const presetList=(presets.some(p=>/neutral|rest/i.test(p.name))?presets:[{name:'Neutral',values:{}},...presets]).map(p=>({...p}))
 const matchPreset=p=>controls.every(c=>values[c.key]===(p.values[c.key]??base[c.key]))
 const modes=presetList.map(p=>button($('presets'),p.name,()=>{
  saveHistory();restoreDigits=false;values={...base,...p.values}
  render();apply(true)
 }))
 const tabs=groups.map((g,i)=>button($('poseTabs'),g,()=>{if(tab!==i&&document.body.classList.contains('closeup'))focus(null);tab=i;render()}))
 const sideButtons=[...$('sides').children]
 const originals=new WeakMap()
 function readRig(active){
  // Preserve custom settings, but use the selected edition's foot height for a preset.
  const selected=presetList.find(matchPreset)
  const config=active.getObjectByName('Rig').userData.pose
  if(active!==rig){
   // Only the detailed editions have hand channels. Keep their custom curls
   // across a visit to the fixed toy while sharing changes to the rest of the pose.
   if(fingers.length){
    handMemory=Object.fromEntries(controls.filter(c=>c.group.endsWith(' hand')).map(c=>[c.key,values[c.key]]))
    restoreDigits=!selected
   }
   if(controls.length!==config.controls.length)history.length=0
   controls=config.controls
   mapping=Object.fromEntries(controls.map(c=>[c.key,c]))
   mapping.grip=gripControl
   base=Object.fromEntries(controls.map(c=>[c.key,c.value??0]))
   fingers=controls.filter(c=>/Curl[RL]$/.test(c.key))
   initial={...base,...config.presets.find(p=>/^neutral$/i.test(p.name))?.values}
   signature=Object.fromEntries(controls.filter(c=>c.unit==='%').map(c=>[c.key,initial[c.key]]))
   values=Object.fromEntries(controls.map(c=>[c.key,values[c.key]??handMemory[c.key]??initial[c.key]]))
  }
  for(const p of presetList)p.values=config.presets.find(n=>n.name===p.name)?.values??p.values
  if(selected)values={...base,...selected.values,...(fingers.length&&restoreDigits?handMemory:{})}
  rig=active
  moving.length=0
  rig.traverse(o=>{
   if(o.userData.motion){
    if(!originals.has(o))originals.set(o,o.position.clone())
    moving.push({o,base:originals.get(o),ops:o.userData.motion})
   }
  })
 }
 readRig(rig)
 function sync(){
  $('undo').disabled=!history.length
  $('sideRow').hidden=tab===0
  $('signature').hidden=!fingers.length
  $('link').hidden=tab===2&&!fingers.length
  panel.classList.toggle('is-leg',tab===3)
  panel.classList.toggle('is-hand',tab===2)
  pressed($('link'),linked)
  tabs.forEach((b,i)=>pressed(b,i===tab))
  modes.forEach((b,i)=>pressed(b,matchPreset(presetList[i])))
  sideButtons.forEach(b=>pressed(b,b.dataset.side===side))
  pressed($('signature'),Object.keys(signature).every(k=>values[k]===signature[k]))
  for(const [key,{input,readout}] of widgets){
   const c=mapping[key],v=key==='grip'?gripValue():values[key]
   const pos=n=>100*(n-c.min)/(c.max-c.min)
   const neutral=pos(T.MathUtils.clamp(0,c.min,c.max)),travel=pos(v)
   input.value=v;readout.textContent=String(Math.round(v*10)/10)+c.unit
   input.style.setProperty('--a',Math.min(travel,neutral)+'%')
   input.style.setProperty('--b',Math.max(travel,neutral)+'%')
   input.setAttribute('aria-valuetext',readout.textContent)
  }
  for(const {button,targets} of gestures)pressed(button,Object.keys(targets).every(k=>targets[k]===values[k]))
 }
 function apply(reframe=false){
  for(const {o,base,ops} of moving){
   let rx=0,ry=0,rz=0
   o.position.copy(base)
   for(const op of ops){
    let n=values[op.key]??0
    if(op.abs)n=Math.abs(n)
    const weight=op.fade?1-(values[op.fade]??0)/100:1
    if(op.arc){
     const c=n/100,d=4*c*(1-c)*weight
     rx+=d*op.arc[0];ry+=d*op.arc[1];rz+=d*op.arc[2]
    }
    n*=weight
    if(op.r){
     rx+=n*op.r[0];ry+=n*op.r[1];rz+=n*op.r[2]
    }
    if(op.t){
     o.position.x+=n*op.t[0];o.position.y+=n*op.t[1];o.position.z+=n*op.t[2]
    }
   }
   // Limit the sum of wrist extension from simultaneous bend and tilt.
   const travel=ops.find(op=>op.travelLimit!=null)
   if(travel)o.position.y=Math.max(o.position.y,base.y-travel.travelLimit)
   // Blender XYZ becomes YZX when (x,y,z) is exported as (x,z,-y).
   o.rotation.set(rx*degree,ry*degree,rz*degree,'YZX')
  }
  sync()
  refresh(reframe)
 }
 // A gesture moves the joint parameters of the existing meshes. The
 // separate chop control draws knuckles together and tucks the thumb.
 function settle(){
  if(!transition)return
  Object.assign(values,transition.to);transition=null;apply()
 }
 function gesture(targets,both=false){
  settle()
  const to={...targets}
  if(linked&&!both){
   for(const [k,v] of Object.entries(targets))to[k.slice(0,-1)+(side==='R'?'L':'R')]=v
  }
  if(Object.keys(to).every(k=>to[k]===values[k]))return
  saveHistory()
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){Object.assign(values,to);apply();return}
  const start=performance.now(),from={...values},token=transition={to}
  function draw(){
   if(transition!==token)return
   const time=Math.min(1,(performance.now()-start)/370)
   if(time>=1){settle();return}
   const w=time*time*(3-2*time)
   for(const [key,value] of Object.entries(to))values[key]=Math.round(from[key]+(value-from[key])*w)
   apply()
   requestAnimationFrame(draw)
  }
  requestAnimationFrame(draw)
 }
 function update(key,value){
  if(transition)settle()
  if(key==='grip'){
   update('chop'+side,0)
   for(const c of gripDigits())update(c.key,value)
   return
  }
  const c=mapping[key]
  values[key]=T.MathUtils.clamp(value,c.min,c.max)
  if(linked&&tab&&/[RL]$/.test(key)){
   const other=mapping[key.slice(0,-1)+(side==='R'?'L':'R')]
   if(other)values[other.key]=T.MathUtils.clamp(value,other.min,other.max)
  }
 }
 function saveHistory(){
  settle()
  if(history.length&&Object.keys(values).every(k=>history.at(-1)[k]===values[k]))return
  history.push({...values});if(history.length>64)history.shift()
 }
 function undo(){
  transition=null
  if(!history.length)return
  values=history.pop();render();apply()
 }
 function reset(){
  transition=null
  restoreDigits=false;values={...initial};linked=false;side='R';tab=0;history.length=0;render();apply()
 }
 function slider(parent,c){
  const row=label(parent,'label')
  const name=label(row,'span');name.textContent=c.label
  const readout=label(row,'output'),input=label(row,'input')
  input.type='range';input.min=c.min;input.max=c.max;input.step=c.step??(c.key==='height' ? .1 : 1)
  input.setAttribute('aria-label',c.group+' · '+c.label)
  input.id='adjust-'+c.key;readout.htmlFor.value=input.id
  input.onpointerdown=saveHistory
  input.onkeydown=e=>{if(!e.repeat&&['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','End','PageUp','PageDown'].includes(e.code))saveHistory()}
  input.oninput=()=>{update(c.key,Number(input.value));apply()}
  input.ondblclick=()=>{saveHistory();update(c.key,initial[c.key]??0);apply()}
  input.title='Double-click to reset'
  widgets.set(c.key,{input,readout})
 }
 function zoomPart(name){
  const elbow=tab===1
  const nodes=moving.filter(ent=>ent.ops.some(op=>elbow?op.r&&op.key==='elbow'+side:mapping[op.key]?.group===name)).map(ent=>ent.o)
  focus(nodes,elbow?side:null,tab===2?side:null)
 }
 function updateButton(){
  const target=$('frameHand')
  if(!target)return
  const active=document.body.classList.contains('closeup')
  const icon=active?'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>':'<circle cx="10" cy="10" r="7"/><path d="M15 15l6 6M7 10h6m-3-3v6"/>'
  target.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+icon+'</svg>'+(active?'Fit all':'Zoom '+['head','elbow','hand'][tab])
  pressed(target,active)
 }
 new MutationObserver(updateButton).observe(document.body,{attributes:true,attributeFilter:['class']})
 function render(){
  widgets.clear();gestures=[]
  const area=$('sliders')
  area.replaceChildren();$('adjust').scrollTop=0
  for(const name of visibleGroup()){
   const selected=controls.filter(c=>c.group===name)
   if(tab===2&&!fingers.length){
    const row=label(area,'h3')
    row.textContent=side==='R'?'Ape fist':'Wolf chop'
    const frame=button(row,'Zoom',()=>document.body.classList.contains('closeup')?focus(null):zoomPart(name))
    frame.id='frameHand';frame.style.marginLeft='auto';updateButton()
    label(area,'p').textContent='Classic uses the fixed toy covers. Select Modern or Enamel to pose the wrist and fingers.'
    continue
   }
   if(selected.length){
    const row=label(area,'h3')
    row.textContent=name
    button(row,'Reset',()=>{saveHistory();for(const c of selected)update(c.key,initial[c.key]);apply()},'Reset '+name.toLowerCase())
    if(tab===1||tab===2||name==='Head'){
     const frame=button(row,'Zoom',()=>{
      if(document.body.classList.contains('closeup'))focus(null)
      else zoomPart(name)
     },'Toggle '+(tab===1?sideName[side]+' elbow':name).toLowerCase()+' close-up')
     frame.id='frameHand'
     updateButton()
    }
    if(name==='Head'){
     const bar=label(area,'div','groupbuttons')
     button(bar,'Neck',()=>focus([],null,null,'neck'),'Inspect the assembled neck').id='neckView'
     button(bar,'Underside',()=>focus([],null,null,'socket'),'Isolate the Crane and look into its base').id='socketView'
    }
    const digits=selected.filter(c=>/Curl[RL]$/.test(c.key))
    if(digits.length){
     const list=label(area,'div','groupbuttons')
     list.setAttribute('role','group');list.setAttribute('aria-label','Hand poses')
     for(const title of ['Open','Fist','Chop','Point']){
      const targets={['chop'+side]:title==='Chop'?100:0}
      for(const c of digits){
       const bend=title==='Fist'||(title==='Point'&&!/^index/i.test(c.key))
       targets[c.key]=bend?100:0
      }
      const btn=button(list,title,()=>gesture(targets))
      btn.dataset.gesture=title.toLowerCase()
      gestures.push({button:btn,targets})
     }
     slider(area,{...mapping.grip,group:name})
     const chop=mapping['chop'+side]
     slider(area,chop)
     for(const c of digits)slider(area,c)
    }
    for(const c of selected.filter(c=>c.unit!=='%'))slider(area,c)
   }
  }
  sync()
 }
 function pick(obj){
  for(let o=obj;o;o=o.parent){
   if(!fingers.length&&['Ape_glove','Wolf_glove'].includes(o.name)){
    side=o.name==='Ape_glove'?'R':'L';tab=2;render();return
   }
   const ops=o.userData.motion
   if(!ops)continue
   const group=ops.map(op=>mapping[op.key]?.group).find(Boolean)
   if(!group)continue
   if(group==='Head'||group==='Body')tab=0
   else{
    const [which,kind]=group.split(' ')
    side=which==='Right'?'R':'L'
    tab={arm:1,hand:2,leg:3}[kind]??0
   }
   render()
   if(group==='Body'){
    const titles=$('sliders').querySelectorAll('h3')
    if(titles[1])$('adjust').scrollTop=titles[1].offsetTop-$('adjust').offsetTop-6
   }
   return
  }
 }
 for(const b of sideButtons)b.onclick=()=>{side=b.dataset.side;render();if((tab===1||tab===2)&&document.body.classList.contains('closeup'))zoomPart(visibleGroup()[0])}
 $('signature').onclick=()=>gesture(signature,true)
 $('link').onclick=()=>{linked=!linked;sync()}
 $('neutral').onclick=()=>{saveHistory();restoreDigits=false;values={...initial};render();apply(true)}
 $('undo').onclick=undo
 render();apply()
 function inspectWolf(){side='L';tab=2;render();zoomPart(visibleGroup()[0])}
 function inspectArm(which){
  // Drive the ordinary pose channel so both pins, the slider and Undo agree.
  saveHistory();side=which;tab=1;linked=false
  update('elbow'+side,65);render();apply()
 }
 function inspectNeck(mode){
  tab=0
  if(mode==='neck'){saveHistory();values.neckPitch=-26}
  render();apply();focus([],null,null,mode)
 }
 return {pick,reset,undo,inspectWolf,inspectArm,inspectNeck,rebind(next){settle();readRig(next);render();apply()}}
}

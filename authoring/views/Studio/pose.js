import {warriorGroups,warriorPresets} from './warrior-rig.js'
import {poseRig,digits,sides} from './pose-rig.js'
const sessions=new Map()
const tabs=['Body','Arms','Hands','Legs']
const names={R:'Right',L:'Left'}
const styles=`
.zp{display:flex;flex-direction:column;width:100%;height:100%;min-height:0;padding:0 14px;gap:9px;font:12px Inter,sans-serif;overflow:hidden;color:#191b1f}
.zp *{box-sizing:border-box}
.zp nav{display:flex;gap:4px;align-items:center;flex-shrink:0}
.zp button{min-width:0;flex:1;padding:0 4px;height:31px;font-size:12px;font-weight:570;background:#f2f4f6;color:inherit}
.zp button:hover{background:#e0e5ea}
.zp button:disabled{opacity:.42;cursor:default}
.zp button[aria-pressed=true]{background:#262a30;color:#fff}
.zp .zptabs{border-bottom:1px solid #e0e3e6}
.zp .zptabs button{border-bottom:3px solid transparent;border-radius:0;background:none;font-weight:660;color:#717a85}
.zp .zptabs button[aria-pressed=true]{border-color:#f4b310;color:#11161b}
.zp .zpsections{overflow:auto;scrollbar-width:thin;flex:1;min-height:0;overscroll-behavior:contain;padding-right:3px}
.zp .zpitem{display:grid;grid-template-columns:1fr auto;align-items:center;font-size:12px;padding:6px 0;break-inside:avoid}
.zp output{font-size:12px;font-weight:600;font-variant-numeric:tabular-nums}
.zp .zpitem input{grid-column:1/-1;width:100%;margin:0;cursor:pointer;appearance:none;height:22px;touch-action:pan-y;background:linear-gradient(to right,#dce1e5 var(--lo),#efae19 var(--lo),#efae19 var(--hi),#dce1e5 var(--hi)) center / 100% 4px no-repeat}
.zp input::-webkit-slider-thumb{appearance:none;width:14px;height:14px;background:#252930;box-shadow:0 0 0 1px white;border-radius:50%}
.zp input::-moz-range-thumb{width:14px;height:14px;background:#252930;border-radius:50%}
.zp .zpfoot{padding:10px 0 12px;border-top:1px solid #e0e3e6}
.zp .zpmuted{color:#606d7b;font-size:11px;line-height:1.5;margin:7px 0}
.zp .zpinline{padding:2px 0}
.zp .zpinline button{height:29px;font-size:11px}
.zp .zpcompact button{font-size:11px}
.zp .zppreset{margin-top:3px}
.zp .zppreset button[aria-pressed=true]{background:#fff6dc;box-shadow:0 0 0 1px #e9b734 inset;color:#1b1e22}
@media(max-width:830px),(max-height:685px){
 .zp{gap:5px;padding:0 10px;overflow:auto;display:block;scrollbar-width:thin}
 .zp nav{margin:3px 0}
 .zp .zpsections{overflow:visible}
 .zp button{height:29px}
 .zp .zpfoot{padding:5px 0}
 .zp .zpitem{padding:3px 0}
}
@media(max-width:830px) and (min-height:491px){
 .zp .zpgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));column-gap:20px}
}`
function el(parent,tag,cls,text=''){
 const out=document.createElement(tag);if(cls)out.className=cls
 out.textContent=text;parent.append(out);return out
}
function button(parent,text,run,cls){
 const b=el(parent,'button',cls,text);b.type='button';b.onclick=run;return b
}
function pressed(b,on){b.setAttribute('aria-pressed',String(on))}
const stockPresets={
 Rest:{},
 Ready:{reachR:11,reachL:21,raiseR:15,raiseL:21,elbowR:30,elbowL:29,stepL:10,stepR:10,kneeL:20,kneeR:20,footR:10,footL:10,stanceR:8,stanceL:8,bankL:8,bankR:8,turn:12,twist:-12,lean:4},
 Guard:{reachR:9,reachL:14,raiseL:26,raiseR:24,elbowL:75,elbowR:69,swivelR:27,swivelL:24,twist:14,turn:-19,stanceR:9,stanceL:9,bankR:9,bankL:9,stepL:16,stepR:16,kneeL:31,kneeR:31,footR:15,footL:15,lean:8,nod:5},
 Signal:{reachL:118,raiseL:22,swivelL:8,elbowL:14,reachR:-9,elbowR:36,raiseR:18,twist:-11,turn:25,nod:12,stanceR:6,stanceL:6,bankR:6,bankL:6,IndexL:0,ThumbL:24}
}
const grips={Fist:[100,100,100,100,100],Open:[0,0,0,0,0],Point:[0,100,100,100,55],Peace:[0,0,100,100,70]}
export function createStudioPose({panel,model,unit,skin,refresh,focus=()=>{},startPose,onPreset=()=>{}}){
 const rig=poseRig(model,unit,skin)
 const elbowRest=side=>!rig.tiger?0:unit==='MegaTiger'?(side==='L'?51:19):(side==='L'?9:23)
 const warrior=unit==='Warrior',presets=warrior?warriorPresets:stockPresets
 const detailed=rig.detailed
 const groups=warrior?{...warriorGroups,Hands:warriorGroups.Hands.filter(r=>!detailed||r[0]!=='claw')}:{
  Body:[['turn','Head turn',-65,65],['nod','Look up',-23,25],['roll','Head tilt',-18,18],['twist','Torso turn',-36,36],['lean','Lean forward',-14,22],['tilt','Side bend',-14,14],...(rig.tiger?[['jaw','Tiger jaw',0,25]]:[])],
  Arms:[['reach','Shoulder forward',-50,155],['raise','Raise sideways',0,115],['swivel','Upper arm twist',-65,70],['elbow','Elbow bend',rig.tiger?-8:0,110]],
  Hands:[['bend','Wrist forward',-38,38],['rollHand','Wrist twist',-95,95],['tiltHand','Wrist tilt',-26,26]],
  Legs:[['step','Hip forward',-38,80],['stance','Leg outward',0,52],['turnLeg','Hip turn',-28,43],['knee','Knee bend',0,98],['foot','Lift toes',-28,28],['bank','Ankle tilt',-22,22],['toe','Turn foot',-23,23]]
 }
 const digital=detailed?[]:digits.map(name=>[name,name+' curl',0,100,'%']).concat([['spread','Finger spread',0,14],['oppose','Thumb angle',-22,22]])
 const neutral={}
 if(rig.tail)neutral.tail=true
 for(const [group,rows] of Object.entries(groups))for(const row of rows)for(const s of group==='Body'?['']:sides)neutral[row[0]+s]=0
 for(const [name] of digital)for(const s of sides)neutral[name+s]=digits.includes(name)?100:0
 if(detailed)for(const side of sides)Object.assign(neutral,detailed.values(side,'Fist'))
 function configure(key){
  const config={...neutral,...presets[key]}
  if(key==='Guard'&&rig.tail)Object.assign(config,{swivelR:1,raiseR:34,reachR:4,rollHandR:-30})
  if(unit==='MegaTiger'&&key!=='Rest'){
   config.elbowL-=40
   config.raiseL+=7
   if(key==='Guard')Object.assign(config,{swivelR:8,raiseR:29,reachR:4})
  }
  if(detailed&&key==='Strike')Object.assign(config,detailed.values('L','Open'))
  if(detailed&&key==='Signal')Object.assign(config,detailed.values('L','Point'))
  return config
 }
 const matches=key=>{
  const v=configure(key)
  return Object.keys(neutral).every(k=>state.v[k]===v[k])
 }
 let state=sessions.get(unit)
 if(warrior)Object.assign(neutral,{elbowR:13,elbowL:13})
 if(!state||startPose){state={v:configure(startPose||'Rest'),side:'R',tab:'Body',linked:false,history:[]};sessions.set(unit,state)}
 else{
  state.v={...neutral,...state.v}
  if(state.detailed!==!!detailed){
   if(state.preset)state.v=configure(state.preset)
   state.history=[]
  }
 }
 state.detailed=!!detailed
 const history=state.history
 let focused=false,fields=[],buttons=[]
 const root=el(panel,'div','zp')
 el(root,'style','',styles)
 function mark(){
  if(history.length&&Object.keys(neutral).every(k=>history.at(-1)[k]===state.v[k]))return
  history.push({...state.v});if(history.length>64)history.shift()
 }
 const targets=()=>rig.targets[state.tab+(state.tab==='Body'?'':state.side)]?.filter(Boolean)||[]
 function refocus(){focus(focused?targets():[])}
 function mutate(key,value){
  const group=state.tab,affected=group==='Body'?['']:state.linked?sides:[state.side]
  for(const side of affected){
   if(key==='grip'&&detailed){
    Object.assign(state.v,detailed.path[side][value])
   }else if(key==='grip')for(const d of digits)state.v[d+side]=value
   else if(key==='elbow'&&state.linked)state.v[key+side]=value+elbowRest(state.side)-elbowRest(side)
   else state.v[key+side]=value
  }
 }
 const value=key=>key==='grip'&&detailed?detailed.gripAmount(state.side,state.v):key==='grip'?Math.round(digits.reduce((sum,d)=>sum+state.v[d+state.side],0)/5):state.v[key+(state.tab==='Body'?'':state.side)]
 function apply(fit=false){
  rig.apply(state.v)
  state.preset=Object.keys(presets).find(matches)
  for(const [btn,test] of buttons)pressed(btn,test())
  undo.disabled=!history.length
  for(const [input,output,key,min,max,unit] of fields){
   const v=value(key),pct=x=>100*(x-min)/(max-min)+'%'
   input.value=v;output.textContent=v+unit;input.setAttribute('aria-valuetext',v+unit)
   input.style.setProperty('--lo',pct(Math.min(v,0)))
   input.style.setProperty('--hi',pct(Math.max(v,0)))
  }
  if(fit&&warrior){
   onPreset(state.preset)
  }
  refresh(fit&&!focused)
 }
 function slider(grid,[key,label,min,max,suffix='°']){
  const a=el(grid,'label','zpitem')
  el(a,'span','',label)
  const out=el(a,'output')
  const input=el(a,'input')
  if(key==='elbow'&&rig.tiger){
   const rest=elbowRest(state.side)
   min=-rest;max=122-rest
  }
  input.type='range';input.min=min;input.max=max;input.step=1
  input.id='adjust-'+key+(state.tab==='Body'?'':state.side)
  input.setAttribute('aria-label',(state.tab==='Body'?'':names[state.side]+' ')+label)
  input.title='Double-click to reset';out.htmlFor.value=input.id
  input.onpointerdown=mark
  input.onkeydown=e=>{if(!e.repeat&&/^(Arrow|Home|End|Page)/.test(e.code))mark()}
  input.oninput=()=>{mutate(key,+input.value);apply()}
  input.ondblclick=()=>{mark();mutate(key,key==='grip'?100:neutral[key+(state.tab==='Body'?'':state.side)]);apply()}
  fields.push([input,out,key,min,max,suffix])
 }
 const nav=cls=>el(root,'nav',cls)
 const modes=nav('zppreset zpcompact'),tabbar=nav('zptabs'),sidesBar=nav('zpinline')
 const content=el(root,'div','zpsections'),footer=nav('zpfoot')
 const undo=button(footer,'Undo',()=>{if(history.length){state.v=history.pop();apply(true)}})
 button(footer,'Reset',()=>{mark();state.v={...neutral};apply(true)})
 function toggle(node,label,run,test){buttons.push([button(node,label,run),test])}
 function render(){
  buttons=[];fields=[]
  for(const part of [modes,tabbar,sidesBar,content])part.replaceChildren()
  for(const key of Object.keys(presets)){
   toggle(modes,key,()=>{mark();state.v=configure(key);apply(true)},()=>key===state.preset)
  }
  for(const t of tabs)toggle(tabbar,t,()=>{state.tab=t;render();if(focused)refocus()},()=>state.tab===t)
  if(state.tab!=='Body'){
   for(const s of sides)toggle(sidesBar,names[s],()=>{state.side=s;render();if(focused)refocus()},()=>state.side===s)
   toggle(sidesBar,'Link',()=>{state.linked=!state.linked;apply()},()=>state.linked)
   sidesBar.lastChild.title='Apply new edits to both sides'
  }
  toggle(sidesBar,focused?'Full view':(state.tab==='Body'?'Focus on head':'Focus'),()=>{focused=!focused;render();refocus()},()=>focused)
  const hand=state.tab==='Hands'
  if(hand&&rig.tail&&state.side==='R'){
   const row=el(content,'nav','zpinline')
   toggle(row,'Carry gold tail',()=>{mark();state.v.tail=!state.v.tail;apply()},()=>state.v.tail)
  }
  if(hand&&detailed){
   const row=el(content,'nav','zpinline')
   for(const name of ['Fist','Open','Claw','Point','Peace']){
    toggle(row,name,()=>{
     mark()
     for(const side of state.linked?sides:[state.side])Object.assign(state.v,detailed.values(side,name))
     apply()
    },()=>Object.entries(detailed.values(state.side,name)).every(([k,v])=>state.v[k]===v))
   }
   slider(content,['grip','Grip',0,100,'%'])
   const d=el(content,'nav','zpinline')
   state.digit??='Index'
   for(const label of digits)toggle(d,label,()=>{state.digit=label;render()},()=>state.digit===label)
   const fields=el(content,'div','zpgrid')
   for(const c of detailed.specs[state.side].list)if(c.group===state.digit)slider(fields,[c.key,c.group+' '+c.label,c.min,c.max])
  }else if(hand&&rig.fingers){
   const row=el(content,'nav','zpinline')
   for(const [name,vals] of Object.entries(grips)){
    toggle(row,name,()=>{
     mark();digits.forEach((digit,i)=>mutate(digit,vals[i]));mutate('spread',name==='Peace'?11:0);mutate('oppose',0);apply()
    },()=>digits.every((d,i)=>value(d)===vals[i]))
   }
  }
  const grid=el(content,'div','zpgrid')
  if(hand&&rig.fingers&&!detailed){
   slider(grid,['grip','Grip',0,100,'%'])
   for(const row of digital)slider(grid,row)
  }
  for(const row of groups[state.tab])slider(grid,row)
  if(hand&&!rig.fingers&&!warrior)el(content,'p','zpmuted','The original toy has fixed fingers. Choose Weathered or Classic skin for finger controls.')
  el(content,'p','zpmuted','Double-click a slider to reset it.')
  content.scrollTop=0;apply()
 }
 render()
 return {dispose(){rig.dispose();root.remove()}}
}

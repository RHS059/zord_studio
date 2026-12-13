// One set of gains survives pause, film changes, seeking and finish swaps.
export function filmMixer(mix,chrome,currentFilm){
 const $=id=>document.getElementById(id)
 const button=$('mixButton'),panel=$('mixer'),levels=$('mixLevels'),closeButton=$('closeMixer')
 const inputs=new Map(),indicators=new Map()
 let playing=''
 function select(which){
  playing=which
  for(const [key,badge] of indicators){
   badge.textContent=key===which?'Active':'Off'
   badge.dataset.active=String(key===which)
  }
 }
 function row(key,title){
  const label=document.createElement('label'),name=document.createElement('span')
  const input=document.createElement('input'),value=document.createElement('output')
  input.type='range';input.min=0;input.max=100;input.step=1
  input.setAttribute('aria-label',title)
  name.textContent=title
  if(key==='rock'||key==='amen'){
   const badge=document.createElement('small')
   indicators.set(key,badge)
   name.append(badge)
  }
  function refresh(){
   input.value=Math.round(100*mix.level(key))
   value.value=input.value+'%'
   input.setAttribute('aria-valuetext',value.value)
   input.style.setProperty('--amount',value.value)
  }
  inputs.set(key,refresh)
  refresh()
  input.oninput=()=>{mix.setLevel(key,Number(input.value)/100);refresh()}
  label.append(name,input,value)
  levels.append(label)
 }
 function group(title){
  const heading=document.createElement('h3')
  heading.textContent=title
  levels.append(heading)
 }
 function open(film){
  inputs.clear()
  levels.replaceChildren()
  row('music','Music')
  row('rock','Rock drums')
  row('amen','Amen drums')
  select(playing)
  row('effects','All effects')
  group('Effect levels')
  row(mix.actor('shared'),'Shared')
  for(const zord of mix.actors(film))row(mix.actor(zord),zord)
  levels.scrollTop=0
  panel.hidden=false
  button.setAttribute('aria-expanded','true')
  chrome()
  closeButton.focus({preventScroll:true})
 }
 function close(focus=false){
  if(panel.hidden)return
  panel.hidden=true
  button.setAttribute('aria-expanded','false')
  if(focus)button.focus({preventScroll:true})
  chrome()
 }
 button.hidden=false
 button.onclick=()=>panel.hidden?open(currentFilm()):close(true)
 closeButton.onclick=()=>close(true)
 $('resetMixer').onclick=()=>{
  for(const [key,refresh] of inputs){mix.setLevel(key,1);refresh()}
 }
 return {close,select,get visible(){return !panel.hidden},contains:target=>target===button||panel.contains(target)}
}

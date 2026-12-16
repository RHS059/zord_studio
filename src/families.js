// Family switcher and independently loaded viewer frames. The native viewer owns Ninja, Falcon and Mastodon.
;(()=>{
 const body=document.body, $=id=>document.getElementById(id)
 const bar=$('familyBar'), layer=$('familyStudio'), status=$('familyStatus')
 if(window.publicWatch||location.hash.startsWith('#film'))return
 const buttons=[...bar.querySelectorAll('button[data-zord]')]
 const dinoBar=$('dinoBar'), dinos=[...dinoBar.querySelectorAll('button[data-dino]')]
 const dragonViews=new Map([
  ['dragon','Red Dragon'],
  ['warrior','Red Dragon Warrior'],
  ['lion','Lion Thunderzord'],
  ['unicorn','Unicorn Thunderzord'],
  ['griffin','Griffin Thunderzord'],
  ['firebird','Firebird Thunderzord'],
  ['thunder-helmet','Thunder Helmet'],
  ['dragon-flight','Red Dragon flight'],
  ['dragon-eyes','Dragon eyes'],
  ['warrior-face','Warrior face'],
  ['warrior-profile','Warrior profile'],
  ['warrior-hinge','Warrior neck lift'],
  ['warrior-neck','Warrior neck lift'],
  ['warrior-stance','Warrior stance'],
  ['warrior-strike','Warrior strike']
 ])
 const otherViews=new Map([
  ...['mastodon-arms','mastodon-cannons','ninja-arms','ninja-cannons'].map(id=>[id,['mastodon']]),
  ...Array.from({length:13},(_,i)=>['special-'+(i+1),['special','Special combination '+(i+1)]]),
  ...['trex-a','trex-b','trex-original'].map(id=>[id,['trex','Tyrannosaurus']]),
  ['mega-tiger',['tiger','Mega Tigerzord']],
  ['tiger-profile',['tiger','Tiger profile']],
  ['dragonzord-jaw',['dragonzord','Battle face']]
 ])
 const family=n=>dragonViews.has(n)?'thunder':otherViews.get(n)?.[0]||n
 function bundle(n){
  if(['trex','dragonzord','hands','hips','special'].includes(family(n)))return family(n)
  return family(n)==='thunder'||family(n)==='tiger'?'studio':null
 }
 const external=n=>!!bundle(n)
 let chosen='',busy=0,rexView='trex-a',dinoView=rexView
 const stages={
  trex:{title:'Tyrannosaurus Dinozord viewer'},
  studio:{title:'Thunder and White Tiger model viewer'},
  dragonzord:{title:'Dragonzord model viewer'},
  special:{title:'Special combinations viewer'},
  hips:{title:'Master bipedal hip workbench'},
  hands:{title:'Articulated hands workbench'}
 }
 // A tab change keeps the other model's unsaved pose in its own window.
 function switchStage(key){
  for(const [name,stage] of Object.entries(stages)){
   if(!stage.frame)continue
   const hide=name!==key
   if(hide&&!stage.frame.hidden){
    stage.frame.contentWindow?.postMessage({zord:name,visible:false},'*')
   }
   stage.frame.hidden=hide
  }
 }
 function highlight(n){
  chosen=n
  if(!external(n))document.querySelector('header h1').textContent=n==='falcon'?'Falconzord':family(n)==='mastodon'?'Mastodon':'Ninja Megazord'
  const key=family(n), dino=key==='trex'||key==='mastodon'
  if(key==='trex')rexView=n
  if(dino)dinoView=n
  dinoBar.hidden=!dino
  body.classList.toggle('inDino',dino)
  for(const b of dinos)b.setAttribute('aria-pressed',String(b.dataset.dino===key))
  for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.zord===(dino?'dino':key)))
 }
 function overlay(show){
  body.classList.toggle('usingStudio',show)
  layer.hidden=!show
  for(const el of document.querySelectorAll('body>header,body>main,body>footer,#falconDeck'))el.inert=show
 }
 async function readStudio(source){
  let bytes
  if(source.dataset.url){
   const parts=await Promise.all(source.dataset.url.trim().split(/\s+/).map(async url=>{
    const r=await fetch(url)
    if(!r.ok)throw Error('Could not load viewer ('+r.status+')')
    return r.arrayBuffer()
   }))
   bytes=new Uint8Array(await new Blob(parts).arrayBuffer())
   // A server may have already expanded a Content-Encoding gzip response.
   if(bytes[0]!==31||bytes[1]!==139){
    const text=new TextDecoder().decode(bytes).trim()
    if(text.startsWith('<'))return text
    bytes=from64(text)
   }
  }else bytes=from64(source.textContent)
  const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))
  return new Response(stream).text()
 }
 function from64(s){
  const raw=atob(s.trim()),data=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i)
  return data
 }
 function send(){
  stages[bundle(chosen)]?.frame?.contentWindow?.postMessage({zord:chosen,visible:true},'*')
 }
 window.addEventListener('message',e=>{
  const key=bundle(chosen),stage=stages[key]
  if(!stage?.frame||e.source!==stage.frame.contentWindow||bundle(e.data?.activeZord)!==key)return
  if(e.data.activeZord!==family(chosen)){send();return}
  const route=e.data.route
  if(!stage.ready&&route&&route!==chosen){send();return}
  if(route&&family(route)===family(chosen)&&route!==chosen){
   highlight(route)
   try{history.replaceState(history.state,'','#'+route)}catch{}
  }
  stage.ready=true
  status.hidden=true
 })
 async function mount(){
  const key=bundle(chosen),stage=stages[key]
  status.textContent='Loading '+(dragonViews.get(chosen)||otherViews.get(chosen)?.[1]||{trex:'Tyrannosaurus',tiger:'White Tigerzord',thunder:'Thunder Megazord',dragonzord:'Dragonzord',hands:'Hands',hips:'Master bipedal hip',special:'Special combinations'}[chosen])+'…'
  status.hidden=!!stage.ready
  if(stage.frame){send();return}
  if(stage.opening)return
  stage.opening=true
  try{
   const source=$(key+'Bundle')
   const html=await readStudio(source)
   // Ignore stale fetches, especially when switching during a slow cold load.
   if(bundle(chosen)!==key)return
   const f=document.createElement('iframe')
   f.title=stage.title
   f.name=chosen
   f.allowFullscreen=true
   f.srcdoc=html
   stage.frame=f
   layer.prepend(f)
   source.textContent=''
  }catch(e){
   if(bundle(chosen)===key)status.textContent='Unable to load the model viewer. Choose a family above to retry.'
   console.error(e)
  }finally{stage.opening=false}
 }
 const nativeInspections=['bear','ape','ape-arm','blue-wolf','wolf-arm']
 function activate(name,fromHash=false){
  if(external(name)&&body.classList.contains('cinematic'))window.openNinja()
  const turn=++busy
  if(!fromHash&&location.hash!=='#'+name){
   try{history.replaceState(history.state,'','#'+name)}catch{}
  }
  highlight(name)
  switchStage(bundle(name))
  if(external(name)){
   if($('studioPlay').getAttribute('aria-label')==='Pause animation')$('studioPlay').click()
   if($('orbit').getAttribute('aria-pressed')==='true')$('orbit').click()
   overlay(true);mount()
  }else{
   overlay(false)
   // Let the main viewer finish its initial pose before honoring an early click.
   function enter(){
    if(turn!==busy)return
    if(!window.filmMeta){requestAnimationFrame(enter);return}
    if(family(name)==='mastodon')window.openMastodon(name)
    else if(name==='falcon')window.openFalcon()
    else window.openNinja()
   }
   // The native viewer reads these links both at boot and on hash changes.
   // A delayed openNinja() after a cold Studio start would reset its focus.
   if(fromHash&&nativeInspections.includes(location.hash.slice(1)))return
   if(family(name)==='mastodon'||!fromHash||!window.filmMeta)enter()
  }
 }
 for(const b of buttons)b.addEventListener('click',()=>activate(b.dataset.zord==='dino'?dinoView:b.dataset.zord))
 for(const b of dinos)b.addEventListener('click',()=>activate(b.dataset.dino==='trex'?rexView:b.dataset.dino))
 function openScreening(chapter,autoplay){
  const original=chosen
  activate('ninja')
  const play=$('go')
  const match=chapter||(original==='falcon'?'falcon':'ninja')
  const token=busy
  function begin(){
   if(token!==busy)return
   if(!window.filmMeta||$('poseMode').disabled){requestAnimationFrame(begin);return}
   play.dataset.screening=match
   play.dataset.autoplay=String(autoplay)
   play.dataset.origin=original
   play.click()
  }
  begin()
 }
 $('startFilm').onclick=()=>{
  const current=family(chosen)
  if(current==='mastodon')return openScreening(chosen.endsWith('cannons')?'mastodon-cannons':'mastodon',true)
  const name=chosen==='mega-tiger'?chosen:['tiger','thunder','falcon'].includes(current)?current:'ninja'
  openScreening(name,true)
 }
 window.addEventListener('returnToStudio',e=>activate(external(e.detail)||e.detail==='falcon'||family(e.detail)==='mastodon'?e.detail:'ninja'))
 window.addEventListener('mastodonView',()=>{
  if(external(chosen))return
  highlight(window.mastodonView)
  try{history.replaceState(history.state,'','#'+chosen)}catch{}
 })
 // Sync with existing component and hand-view shortcuts.
 new MutationObserver(()=>{
  if(body.classList.contains('cinematic')||external(chosen)||!window.filmMeta)return
  const next=window.mastodonView||(body.classList.contains('atFalcon')?'falcon':'ninja')
  if(next!==chosen){
   highlight(next)
   try{history.replaceState(history.state,'','#'+next)}catch{}
  }
 }).observe(body,{attributes:true,attributeFilter:['class']})
 window.addEventListener('hashchange',()=>{
  const n=location.hash.slice(1)
  if(n==='dino')return activate(dinoView)
  if(/^watch(?:-|$)/.test(n)){
   const id=/^watch-(mastodon-cannons|mastodon|mega-tiger|thunder|tiger|falcon)/.exec(n)?.[1]
   openScreening(id||'ninja',false)
  }else if(nativeInspections.includes(n)||n==='assembly')activate('ninja',true)
  else if(external(n)||family(n)==='mastodon'||n==='ninja'||n==='falcon')activate(n,true)
 })
 window.addEventListener('keydown',e=>{
  if(external(chosen)||bar.contains(e.target))e.stopPropagation()
 },true)
 const hash=location.hash.slice(1)
 if(hash==='dino')activate(dinoView)
 else if(external(hash))activate(hash,true)
 else highlight(family(hash)==='mastodon'?hash:hash==='falcon'?'falcon':'ninja')
})()

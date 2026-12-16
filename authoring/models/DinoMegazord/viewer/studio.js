import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/examples/jsm/environments/RoomEnvironment.js'

const $=id=>document.getElementById(id)
const host=document.querySelector('main')
const source=$('model').textContent.trim()
const modes=[
  ['all','Assembly'],['triceratops','Triceratops','#537eff'],['saber','Sabertooth','#ffc127'],
  ['ptera','Pterodactyl','#ef7b99'],['trex','T. rex','#f14336'],['mastodon','Mastodon','#8c96a4']
]
const stages=[[1,'Dinozords'],[95,'Fold'],[168,'Dock'],[248,'Attack Tank'],[420,'Stand'],[500,'Helmet'],[562,'Chest plate'],[624,'Megazord']]
const V=(...v)=>new T.Vector3(...v)
async function open(){
  const bytes=Uint8Array.from(atob(source), c=>c.charCodeAt(0))
  const bin=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const {scene:model,animations}=await new GLTFLoader().parseAsync(bin,'')
  const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5))
  renderer.outputColorSpace=T.SRGBColorSpace
  renderer.toneMapping=T.ACESFilmicToneMapping
  renderer.toneMappingExposure=.94
  renderer.shadowMap.enabled=true
  renderer.shadowMap.type=T.PCFSoftShadowMap
  host.appendChild(renderer.domElement)
  const scene=new T.Scene()
  const pmrem=new T.PMREMGenerator(renderer), room=new RoomEnvironment()
  scene.environment=pmrem.fromScene(room,.035).texture
  scene.environmentIntensity=.8
  room.dispose()
  pmrem.dispose()
  const camera=new T.PerspectiveCamera(31,1,.025,160)
  const controls=new OrbitControls(camera,renderer.domElement)
  controls.enableDamping=false
  controls.zoomSpeed=.88
  controls.minDistance=.3
  controls.maxDistance=85
  controls.maxPolarAngle=Math.PI-.03
  scene.add(model)
  const units={}, pods=[]
  model.traverse(o=>{
    if(/^Pte_Pod[.]?[LR]$/.test(o.userData.name||o.name))pods.push(o)
    if(o.userData.unit)units[o.userData.unit]=o
    if(o.isMesh){
      o.castShadow=true
      o.receiveShadow=true
      o.geometry.computeBoundingBox()
      o.material.shadowSide=T.BackSide
    }
  })
  const mixer=new T.AnimationMixer(model)
  const action=mixer.clipAction(animations[0])
  action.setLoop(T.LoopOnce,1)
  action.clampWhenFinished=true
  action.play()
  action.paused=true
  const fps=model.userData.fps||24, end=model.userData.last||624
  const markers=Object.entries(model.userData.markers||{}).sort((a,b)=>a[1]-b[1])
  const light=(color,brightness,x,y,z)=>{
    const l=new T.DirectionalLight(color,brightness)
    l.position.set(x,y,z)
    scene.add(l)
    return l
  }
  const key=light(0xffeed6,2.22,5,13,7)
  key.castShadow=true
  key.shadow.mapSize.set(1536,1536)
  Object.assign(key.shadow.camera,{near:.5,far:48,left:-10,right:10,top:10,bottom:-10})
  key.shadow.normalBias=.012
  key.shadow.bias=-.00016
  key.shadow.radius=2
  scene.add(key.target)
  light(0xb9ceff,1.15,-7,4,3)
  light(0xe7efff,2.3,-2,7,-10)
  const floor=new T.Mesh(new T.PlaneGeometry(90,90),new T.ShadowMaterial({opacity:.28,transparent:true,depthWrite:false}))
  floor.rotation.x=-Math.PI/2
  floor.receiveShadow=true
  scene.add(floor)
  let active='all',frame=end,playing=false,dirty=true,follow=true,front=false,last=0,focus,drawnFrame=0
  const box=new T.Box3(),temp=new T.Box3(),allCorners=[]
  function bounds(){
    box.makeEmpty()
    allCorners.length=0
    for(const [k,obj] of Object.entries(units)){
      if(!obj.visible||((k==='sword')&&frame<587))continue
      if(active==='mastodon'&&k==='shield'&&frame>25)continue
      obj.traverseVisible(m=>{
        if(!m.isMesh)return
        temp.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld)
        box.union(temp)
        allCorners.push(temp.min.clone(),temp.max.clone(),V(temp.min.x,temp.max.y,temp.min.z),
          V(temp.max.x,temp.min.y,temp.max.z),V(temp.min.x,temp.min.y,temp.max.z),V(temp.max.x,temp.max.y,temp.min.z),
          V(temp.min.x,temp.max.y,temp.max.z),V(temp.max.x,temp.min.y,temp.min.z))
      })
    }
    return box.getCenter(V())
  }
  function fit(instant=true){
    const target=bounds()
    const ramp=(a,b)=>T.MathUtils.smoothstep(frame,a,b)
    let angle=front?0:(active==='all'?(32-67*ramp(16,213)+18*ramp(268,427)):
      {triceratops:49,saber:-44,ptera:48,trex:-39,mastodon:-29}[active])
    let elevation=front?0:(active==='all'?23-14*ramp(261,430):
      active==="ptera"&&frame<100?25:active==='triceratops'?17:15)
    const aim=V().setFromSphericalCoords(1,Math.PI/2-T.MathUtils.degToRad(elevation),T.MathUtils.degToRad(angle))
    const side=V().crossVectors(camera.up,aim).normalize(), vertical=V().crossVectors(aim,side)
    const dv=1/Math.tan(Math.PI*camera.fov/360)
    let xp=-Infinity,xm=-Infinity,yp=-Infinity,ym=-Infinity
    const mobile=camera.aspect<.86
    const padding=mobile?1.24:active==="all"?1.115:1.185
    for(const p of allCorners){
      p.sub(target)
      const x=p.dot(side)*padding*dv/camera.aspect,y=p.dot(vertical)*padding*dv,z=p.dot(aim)
      xp=Math.max(xp,z+x);xm=Math.max(xm,z-x)
      yp=Math.max(yp,z+y);ym=Math.max(ym,z-y)
    }
    const dist=.5*Math.max(xp+xm,yp+ym)
    target.addScaledVector(side,(xp-xm)*camera.aspect/(2*padding*dv))
    target.addScaledVector(vertical,(yp-ym)/(2*padding*dv))
    if(instant){
      controls.target.copy(target)
      camera.position.copy(target).addScaledVector(aim,dist)
    }else{
      controls.target.lerp(target,.16)
      camera.position.lerp(target.clone().addScaledVector(aim,dist),.16)
    }
    controls.update()
    focus=target
    key.target.position.copy(target)
    key.position.copy(target).add(V(6,13,9))
    floor.visible=active==='all' || active!=='ptera'&&frame<20
    floor.position.y=-.008
    dirty=true
  }
  function seek(f,instant=true){
    frame=Math.max(1,Math.min(end,f))
    const pos=Math.round(frame)
    action.time=(frame-1)/fps
    mixer.update(0)
    model.updateMatrixWorld(true)
    for(const [k,o] of Object.entries(units)){
      o.visible=active==='all'||k===active||(k==='shield'&&active==='mastodon'&&frame<26)
    }
    // Components remain present in the scene, including the parked sword.
    for(const p of pods)p.visible=active!=='ptera'||frame<128
    if(follow)fit(instant)
    else if(active!=='all'){
      const center=bounds()
      const delta=center.clone().sub(focus)
      camera.position.add(delta)
      controls.target.add(delta)
      focus=center
      controls.update()
    }
    if(drawnFrame!==pos){
      $('seek').value=pos
      $('seek').style.setProperty('--fill',(100*(pos-1)/(end-1))+'%')
      $('frame').textContent=String(pos).padStart(3,'0')
      $('part').textContent=(active==='all'?'Five Zords':modes.find(m=>m[0]===active)[1])+'  /  '+String(fps)+' fps'
      $('action').textContent=markers.filter(m=>m[1]<=pos).at(-1)?.[0]||'Dinozords'
      const step=pos>=616?7:stages.filter(([f])=>pos>=f).length-1
      Array.from($('steps').children).forEach((b,i)=>b.setAttribute('aria-pressed',i===step?'true':'false'))
      drawnFrame=pos
    }
    dirty=true
  }
  function play(yes){
    if(yes&&frame>=end){follow=true;seek(1)}
    playing=yes
    last=performance.now()
    $('play').setAttribute('aria-label',yes?'Pause':'Play')
    $('play').querySelector('path').setAttribute('d',yes?'M5 4h5v16H5zM14 4h5v16h-5z':'M6 3l14 9-14 9z')
  }
  function goto(f,refit=false){
    play(false)
    if(refit){follow=true;front=false}
    seek(f)
  }
  controls.addEventListener('start',()=>{follow=false})
  controls.addEventListener('change',()=>{dirty=true})
  function activate(name){
    active=name
    drawnFrame=0
    for(const b of $('units').children)b.setAttribute('aria-pressed',b.dataset.name===name?'true':'false')
    goto(name==='all'?end:1,true)
  }
  for(const [name,label,color] of modes){
    const b=document.createElement('button')
    b.dataset.name=name
    if(color){const swatch=document.createElement('i');swatch.style.setProperty('--swatch',color);b.append(swatch)}
    b.append(label)
    b.onclick=()=>activate(name)
    $('units').append(b)
  }
  for(const [f,label] of stages){
    const b=document.createElement('button')
    b.textContent=label
    b.onclick=()=>goto(f,true)
    $('steps').append(b)
  }
  $('end').textContent=end
  $('seek').max=end
  $('play').onclick=()=>play(!playing)
  $('prev').onclick=()=>goto(Math.round(frame)-1)
  $('next').onclick=()=>goto(Math.round(frame)+1)
  $('seek').oninput=()=>goto(+$('seek').value)
  $('reset').onclick=()=>{follow=true;front=false;fit()}
  $('front').onclick=()=>{follow=true;front=true;fit()}
  $('full').onclick=()=>document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen().catch(()=>{})
  if(!document.fullscreenEnabled)$('full').hidden=true
  window.addEventListener('keydown',e=>{
    if(e.target.nodeName==='SELECT')return
    if(['Space','ArrowLeft','ArrowRight','Home','End','KeyR'].includes(e.code))e.preventDefault()
    if(e.code==='Space')play(!playing)
    if(e.code==='KeyR')$('reset').click()
    if(e.code==='ArrowLeft')goto(Math.round(frame)-(e.shiftKey?24:1))
    if(e.code==='ArrowRight')goto(Math.round(frame)+(e.shiftKey?24:1))
    if(e.code==='Home')goto(1,true)
    if(e.code==='End')goto(end,true)
  })
  function resize(){
    renderer.setSize(host.clientWidth,host.clientHeight,false)
    camera.aspect=host.clientWidth/host.clientHeight
    camera.updateProjectionMatrix()
    if(focus)fit()
  }
  resize()
  new ResizeObserver(resize).observe(host)
  activate('all')
  function tick(t){
    if(playing){
      seek(frame+Math.max(0,Math.min(350,t-last))*fps*(+$('speed').value)/1000,false)
      if(frame>=end){play(false);if(follow)fit()}
    }
    last=t
    if(dirty){
      renderer.render(scene,camera)
      dirty=false
    }
    requestAnimationFrame(tick)
  }
  tick(performance.now())
  $('state').hidden=true
}
open().catch(e=>{console.error(e);$('state').textContent='Could not open the 3D model. Use a current browser with WebGL 2 enabled.'})

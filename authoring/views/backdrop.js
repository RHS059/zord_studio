import * as T from 'three'
import {city} from '../../src/city.js'
import {sky} from '../../src/sky.js'

// The original model scene owns its bounds, contact shadows, lighting and
// picking. The avenue is drawn first through exactly the same projection.
export function backdrop(renderer,camera,scene,controls,floor,redraw){
 const world=new T.Scene(),cut=new T.Plane(),normal=new T.Vector3()
 world.environment=scene.environment
 world.environmentIntensity=.55
 const sun=new T.DirectionalLight(0xfff6e6,2.1)
 sun.position.set(-7,16,9)
 world.add(sun,new T.HemisphereLight(0xcfe4ff,0x655846,.95))
 const clouds=sky(world,renderer,camera),street=city(world,renderer,camera)
 const town=world.getObjectByName('Downtown avenue')
 const surface=town.getObjectByName('Avenue roadbed')?.position.y??-.02
 town.traverse(o=>{
  if(o.isMesh&&o.geometry.type!=='PlaneGeometry')o.material.clippingPlanes=[cut]
 })
 const style=document.createElement('style')
 style.textContent=`
  #tools #backdrop,#embedTools #backdrop,#skin #backdrop{display:flex;align-items:center;justify-content:center;gap:5px;min-width:62px;width:auto;padding:0 8px;white-space:nowrap;font-size:12px;color:#223243}
  #backdrop svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round}
  #tools #backdrop[aria-pressed=true],#skin #backdrop[aria-pressed=true]{background:#283947;color:#fff}
  body.avenue main .title,body.avenue main .title h1,body.avenue main .title #count{color:#fff;text-shadow:0 1px 5px #0009}
  body.avenue main .title{background:none;box-shadow:none}
  body.avenue main .title #count{color:#e2edf7}
  body.avenue #scene:after{content:'';position:absolute;inset:0 0 auto;height:min(124px,30%);pointer-events:none;background:linear-gradient(#07131dd1,#07131d61 50%,transparent)}
  #camera #tools{flex:none}
  @media(max-width:950px){
   #tools #backdrop,#embedTools #backdrop,#skin #backdrop{min-width:0;width:30px;padding:0;font-size:0;gap:0}
   #backdrop svg{width:17px;height:17px}
  }
  @media(max-width:385px){.embedded #skin button[data-skin]{font-size:10.5px;padding-inline:4px}.embedded #embedTools #backdrop{width:22px}}
 `
 document.head.append(style)
 const button=document.createElement('button')
 button.id='backdrop'
 button.onkeydown=e=>{if(e.code==='Space'||e.key==='Enter')e.stopPropagation()}
 button.type='button'
 const target=document.getElementById('tools')||document.getElementById(document.documentElement.classList.contains('embedded')?'embedTools':'skin')
 target.prepend(button)
 let enabled=true
 function update(){
  document.body.classList.toggle('avenue',enabled)
  button.title=enabled?'Switch to studio background':'Switch to city background'
  button.setAttribute('aria-label','City background')
  button.setAttribute('aria-pressed',String(enabled))
  button.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true">'+(enabled?
   '<path d="M1 18h18M3 18V8h5V3h6v7h3v8M8 8v10m3-12v1m0 3v1m0 3v1M5.5 11v1m0 2v1"/>' :
   '<path d="M2 6l8-4 8 4v8l-8 4-8-4zM2 6l8 4 8-4m-8 4v8"/>')+'</svg>'+(enabled?'City':'Studio')
 }
 update()
 button.onclick=()=>{enabled=!enabled;update();redraw()}
 return ()=>{
  if(!enabled){renderer.render(scene,camera);return}
  const range=camera.position.distanceTo(controls.target)
  normal.subVectors(controls.target,camera.position)
  normal.y=0
  if(normal.lengthSq()<1e-6)normal.set(0,0,-1)
  cut.setFromNormalAndCoplanarPoint(normal.normalize(),controls.target)
  cut.constant+=Math.min(7,.35*range)
  world.fog.density=Math.min(.011,.43/Math.max(1,range))
  town.position.y=floor.position.y-surface
  // Keep the installation stationary as the model is scrubbed or posed.
  clouds(0,126);street(0,126)
  const shadows=renderer.shadowMap,enabledBefore=shadows.enabled,pending=shadows.needsUpdate
  const clear=renderer.autoClear,clip=renderer.localClippingEnabled
  try{
   renderer.autoClear=true
   renderer.localClippingEnabled=true
   shadows.enabled=false
   renderer.render(world,camera)
  }finally{
   renderer.autoClear=clear
   renderer.localClippingEnabled=clip
   shadows.enabled=enabledBefore
   shadows.needsUpdate=pending
  }
  try{
   renderer.autoClear=false
   renderer.clearDepth()
   renderer.render(scene,camera)
  }finally{renderer.autoClear=clear}
 }
}

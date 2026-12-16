import {finishArmor} from './mecha-materials.js'
import {overcastHDR,plantStance,restoreStance,streetCamera,streetContact} from './mecha-scene.js'
import {installBearCollars,updateBearCollars} from './bear-collars.js'
import {filmLibrary,filmRoute,frameCamera} from './reels.js'
import {bearGeneration} from './bear-generation.js'
import {installBearFace} from './bear-face.js'
import {createMastodon} from './mastodon.js'
import {mastodonStage} from './mastodon-film.js'
import {mastodonOrbit} from './mastodon-camera.js'
import {stages as mastodonStops} from './mastodon-timing.mjs'
import {falconFinale} from './finale.js'
import {soundtrack} from './soundtrack.mjs'
import {filmMixer} from './film-mixer.js'
import cues from './cues.json'
import samples from './effects.json'
import {loadScene,watchRelease} from './hosted.js'
import {handInspector} from './handview.js'
import {bridge} from './bridge.js'
import {gantry} from './gantry.js'
import {falcon,bindFalcon,falconEditor} from './falcon.js'
import {choreography} from './choreography.js'
import {city} from './city.js'
import {installWallSet} from './wall-set.js'
import {dust} from './dust.js'
import {ninjaFinish} from './ninja-finish.js'
import {sky} from './sky.js'
import {filmCamera} from './camera.js'
import {compileTimeline} from './timeline.mjs'
import cutList from './timeline.json'
import {isNinja} from './ninja-steps.js'
import {runway,roadDistance,strideDistance,ninjaRoad,capture,cameraTrack,chapters} from './sequence.js'
import {poseEditor} from './pose.js'
import {apeEditor} from './ape-pose.js'
import {contact} from './contact.js'
import * as T from 'three'
import {OrbitControls} from 'three/addons/controls/OrbitControls.js'
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js'

const original=compileTimeline(cutList),streetAt=ninjaRoad(cutList)
const library=filmLibrary(original)
const $=x=>document.getElementById(x), nav=document.querySelector('nav')
const list=[
 ['Assembly','','#252832','M2 4h6l4 4 4-4h6v5l-4 2-1 5h-3v5h-4v-5H7l-1-5-4-2zm6 0 4-2 4 2M7 16v5h2m8-5v5h-2M9 11l3 2 3-2'],
 ['Frog','Legs','#252932','M3 13C1 6 7 2 10 8h4c3-6 9-2 7 5l-3 5-6 2-6-2zM3 13l9 2 9-2M7 9v1m10-1v1'],
 ['Bear','Torso','#c07d0a','M4 10C-1 7 6 1 9 6h6c3-5 10 1 5 4l1 5-4 5H7l-4-5zM8 12l-1-1m9 1 1-1m-8 6v-2l3-2 3 2v2m-4-1h2'],
 ['Ape','Right arm','#cd1828','M3 11l1-5 3-2h10l3 2 1 5-3 4-1 4-5 2-5-2-1-4zM6 9l6 2 6-2m-8 5h4m-5 3h6M9 12l-3 3m9-3 3 3'],
 ['Wolf','Left arm','#164dc1','M3 3l6 5h6l6-5-1 7 1 4-5 2-4 5-4-5-5-2 1-4zm4 9 3 1m7-1-3 1m-3 4h2'],
 ['Crane','Head','#69727f','M2 7l7 2 3 5 3-5 7-2-3 8-7 5-7-5zm7 2 2-6h5l-3 3 2 3M12 14v6'],
 ['Falcon','Wings','#b98a11','M1 5l6 1 4 5V6l2-1 2 1-2 2v3l4-5 6-1-1 4-5 4-3 1-.5 3 1 3-2.5-1-2.5 1 1-3-.5-3-3-1-5-4zM4 8l3 2m13-2-3 2']
]
const mastodonViews=['mastodon','mastodon-arms','mastodon-cannons','ninja-arms','ninja-cannons']
const apeIndex=list.findIndex(([name])=>name==='Ape')
const bearIndex=list.findIndex(([name])=>name==='Bear')
const wolfIndex=list.findIndex(([name])=>name==='Wolf')
const falconIndex=list.length-1
const buttons=list.map(([name,desc,tint,d],i)=>{
 const btn=document.createElement('button')
 btn.style.setProperty('--accent',tint)
 btn.title=(desc?name+' · '+desc:name)+' ('+i+')'
 btn.setAttribute('aria-label',name)
 btn.innerHTML='<svg class="symbol" viewBox="0 0 24 24"><path d="'+d+'"/></svg><div>'+name+(desc?'<small>'+desc+'</small>':'')+'</div>'
 if(i===1||i===falconIndex) nav.append(document.createElement('hr'))
 nav.append(btn);return btn
})
const V=T.Vector3, B=T.Box3
const stage=$('stage'), canvas=document.createElement('canvas')
const binding={reset:'r',front:'f',wire:'w'}
const filming=location.hash.startsWith('#film')
if(filming)document.body.classList.add('film')
function createStage(){
 const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'})
 renderer.setPixelRatio(Math.min(window.devicePixelRatio,2))
 renderer.toneMapping=T.ACESFilmicToneMapping
 renderer.toneMappingExposure=1.04
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFSoftShadowMap
 renderer.shadowMap.autoUpdate=false
 stage.append(canvas)
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(22,1,.02,350)
 camera.position.set(6,9,24)
 const controls=new OrbitControls(camera,canvas)
 controls.enableDamping=true;controls.dampingFactor=.15
 controls.rotateSpeed=.72;controls.zoomSpeed=1.05
 controls.autoRotateSpeed=1.4;controls.minDistance=.35;controls.maxDistance=155
 controls.maxPolarAngle=Math.PI*.98
 const generator=new T.PMREMGenerator(renderer), room=new RoomEnvironment()
 scene.environment=generator.fromScene(room,.025).texture
 scene.environmentIntensity=.72;scene.environmentRotation.y=.37
 generator.dispose();room.dispose()
 const key=new T.DirectionalLight(0xfff7ee,1.95)
 key.position.set(-7,23,8);key.castShadow=true
 key.shadow.mapSize.setScalar(filming?768:1536)
 Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:46})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.normalBias=.015;key.shadow.bias=-.00045
 const kicker=new T.DirectionalLight(0xdbeaff,2.2)
 kicker.position.set(5,7,-7)
 const fill=new T.DirectionalLight(0xe7f1ff,.45)
 fill.position.set(4,3,8)
 scene.add(key,kicker,fill)
 const shadow=new T.Mesh(new T.PlaneGeometry(80,80),new T.ShadowMaterial({opacity:.095,color:0x1f2b36,depthWrite:false}))
 shadow.rotation.x=-Math.PI/2;shadow.position.y=-.01
 shadow.receiveShadow=true;scene.add(shadow)
 return {scene,renderer,camera,controls,shadow}
}

// Estimate each rigid part's footprint from its lowest vertices. A single
// instanced layer grounds feet on asphalt without another full depth pass.
function pavement(set){
 const geometry=new T.PlaneGeometry(2,2), count=96
 const opacity=new T.InstancedBufferAttribute(new Float32Array(count),1)
 opacity.setUsage(T.DynamicDrawUsage)
 geometry.setAttribute('power',opacity)
 const patches=new T.InstancedMesh(geometry,new T.ShaderMaterial({
  transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`attribute float power;varying float strength;varying vec2 v;
   void main(){strength=power;v=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
  fragmentShader:`varying float strength;varying vec2 v;
   void main(){float d=dot(v,v);gl_FragColor=vec4(.018,.027,.049,strength*(1.-smoothstep(.0,1.,d)));}`
 }),count)
 patches.name='Pavement contact';patches.frustumCulled=false;patches.renderOrder=-1
 patches.instanceMatrix.setUsage(T.DynamicDrawUsage)
 set.add(patches)
 const cache=new WeakMap(), p=new V(), bounds=new B(), stamp=new T.Object3D()
 stamp.rotation.x=-Math.PI/2
 return root=>{
  if(cache.get(root)?.count!==root.children.length||cache.get(root)?.gen2!==root.userData.bearGen2){
   const parts=new Map()
   root.traverse(o=>{
    if(!o.isMesh||o.isInstancedMesh||o.material.transparent||!o.geometry.attributes.position)return
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    const k=o.parent.isGroup?o.parent:o
    if(!parts.has(k))parts.set(k,[])
    parts.get(k).push(o)
   })
   cache.set(root,{count:root.children.length,gen2:root.userData.bearGen2,parts:Array.from(parts.values())})
  }
  let n=0
  for(const part of cache.get(root).parts){
   let node=part[0]
   while(node&&node.visible&&node!==root)node=node.parent
   if(node!==root)continue
   const zone=new B()
   for(const o of part){
    bounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)
    if(bounds.min.y>.68)continue
    const pts=o.geometry.attributes.position
    for(let i=0;i<pts.count;i++){
     p.fromBufferAttribute(pts,i).applyMatrix4(o.matrixWorld)
     if(p.y<.68)zone.expandByPoint(p)
    }
   }
   if(zone.isEmpty())continue
   const h=Math.max(0,zone.min.y)
   zone.getCenter(stamp.position);stamp.position.y=-.013
   zone.getSize(p)
   stamp.scale.set(.26+h+p.x*.94,.26+h+p.z*.92,1)
   stamp.updateMatrix()
   opacity.setX(n,.56*Math.pow(1-h/.68,2))
   patches.setMatrixAt(n++,stamp.matrix)
   if(n===count)break
  }
  patches.count=n;opacity.needsUpdate=patches.instanceMatrix.needsUpdate=true
 }
}

function createFilm(renderer,camera,studio,model){
 const set=new T.Scene()
 set.background=new T.Color(0x788a9b)
 set.environment=studio.environment
 set.environmentIntensity=.34
 set.environmentRotation.y=-.7
 const key=new T.DirectionalLight(0xd7eaff,2.15)
 key.position.set(-14,24,-12)
 key.castShadow=true
 key.shadow.mapSize.setScalar(filming?1024:1536)
 Object.assign(key.shadow.camera,{left:-13,right:13,top:13,bottom:-13,near:.1,far:57})
 key.shadow.camera.updateProjectionMatrix()
 key.shadow.bias=-.00025;key.shadow.normalBias=.012
 const fill=new T.HemisphereLight(0xc9dff8,0x494540,.78)
 const edge=new T.DirectionalLight(0xffdfb9,1.3)
 edge.position.set(10,6,-8)
 const soft=new T.DirectionalLight(0xc6d8ef,.77)
 soft.position.set(-7,12,14)
 set.add(key,fill,edge,soft)
 const skyline=sky(set,renderer,camera)
 const street=city(set,renderer,camera)
 const soles=pavement(set)
 const atmosphere=streetContact(set)
 const asphalt=set.getObjectByName('Avenue roadbed').material
 // Thunder armor on both combinations needs a sky reflection and a forward
 // key. Restore the other productions' rigs on every switch and seek.
 function daylightRig(mode){
  const thunder=mode==='thunder'||mode==='mega-tiger',streetLight=mode==='inspect'||thunder
  const overcast=streetLight||mode==='ninja'
  renderer.toneMapping=overcast?T.ACESFilmicToneMapping:T.NeutralToneMapping
  renderer.toneMappingExposure=mode==='inspect'?1.04:thunder?.98:overcast?1:.94
  set.environment=overcast?overcastHDR():studio.environment
  asphalt.color.setScalar(streetLight?.51:1)
  asphalt.envMapIntensity=streetLight?.12:.25
  if(streetLight){
   if(thunder)key.position.set(-11,16,9)
   else key.position.set(-8,20,13)
   key.color.set(0xfff6ea)
   edge.position.set(8,13,-9);edge.color.set(0xbcd9fa)
   soft.position.set(-9,4,-8)
   fill.color.set(0xe2eeff);fill.groundColor.set(0x534c45)
   key.shadow.radius=3.2
  }else{
   key.position.set(-14,24,-12);key.color.set(0xd7eaff)
   edge.position.set(10,6,-8);edge.color.set(0xffdfb9)
   soft.position.set(-7,12,14)
   fill.color.set(0xc9dff8);fill.groundColor.set(0x494540)
   key.shadow.radius=1
  }
  if(mode!=='inspect')atmosphere(false)
  return thunder
 }
 const filmLayer=new T.Group()
 filmLayer.name='Film effects';set.add(filmLayer)
 const finish=ninjaFinish(renderer,camera)
 const effects=dust(filmLayer,renderer,camera,model,finish)
 const flyby=falcon(filmLayer)
 const viaduct=bridge(filmLayer,renderer,camera,model)
 const construction=gantry(filmLayer)
 const town=set.getObjectByName('Downtown avenue')
 const wallShadows=installWallSet(town,streetAt(original.at(original.duration)))
 const dome=set.getObjectByName('Storm ceiling')
 // Only the street props use this plane. It keeps walls in front of an
 // orbiting inspector out of the sightline without moving the buildings.
 const cutaway=new T.Plane(new V(0,0,1),1e4)
 renderer.localClippingEnabled=true
 town.traverse(o=>{if(o.isMesh&&o.geometry.type!=='PlaneGeometry')o.material.clippingPlanes=[cutaway]})
 function inspect(root,t,controls,assembly){
  daylightRig('inspect')
  atmosphere(assembly,t)
  const travel=roadDistance(t)
  filmLayer.visible=glass.visible=false
  town.visible=dome.visible=true
  const closeHand=!$('handViews').hidden
  set.fog.density=closeHand?.038:Math.min(.017,.223/Math.max(1,camera.position.distanceTo(controls.target)))
  set.fog.color.set(0xa4b1ba)
  town.position.y=0;town.scale.setScalar(1)
  set.environmentIntensity=closeHand?.91:.81
  set.environmentRotation.y=0
  key.intensity=2.15;edge.intensity=2.15;fill.intensity=closeHand?1.05:.54
  soft.color.set(0xe3eeff);soft.intensity=.40
  cutaway.normal.subVectors(controls.target,camera.position)
  cutaway.normal.y=0
  if(cutaway.normal.lengthSq()<1e-5)cutaway.normal.set(0,0,-1)
  cutaway.normal.normalize();cutaway.constant=9.0
  soles(root)
  wallShadows(null)
  skyline(t,travel,root);street(t,travel,root)
  dome.material.uniforms.daylight.value=-.07
 }
 function leave(current){flyby(null,0,current);filmLayer.visible=false;finish.dispose()}
 const lenses=new WeakMap()
 const glass=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`varying vec2 v; void main(){v=position.xy;gl_Position=vec4(position.xy,0.,1.);}`,
  fragmentShader:`varying vec2 v; void main(){
    float a=dot(v,v);
    float n=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.00583))));
    gl_FragColor=vec4(.012,.023,.052,.015+.268*smoothstep(.20,2.,a)+n*.022);
  }`
 }))
 glass.frustumCulled=false;glass.renderOrder=10000
 set.add(glass)
 function update(take,current){
  daylightRig('ninja')
  const {t,travel}=take
  filmLayer.visible=glass.visible=true
  town.visible=dome.visible=true
  cutaway.constant=1e4
  set.environmentIntensity=.34
  fill.intensity=.78
  const span=flyby(take,take.clock,current)
  // Construction cues and planted-foot bursts are authored in source
  // space. Only the shared avenue, sky and airborne haze span all takes.
  const stride=strideDistance(take)
  viaduct(take,take.clock,current);construction(take,stride)
  if(!lenses.has(current))lenses.set(current,filmCamera(camera,current))
  const shot=lenses.get(current)(t,take)
  if(shot){
   if(span){
    // Keep the spread wings in frame on the approach, releasing the
    // composition only as the bird crosses overhead during the final cut.
    const pass=take.id==='falcon-pass'
    const scale=Math.max(1,span/(pass?11.5:11.35))
    const blend=pass?1-T.MathUtils.smoothstep(take.u,.58,.94):1
    const tan=Math.tan(shot.fov*Math.PI/360)*(1+blend*(scale-1))
    if(tan>1.07)shot.position.sub(shot.target).multiplyScalar(tan/1.07).add(shot.target)
    shot.fov=Math.atan(Math.min(1.07,tan))*360/Math.PI
   }
   camera.position.copy(shot.position);camera.up.set(0,1,0);camera.lookAt(shot.target)
   camera.rotateZ(shot.roll||0);camera.fov=shot.fov
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
  }
  const pass=Math.sin(travel*1.07)*.5+.5
  key.intensity=2.32-.36*pass
  edge.intensity=1.86+.26*pass
  const pulse=Math.max(...[5.35,8.55,9.61,12.2,13.16,14.43].map(k=>Math.exp(-Math.pow((t-k)*7,2))))
  soft.intensity=.75+.62*pulse+.1*pass
  soft.color.setRGB(.56+.49*pulse,.72+.04*pulse,.92-.4*pulse)
  set.environmentRotation.y=0
  const {id,u}=take
  // The two source takes form a single physical crossing in Ninja.
  // Keep the horizon, shutter and light on the same side of the cut.
  const crossing=isNinja(take)&&id==='wolf-run'
  const rooftop=id==='wolf-roar'||id==='wolf-bridge'||crossing
  const end=id==='hero-rise'||id==='hero'
  const blink=id==='head-lock'?1-T.MathUtils.smoothstep(u,.04,.29):0
  const flash=id==='wolf-bridge'?Math.exp(-Math.pow((u-.274)*12,2)):0
  town.visible=true
  // Never shrink or lower the avenue for an airborne insert. The only
  // elevation change is the viaduct, eased in the two off-street shots.
  const bridgeLevel=isNinja(take)||take.mastodon==='arms'?0:rooftop?1:id==='crane-pass'?T.MathUtils.smoothstep(u,0,1):
   id==='wolf-run'?1-T.MathUtils.smoothstep(u,0,1):0
  town.position.y=-5*bridgeLevel
  if(id){
   set.environmentIntensity=.68
   key.intensity=2.72-.22*pass
   soft.color.set(0xe3ecf5)
   soft.intensity=1.11+.12*pass+blink*1.96
   if(rooftop){
    soft.color.set(0x7bbfff)
    soft.intensity=1.41+flash*6
   }
   if(end){
    key.intensity=2.42;soft.intensity=.6;fill.intensity=.4;edge.intensity=3.12
    soft.color.set(0xafa7ff)
    set.environmentIntensity=.52
   }
   if(id==='ape-glove'||id==='wolf-glove'){
    // A reflection from the avenue travels over the silver brow at lock.
    set.environmentIntensity=.62
    fill.intensity=1.54
    if(id==='ape-glove')soft.intensity=2.66
    else edge.intensity=2.04
   }
  }
  soles(current)
  const backdrop=crossing?{...take,id:'wolf-bridge',u:1}:take
  skyline(take.clock,travel,current,backdrop)
  street(take.clock,travel,current,backdrop)
  wallShadows(current,take)
  finish.reset()
  effects(t,stride,current,take)
 }
 // Non-Ninja productions have their own actors, cuts and ground effects.
 // They share the stage lights, atmosphere, street and camera with Ninja.
 function show(production,seconds,mode){
  const thunder=daylightRig(mode)
  const {root}=production
  const shot=production.frame(seconds,camera.aspect)
  root.updateMatrixWorld(true)
  frameCamera(camera,shot)
  const {travel=0,pulse=0,daylight=0,flare=0,lightning=0,terrain='city'}=shot
  town.visible=dome.visible=glass.visible=true
  set.getObjectByName('Pavement contact').visible=terrain!=='air'
  town.position.y=0
  cutaway.constant=1e4
  filmLayer.visible=false
  set.environmentIntensity=thunder?.73+.065*daylight:.399+.084*daylight
  set.environmentRotation.y=thunder?-.16+travel*.003:-.65+travel*.016
  key.intensity=(thunder?1.34+.29*daylight:2.54+.25*daylight)+lightning*1.45
  fill.intensity=.75+.09*daylight
  edge.intensity=2.16+1.13*pulse+flare
  soft.color.setRGB(.86+.14*flare,.917-.38*flare,.98-.67*flare)
  soft.intensity=(thunder?.49+.69*pulse:1.04+.95*pulse)+.72*lightning
  set.fog.density=.018
  set.fog.color.set(0x8491a0)
  soles(root)
  skyline(seconds,travel,root,shot)
  street(seconds,travel,root,shot)
  wallShadows(null)
 }
 return {set,update,inspect,leave,show,finish}
}
// The Films button can be used from a Studio page before the native rigs
// have loaded. Acquire the audio device inside this first user gesture.
let earlyAudio
function primeScore(){
 if(window.filmMeta||earlyAudio||filming)return
 try{
  earlyAudio=new AudioContext({sampleRate:48000})
  earlyAudio.resume().catch(()=>{})
 }catch{}
}
$('startFilm').addEventListener('click',primeScore,true)
async function boot(){
 // A direct Studio link can render without loading an unrelated 4K scene.
 if(document.body.classList.contains('usingStudio')){
  await new Promise(resolve=>{
   const observer=new MutationObserver(()=>{
    if(document.body.classList.contains('usingStudio'))return
    observer.disconnect()
    resolve()
   })
   observer.observe(document.body,{attributes:true,attributeFilter:['class']})
  })
 }
 const {renderer,scene,camera,controls,shadow}=createStage()
 const paint=contact(scene,renderer,shadow,filming?320:768)
 const road=runway(scene)
 let feature=null,cinematic=false,chromeTimer=0,take=null,cityView=true
 let reel=original,filmId='ninja',production=null,finale=null,returnView='ninja'
 const finales=new WeakMap()
 const filmTitle=$('filmTitle'),notice=$('filmNotice')
 const audioStart=()=>Math.max(0,original.duration-reel.duration)
 const choreographers=new WeakMap()
 let mast=null
 function bearSolo(){return !cinematic&&!mast&&selected===bearIndex&&bear.gen2}
 function activeDuration(){return cinematic?reel.duration:mast?8:bearSolo()?99/24:duration}
 camera.layers.enable(1)
 let automatic=true,track=null,trackAspect=0
 function follow(on){
  automatic=on
  document.body.classList.toggle('manual',!on)
 }
 const nativeRatio=renderer.getPixelRatio()
 let lean=false,stalls=0
 function quality(lower){
  if(lean===lower)return
  lean=lower
  renderer.setPixelRatio(lower?Math.max(.62,Math.min(1,nativeRatio*.7)):nativeRatio)
  renderer.shadowMap.needsUpdate=true
  dirty=true
 }
 const editions={Classic:{asset:'asset',pose:'poseAsset',bird:'falconClassic'},Modern:{asset:'modernAsset',pose:'modernPose',bird:'falconModern'},Enamel:{asset:'enamelAsset',pose:'enamelPose',bird:'falconEnamel'}}
 let edition=['#film-classic','#watch-classic','#classic','#classic-neck','#classic-socket'].includes(location.hash.split('?')[0])||/^#(?:watch|film)-.+-classic$/.test(location.hash.split('?')[0])?'Classic':['#film-enamel','#watch-enamel'].includes(location.hash.split('?')[0])||/^#(?:watch|film)-.+-enamel$/.test(location.hash.split('?')[0])?'Enamel':'Modern',busy=false
 let model,mixer,duration,actions,groups,gloves,sequence
 const materials=new Set()
 // Share the image source between the two static UV layouts. Keep each
 // texture transform so the rig and moving mesh sample their own trim regions.
 const atlasSources=new Map()
 function shareAtlas(material){
  for(const prop of ['map','normalMap','metalnessMap','roughnessMap','emissiveMap']){
   const map=material?.[prop]
   if(!map?.name?.startsWith('T_Ninja_4K_'))continue
   const source=atlasSources.get(map.name)
   if(source)map.source=source
   else atlasSources.set(map.name,map.source)
  }
 }
 function prepare(root){
  if(root.getObjectByName('Bear')){installBearCollars(root);installBearFace(root)}
  root.traverse(o=>{
   if(!o.isMesh)return
   o.castShadow=o.receiveShadow=true
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   shareAtlas(o.material)
   finishArmor(o.material,renderer)
   materials.add(o.material)
   o.material.wireframe=$('wire').getAttribute('aria-pressed')==='true'
  })
  root.visible=false
  scene.add(root)
 }
 // One physical rig per finish. Transfer it between the workbench and
 // either Ninja cut so scrubbing never creates a second set of parts.
 function mastodonRig(){
  const entry=editions[edition]
  if(!entry.mastodon){
   const rig=createMastodon(edition,renderer)
   rig.root.name='Mastodon'
   prepare(rig.root)
   rig.root.removeFromParent()
   entry.mastodon=rig
  }
  return entry.mastodon
 }
 function loadAnimation(entry){
  if(entry.assembly)return Promise.resolve()
  return entry.pending??=prepareAnimation(entry).finally(()=>{entry.pending=null})
 }
 async function prepareAnimation(entry){
  const [gltf,birdGLB]=await Promise.all([entry.asset,entry.bird].map(loadScene))
  const root=gltf.scene,mix=new T.AnimationMixer(root)
  prepare(root)
  entry.falcon=bindFalcon(root,birdGLB.scene)
  prepare(birdGLB.scene)
  entry.falcon.classic=entry.bird==='falconClassic'
  entry.falcon.clips=birdGLB.animations
  const parts=list.map(([name],i)=>i?root.getObjectByName(name):root)
  const carriers=[]
  root.traverse(o=>{if(/^(ape|wolf)[ _-]*glove$/i.test(o.name))carriers.push(o)})
  const tracks=gltf.animations.map(clip=>{
   const a=mix.clipAction(clip)
   a.loop=T.LoopOnce;a.clampWhenFinished=true;a.paused=true
   return a.play()
  })
  entry.assembly={model:root,mixer:mix,duration:Math.max(...gltf.animations.map(c=>c.duration),.001),actions:tracks,groups:parts,gloves:carriers}
 }
 async function loadRig(entry){
  if(!entry.rig){
   entry.rig=(await loadScene(entry.pose)).scene
   if(entry===editions.Classic){
    // Keep the toy hip clear in Stride. The other finishes have different hip castings.
    const presets=entry.rig.getObjectByName('Rig').userData.pose.presets
    const stride=presets.find(p=>p.name==='Stride')
    Object.assign(stride.values,{legR:30,kneeR:85,thighR:-8})
   }
   prepare(entry.rig)
  }
  return entry.rig
 }
 function assignAnimation(entry){
  if(model)model.visible=false
  ;({model,mixer,duration,actions,groups,gloves}=entry.assembly)
  model.visible=true
  ;(cinematic?feature.set:scene).add(model)
  if(!cinematic)sequence=entry.sequence??(entry.sequence=cameraPath())
  track=null
 }
 let posing=false,poseFrame=null,poseRig=null,editor=null,poseAnchor=null,elbowAnchor=null
 const soloFits=[]
 let flat=false,selected=0, progress=1, playing=false, dirty=true, lastCenter=null,lastDist=0, lastTime=performance.now(), prevTime=lastTime
 const bear=bearGeneration(material=>{
  materials.add(material)
  material.wireframe=$('wire').getAttribute('aria-pressed')==='true'
 })
 const bird=falconEditor(refreshBird)
 const ape=apeEditor(root=>{
  // Keep the lower boot grounded when both knees bend. Avoid refitting
  // the orbit on every drag so the user can study one joint at close range.
  const box=measure(true,root)
  const lift=shadow.position.y+.006-(box.center.y-box.size.y*.5)
  root.position.y+=lift
  root.updateWorldMatrix(true,true)
  box.center.y+=lift
  soloFits[apeIndex]=box
  $('count').textContent=box.poly.toLocaleString('en-US')
  renderer.shadowMap.needsUpdate=dirty=true
 })
 const dockButton=$('dockFalcon')
 let docked=null
 function releaseFalcon(){
  if(!docked)return
  const rig=docked
  docked=null
  rig.root.visible=false
  scene.add(rig.root)
  dockButton.setAttribute('aria-pressed','false')
  dockButton.querySelector('span').textContent='Dock Falcon'
  $('count').textContent=measure(true).poly.toLocaleString('en-US')
 }
 function mountFalcon(){
  const rig=editions[edition].falcon
  toggle(false);rotate(false);follow(true)
  seek(1)
  // Align the center of the exposed gold disk with the center of the
  // backplate. Both datums are relative to the corresponding body joint.
  const back=model.getObjectByName('Bear')
  back.add(rig.root)
  rig.apply('Docked')
  rig.sunlight(false)
  for(const tip of rig.ornaments)tip.o.visible=true
  rig.body.rotation.set(-Math.PI/2,0,0)
  const center=new V(0,-.734,.387).applyQuaternion(rig.body.quaternion)
  rig.body.position.set(0,.046,edition==='Classic'?-1.058:-1.049).sub(center)
  rig.root.visible=true
  rig.root.updateWorldMatrix(true,true)
  docked=rig
  dockButton.setAttribute('aria-pressed','true')
  dockButton.querySelector('span').textContent='Undock Falcon'
  $('count').textContent=measure(true).poly.toLocaleString('en-US')
  fit(true)
  renderer.shadowMap.needsUpdate=dirty=true
 }
 dockButton.onclick=()=>{
  if(busy||selected||posing||cinematic)return
  if(!docked){mountFalcon();return}
  releaseFalcon();follow(true);fit(true);renderer.shadowMap.needsUpdate=dirty=true
 }
 const inspectHand=handInspector(camera,controls,()=>{rotate(false);dirty=true;renderer.shadowMap.needsUpdate=true})
 function sample(t,studioTime){
  bear.restore()
  restoreStance(model)
  for(const a of actions)a.time=Math.min(t*duration,a.getClip().duration)
  mixer.update(0)
  if(!cinematic&&!selected&&!mast)plantStance(model,t*duration,studioTime!=null&&bear.gen2)
  model.updateMatrixWorld(true)
  if(!cinematic)updateBearCollars(model)
  if(studioTime!=null&&(!selected||bearSolo())){
   bear.apply(model,{solo:bearSolo()?studioTime:null,frame:t*duration*24})
  }
 }
 const scratch=new B()
 function measure(exact=false,root=model){
  let poly=0;const box=new B()
  root.traverseVisible(o=>{
   if(!o.isMesh)return
   if(exact){
    const attr=o.geometry.attributes.position,pt=new V()
    for(let idx=0;idx<attr.count;idx++)box.expandByPoint(pt.fromBufferAttribute(attr,idx).applyMatrix4(o.matrixWorld))
   }else box.union(scratch.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
   poly+=(o.geometry.index||o.geometry.attributes.position).count/3
  })
  return {size:box.getSize(new V),center:box.getCenter(new V),poly:Math.round(poly)}
 }
 const resolution=120
 function cameraPath(){
 const pool=[]
 for(let i=0;i<=resolution;i++){sample(i/resolution);pool.push({...measure(),shot:capture(model,i/resolution*15)})}
 // Smooth changes in framing while preserving the user's orbit, zoom and pan.
 return pool.map((item,i)=>{
  const center=new V(),size=new V()
  let sum=0
  for(let j=-8;j<=8;j++){
   const near=pool[T.MathUtils.clamp(i+j,0,resolution)],k=(9-Math.abs(j))**2
   center.addScaledVector(near.center,k);size.addScaledVector(near.size,k);sum+=k
  }
  size.divideScalar(sum).max(item.size.clone().multiplyScalar(.95))
  center.divideScalar(sum)
  return {center,size,shot:item.shot}
 })
 }
 const entryRoute=location.hash.split('?')[0]
 const entryFilm=/^#(watch|film)/.test(entryRoute)
 const needBear=entryFilm?filmRoute(entryRoute)==='ninja':
  ![...mastodonViews.map(n=>'#'+n),'#falcon','#wolf','#ape','#blue-wolf','#ape-arm','#wolf-arm'].includes(entryRoute)
 const generationReady=bear.init(()=>{
  // A late download must not navigate out of the active view.
  if(!model||mast)return
  if(cinematic){if(filmId==='ninja')seek(progress);return}
  if(posing){refreshPose(true);return}
  if(selected&&selected!==bearIndex)return
  const attached=!!docked
  select(selected,selected===bearIndex&&!bear.gen2?0:progress,true)
  if(attached)mountFalcon()
  if(selected===bearIndex)fit(true)
 },needBear)
 await loadAnimation(editions[edition])
 await generationReady
 assignAnimation(editions[edition])
 $('classic').setAttribute('aria-pressed',String(edition==='Classic'))
 $('modern').setAttribute('aria-pressed',String(edition==='Modern'))
 $('enamel').setAttribute('aria-pressed',String(edition==='Enamel'))
 function frame(t){
  if(mast)return mast.bounds
  if(docked)return measure(true)
  if(posing)return poseFrame
  if(selected)return soloFits[selected]
  const u=t*resolution,idx=Math.floor(u),a=sequence[idx],b=sequence[Math.min(resolution,idx+1)]
  return {center:a.center.clone().lerp(b.center,u-idx),size:a.size.clone().lerp(b.size,u-idx)}
 }
 // When a family tab is hidden its stage can be 0 by 0. Defer centering
 // until the first visible layout, before calculating any projection scale.
 let pendingFit=null
 function fit(reset=false,front=false){
  if(cinematic){
   if(production)feature.show(production,progress*reel.duration,filmId)
   else if(take){
    let shot
    if(take.mastodon)shot=finale?.(take,camera.aspect)
    feature.update(take,model)
    if(!take.mastodon)shot=finale?.(take,camera.aspect)
    if(shot){frameCamera(camera,shot);updateBearCollars(model)}
   }
   dirty=true;renderer.shadowMap.needsUpdate=true
   return
  }
  if(!stage.clientWidth||!stage.clientHeight){
   if(reset||!pendingFit)pendingFit={front:reset?front:flat}
   return
  }
  if(pendingFit){
   if(!reset)front=pendingFit.front
   reset=true;pendingFit=null
  }
  if(reset){inspectHand.leave();flat=front;document.body.classList.remove('closeup');poseAnchor=posing?poseFrame:null;elbowAnchor=null}
  if(posing&&inspectHand.active){inspectHand.update(poseRig,true);return}
  if(posing&&elbowAnchor?.neckView&&!reset){dirty=true;return}
  const {center,size}=frame(progress)
  const w=stage.clientWidth,h=stage.clientHeight
  const {x,y,z}=size
  const portrait=matchMedia('(max-width:600px) and (orientation:portrait)').matches
  const gap=mast&&!portrait?(innerWidth>900?350:210):posing?(portrait?28:70):portrait||document.body.classList.contains('film')?0:innerWidth>900?350:123
  const safe=Math.max(.50,(w-gap)/w)
  const dir=flat?new V(0,.0001,1):
   mast?(mast.joined?new V(.29,.12,1):new V(.85-.42*progress,cityView?.04:.32,1)):bird.root?(bird.head?new V(1.72,.18,1):bird.close?new V(1.7,.14,.82):
   bird.stance==='Flight'?new V(.61,.78,1):bird.stance==='Call'?new V(1.4,.36,1):bird.stance==='Swoop'?new V(.66,.5,1):bird.stance==='Folded'?new V(1.2,.65,1):new V(.88,.30,1)):posing?new V(.27,.17,1):selected===apeIndex?new V(.36,.064,1):selected===wolfIndex?new V(1.33,.29,1):selected?new V(.85,.44,1):new V(.39,.20,1)
  dir.normalize()
  if(automatic&&!posing&&!selected&&(!docked||cityView)&&(!mast||!mast.joined||cityView)){
   const aspect=camera.aspect*safe
   let shot
   if(mast){
    const clearance=portrait?{margin:0,top:54,bottom:72}:{margin:gap}
    shot=mast.joined?streetCamera(model,camera.aspect,w,h,clearance):mastodonOrbit(mast,progress,mastJoints,camera.aspect,w,h,clearance)
   }else{
    if(!track||trackAspect!==aspect){track=cameraTrack(sequence,aspect);trackAspect=aspect}
    shot=track(progress)
    if(cityView&&portrait)shot.distance*=1.14
   }
   if(!mast&&cityView&&progress>.825){
    // End the head lock on the same pedestrian eyeline as the default.
    // Blend positions, targets and optics together for uninterrupted seeking.
    const hero=streetCamera(model,camera.aspect,w,h)
    const mix=T.MathUtils.smoothstep(progress,.825,.982)
    const eye=shot.target.clone().addScaledVector(shot.dir,shot.distance)
    eye.lerp(hero.target.clone().addScaledVector(hero.dir,hero.distance),mix)
    shot.target.lerp(hero.target,mix)
    shot.dir.subVectors(eye,shot.target)
    shot.distance=shot.dir.length()
    shot.dir.normalize()
    shot.fov=T.MathUtils.lerp(shot.fov,hero.fov,mix)
   }
   camera.fov=shot.fov;camera.updateProjectionMatrix()
   const damping=controls.enableDamping
   controls.enableDamping=false
   if(reset)controls.update()
   controls.target.copy(shot.target)
   camera.position.copy(shot.target).addScaledVector(shot.dir,shot.distance)
   // The previous zoom may impose a higher orbit floor (e.g. after
   // undocking Falcon). Recompute for this shot before OrbitControls runs.
   if(cityView)controls.maxPolarAngle=streetLimit(shot.target.y,shot.distance)
   controls.update();controls.enableDamping=damping
   lastCenter=shot.target;lastDist=shot.distance;dirty=true
   return
  }
  const viewFov=mast&&cityView?36:22
  if((reset||posing||selected||mast)&&camera.fov!==viewFov){
   camera.fov=viewFov;camera.updateProjectionMatrix()
  }
  const tan=Math.tan(camera.fov*Math.PI/360)
  let distance=0
  let target=center.clone()
  if(posing){
    distance=Math.max(y+.17*z,(x+.26*z)/(camera.aspect*safe))*.56/tan+.4*z
    if(!flat)target.y-=.16
  }else if(selected||docked||mast){
   // Fit the silhouette with opposing perspective support planes.
   const sx=tan*camera.aspect*safe*(bird.root?.91:.81), sy=tan*(bird.close?.68:.795)
   const right=new V(dir.z,0,-dir.x).normalize(), up=new V().crossVectors(dir,right)
   const v=new V()
   let l=0,r=0,b=0,t=0
   const traverse=bird.root?bird.traverse:fn=>(mast?.root||model).traverseVisible(fn)
   traverse(o=>{
    if(!o.isMesh)return
    const attr=o.geometry.attributes.position
    for(let idx=0;idx<attr.count;idx++){
     v.fromBufferAttribute(attr,idx).applyMatrix4(o.matrixWorld).sub(center)
     const u=v.dot(right)/sx,h=v.dot(up)/sy,depth=v.dot(dir)
     l=Math.max(l,depth-u);r=Math.max(r,depth+u)
     b=Math.max(b,depth-h);t=Math.max(t,depth+h)
    }
   })
   target.addScaledVector(right,.5*(r-l)*sx).addScaledVector(up,.5*(t-b)*sy)
   distance=Math.max(l+r,b+t)*.5
  }else{
   const tall=y+.16*z
   const wide=Math.max(x*.95+z*.29,z*.98)
   distance=Math.max(tall,wide/(camera.aspect*safe))*.56/tan+.28*z
   if(!flat){
    // Bias toward floor contact to compensate for the elevated view.
    target.y-=.19+.27*(1-T.MathUtils.smoothstep(progress,.21,.45))
   }
  }
  if(reset||!lastCenter||!(lastDist>0)){
   const damping=controls.enableDamping,auto=controls.autoRotate
   controls.enableDamping=false;controls.autoRotate=false;controls.update()
   controls.target.copy(target);camera.position.copy(target).addScaledVector(dir.normalize(),distance)
   controls.update();controls.enableDamping=damping;controls.autoRotate=auto
  }else{
   camera.position.sub(lastCenter).multiplyScalar(distance/lastDist).add(target)
   controls.target.sub(lastCenter).multiplyScalar(distance/lastDist).add(target)
  }
  lastCenter=target.clone();lastDist=distance;dirty=true
 }
 const slider=$('slider')
 const timecode=t=>{
  const seconds=Math.floor(t+.001)
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0')
 }
 const studioStages=chapters.map(([label,t])=>[label,t/15])
 let stages,stops,current
 function buildChapters(){
  current=-2
  stages=cinematic?reel.chapters.map(([label,seconds])=>[label,seconds/reel.duration]):
   mast?['Animal','Detach','Rear legs','Shoulders','Turn',mast.mode==='arms'?'Arms':'Cannons'].map((s,i)=>[s,mastodonStops[i]]):
   bearSolo()?[['Beast',0],['Torso',1]]:studioStages
  $('chapters').replaceChildren()
  stops=stages.map(([name,t],i)=>{
   const btn=document.createElement('button')
   if(i===0)btn.id='start'
   if(i===stages.length-1)btn.id='end'
   btn.textContent=name
   btn.style.setProperty('--point',100*t+'%')
   btn.title=name+' · '+timecode(t*activeDuration())
   btn.onclick=()=>{rotate(false);follow(true);showAll(t)}
   $('chapters').append(btn)
   return btn
  })
 }
 buildChapters()
 function transport(){
  const label=cinematic?(playing?'Pause':progress>=.99999?'Replay':progress===0?'Play':'Resume'):'Play film'
  const variant=mast&&(mast.mode==='arms'?'Arms':'Cannons')
  $('playLabel').textContent=variant?variant+' film':label
  $('go').setAttribute('aria-label',variant?'Play Ninja + Mastodon '+variant:label)
  const pause='M5 4h5v16H5zm9 0h5v16h-5z',play='M6 3v18l15-9z'
  $('go').querySelector('path').setAttribute('d',cinematic&&playing?pause:play)
  $('studioPlay').querySelector('path').setAttribute('d',!cinematic&&playing?pause:play)
  $('studioPlay').setAttribute('aria-label',!cinematic&&playing?'Pause animation':'Play transformation in this view')
 }
 const score=$('score'),sound=$('sound')
 const buses=['music','rock','amen','effects']
 const music=!filming&&buses.every(name=>score.dataset[name])
 const filmEdition=$('filmEdition')
 const trackMix=soundtrack(score,original.duration,()=>{audioBlocked=true;setMute(true)},()=>audioStart()+progress*reel.duration,()=>earlyAudio,cues,samples)
 const mixPanel=music?filmMixer(trackMix,chrome,()=>filmId):null
 let rockEdition='Classic'
 function selectScore(){
  if(!music)return
  trackMix.select(edition)
  mixPanel.select(score.dataset.drums)
  if(edition!=='Modern')rockEdition=edition
  const label=edition==='Modern'?'Modern · DnB':edition+' · Rock'
  const change=edition==='Modern'?rockEdition+' with rock drums':'Modern with Amen break drums'
  filmEdition.querySelector('span').textContent=label
  filmEdition.title='Switch to '+change
  filmEdition.setAttribute('aria-label',label+'. Switch to '+change)
 }
 let audioBlocked=false,swapRequest=0,pendingEdition=''
 function setMute(mute){
  trackMix.mute(mute)
  const action=mute?'Unmute':'Mute'
  sound.setAttribute('aria-label',action)
  sound.title=action+' (M)'
  sound.setAttribute('aria-pressed',String(mute))
 }
 function playScore(){
  if(!music||!playing||!cinematic||(audioBlocked&&score.muted))return
  audioBlocked=false
  trackMix.play(audioStart()+reel.duration*progress,filmId,audioStart())
 }
 if(music){
  selectScore()
  filmEdition.hidden=false
  filmEdition.onclick=()=>changeEdition((pendingEdition||edition)==='Modern'?rockEdition:'Modern')
  sound.hidden=false
  sound.onclick=()=>{
   setMute(!score.muted)
   if(audioBlocked&&!score.muted){trackMix.unlock();playScore()}
   chrome()
  }
 }
 for(const name of buses)score.removeAttribute('data-'+name)
 function chrome(){
  clearTimeout(chromeTimer)
  document.body.classList.remove('unobstructed')
  if(cinematic&&playing&&!mixPanel?.visible&&document.activeElement!==filmTitle)chromeTimer=setTimeout(()=>document.body.classList.add('unobstructed'),1650)
 }
 function prepareTake(){
  bear.restore()
  restoreStance(model)
  model.visible=!production
  if(production){
   production.root.traverse(o=>{if(o.isMesh)finishArmor(o.material,renderer)})
   feature.set.add(production.root)
   return
  }
  if(!choreographers.has(model))choreographers.set(model,choreography(model,cutList,actions.map(a=>a.getClip())))
  if(filmId==='mastodon'||filmId==='mastodon-cannons'){
   const rig=mastodonRig()
   rig.root.visible=true
   finale=mastodonStage({model,rig})
  }else if(filmId==='falcon'){
   if(!finales.has(model))finales.set(model,falconFinale({model,rig:editions[edition].falcon,root:feature.set}))
   finale=finales.get(model)
  }
 }
 function leaveTake(){
  finale?.(null,camera.aspect)
  if(filmId==='mastodon'||filmId==='mastodon-cannons')mastodonRig().root.removeFromParent()
  finale=null
  if(production)production.root.removeFromParent()
  else choreographers.get(model)?.(null,0)
  feature.leave(model)
  feature.set.getObjectByName('Pavement contact').visible=true
  take=null
  model.visible=true
  for(const group of groups)if(group)group.visible=true
  for(const glove of gloves)glove.visible=true
 }
 function movie(active){
  if(active===cinematic)return
  if(!active)bear.resume()
  if(active)releaseFalcon()
  rotate(false);follow(true)
  if(active){
   if(selected)select(0,0)
   feature??=createFilm(renderer,camera,scene,model)
   prepareTake()
   progress=0
  }else{
   mixPanel?.close()
   ++swapRequest;pendingEdition=''
   notice.textContent=''
   filmEdition.disabled=false
   progress=production||!take?1:T.MathUtils.clamp(take.t/duration,0,1)
   leaveTake()
   production=null;reel=original;filmId='ninja'
   const current=editions[edition]
   sequence=current.sequence??(current.sequence=cameraPath())
  }
  cinematic=active
  buildChapters()
  document.body.classList.toggle('cinematic',active)
  controls.enabled=!active
  renderer.toneMappingExposure=active?.94:1.04
  controls.maxPolarAngle=Math.PI*.98
  ;(active?feature.set:scene).add(model)
  for(const m of materials)m.wireframe=!active&&$('wire').getAttribute('aria-pressed')==='true'
  resize();seek(progress,true);chrome()
 }
 // Finish variants are prepared before they are needed. Cold loading and
 // stale requests never reparent an active actor or restart the score.
 function prewarm(){
  if(!music||window.publicWatch)return
  const alternate=edition==='Modern'?rockEdition:'Modern'
  Promise.all([loadAnimation(editions[alternate]),library.prepare(filmId,alternate)]).catch(()=>{})
 }
 function syncRoute(){
  if(filming||!cinematic||window.publicWatch)return
  const suffix=filmId==='ninja'?'':'-'+filmId
  const finish=edition==='Modern'?'':'-'+edition.toLowerCase()
  try{history.replaceState(history.state,'','#watch'+suffix+finish)}catch{}
 }
 function meta(){
  const shots=reel.shots||(!production?cutList.shots:[])
  window.filmMeta=Object.freeze({duration:reel.duration,modelDuration:duration,fps:original.fps,
   frameCount:Math.round(reel.duration*original.fps),title:filmId,
   shots:shots.map(({id,frame,endFrame})=>({id,frame,endFrame}))})
 }
 let dismiss=0
 async function screen(id,autoplay){
  if(busy||!Object.hasOwn(library.entries,id))return
  const request=++swapRequest
  pendingEdition=''
  clearTimeout(dismiss)
  mixPanel?.close()
  filmTitle.value=id
  if(playing)toggle(false)
  notice.textContent=''
  if(posing)exitPose()
  releaseMastodon()
  if(selected)select(0,0)
  if(music){
   trackMix.preload().catch(()=>{})
   if(autoplay)trackMix.unlock()
  }
  try{
   if(id==='ninja')await bear.ready()
   const next=library.entries[id]
   let actors=null
   if(next.create){
    filmEdition.disabled=true
    notice.textContent='Preparing '+filmTitle.selectedOptions[0].textContent+'…'
    actors=await library.prepare(id,edition)
   }
   if(request!==swapRequest||document.body.classList.contains('usingStudio'))return
   notice.textContent=''
   if(cinematic)leaveTake()
   filmId=id;reel=next;production=actors
   if(cinematic){
    prepareTake()
    buildChapters()
    seek(0,true)
   }else movie(true)
   prewarm();syncRoute();meta()
   if(autoplay&&window.publicWatch){
    // Don't lose the opening when the link loads in a background tab.
    if(document.hidden)await new Promise(resolve=>{
     const visible=()=>{
      if(document.hidden)return
      document.removeEventListener('visibilitychange',visible)
      resolve()
     }
     document.addEventListener('visibilitychange',visible)
    })
    if(trackMix.suspended){audioBlocked=true;setMute(true)}
    play()
   }else if(autoplay&&!document.hidden)play()
   else chrome()
  }catch(error){
   console.error(error)
   if(request!==swapRequest)return
   filmTitle.value=filmId
   notice.textContent=error.message==='Bear Gen 2 could not load'?error.message+'. Select again to retry.':'This film could not load. Select it again to retry.'
   dismiss=setTimeout(()=>{notice.textContent=''},4600)
   if(filming||window.publicWatch)throw error
  }finally{
   if(request===swapRequest)filmEdition.disabled=false
  }
 }
 filmTitle.onchange=()=>{filmTitle.blur();screen(filmTitle.value,true)}
 filmTitle.onblur=()=>chrome()
 function studio(){
  if(filming||busy||window.publicWatch)return
  toggle(false);movie(false)
  window.dispatchEvent(new CustomEvent('returnToStudio',{detail:returnView}))
  $('startFilm').focus({preventScroll:true})
 }
 function drawMovie(){
  renderer.render(feature.set,camera)
  if(filmId==='ninja')feature.finish.present(lean)
 }
 function play(){
  if(busy)return
  if(playing)return toggle(false)
  if((selected&&!bearSolo())||progress>=.99999){rotate(false);follow(true);showAll(0)}
  if(cinematic&&feature.warmed!==(production||model)){
   // Compile the set and draw the starting frame before starting either clock.
   drawMovie()
   const gl=renderer.getContext()
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4))
   feature.warmed=production||model
   dirty=false
  }
  lastTime=performance.now()
  toggle(true)
 }
 function readout(){
  const still=selected&&!bearSolo()
  const t=still?0:progress
  const phase=still?-1:stages.findLastIndex(c=>c[1] <= t+1e-8)
  if(phase!==current){
   stops.forEach((b,i)=>b.setAttribute('aria-current',i===phase?'step':'false'))
   if(cinematic&&phase>=0){
    const bar=$('chapters'),b=stops[phase]
    if(b.offsetLeft<bar.scrollLeft||b.offsetLeft+b.offsetWidth>bar.scrollLeft+bar.clientWidth)
      bar.scrollLeft=b.offsetLeft-.5*(bar.clientWidth-b.offsetWidth)
   }
   current=phase
  }
  $('pct').textContent=timecode(t*activeDuration())+' / '+timecode(activeDuration())
  slider.value=Math.round(10000*t)
  slider.style.setProperty('--amount',100*t+'%')
  slider.setAttribute('aria-valuetext',timecode(t*activeDuration())+' · '+(selected?list[selected][0]:stages[phase][0]))
  if(!playing)transport()
 }
 function stageNinja(next,previous){
  if(!previous||next.index!==previous.index){
   for(const [i,root] of groups.entries())if(i&&root)root.visible=!next.visible||next.visible.includes(list[i][0])
   for(const glove of gloves)glove.visible=next.gloves??!next.visible
  }
  next.travel=streetAt(next)
  sample(next.t/duration)
  choreographers.get(model)(next,next.clock)
  model.updateMatrixWorld(true)
  updateBearCollars(model)
  if(filmId==='ninja'&&!next.mastodon)bear.apply(model,{shot:next})
 }
 function seek(t,reset=false){
  progress=T.MathUtils.clamp(t,0,1)
  if(docked&&progress<1){releaseFalcon();follow(true);reset=true}
  if(mast)sampleMastodon()
  else if(cinematic&&production){
   take=null
  }else if(cinematic){
   const next=reel.at(progress*reel.duration)
   stageNinja(next,take)
   take=next
  }else{
   sample(selected&&duration>14?5/duration:progress,progress)
   if(bearSolo())soloFits[bearIndex]=measure()
  }
  road(mast||cinematic||selected||duration<14?-1:progress*15)
  fit(reset)
  renderer.shadowMap.needsUpdate=true
  readout()
 }
 function toggle(on){
  playing=on;stalls=0
  if(!on)quality(false)
  if(!on){trackMix.pause()}else if(cinematic)playScore()
  transport();chrome()
 }
 function refreshBird(reframe){
  const full=measure(true,bird.root)
  shadow.position.y=bird.stance==='Flight'?-.009:full.center.y-full.size.y*.5-.006
  if(bird.close){
   const zoom=measure(true,{traverseVisible:bird.traverse})
   zoom.size.multiplyScalar(1.15)
   soloFits[falconIndex]=zoom
  }else soloFits[falconIndex]=full
  $('count').textContent=full.poly.toLocaleString('en-US')
  fit(reframe)
  renderer.shadowMap.needsUpdate=dirty=true
 }
 function releaseMastodon(){
  if(!mast)return
  if(mast.joined){
   mast.finish(null,camera.aspect)
   choreographers.get(model)(null,0)
   for(const group of groups)if(group)group.visible=true
   for(const glove of gloves)glove.visible=true
  }
  mast.rig.root.removeFromParent()
  mast=null
  window.mastodonView=''
  document.body.classList.remove('atMastodon','mastJoined')
  model.visible=true
  buildChapters()
 }
 const mastJoints={trunk:0,curl:1,holdShield:false}
 function sampleMastodon(){
  const {rig,mode,root,joined,id,finish}=mast
  if(joined){
   // Only the workbench adds the optional hand pose to the film endpoint.
   const film=library.entries[id],end=film.at(film.duration)
   stageNinja(end,null)
   finish(end,camera.aspect,mastJoints)
   updateBearCollars(model)
  }else rig.solo(progress,mode,mastJoints)
  root.updateWorldMatrix(true,true)
  mast.bounds=measure(false,root)
  $('count').textContent=mast.bounds.poly.toLocaleString('en-US')
  shadow.position.y=-.01
  const animal=progress===0
  $('mastAnimal').setAttribute('aria-pressed',String(animal))
  $('mastArms').setAttribute('aria-pressed',String(!animal&&mode==='arms'))
  $('mastCannons').setAttribute('aria-pressed',String(!animal&&mode==='cannons'))
  $('mastJoint').hidden=!animal&&mode!=='arms'
  $('mastShield').hidden=mode!=='arms'||progress<1
  $('mastShield').setAttribute('aria-pressed',String(mastJoints.holdShield))
  $('mastJointName').textContent=animal?'Trunk':mastJoints.holdShield?'Right grip':'Grip'
  $('mastCurl').value=Math.round(animal?(mastJoints.trunk+1)*50:mastJoints.curl*100)
  const view=animal?'mastodon':(joined?'ninja-':'mastodon-')+mode
  if(window.mastodonView!==view){
   window.mastodonView=view
   window.dispatchEvent(new CustomEvent('mastodonView'))
  }
 }
 function selectMastodon(view,t,holdShield=mast?.mode==='arms'&&mastJoints.holdShield){
  bear.restore()
  // Keep the accessory between Solo and With Ninja. New visits start free.
  mastJoints.holdShield=Boolean(holdShield&&view.endsWith('-arms'))
  releaseFalcon()
  releaseMastodon()
  ape.leave()
  bird.select(null)
  selected=0
  dockButton.hidden=true
  if(!mast&&!cityView)environment(true)
  const rig=mastodonRig(),joined=view.startsWith('ninja-')
  const mode=view.endsWith('cannons')?'cannons':'arms'
  mast={rig,mode,joined,root:joined?model:rig.root,id:mode==='arms'?'mastodon':'mastodon-cannons'}
  model.visible=joined
  rig.root.visible=true
  if(joined){
   if(!choreographers.has(model))choreographers.set(model,choreography(model,cutList,actions.map(a=>a.getClip())))
   mast.finish=mastodonStage({model,rig})
  }else scene.add(rig.root)
  document.body.classList.remove('atFalcon')
  document.body.classList.add('atMastodon')
  document.body.classList.toggle('mastJoined',joined)
  $('mastSolo').setAttribute('aria-pressed',String(!joined))
  $('mastJoined').setAttribute('aria-pressed',String(joined))
  sizeStage()
  buildChapters()
  seek(t??(view==='mastodon'?0:1),true)
 }
 $('mastAnimal').onclick=()=>openModel('mastodon')
 $('mastArms').onclick=()=>openModel(mast?.joined?'ninja-arms':'mastodon-arms')
 $('mastCannons').onclick=()=>openModel(mast?.joined?'ninja-cannons':'mastodon-cannons')
 $('mastSolo').onclick=()=>{if(mast?.joined)openModel('mastodon-'+mast.mode)}
 $('mastJoined').onclick=()=>{if(mast&&!mast.joined)openModel('ninja-'+mast.mode)}
 $('mastShield').onclick=()=>{
  if(busy||mast?.mode!=='arms'||progress<1)return
  toggle(false)
  mastJoints.holdShield=!mastJoints.holdShield
  seek(progress)
 }
 $('mastCurl').oninput=()=>{
  if(!mast||busy)return
  toggle(false)
  if(progress===0)mastJoints.trunk=+$('mastCurl').value/50-1
  else mastJoints.curl=+$('mastCurl').value/100
  sampleMastodon()
  renderer.shadowMap.needsUpdate=dirty=true
 }
 function select(idx,t,keep=false){
  releaseMastodon()
  const isBird=idx===falconIndex
  if(!isBird&&!groups[idx])return
  ape.leave()
  if(!keep){toggle(false);rotate(false);follow(true)}
  releaseFalcon()
  bear.restore()
  const refreshChapters=selected===bearIndex||idx===bearIndex
  selected=idx
  $('bearGeneration').hidden=idx!==0&&idx!==bearIndex
  if(refreshChapters)buildChapters()
  dockButton.hidden=idx!==0
  document.body.classList.toggle('atFalcon',isBird)
  model.visible=!isBird
  if(!isBird)bird.select(null)
  groups.forEach((group,i)=>{if(i&&group)group.visible=idx===0||i===idx})
  for(const g of gloves)g.visible=!idx
  buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===idx)))
  if(isBird){
   road(-1)
   const rig=editions[edition].falcon
   // The film mounts this same glTF on a moving carrier. Reparent before
   // the editor grounds the talons and samples world-space bounds.
   scene.add(rig.root)
   rig.root.updateWorldMatrix(true,true)
   sizeStage()
   bird.select(rig,keep)
   return
  }
  sample(idx&&duration>14?5/duration:t,t)
  const box=measure(true)
  soloFits[idx]=box
  $('count').textContent=box.poly.toLocaleString('en-US')
  shadow.position.y=idx?box.center.y-box.size.y*.5-.006:-.01
  seek(t,!keep)
  if(idx===apeIndex)ape.enter(groups[idx],keep)
 }
 // One entry point for family tabs, in-page navigation and URL changes.
 // A request during an edition swap runs against the newly loaded rig.
 let pendingSelection=null
 function openModel(index,forward=false){
  if(filming)return
  if(!busy){++swapRequest;notice.textContent='';filmEdition.disabled=false}
  if(busy){pendingSelection=()=>openModel(index,forward);return}
  if(cinematic){toggle(false);movie(false)}
  if(posing){
   rotate(false);inspectHand.leave();editor.reset();switchStyle(false)
  }
  inspectHand.leave();elbowAnchor=poseAnchor=lastCenter=null;lastDist=0
  document.body.classList.remove('closeup')
  controls.maxPolarAngle=Math.PI*.98
  if(mastodonViews.includes(index)){
   toggle(false);rotate(false);follow(true)
   return selectMastodon(index)
  }
  if(index===0||index===bearIndex)bear.resume()
  select(index,index?0:1)
  if(forward)document.querySelector('[data-bird="Forward"]').click()
  // Select changes the deck and, when leaving Pose, the available aspect.
  // Use its final size and discard the prior subject's orbit and pan.
  sizeStage();fit(true)
 }
 window.openMastodon=(view='mastodon')=>{if(mastodonViews.includes(view))openModel(view)}
 window.openFalcon=()=>openModel(falconIndex)
 window.openNinja=()=>openModel(0)
 const armViews=['#ape','#ape-arm','#blue-wolf','#wolf-arm']
 async function inspectArm(route){
  // Both inspection links use the production animal and Pose hierarchies.
  // Replay every step, including selection and focus, after a finish swap.
  if(busy){
   pendingSelection=()=>{if(location.hash===route)inspectArm(route)}
   return
  }
  const wolf=route.includes('wolf'),arm=route.endsWith('-arm')
  openModel(arm?0:wolf?wolfIndex:apeIndex)
  environment(false)
  if(!arm)return
  await enterPose()
  if(!posing||location.hash!==route)return
  editor.inspectArm(wolf?'L':'R')
  // Approach the red arm closer to the pin axis so the cuff clears both eyes.
  focus([poseRig.getObjectByName(wolf?'Wolf':'Ape')],null,null,null,
    wolf?new V(1,.13,.49):new V(-1,.13,.23))
 }
 buttons.forEach((btn,i)=>btn.onclick=()=>openModel(i))
 window.addEventListener('hashchange',()=>{
  if(window.publicWatch)return
  if(armViews.includes(location.hash))inspectArm(location.hash)
  else if(location.hash==='#bear')openModel(bearIndex)
  else if(location.hash==='#falcon')window.openFalcon()
  else if(location.hash==='#ninja'||location.hash==='#assembly')window.openNinja()
 })
 function showAll(t){
  toggle(false)
  if(selected&&!bearSolo())select(0,t)
  else seek(t)
 }
 $('go').onclick=()=>{
  if(busy)return
  const data=$('go').dataset
  if(!cinematic||data.screening){
   const id=data.screening||mast?.id||((selected===falconIndex||docked)?'falcon':'ninja')
   returnView=data.origin||window.mastodonView||(selected===falconIndex?'falcon':'ninja')
   const auto=data.autoplay!=='false'
   delete data.screening;delete data.origin;delete data.autoplay
   screen(id,auto)
  }else play()
 }
 function environment(city){
  if(cinematic||filming)return
  cityView=city
  if(!city){
   renderer.toneMapping=T.ACESFilmicToneMapping
   renderer.toneMappingExposure=1.04
  }
  document.body.classList.toggle('city',city)
  $('city').setAttribute('aria-pressed',String(city))
  $('studio').setAttribute('aria-pressed',String(!city))
  controls.maxPolarAngle=Math.PI*.98
  renderer.shadowMap.needsUpdate=dirty=true
 }
 $('city').onclick=()=>environment(true)
 $('studio').onclick=()=>environment(false)
 $('studioPlay').onclick=play
 $('leaveFilm').onclick=studio
 document.addEventListener('pointermove',()=>{if(cinematic)chrome()})
 document.addEventListener('focusin',()=>{if(cinematic)chrome()})
 canvas.addEventListener('click',()=>{
  if(mixPanel?.visible){mixPanel.close(true);return}
  if(cinematic&&!filming)play()
 })
 slider.oninput=()=>showAll(+slider.value/10000)
 $('reset').onclick=()=>{rotate(false);follow(true);if(bird.root&&bird.close)bird.select(editions[edition].falcon);else fit(true)}
 $('front').onclick=()=>{rotate(false);follow(false);fit(true,true)}
 function rotate(on){
  if(on){follow(false);inspectHand.clear()}
  controls.autoRotate=on
  $('orbit').setAttribute('aria-pressed',on+'');dirty=true
 }
 $('orbit').onclick=()=>rotate(!controls.autoRotate)
 $('wire').onclick=()=>{
  const on=$('wire').getAttribute('aria-pressed')==='false'
  $('wire').setAttribute('aria-pressed',on+'')
  for(const m of materials)m.wireframe=on
  dirty=true
 }
 if(!document.fullscreenEnabled){$('expand').style.display='none';document.querySelector('.rule').style.display='none'}
 $('expand').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch(e){console.warn(e)}}
 document.addEventListener('fullscreenchange',()=>$('expand').setAttribute('aria-label',document.fullscreenElement?'Exit fullscreen':'Fullscreen'))
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)toggle(false)})
 function refreshPose(reframe=false){
  bear.restore()
  poseRig.updateMatrixWorld(true)
  updateBearCollars(poseRig)
  bear.apply(poseRig,{pose:true})
  const bounds=measure(true,poseRig)
  shadow.position.y=Math.min(0,bounds.center.y-bounds.size.y*.5)-.009
  $('count').textContent=bounds.poly.toLocaleString('en-US')
  poseFrame=bounds
  if(reframe&&posing)fit(true)
  else if(posing&&inspectHand.active)inspectHand.update(poseRig)
  else if(posing&&elbowAnchor){
   const pivot=poseRig.getObjectByName(elbowAnchor.name)
   if(pivot){
    const center=pivot.getWorldPosition(new V())
    const lower=elbowAnchor.lower&&poseRig.getObjectByName(elbowAnchor.lower)
    if(lower)center.lerp(lower.getWorldPosition(new V()),.5)
    const delta=new V().subVectors(center,elbowAnchor.center)
    camera.position.add(delta);controls.target.add(delta);elbowAnchor.center=center
   }
  }else if(posing&&poseAnchor&&!document.body.classList.contains('closeup')){
   // Hold the camera through small adjustments. Widen the framing if a limb
   // reaches well outside the current pose.
   const original=poseFrame
   const a=poseAnchor
   const needed=a.size.clone()
   needed.x=Math.max(a.size.x,bounds.size.x+2*Math.abs(bounds.center.x-a.center.x)-.4)
   needed.y=Math.max(a.size.y,bounds.size.y+2*Math.abs(bounds.center.y-a.center.y)-.7)
   needed.z=Math.max(a.size.z,bounds.size.z-.35)
   poseFrame={center:a.center,size:needed}
   fit()
   poseFrame=original
  }
  renderer.shadowMap.needsUpdate=true;dirty=true
 }
 // Only mask meshes for the underside draw. Keep the complete skeleton in place.
 function drawInspection(draw){
  if(!posing||elbowAnchor?.neckView!=='socket')return draw()
  const shown=new Set(),hidden=[]
  poseRig.getObjectByName('Crane').traverse(o=>shown.add(o))
  poseRig.traverse(o=>{if(o.isMesh&&o.visible&&!shown.has(o)){hidden.push(o);o.visible=false}})
  try{return draw()}finally{for(const o of hidden)o.visible=true}
 }
 function focus(nodes,elbow,hand,neckView,direction){
  if(!posing)return
  if(!nodes){fit(true);return}
  rotate(false)
  if(hand){
   elbowAnchor=null
   document.body.classList.add('closeup')
   inspectHand.show(poseRig,hand);return
  }
  inspectHand.leave()
  renderer.shadowMap.needsUpdate=true
  if(neckView){
   const pivot=poseRig.getObjectByName('Neck_gimbal')
   const center=pivot.getWorldPosition(new V())
   const below=neckView==='socket'
   const dir=below?new V(.26,-1,.48):new V(.21,-.074,1)
   const dist=Math.max(below?4.65:6.25,(below?4.5:5.45)/camera.aspect)
   elbowAnchor={name:pivot.name,center,neckView}
   document.body.classList.add('closeup')
   const damping=controls.enableDamping
   controls.enableDamping=false;controls.update()
   controls.target.copy(center);if(!below)controls.target.y+=.235
   camera.position.copy(controls.target).addScaledVector(dir.normalize(),dist)
   controls.update();controls.enableDamping=damping;dirty=true;return
  }
  const box=new B()
  for(const node of nodes)node.traverseVisible(o=>{
   if(o.isMesh)box.union(scratch.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
  })
  if(box.isEmpty())return
  const center=box.getCenter(new V()),size=box.getSize(new V())
  const dir=(direction||camera.position.clone().sub(controls.target)).normalize()
  let dist=Math.max(1.4,size.y,Math.max(size.x,size.z)/camera.aspect)*3.7
  elbowAnchor=null
  if(elbow){
   // Track the middle of the link as its second pin moves with the bend.
   nodes[0].getWorldPosition(center)
   const lower=nodes.length===2?nodes[1]:null
   if(lower)center.lerp(lower.getWorldPosition(new V()),.5)
   elbowAnchor={name:nodes[0].name,lower:lower?.name,center}
   dir.set(elbow==='R'?-1:1,.16,elbow==='R'?.23:.41).normalize()
   dist=Math.max(9.2,8.2/camera.aspect)
  }
  document.body.classList.add('closeup')
  controls.target.copy(center);camera.position.copy(center).addScaledVector(dir,dist)
  controls.update();dirty=true
 }
 function switchStyle(value){
  posing=value
  $('transformMode').setAttribute('aria-pressed',String(!value))
  $('poseMode').setAttribute('aria-pressed',String(value))
  document.body.classList.toggle('posing',value)
  model.visible=!value
  poseRig.visible=value
 }
 function loading(status){
  busy=status
  if(window.filmMeta)$('loading').hidden=!status
  if(!status&&pendingSelection){
   const resume=pendingSelection
   pendingSelection=null
   queueMicrotask(resume)
  }
  for(const id of ['poseMode','transformMode','classic','modern','enamel','jumpFalcon','filmEdition'])$(id).disabled=status
 }
 async function enterPose(){
  if(posing||busy||mast)return
  releaseFalcon()
  if(selected===falconIndex)select(0,1)
  toggle(false);rotate(false);road(-1)
  loading(true)
  try{
   bear.resume()
   const next=await loadRig(editions[edition])
   next.visible=true
   if(!editor){
    poseRig=next
    editor=poseEditor(poseRig,refreshPose,focus)
   }else if(next!==poseRig){
    poseRig=next
    editor.rebind(poseRig)
   }
   ape.leave()
   switchStyle(true)
   refreshPose()
   resize();fit(true)
  }catch(e){
   console.error(e);$('poseMode').textContent='Pose unavailable'
   if(poseRig)poseRig.visible=false
  }finally{loading(false)}
 }
 const ray=new T.Raycaster(),start=new T.Vector2()
 canvas.addEventListener('pointerdown',e=>{start.set(e.clientX,e.clientY)})
 canvas.addEventListener('pointerup',e=>{
  if(inspectHand.active||!posing||e.button!==0||start.distanceTo(new T.Vector2(e.clientX,e.clientY))>4)return
  const rect=canvas.getBoundingClientRect()
  ray.setFromCamera(new T.Vector2((e.clientX-rect.x)/rect.width*2-1,1-(e.clientY-rect.y)/rect.height*2),camera)
  const visible=[]
  poseRig.traverseVisible(o=>{if(o.isMesh&&!o.userData.noPick)visible.push(o)})
  const hit=ray.intersectObjects(visible,false)[0]
  if(hit)editor.pick(hit.object)
 })
 function exitPose(){
  if(!posing||busy)return
  rotate(false);editor.reset();switchStyle(false)
  select(0,1);resize()
 }
 async function changeEdition(choice){
  if(busy)return
  const inFilm=cinematic,request=++swapRequest
  pendingEdition=''
  if(edition===choice)return
  if(!inFilm&&notice.textContent)notice.textContent=''
  if(inFilm){pendingEdition=choice;chrome()}
  else loading(true)
  try{
   const entry=editions[choice]
   let nextCast=null
   if(inFilm){
    // Keep rendering the current take while the other skin loads. A second
    // click cancels the pending choice even on a slow first connection.
    if(production)nextCast=await library.prepare(filmId,choice)
    if(!entry.assembly)await loadAnimation(entry)
    if(request!==swapRequest||!cinematic)return
    leaveTake()
   }else await Promise.all([loadAnimation(entry),posing?loadRig(entry):null])
   const restoreMast=mast&&window.mastodonView
   releaseMastodon()
   const restoreDock=!!docked
   releaseFalcon()
   assignAnimation(entry)
   edition=choice
   selectScore()
   if(inFilm){
    production=nextCast
    prepareTake()
    seek(progress,true)
    syncRoute()
   }else if(restoreMast){
    selectMastodon(restoreMast,progress,mastJoints.holdShield)
    if(playing)lastTime=performance.now()
   }else if(posing){
    poseRig.visible=false
    model.visible=false
    poseRig=entry.rig;poseRig.visible=true
    editor.rebind(poseRig)
   }else{
    select(selected,progress,true)
    if(restoreDock)mountFalcon()
    if(playing)lastTime=performance.now()
   }
   $('classic').setAttribute('aria-pressed',String(edition==='Classic'))
   $('modern').setAttribute('aria-pressed',String(edition==='Modern'))
   $('enamel').setAttribute('aria-pressed',String(edition==='Enamel'))
   renderer.shadowMap.needsUpdate=true;dirty=true
  }catch(e){console.error(e)}
  finally{
   if(request===swapRequest)pendingEdition=''
   if(!inFilm)loading(false)
   else if(cinematic)chrome()
  }
 }
 if(editions[edition].pose){
  $('switch').hidden=false
  $('poseMode').onclick=enterPose
  $('transformMode').onclick=exitPose
  $('jumpFalcon').onclick=()=>{
   if(busy)return
   openModel(falconIndex,true)
   document.querySelector('[data-bird="Forward"]').focus({preventScroll:true})
  }
 }
 if(editions.Modern.pose){
  document.body.classList.add('dual')
  $('edition').hidden=false
  $('classic').onclick=()=>changeEdition('Classic')
  $('modern').onclick=()=>changeEdition('Modern')
  $('enamel').onclick=()=>changeEdition('Enamel')
 }
 document.addEventListener('keydown',e=>{
  if(window.publicWatch&&!cinematic)return
  if(cinematic){
   chrome()
   if(e.key==='Escape'&&mixPanel?.visible){e.preventDefault();mixPanel.close(true);return}
   if(e.target===filmTitle)return
   if(e.key==='Escape'){e.preventDefault();studio();return}
   if(e.key.toLowerCase()==='m'&&music){e.preventDefault();sound.click();return}
   if(mixPanel?.contains(e.target))return
   if(!window.publicWatch&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();showAll(progress+(e.key==='ArrowRight'?1:-1)/reel.duration);return}
   if(e.code==='Space'&&e.target!==$('leaveFilm')&&e.target!==sound&&e.target!==filmEdition){e.preventDefault();play()}
   return
  }
  if(posing&&e.ctrlKey&&e.key.toLowerCase()==='z'){e.preventDefault();editor.undo();return}
  if(posing&&e.key==='Escape'){exitPose();return}
  if(e.ctrlKey||e.altKey||e.metaKey||e.repeat)return
  if(e.key.toLowerCase()==='c'){environment(!cityView);return}
  if(!posing&&e.code==='Space'&&(e.target.tagName!=='BUTTON'||e.target.closest('#go,#chapters'))){e.preventDefault();if(playing)play();else $('go').click()}
  if(!posing&&/^[0-6]$/.test(e.key))buttons[Number(e.key)].click()
  for(let key in binding)if(binding[key]===e.key.toLowerCase())$(key).click()
 })
 function sizeStage(){
  const {clientWidth:w,clientHeight:h}=stage
  if(!w||!h)return false
  camera.aspect=w/h;camera.updateProjectionMatrix()
  if(renderer.getSize(new T.Vector2()).equals(new T.Vector2(w,h))===false)renderer.setSize(w,h,false)
  return true
 }
 function resize(){
  if(!sizeStage()){pendingFit={front:flat};return}
  if(cinematic&&take)seek(progress)
  else fit()
 }
 controls.addEventListener('change',()=>dirty=true)
 controls.addEventListener('start',()=>{rotate(false);if(!posing&&!selected)follow(false)})
 resize();new ResizeObserver(resize).observe(stage)
 select(0,1)
 if(window.publicWatch)await screen(filmRoute(window.publicWatch),true)
 else if(filming)await screen(filmRoute(location.hash),false)
 else{
  environment(true)
  if(location.hash.startsWith('#watch-mastodon'))returnView=filmRoute(location.hash)==='mastodon'?'ninja-arms':'ninja-cannons'
  if(/^#watch(?:-ninja|-falcon|-thunder|-tiger|-mega-tiger|-mastodon|-mastodon-cannons)?(?:-classic|-modern|-enamel)?$/.test(location.hash))await screen(filmRoute(location.hash),false)
  else if(mastodonViews.includes(location.hash.slice(1)))window.openMastodon(location.hash.slice(1))
  else if(armViews.includes(location.hash))await inspectArm(location.hash)
  else if(location.hash==='#bear')openModel(bearIndex)
  else if(location.hash==='#falcon')openModel(falconIndex,true)
  else if(/^#(classic-)?(neck|socket)$/.test(location.hash)){
   environment(false)
   await enterPose()
   editor?.inspectNeck(location.hash.endsWith('socket')?'socket':'neck')
  }
  else if(location.hash==='#wolf'||location.hash==='#classic'){
   environment(false)
   await enterPose()
   if(editor){
    editor.inspectWolf()
    if(edition!=='Classic')inspectHand.startup()
   }
  }
 }
 function streetLimit(targetY,distance){
  const h=(targetY-.22)/Math.max(.1,distance)
  return Math.PI/2+Math.asin(T.MathUtils.clamp(h,-.98,.95))
 }
 function tick(now){
  if(playing&&!busy){
   if(now-lastTime>75 && ++stalls===3)quality(true)
   const expected=progress+Math.max(0,(now-lastTime)*.001)/activeDuration()
   const clock=cinematic&&music&&!audioBlocked?trackMix.time():null
   const next=clock===null?expected:Math.max(progress,(clock-audioStart())/reel.duration)
   if(next!==progress)seek(next)
   if(progress>=1)toggle(false)
   lastTime=now
  }
  if(!cinematic){
   if(cityView)controls.maxPolarAngle=streetLimit(controls.target.y,controls.getDistance())
   controls.update(Math.min(.1,(now-prevTime)*.001))
   if(cityView&&camera.position.y<.12){camera.position.y=.12;camera.lookAt(controls.target)}
  }
  prevTime=now
  if(dirty){
   if(cinematic)drawMovie()
   else{
    const root=posing?poseRig:mast?.root||bird.root||model
    if(cityView)feature??=createFilm(renderer,camera,scene,model)
    const target=cityView?feature.set:scene
    if(root.parent!==target){target.add(root);renderer.shadowMap.needsUpdate=true}
    drawInspection(()=>inspectHand.present(()=>{
     if(cityView)feature.inspect(root,posing||mast?15:selected?5:progress*15,controls,!posing&&!selected&&(!mast||mast.joined))
     else if(renderer.shadowMap.needsUpdate)paint(lean)
     inspectHand.render(renderer,target)
    }))
   }
   dirty=false
  }
  requestAnimationFrame(tick)
 }
 meta()
 if(filming){
  // Exact production frames use the same sampler, cameras and street lighting.
  window.renderMovieFrame=seconds=>{
   seek(T.MathUtils.clamp(seconds/reel.duration,0,1))
   drawMovie()
   return canvas.toDataURL('image/jpeg',.94).split(',')[1]
  }
 }else tick(performance.now())
 $('loading').hidden=true
 if(window.publicWatch)document.documentElement.classList.remove('public-loading')
}
watchRelease()
boot().catch(err=>{
 console.error(err)
 if(window.publicWatch)document.documentElement.classList.remove('public-loading')
 $('loading').hidden=false
 $('fetchProgress').hidden=true
 $('fetchText').textContent=err.message==='Bear Gen 2 could not load'?err.message+'. Check your connection and try again.':/webgl/i.test(String(err))?'Enable WebGL 2 in your browser to view the 3D models.':'The models could not load. Check your connection and try again.'
 $('retry').hidden=false
 $('retry').onclick=()=>location.reload()
})

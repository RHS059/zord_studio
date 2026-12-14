// Check contact in the moving street frame and through the shortened
// Falcon cut. Geometry and animation are the same ones served to the viewer.
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {Box3,Group,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {ninjaRoad} from './sequence.js'
import {choreography} from './choreography.js'
import {bindFalcon} from './falcon.js'
import {wallSet} from './wall-set.js'
import {falconCut,falconFinale} from './finale.js'

const json=file=>JSON.parse(readFileSync(file))
const timeline=json('src/timeline.json'),catalog=json('src/scene-index.json')
const reel=compileTimeline(timeline),edit=falconCut(reel),travel=ninjaRoad(timeline)
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
async function load(key){
 const {scene,plugin}=stageViews(catalog,key,chunks)
 delete scene.images
 delete scene.textures
 scene.materials=scene.materials.map(()=>({}))
 return new GLTFLoader().register(plugin).parseAsync(scene,'')
}
for(const [key,birdKey] of [['asset','falconClassic'],['modernAsset','falconModern'],['enamelAsset','falconEnamel']]){
 const {scene,animations}=await load(key)
 const run=choreography(scene,timeline,animations)
 const node=n=>scene.getObjectByName(n)
 const pos=n=>new Vector3().setFromMatrixPosition(node(n).matrixWorld)
 const extent=name=>{
  const box=new Box3()
  node(name).traverseVisible(o=>{if(o.isMesh)box.union(new Box3().setFromObject(o,true))})
  return box
 }
 const sample=(film,f)=>{
  const s=film.at(f/24)
  run(s,s.clock)
  scene.updateMatrixWorld(true)
  return s
 }
 for(const [film,trim] of [[reel,0],[edit,190]]){
  // The palm stops in street space before transferring the load to the
  // rear pair. Sampling subframes also checks deterministic interpolation.
  for(const [start,mid,end] of [[69.25,76.27,78.025],[118.91,126.242,128.075]]){
   for(const [part,from,to] of [['Palm_fold',start,mid],['Ankle',mid,end]]){
    let last
    for(let f=from;f<to;f+=.25){
     const s=sample(film,f)
     const z=pos(part+'_•_R').z+travel(s)
     if(last!==undefined)assert.ok(Math.abs(z-last)<.0001,key+' Frog '+part+' sliding at '+f)
     last=z
    }
   }
  }
  const heights=[1039,1040,1041,1048,1049].map(f=>{
   sample(film,f-trim)
   return pos('Frog').y
  })
  const [a,b,c,d,e]=heights
  assert.ok(a-b>.15&&Math.abs((b-c)-(a-b))<.03&&Math.abs(d-e)<.02,key+' discontinuous compression')
  // Each animal now pushes off masonry. Measure the planted side of
  // its real meshes, then the inward rebound and the falling shoulder.
  for(const [name,sign,start,lift,lock] of [['Ape',-1,1095,1121,1145],['Wolf',1,1143,1161,1184]]){
   let lastTouch=-Infinity,highest=-Infinity,release,climb=0
   for(let f=start;f<=lock;f++){
    sample(film,f-trim)
    const box=extent(name),p=pos(name)
    const gap=wallSet.x-(sign<0?-box.min.x:box.max.x)
    if(gap<.04)lastTouch=f
    if(f===start)climb=p.y
    if(f===lift){
     assert(lastTouch>=lift-1,key+' '+name+' airborne before wall kick')
     assert(p.y-climb>2.5,key+' '+name+' missing climb')
     release=p
    }
    if(f>lift)highest=Math.max(highest,p.y)
    if(f===lift+6)assert(sign*(release.x-p.x)>.5&&p.y>release.y,key+' '+name+' push direction')
    if(f===lock)assert(highest-p.y>.45&&highest-release.y>.35,key+' '+name+' falling arm arc')
   }
  }
 }
 const rig=bindFalcon(scene,(await load(birdKey)).scene)
 rig.classic=key==='asset'
 const root=new Group()
 root.add(scene)
 const dock=falconFinale({model:scene,rig,root})
 let planted,previousY,maxDrop=0,maxGap=0
 for(let f=70;f<=240;f++){
  dock(sample(edit,1105+f),16/9)
  root.updateMatrixWorld(true)
  if(f<=90){
   const feet=['R','L'].map(side=>pos('Ankle_•_'+side))
   planted??=feet
   for(let i=0;i<2;i++)assert.ok(planted[i].distanceTo(feet[i])<.0001,key+' Falcon launch slip at '+f)
  }
  if(f>=158){
   const plate=new Vector3(0,.046,rig.classic?-1.058:-1.049).applyMatrix4(node('Bear').matrixWorld)
   const disk=new Vector3(0,-.734,.387).applyMatrix4(rig.body.matrixWorld)
   maxGap=Math.max(maxGap,plate.distanceTo(disk))
   if(f<=165)maxDrop=Math.max(maxDrop,previousY-pos('Bear').y)
  }
  previousY=pos('Bear').y
 }
 assert.ok(maxGap<.0001,key+' medallion drift '+maxGap)
 assert.ok(maxDrop>.06&&maxDrop<=.14,key+' excessive docking velocity '+maxDrop)
 console.log(key,'both cuts grounded, arm launches staggered, dock drift',maxGap.toFixed(6),'peak recoil',maxDrop.toFixed(4))
}

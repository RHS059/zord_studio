// Sample both films against the shipped GLB geometry. Image decoding is
// unnecessary for the contact, camera and timeline checks.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Box3,Matrix4,PerspectiveCamera,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {filmRoad} from './sequence.js'
import {choreography} from './choreography.js'
import {installBearCollars,updateBearCollars} from './bear-collars.js'
import {createMastodon} from './mastodon.js'
import {checkMastodonFit} from './mastodon-fit-check.mjs'
import {seat,foldAt} from './mastodon-timing.mjs'
import {mastodonCues} from './mastodon-cues.mjs'
import {mastodonStage,mastodonCut} from './mastodon-film.js'

const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json')
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const timeline=json('src/timeline.json'),reel=compileTimeline(timeline),distance=filmRoad(timeline)
const films=['arms','cannons'].map(mode=>[mode,mastodonCut(reel,mode)])
const cast=['Ape','Bear','Crane','Wolf','Frog']
for(const [mode,film] of films){
 assert.equal(film.frameCount,1345)
 assert.equal(film.duration,reel.duration)
 assert.equal(film.shots.at(-1).endFrame,1345)
 if(mode==='arms'){
  assert.equal(film.at(1216/24).id,'mastodon-grip')
  assert.equal(film.at(1247/24).id,'mastodon-left-grip')
  assert(!film.chapters.some(([title])=>/shield/i.test(title)))
 }
 for(let f=0;f<=1345;f++){
  const take=film.at(f/24)
  assert.equal(film.shots[take.index].id,take.id)
  assert(Math.abs(distance(take)-distance(reel.at(f/24)))<1e-6)
  assert(!take.id.startsWith('falcon-'))
  if(mode==='arms'){
   assert(!take.visible.some(n=>n==='Ape'||n==='Wolf'))
   assert(!/^(ape|wolf)-/.test(take.id))
   assert.equal(take.gloves,false)
  }else if(f>=1076&&f<1184)assert.equal(take.id,'arms-lock')
 }
}

const camera=new PerspectiveCamera(22,1,.02,350)
const point=new Vector3(),mvp=new Matrix4(),vp=new Matrix4()
function inspect(root,shot,aspect){
 camera.aspect=aspect
 camera.position.copy(shot.position)
 camera.lookAt(shot.target)
 camera.rotateZ(shot.roll||0)
 camera.fov=shot.fov
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
 vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
 let footprint=0
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  mvp.multiplyMatrices(vp,o.matrixWorld)
  const attr=o.geometry.attributes.position
  for(let i=0;i<attr.count;i++){
   point.fromBufferAttribute(attr,i).applyMatrix4(mvp)
   footprint=Math.max(footprint,Math.abs(point.x),Math.abs(point.y))
  }
 })
 assert(footprint<1&&footprint>.08,'subject clipped or missing at aspect '+aspect+' (extent '+footprint+')')
}

for(const [key,edition] of [['asset','Classic'],['modernAsset','Modern'],['enamelAsset','Enamel']]){
 const {scene:data,plugin}=stageViews(catalog,key,chunks)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene:model,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 installBearCollars(model)
 const run=choreography(model,timeline,animations)
 const node=name=>model.getObjectByName(name)
 const rig=createMastodon(edition),stage=mastodonStage({model,rig})
 const meshes=[]
 rig.root.traverse(o=>{if(o.isMesh)meshes.push(o)})
 for(const [mode,film] of films){
  for(const f of [946,950,960,983,995])assert.equal(foldAt(f,mode),.78)
  let current,parked
  const palm=rig.root.getObjectByName('Mastodon L • Palm grip')
  const handle=rig.head.getObjectByName('Mastodon • shield handle')
  const center=o=>o.getWorldPosition(new Vector3())
  function sample(f,aspect=16/9,joints){
   const take=film.at(f/24)
   take.travel=distance(take)
   for(const name of cast)node(name).visible=!take.visible||take.visible.includes(name)
   run(take,take.clock)
   model.updateMatrixWorld(true)
   updateBearCollars(model)
   const shot=stage(take,aspect,joints)
   current=take
   if(f>=909&&f<=952){
    for(const item of [node('Bear'),rig.root]){
     const y=new Box3().setFromObject(item,true).min.y
     assert(Math.abs(y)<.002,item.name+' missed the street at '+f+' ('+y+')')
    }
   }
   if(f>=seat&&take.id!=='frog-rise'){
    const anchor=mode==='arms'?new Vector3(0,0,0):new Vector3(0,.146,-1.12)
    const pin=node('Bear').localToWorld(new Vector3(0,.52,0).add(anchor))
    assert(pin.distanceTo(rig.root.localToWorld(anchor))<1e-6)
    if(f>=1087)for(const side of ['R','L']){
     const sole=new Box3().setFromObject(node('Ankle_•_'+side),true)
     assert(Math.abs(sole.min.y)<.002,edition+' foot lifted at '+f)
    }
    assert(meshes.every(o=>o.visible),'lost donor casting at '+f)
    if(mode==='arms'&&f>=995&&f<1045){
     const floor=new Box3().setFromObject(rig.head,true).min.y
     assert(floor>=-1e-6,'Detached head went through the street at '+f+' ('+floor+')')
    }
    if(mode==='arms'&&f>=1045){
     if(joints?.holdShield){
      assert(center(palm).distanceTo(center(handle))<1e-6,'With Ninja lost the held bar')
     }else{
      // The street stays fixed while the Bear lifts and turns. Check
      // the true bottom vertex and every axis through reverse seeks.
      const floor=new Box3().setFromObject(rig.head,true).min.y
      assert(Math.abs(floor)<1e-6,'Shield left the street at '+f+' ('+floor+')')
      assert(center(palm).distanceTo(center(handle))>1,'Film picked up the shield at '+f)
      parked??=rig.head.matrixWorld.clone()
      assert(parked.elements.every((x,i)=>Math.abs(x-rig.head.matrixWorld.elements[i])<1e-6),
       'Parked head moved with Bear at '+f)
     }
     for(const [arm,s] of [[rig.left,1],[rig.right,-1]]){
      const end=arm.localToWorld(new Vector3(-s,0,0))
      assert(end.distanceTo(rig.root.localToWorld(new Vector3(1.56*s,0,0)))<1e-5)
     }
    }
   }
   return shot
  }
  if(edition==='Modern'){
   const donors=cast.map(node)
   for(let f=909;f<=1345;f+=f<seat||f>=1120&&f<1185?.25:1){
    sample(f)
    if(current.id!=='frog-rise')checkMastodonFit(rig.root,donors,mode,f,f>=seat)
   }
   const soles=[]
   rig.root.traverse(o=>{if(o.name==='Mastodon • sole')soles.push(o)})
   assert.equal(soles.length,4)
   // Verify actual rigid contact patches against the musical cue and dust,
   // including the acceleration and the road scroll across the Formation cut.
   const track=mastodonCues([])[mode==='arms'?'mastodon':'mastodon-cannons']
   for(const cue of track.filter(c=>c.id==='Tread-Mastodon'||c.id==='Piston-Mastodon')){
    const f=cue.at*24
    sample(f)
    const puff=current.mastodonDust?.find(d=>Math.abs(d.born-f)<1e-5)
    assert(puff,'Missing dust at '+f)
    const foot=soles.find(o=>{
     const center=o.getWorldPosition(point)
     return Math.abs(center.x-puff.x)+Math.abs(center.z-puff.z)<1e-5
    })
    assert(foot,'Piston dust drift at '+f)
    assert(Math.abs(new Box3().setFromObject(foot,true).min.y)<1e-5,'Piston SFX off contact at '+f)
   }
  }
  const pose=()=>meshes.flatMap(o=>o.matrixWorld.elements)
  sample(1345)
  const final=pose()
  if(mode==='arms'){
   for(const curl of [0,.5,1]){
    sample(1345,16/9,{curl,holdShield:true})
    // Classic uses the original toy's different bearing surface. The
    // shoulder witness in checkMastodonFit is for the two modern shells.
    checkMastodonFit(rig.root,cast.map(node),mode,1345,edition!=='Classic')
   }
   sample(1345)
   assert.deepEqual(pose(),final,'Held option leaked into normal playback')
  }
  for(let f=seat;f<1345;f+=3)sample(f)
  for(const aspect of [16/9,.45]){
   for(const f of [700,819,1325,1345])inspect(model,sample(f,aspect),aspect)
   // The shield and the hinged tank accessories sweep out between poses.
   for(const [start,end] of [[909,959],[995,1075],mode==='arms'?[1076,1183]:[1205,1256]])
    for(let f=start;f<=end;f+=edition==='Modern'?1:4)inspect(rig.root,sample(f,aspect),aspect)
  }
  sample(729)
  sample(0)
  sample(1345)
  assert.deepEqual(pose(),final,'pose changed after scrubbing')
  stage(null)
  assert.equal(rig.root.parent,null)
  run(null)
  console.log(edition,mode,'• grounded, donor geometry preserved, camera and seek checks passed')
 }
}

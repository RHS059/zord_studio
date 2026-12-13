// Run from the project root with node src/test-wall-climb.mjs.
// Sample the two edits independently against the release rigs. The only
// replacements are canvas artwork and image decoding, neither affects poses.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {filmRoad} from './sequence.js'
import {falconCut} from './finale.js'
import {choreography} from './choreography.js'
import {city} from './city.js'
import {wallSet,installWallSet} from './wall-set.js'
import {filmCamera} from './camera.js'

const noop=()=>{},gradient=()=>({addColorStop:noop})
globalThis.document={createElement(){
 const canvas={}
 const context=new Proxy({
  canvas,createLinearGradient:gradient,createRadialGradient:gradient,
  getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
 },{get:(o,k)=>o[k]??noop})
 canvas.getContext=()=>context
 return canvas
}}
const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json')
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const timeline=json('src/timeline.json'),reel=compileTimeline(timeline),edit=falconCut(reel)
const travel=filmRoad(timeline),shot=reel.at(1085/24)
assert.equal(shot.id,'arms-lock')
assert.equal(shot.frame,1076)
assert.equal(shot.endFrame,1184)
assert.equal(edit.frameCount,1345)
assert.equal(reel.frameCount,1345)
const camera=new T.PerspectiveCamera(22,16/9,.02,350)
const town=new T.Scene()
const street=city(town,{capabilities:{getMaxAnisotropy:()=>4}},camera)
const shadows=installWallSet(town.getObjectByName('Downtown avenue'),travel(reel.at(reel.duration)))
const V=T.Vector3,actors=[
 {name:'Ape',sign:-1,first:1095,kick:1121,lock:1145,mount:[-1.98,-.68,0],
  contacts:{1095:[0],1105:[1],1115:[0],1121:[2,3]},
  pads:['Ape__forearm_R','Ape__forearm_L','Ape__shin_R','Ape__shin_L']},
 {name:'Wolf',sign:1,first:1143,kick:1161,lock:1184,mount:[1.39,.52,0],
  contacts:{1143:[0],1147:[3],1151:[0],1155:[3],1159:[0,2,3],1161:[1,2,3]},
  pads:['Carpal_hinge','Carpal_hinge001','Rear_hock','Rear_hock001']}
]
const xyz=new V(),triangle=new T.Matrix4(),vp=new T.Matrix4()
function extent(meshes,sign,project=false){
 let best=-Infinity,index=-1,low=Infinity,hi=-Infinity,left=Infinity,right=-Infinity
 const touch=new V()
 for(const [o,idx] of meshes){
  const m=project?triangle.multiplyMatrices(vp,o.matrixWorld):o.matrixWorld
  const attr=o.geometry.attributes.position
  for(let i=0;i<attr.count;i++){
   xyz.fromBufferAttribute(attr,i).applyMatrix4(m)
   if(sign*xyz.x>best){best=sign*xyz.x;touch.copy(xyz);index=idx}
   if(xyz.x<left)left=xyz.x
   if(xyz.x>right)right=xyz.x
   if(xyz.y<low)low=xyz.y
   if(xyz.y>hi)hi=xyz.y
  }
 }
 return {gap:wallSet.x-best,index,touch,low,hi,left,right}
}
function padsFor(o,actor){
 const list=[]
 o.traverseVisible(q=>{
  if(!q.isMesh)return
  let index=-1
  for(let p=q;p&&p!==o;p=p.parent){
   if(p.name.endsWith('_glove'))return
   if(index<0)index=actor.pads.indexOf(p.name)
  }
  list.push([q,index])
 })
 return list
}
const aspects=[16/9,1,.45,.36]
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:data,plugin}=stageViews(catalog,key,chunks)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const run=choreography(scene,timeline,animations),frame=filmCamera(camera,scene)
 const node=n=>scene.getObjectByName(n)
 const position=n=>new V().setFromMatrixPosition(node(n).matrixWorld)
 const reference=new Map()
 const bones=[]
 for(const name of ['Ape','Wolf','Bear','Frog','Crane'])node(name).traverse(o=>{if(!o.isMesh)bones.push(o)})
 for(const [film,trim] of [[reel,0],[edit,190]]){
  const label=key+(trim?' Falcon':' Ninja')
  function sample(f){
   const s=film.at((f-trim)/24)
   s.travel=travel(s)
   assert(Math.abs(s.clock*24-f)<1e-5,label+' cut clock '+f)
   run(s,s.clock)
   scene.updateMatrixWorld(true)
   return s
  }
  function checkPose(f){
   const values=bones.flatMap(o=>o.matrixWorld.elements)
   if(!reference.has(f))reference.set(f,values)
   else{
    const record=reference.get(f)
    const i=values.findIndex((v,j)=>Math.abs(v-record[j])>.00001)
    assert.equal(i,-1,label+' pose drift at '+f+' on '+bones[Math.floor(i/16)]?.name)
   }
  }
  function pinGap({name,mount,sign}){
   const pin=new V(sign*1.91,.52,0)
   const actual=node(name).localToWorld(pin.clone().sub(new V(...mount)))
   return actual.distanceTo(pin.add(position('Bear')))
  }
  const stats=actors.map(a=>({...a,root:node(a.name),padsHit:new Set(),touches:0,rotation:0,mesh:padsFor(node(a.name),a)}))
  const shots=new Set()
  let peakClip=0,penetration=0,step=0,heel
  for(let f=shot.frame;f<=shot.endFrame+2;f+=.5){
   const s=sample(f)
   const feet=['R','L'].map(side=>position('Ankle_•_'+side))
   if(f>=1096){
    heel??=feet
    feet.forEach((v,i)=>assert(v.distanceTo(heel[i])<.001,label+' host slid at '+f))
   }
   if(Number.isInteger(f)){
    checkPose(f)
    street(s.clock,s.travel,scene,s)
    shadows(scene,s)
    town.updateMatrixWorld(true)
   }
   for(const a of stats){
    const {root,name,sign,first,kick,lock,mesh}=a
    const id=label+' '+name+' f'+f
    const p=position(name),q=root.quaternion.clone().normalize()
    const {gap,low,index,touch}=extent(mesh,sign)
    assert(low>-.01,id+' sank into road '+low)
    assert(gap>-.015,id+' crosses wall '+gap)
    penetration=Math.max(penetration,-gap)
    if(f===shot.frame)a.start=p.x
    if(a.last){
     const d=a.last.distanceTo(p)
     assert(d<.85,id+' position discontinuity '+d)
     step=Math.max(step,2*d)
     const angle=q.angleTo(a.q)
     assert(angle<.65,id+' angular discontinuity '+angle)
     if(f>kick&&f<=lock)a.rotation+=angle
    }
    if(f===first){
     assert((p.x-a.start)*sign>2,id+' missing run to wall')
     a.startY=p.y
    }
    if(f>=first&&f<=kick&&gap<.035){
     assert(touch.y>=0&&touch.y<=wallSet.height&&Math.abs(touch.z-wallSet.z)<wallSet.width/2,id+' missed facade')
     if(index>=0)a.padsHit.add(index)
     if(Number.isInteger(f)){
      const front=town.getObjectByName(name+' • gallery facade')
      const ray=new T.Raycaster(new V(0,touch.y,touch.z),new V(sign,0,0))
      const hit=ray.intersectObject(front,false)[0]
      assert(hit&&Math.abs(hit.distance-Math.abs(touch.x))<.05,id+' no physical wall at grip')
     }
     a.touches++
    }
    // Distinguish a planted palm or paw from some other part brushing the wall.
    for(const i of a.contacts[f]||[]){
     const pad=extent(mesh.filter(([,idx])=>idx===i),sign)
     assert(Math.abs(pad.gap)<.01,id+' missed plant with '+a.pads[i]+' '+pad.gap)
     if(name==='Ape'&&f<kick){
      const other=extent(mesh.filter(([,idx])=>idx===1-i),sign)
      assert(pad.touch.y-other.touch.y>.65,id+' needs alternating high grip')
     }
    }
    if(f===kick){
     assert(p.y>a.startY+2.5,id+' insufficient wall travel '+p.y)
     a.kickY=p.y
     a.high=p.y
    }
    if(f>kick&&f<=lock)a.high=Math.max(a.high,p.y)
    // Arms flare out about the latch. The root itself rotates around the pin.
    if(f>=lock){
     const residual=pinGap(a)
     assert(residual<.012,id+' shoulder gap '+residual)
    }
    if(f===lock){
     assert(a.high-a.kickY>.35&&a.high-p.y>.35,id+' missing launch arc')
     assert(a.rotation>4.6,id+' no backflip '+a.rotation)
     assert(a.touches>(kick-first)*1.3,id+' sparse support '+a.touches)
     assert(a.padsHit.size>=2,id+' missing alternating contacts')
    }
    a.last=p
    a.q=q
   }
   if(!Number.isInteger(f))continue
   for(const aspect of aspects){
    camera.aspect=aspect
    const cut=frame(s.t,s)
    const id=label+' camera '+aspect+' f'+f
    assert(cut?.cut,id+' absent cut')
    shots.add(cut.cut)
    camera.position.copy(cut.position)
    camera.up.set(0,1,0);camera.lookAt(cut.target)
    camera.rotateZ(cut.roll||0);camera.fov=cut.fov
    camera.updateProjectionMatrix();camera.updateMatrixWorld()
    vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
    assert(camera.position.y>.15&&Math.abs(camera.position.x)<wallSet.x,id+' inside scenery')
    for(const a of stats){
     if(!cut.cut.toLowerCase().includes(a.name.toLowerCase())&&!/split/i.test(cut.cut))continue
     const {left,right,hi,low}=extent(a.mesh,a.sign,true)
     const clip=Math.max(-left,right,hi,-low)
     peakClip=Math.max(peakClip,clip)
     assert(clip<.97,id+' crops '+a.name+' '+clip)
    }
   }
  }
  assert.deepEqual([...shots],['split','ape-climb','ape-flip','ape-lock','wolf-run','wolf-flip','wolf-lock'],label+' shot order')
  for(const a of actors){
   // Subtract the root flip. A rigid airborne animal would have no change
   // in these pad positions, even through a full turn.
   const localPads=f=>{
    sample(f)
    return a.pads.map(n=>node(a.name).worldToLocal(position(n)))
   }
   const start=localPads(a.kick),flight=localPads(a.kick+6),closed=localPads(a.lock-4),end=localPads(a.lock)
   const distance=(x,y)=>x.reduce((d,v,i)=>d+v.distanceTo(y[i]),0)
   assert(distance(start,flight)>.4&&distance(flight,end)>.4&&distance(closed,end)<.04,label+' missing midair fold on '+a.name)
   let before,loaded
   for(let age=0;age<=14;age+=.5){
    sample(a.lock+age)
    assert(pinGap(a)<.001,label+' '+a.name+' unseated at +'+age)
    if(age===0)before=position('Bear').y
    if(age===4)loaded=position('Bear').y
   }
   assert(before-loaded>.06&&position('Bear').y-loaded>.03,label+' missing weight transfer on '+a.name)
  }
  for(let f=shot.endFrame;f>=shot.frame;f-=3){sample(f);checkPose(f)}
  console.log(label,shots.size,'shots,',stats.map(a=>a.name+' '+a.padsHit.size+' pads, '+Math.round(a.rotation*180/Math.PI)+'°').join(', '),
   'worst penetration',penetration.toFixed(5),'max travel/frame',step.toFixed(3),'peak NDC',peakClip.toFixed(3))
 }
}

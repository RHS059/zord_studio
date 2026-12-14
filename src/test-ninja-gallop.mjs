// Physical acceptance for the one continuous Wolf crossing. The loaded
// material point of a rocking foot is not the moving carpal pivot.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {Group,Matrix4,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'
import {ninjaRoad,filmRoad} from './sequence.js'
import {bridge} from './bridge.js'
import {wolfLeap} from './ninja-steps.js'

const json=p=>JSON.parse(readFileSync(p))
const data=json('src/timeline.json'),catalog=json('src/scene-index.json')
const reel=compileTimeline(data),road=ninjaRoad(data),legacy=filmRoad(data)
const packs=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const city=new Group(),set=bridge(city)
const track=city.getObjectByName('Ninja viaduct and glass tower')
const steel=track.children[0],m=new Matrix4()
let lip=-Infinity
for(let i=0;i<steel.count;i++){
 steel.getMatrixAt(i,m)
 const a=m.elements
 if(a[0]>3&&Math.abs(a[13]+a[5]*.5-4)<1e-5)lip=Math.max(lip,a[14]+a[10]*.5)
}
assert.ok(Math.abs(lip-wolfLeap.edge)<1e-5,'wrong physical deck length')
for(let f=0;f<1345;f+=.5){
 const s=reel.at(f/24)
 for(const other of [{...s,falconTime:null},{...s,mastodon:'cannons'}]){
  assert.equal(road(other),legacy(other))
  set(other)
  assert.equal(track.visible,false)
 }
 set(s)
 assert.equal(track.visible,f>=267&&f<453)
 if(track.visible)assert.ok(Math.abs(road(s)-road(reel.at(267/24)))<1e-7,'drifting street')
 if(f>=822)assert.equal(road(s),legacy(s))
}

for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:source,plugin}=stageViews(catalog,key,packs)
 delete source.images;delete source.textures
 source.materials=source.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(source,'')
 const run=choreography(scene,data,animations),node=n=>scene.getObjectByName(n)
 const wolf=node('Wolf'),pos=o=>new Vector3().setFromMatrixPosition(o.matrixWorld)
 const sample=f=>{
  const s=reel.at(f/24)
  run(s,s.clock);wolf.updateWorldMatrix(true,true)
  return road(s)
 }
 run({id:'neutral',t:5},5);wolf.updateWorldMatrix(true,true)
 const axis=new Vector3(-1,0,0)
 const legs=['Foreleg_R','Foreleg_L','Haunch_L','Haunch_R'].map(node)
 const pads=['Carpal_hinge','Carpal_hinge001','Rear_hock001','Rear_hock'].map(node)
 const pins=[...legs,...pads].map(o=>({
  o,q:o.quaternion.clone().normalize().invert(),lane:pos(o).x-pos(wolf).x,
  axis:axis.clone().applyQuaternion(o.getWorldQuaternion(new Quaternion()).invert())
 }))
 const vector=new Vector3()
 function support(pad){
  const p=new Vector3(0,Infinity,0)
  pad.traverseVisible(o=>{
   if(!o.isMesh)return
   const a=o.geometry.attributes.position
   for(let i=0;i<a.count;i++){
    vector.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
    if(vector.y<p.y)p.copy(vector)
   }
  })
  return p
 }
 let count=0,maxSlip=0,maxError=0,maxLane=0,maxJoint=0
 for(const [start,stop] of [[267,453],[696,822]]){
  let last
  const history=new Map()
  for(let f=start;f<stop;f+=.5){
   const d=sample(f),root=pos(wolf)
   root.z+=d
   const world=wolf.getWorldPosition(vector)
   const angles=pins.map(({o,q,lane,axis},i)=>{
    maxLane=Math.max(maxLane,Math.abs(pos(o).x-world.x-lane))
    const local=q.clone().multiply(o.quaternion).normalize()
    assert.ok(new Vector3(local.x,local.y,local.z).cross(axis).length()<1e-5,o.name+' twist at '+f)
    if(last)maxJoint=Math.max(maxJoint,local.angleTo(last.angles[i]))
    return local
   })
   if(last){
    const delta=root.clone().sub(last.root)
    assert.ok(delta.z>=-1e-6&&delta.length()<.22,'warp at '+f)
    if(f>360&&f<453)assert.ok(Math.abs(delta.z-.07)<1e-6,'velocity step at '+f)
   }
   last={root,angles}
   for(const pad of pads){
    const toe=support(pad),matrix=pad.matrixWorld.clone()
    matrix.elements[14]+=d
    const historyItem={toe,matrix,d}
    const h=f<=319?8:f<=395?4:0
    assert.ok(toe.y>h-.001,'penetration '+pad.name+' '+f)
    if(f>=360&&f<=395&&toe.y<4.00002)assert.ok(toe.z<=lip+.001,'unsupported paw at '+f)
    const [a,b]=history.get(pad)??[]
    // Follow exactly the same local sole vertex at the adjacent
    // samples. Check only loaded intervals, not approach or lift.
    if(a&&[a,b,historyItem].every(k=>Math.abs(k.toe.y-h)<.00002)){
     const local=b.toe.clone();local.z+=b.d
     local.applyMatrix4(b.matrix.clone().invert())
     // Slip is tangent to the road. As the heel rolls the same
     // vertex is legitimately higher at the adjacent samples.
     const delta=local.clone().applyMatrix4(matrix).sub(local.applyMatrix4(a.matrix))
     const slip=Math.hypot(delta.x,delta.z)
     maxSlip=Math.max(maxSlip,slip);count++
    }
    history.set(pad,[b,historyItem])
   }
  }
 }
 for(const [f,padsAtHit,h] of [[360,[0],4],[367,[2],4],[395,[2,3],4],[428,[0],0],[435,[2],0]]){
  sample(f)
  for(const i of padsAtHit){
   const toe=support(pads[i])
   maxError=Math.max(maxError,Math.abs(toe.y-h))
   if(f===395)assert.ok(toe.z<lip&&toe.z>lip-.15,'takeoff not at edge')
  }
 }
 sample(417)
 for(const p of pads)assert.ok(support(p).y>2.8&&support(p).y<3.6,'cut must occur in free flight')
 assert.ok(maxError<.001&&maxLane<1e-5&&count>500)
 assert.ok(maxJoint<.17,'excessive hinge step '+maxJoint)
 console.log(key,{count,maxSlip,maxError,maxLane,maxJoint})
 assert.ok(maxSlip<.001,'loaded paw slip '+maxSlip)
}

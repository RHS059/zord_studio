// Project every visible vertex through the three contact shots. Omit maps
// in this CPU check so the GLTFLoader does not need a browser image decoder.
import {stageViews} from './scene.mjs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'
import {compileTimeline} from './timeline.mjs'
import {choreography} from './choreography.js'

import {Vector3,PerspectiveCamera,Matrix4,Group,Box3} from 'three'
import {filmCamera} from './camera.js'
import {dust} from './dust.js'
import {roadDistance} from './sequence.js'

// Skip only the canvas artwork of the unrelated closing sun wheel.
globalThis.Path2D=class {}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({
 canvas:{},createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})
},{get:(o,k)=>o[k]??(()=>{})})})}
const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json')
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const timeline=json('src/timeline.json'),reel=compileTimeline(timeline)
const arms=timeline.shots.find(s=>s.id==='arms-lock'),helmet=timeline.shots.find(s=>s.id==='head-lock')
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:parsed,plugin}=stageViews(catalog,key,chunks)
 if(parsed.materials)parsed.materials=parsed.materials.map(()=>({}))
 delete parsed.images
 delete parsed.textures
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(parsed,'')
 const run=choreography(scene,timeline,animations)
 const node=n=>scene.getObjectByName(n), pos=n=>new Vector3().setFromMatrixPosition(node(n).matrixWorld)
 const camera=new PerspectiveCamera(22,1,.02,350)
 const shotCamera=filmCamera(camera,scene)
 const angles=[16/9,1,.45,.36], p=new Vector3(), vp=new Matrix4(), mvp=new Matrix4()
 const effectsRoot=new Group(), update=dust(effectsRoot,null,camera,scene)
 const gravel=effectsRoot.getObjectByName('Asphalt chips'), dustMesh=effectsRoot.getObjectByName('Suspended road dust')
 // The launch frames also drive the effect buses in the shorter edit.
 // All three rigs leave the road at the same point in their compression.
 const cues=json('src/cues.json')
 for(const [actor,frame,end,name] of [['Bear',946,960,'bear-push'],['Frog',973,995,'frog-push']]){
  assert.equal(timeline.events.find(e=>e.id===name).frame,frame)
  for(const [cut,offset] of [['ninja',0],['falcon',190]]){
   assert.ok(cues[cut].some(e=>e.id==='Tread-'+actor&&e.zord===actor&&Math.abs(e.at*24+offset-frame)<.0001),cut+' push cue missing')
  }
  let prior=null
  for(let f=frame-3;f<end;f++){
   const s=reel.at(f/24)
   run(s,s.clock);scene.updateMatrixWorld(true)
   const floor=new Box3().setFromObject(node(actor),true).min.y
   assert.ok(floor>-.003&& (f<=frame?floor<.012:floor>.005),key+' '+actor+' wrong takeoff at '+f+' height '+floor)
   const y=pos(actor).y
   if(f>frame)assert.ok(y>prior,key+' '+actor+' lift reversal '+f)
   prior=y
   if(f===frame+3){
    const cut=shotCamera(s.t,s)
    camera.position.copy(cut.position);camera.lookAt(cut.target);camera.updateMatrixWorld()
    update(s.t,roadDistance(s.t),scene,s)
    assert.ok(gravel.count>=64,key+' no takeoff debris at '+f)
   }
  }
  const next=reel.at(995/24)
  run(next,next.clock);scene.updateMatrixWorld(true)
  const step=pos(actor).y-prior
  assert.ok(step>0&&step<(actor==='Bear'?.65:.19),key+' displaced between takes '+actor+' '+step)
 }
 const feet=[],height=[],knees=[], report={}
 for(let f=995; f<=reel.frameCount; f++){
  const t=f/24,s=reel.at(t),head=s.id==='head-lock'
  run(s,t);scene.updateMatrixWorld(true)
  if(f>=1040){
   const sole=side=>new Box3().setFromObject(node('Ankle_•_'+side),true).min.y
   const pair=['R','L'].map(side=>pos('Ankle_•_'+side));feet.push(pair)
   const front=sole('R'),back=sole('L')
   assert.ok(Math.abs(front)<.001&&pair[0].distanceTo(feet[0][0])<.001,key+' sliding right foot at '+f)
   assert.ok(back>-.002&&(!(f>=1096)||Math.abs(back)<.001),key+' rear contact '+f+' '+back)
   if(f>=1096)assert.ok(pair[1].distanceTo(feet[1096-1040][1])<.001,key+' back foot shifted after standing')
   const b=new Box3()
   for(const part of node('Knee_•_L').children)if(part.isMesh)b.union(new Box3().setFromObject(part,true))
   assert.ok(b.min.y>-.001&&(!(f>=1049&&f<=1057)||Math.abs(b.min.y)<.001),key+' knee at '+f+' '+b.min.y)
   if([1040,1049,1096].includes(f))height.push(pos('Frog').y)
   if(f>=1045){
    const saddle=new Vector3(0,2.15,.33).applyMatrix4(node('Frog').matrixWorld)
    assert.ok(pos('Bear').distanceTo(saddle)<.06,key+' Bear loose at '+f)
   }
  }
  if(f>=helmet.endFrame)continue
  // Keep the solo landing and head seating checks. Wall cutaways isolate
  // one climber at a time and are projected separately in test-wall-climb.
  const walls=s.id==='arms-lock'||(head&&f<helmet.frame+3)
  const settled=arms.frame+18
  if(walls&&f!==settled)continue
  for(const aspect of angles){
   camera.aspect=aspect
   const cut=shotCamera(s.t,s)
   const {position,target,roll,fov}=cut
   camera.position.copy(position);camera.up.set(0,1,0);camera.lookAt(target)
   camera.rotateZ(roll||0);camera.fov=fov
   camera.updateProjectionMatrix();camera.updateMatrixWorld()
   vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
   if(head)assert.ok(Math.abs(position.y-pos('Crane').y)<.5)
   else if(!walls)assert.ok(position.y<.6&&target.y>2.1)
   if([1039,1053,settled].includes(f)){
    update(s.t,roadDistance(s.t),scene,s)
    if(f!==1053)assert.equal(gravel.count,0)
    else {
     assert.equal(gravel.count,64)
     const geo=dustMesh.geometry, points=geo.attributes.position,color=geo.attributes.color
     const sides=[0,0]
     for(let j=0;j<geo.drawRange.count/6;j++){
      const i=4*j
      if(color.getW(i)<.16||color.getZ(i)>=.32)continue
      p.fromBufferAttribute(points,i).lerp(new Vector3().fromBufferAttribute(points,i+2),.5)
      const side=+(p.x>0)
      if(p.y<0||p.y>1.1||Math.abs(p.z)>4.2)continue
      p.applyMatrix4(vp)
      if(Math.abs(p.x)<.98&&Math.abs(p.y)<.98)sides[side]++
     }
     assert.ok(sides.every(n=>n>=10),key+' dust per sole '+sides)
    }
   }
   if(walls)continue
   let x=0,y=0,lo=1,hi=-1,label=''
   for(const part of head?['Crane']:s.visible){
    node(part).traverseVisible(o=>{
     if(!o.isMesh)return
     mvp.multiplyMatrices(vp,o.matrixWorld)
     const points=o.geometry.attributes.position
     for(let i=0;i<points.count;i++){
      p.fromBufferAttribute(points,i).applyMatrix4(mvp)
      if(Math.abs(p.x)>x){x=Math.abs(p.x);if(x>y)label=part}
      if(Math.abs(p.y)>y){y=Math.abs(p.y);if(y>x)label=part}
      lo=Math.min(p.y,lo);hi=Math.max(p.y,hi)
     }
    })
   }
   assert.ok(Math.max(x,y)<.946,key+' '+f+' '+aspect+' '+label+' '+x+' '+y)
   const row=report[s.id+' '+aspect]??={x:0,y:0,lo:1,hi:-1}
   if(Math.max(x,y)>Math.max(row.x,row.y))Object.assign(row,{f,label})
   row.x=Math.max(x,row.x);row.y=Math.max(y,row.y);row.lo=Math.min(row.lo,lo);row.hi=Math.max(row.hi,hi)
  }
 }
 assert.ok(height[0]-height[1]>.9&&height[2]-height[1]>1.8)
 const farthest=Math.max(...Object.values(report).map(q=>Math.max(q.x,q.y)))
 console.log(key,'351 standing/assembly frames and',arms.frame-995+helmet.endFrame-helmet.frame-3,'landing and head camera frames × 4 aspects, peak NDC',farthest.toFixed(3),'compression',(height[0]-height[1]).toFixed(3),'rise',(height[2]-height[1]).toFixed(3),'liftoffs, sound cues, planted feet, knee and dust plumes verified')
}

import {runSpeed} from './ninja-steps.js'
import {MathUtils,Mesh,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {mountBear} from './bear-gen2-mount.js'

const key='zord-studio.bear-generation'
const unit=x=>MathUtils.clamp(x,0,1)
const url='./models/bear-gen2-236f5ac16064.bin'

// All verts on a given plate are rigidly weighted to one link. Group by
// link and material in bind space so the studio can measure, pick, shadow
// and frame moving parts exactly as it does the original rigid castings.
function rigidPlates(scene){
 const plates=[],batches=new Map()
 scene.traverse(o=>{if(o.isSkinnedMesh)plates.push(o)})
 for(const o of plates){
  const g=o.geometry.clone(),i=g.attributes.skinIndex.getX(0)
  const bone=o.skeleton.bones[i]
  g.deleteAttribute('skinIndex');g.deleteAttribute('skinWeight')
  g.applyMatrix4(o.skeleton.boneInverses[i].clone().multiply(o.bindMatrix))
  const id=bone.id+':'+o.material.id
  if(!batches.has(id))batches.set(id,{bone,material:o.material,parts:[]})
  batches.get(id).parts.push(g)
  o.removeFromParent()
 }
 for(const {bone,material,parts} of batches.values()){
  const geometry=parts.length===1?parts[0]:mergeGeometries(parts)
  geometry.computeBoundingBox()
  const mesh=new Mesh(geometry,material)
  mesh.name=bone.name+' '+material.name
  mesh.castShadow=mesh.receiveShadow=true
  bone.add(mesh)
 }
}

async function load(){
 const r=await fetch(url)
 if(!r.ok)throw new Error('Bear asset unavailable ('+r.status+')')
 const data=await new Response(r.body.pipeThrough(new DecompressionStream('deflate'))).arrayBuffer()
 const {scene,animations}=await new GLTFLoader().parseAsync(data,'')
 const bones={}
 const channels=animations[0].tracks.map(track=>{
  const [name,property]=track.name.split('.')
  const node=bones[name]=scene.getObjectByName(name)
  return [node[property],track.createInterpolant()]
 })
 // Never bind the new Mandible to the Wolf's identically named track.
 scene.traverse(o=>{o.name='G2_'+o.name})
 scene.name='Bear Gen 2'
 rigidPlates(scene)
 function sample(t){
  const seconds=(1+99*t)/24
  for(const [property,track] of channels)property.fromArray(track.evaluate(seconds))
 }
 sample(1)
 return {scene,sample,bones}
}

// Evaluate only the soles, not the entire armored body.
function floor(link){
 let y=Infinity
 for(const part of link.children){
  if(!part.isMesh)continue
  const p=part.geometry.attributes.position,m=part.matrixWorld.elements
  for(let i=0;i<p.count;i++)y=Math.min(y,m[1]*p.getX(i)+m[5]*p.getY(i)+m[9]*p.getZ(i)+m[13])
 }
 return y
}

// The replacement has shorter links, separate ankles and a different axle
// spacing. Keep the movie's 26-frame diagonal cadence and odometer, but
// solve the new linkage in native axes instead of copying its old Euler keys.
function stride({bones,scene},source,shot){
 const t=shot.elapsed*24,team=shot.id==='team-approach'
 const drive=f=>team?MathUtils.smoothstep(f,40,95):MathUtils.smoothstep(f,1,45)
 const roll=2*Math.PI*(t-2)/26
 const m=scene.parent.getWorldQuaternion(new Quaternion()).invert()
 scene.quaternion.copy(m)
 // The source body rolls about a different axle height. Rebase the
 // shorter casting on its own carrier and let the foot solve set ride height.
 const center=scene.parent.getWorldPosition(new Vector3())
 center.z+=scene.position.z-.055*Math.sin(2*roll)
 center.x-=.107*(team?.74:1)*Math.sin(roll)
 scene.position.copy(scene.parent.worldToLocal(center))
 const solves=[]
 let min=Infinity,max=-Infinity
 for(const {front,side} of source.legs){
  const upper=bones[(front?'Front_shoulder':'Hind_hip')+side]
  const ankle=bones[(front?'Front_foot':'Hind_foot')+side]
  const age=MathUtils.euclideanModulo(t-(front?3:2)-((side==='L')===front?0:13),26)
  const u=unit((age-6)/20),swing=Math.sin(Math.PI*u)**2
  // Hold each pad on a fixed patch of road during its support stroke.
  // Account for the lane change as well as movement along the avenue.
  const back=MathUtils.smoothstep(u,0,1)
  const mid=t-age+3
  const drift=MathUtils.lerp(drive(mid),drive(mid+26),back)-drive(t)
  const travel=runSpeed/24*(3-age+26*back)+drift*(team?.43:1.13)
  const reach=Math.abs(travel)<=.50?travel:Math.sign(travel)*(.50+.025*Math.tanh((Math.abs(travel)-.50)/.025))
  if(!team)upper.position.x+=.29*drift/scene.scale.x
  const length=scene.scale.x*Math.hypot(ankle.position.y,ankle.position.z)
  const neutral=Math.atan2(-ankle.position.y,-ankle.position.z)
  const angle=neutral-Math.asin(MathUtils.clamp(reach/length,-.91,.91))
  upper.rotateX(angle)
  ankle.rotateX(-angle)
  const sole=front?ankle:bones['Hind_toe'+side]
  sole.updateWorldMatrix(true,true)
  const y=floor(sole),height=(front?.18:.15)*swing
  // Suspension travel is shared by the whole chassis, with the remaining
  // differential stroke applied inside each shoulder and haunch carriage.
  const delta=height-y
  min=Math.min(min,delta);max=Math.max(max,delta)
  solves.push({upper,delta})
 }
 const shift=.5*(min+max)
 const world=scene.getWorldPosition(new Vector3())
 world.y+=shift
 scene.position.copy(scene.parent.worldToLocal(world))
 for(const {upper,delta} of solves)upper.position.z+=(delta-shift)/scene.scale.x
}

function run({bones,scene},source,ground,shot){
 bones.Cervical.rotateX(source.face.rotation.x)
 bones.Mandible.rotateX(source.jaw.rotation.x-.28)
 if(shot?.id==='team-approach'||shot?.id==='bear-breach'){
  stride({bones,scene},source,shot)
  return
 }
 // The carrier still owns all translation, pitch, roll and launch timing.
 // Transfer its signed shoulder/haunch flexion to the native transverse
 // pins, then counter-rotate the independent feet through the load stroke.
 for(const {joint,front,side} of source.legs){
  const upper=bones[(front?'Front_shoulder':'Hind_hip')+side]
  const foot=bones[(front?'Front_foot':'Hind_foot')+side]
  const pitch=MathUtils.clamp(joint.rotation.x+Math.PI/2,-.85,.85)
  const a=pitch*(front?1.27:1.39)
  upper.rotateX(a)
  foot.rotateX(-a*.87)
 }
 if(!ground)return
 scene.updateWorldMatrix(true,true)
 const y=Math.min(floor(bones.Front_footL),floor(bones.Front_footR),floor(bones.Hind_toeL),floor(bones.Hind_toeR))
 const pivot=scene.getWorldPosition(new Vector3())
 pivot.y-=y
 scene.position.copy(scene.parent.worldToLocal(pivot))
}

function carrier(root){
 const bear=root.getObjectByName('Bear')
 const get=name=>bear.getObjectByName('Bear_•_'+name)
 const legs=[],hidden=[]
 for(const side of ['L','R'])for(const front of [true,false])
  legs.push({side,front,joint:get((front?'foreleg_':'haunch_')+side)})
 // Mask just Gen 1's shells. Pose shoulders carry entire arm chains;
 // leave those and any Falcon alone. The mounting kit replaces the
 // three original post/spindle tips in the same sockets.
 for(const part of bear.children){
  if(!/^(Bear_\d+$|Bear_•_|Foreleg trunnion |Shoulder crosshead |Shoulder_spindle_[LR]$|Square_neck_post$)/.test(part.name))continue
  part.traverse(o=>{if(o.isMesh)hidden.push({o,visible:o.visible})})
 }
 return {root,bear,legs,hidden,face:get('face_slide'),jaw:get('jaw')}
}

export function bearGeneration(register){
 const ui=document.getElementById('bearGeneration'),label=document.getElementById('bearStatus')
 const buttons=['1','2'].map(n=>document.getElementById('bearGen'+n))
 const sources=new WeakMap()
 let rig,loading,mount,active,choice='1',request=0,desired='1',onChange,pending
 function status(message='',busy=false){
  label.textContent=message
  label.hidden=!message
  ui.setAttribute('aria-busy',String(busy))
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(+choice===i+1)))
 }
 function restore(){
  if(!active)return
  rig.scene.removeFromParent()
  for(const item of active.hidden)item.o.visible=item.visible
  delete active.root.userData.bearGen2
  active=null
 }
 function apply(root,{solo,frame,shot,pose}){
  if(choice!=='2')return
  if(!sources.has(root))sources.set(root,carrier(root))
  const source=active=sources.get(root)
  source.bear.add(rig.scene)
  if(!mount){
   mount=mountBear(rig.scene)
   rig.scene.traverse(o=>{if(o.isMesh)register(o.material)})
  }
  for(const item of source.hidden){item.visible=item.o.visible;item.o.visible=false}
  root.userData.bearGen2=true
  const f=shot?shot.clock*24:frame
  const fold=pose?1:solo??(shot?unit((f-995)/42):unit((f-155)/50))
  rig.scene.quaternion.identity()
  rig.sample(fold)
  mount.setFold(fold)
  if(fold===0&&solo==null&&source.bear.visible&&f<=(shot?960:123)){
   run(rig,source,f<=(shot?946:120),shot)
  }
  // On the final compression the original chin descends through the
  // taller brow. Ease out only that bow; do not move the helmet socket.
  // The movie controller restores its base channels before each sample.
  if(shot?.id==='hero'){
   const lift=MathUtils.smoothstep(f,1325,1328)*(1-MathUtils.smoothstep(f,1329,1335))
   const head=root.getObjectByName('Crane')
   head.rotateX(MathUtils.degToRad(-2)*lift)
   head.updateWorldMatrix(true,true)
  }
  rig.scene.updateWorldMatrix(true,true)
 }
 async function select(n,manual=false){
  const ticket=++request
  desired=n
  if(n==='2'&&!rig){
   status('Loading Gen 2…',true)
   try{rig=await(loading??=load().finally(()=>{loading=null}))}
   catch(e){
    if(ticket===request){
     if(manual)desired=choice
     status('Gen 2 unavailable. Select to retry.')
    }
    return false
   }
  }
  if(ticket!==request)return false
  const changed=n!==choice
  choice=n
  if(manual){
   try{localStorage.setItem(key,n)}catch{}
   try{
    const params=new URLSearchParams(location.search)
    if(params.has('bear')){
     params.set('bear','gen'+n)
     history.replaceState(history.state,'','?'+params+location.hash)
    }
   }catch{}
  }
  status()
  return changed
 }
 function choose(n,manual=false){
  return pending=select(n,manual).then(changed=>{
   if(changed&&manual)onChange()
  })
 }
 function init(refresh,needed){
  onChange=refresh
  buttons.forEach((b,i)=>b.onclick=()=>choose(String(i+1),true))
  const query=new URLSearchParams(location.search).get('bear')
  let saved
  try{saved=localStorage.getItem(key)}catch{}
  desired=query==='gen2'||query!=='gen1'&&saved==='2'?'2':'1'
  status()
  if(needed&&desired==='2')return choose(desired)
 }
 function resume(){
  if(desired!==choice&&!loading)choose(desired).then(()=>{if(desired===choice)onChange()})
 }
 async function ready(){
  if(desired===choice)return
  if(!loading)choose(desired)
  await pending
  if(desired!==choice)throw new Error('Bear Gen 2 could not load')
 }
 return {init,apply,restore,resume,ready,get gen2(){return choice==='2'}}
}

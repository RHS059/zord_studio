// Check the packed meshes after the viewer's fitting pass, including the
// unkeyed pose rigs. No GPU or image decoder is needed for these measurements.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Box3,LoopOnce,Matrix4,Raycaster,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {installBearFace} from './bear-face.js'

const catalog=JSON.parse(readFileSync('src/scene-index.json'))
const volumes=catalog.packs.map(file=>inflateSync(readFileSync('dist/models/'+file)))
const find=(o,re)=>o.children.find(c=>c.isMesh&&re.test(c.material.name))

function vertices(mesh){
 const p=mesh.geometry.attributes.position
 return Array.from({length:p.count},(_,i)=>new Vector3().fromBufferAttribute(p,i))
}

// Compare individual triangle bounds. The whole moving bit wraps around
// both jaws, so the bounds of the complete meshes intentionally overlap.
function boxes(meshes){
 const entries=meshes.map(mesh=>{
  const pos=vertices(mesh),points=pos.map(p=>p.clone()),indices=mesh.geometry.index.array
  const boxes=Array.from({length:indices.length/3},()=>new Box3())
  return matrix=>{
   for(let i=0;i<pos.length;i++)points[i].copy(pos[i]).applyMatrix4(matrix)
   boxes.forEach((box,i)=>box.makeEmpty().expandByPoint(points[indices[3*i]])
    .expandByPoint(points[indices[3*i+1]]).expandByPoint(points[indices[3*i+2]]))
   return boxes
  }
 })
 return matrix=>entries.flatMap(project=>project(matrix))
}
function separated(a,b){
 const bounds=new Box3()
 for(const box of a)bounds.union(box)
 const near=b.filter(box=>bounds.intersectsBox(box))
 return !a.some(box=>near.some(other=>box.intersectsBox(other)))
}

for(const key of ['asset','poseAsset','modernAsset','modernPose','enamelAsset','enamelPose']){
 const {scene:source,plugin}=stageViews(catalog,key,volumes)
 source.materials=source.materials.map(({name})=>({name}))
 delete source.images
 delete source.textures
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(source,'')
 const node=name=>scene.getObjectByName('Bear_•_'+name)
 const face=node('face_slide'),jaw=node('jaw'),rail=node('mouth_rail'),bar=node('retracting_crossbar')
 const count=face.children.length
 installBearFace(scene)
 installBearFace(scene)
 assert.equal(face.children.length,count+2)
 assert.ok(!find(face,/^(ruby|ivory)$/)&&!find(jaw,/^ivory$/))
 const lens=find(face,/ruby optic/),rim=find(face,/cheek plates/)
 const depth=p=>.574*Math.abs(p.x)+.37*p.y+p.z
 const glass=vertices(lens).map(depth),lip=vertices(rim).map(depth)
 assert.ok(Math.max(...glass)-Math.min(...glass)<1e-5)
 assert.ok(Math.max(...lip)-Math.max(...glass)>.03,key+' socket is too shallow')
 scene.updateMatrixWorld(true)
 for(const side of [-1,1]){
  const target=new Vector3(side*.40,.39,.463).applyMatrix4(face.matrixWorld)
  for(const yaw of [0,side*.77]){
   const direction=new Vector3(yaw,0,1).transformDirection(face.matrixWorld)
   const ray=new Raycaster(target.clone().addScaledVector(direction,2),direction.negate())
   const first=ray.intersectObjects(face.children,false)[0]
   assert.ok(first?.object===lens,key+' lens obscured at '+yaw)
  }
 }

 const upper=boxes([find(face,/teeth/)])(new Matrix4())
 const lower=boxes([find(jaw,/teeth/),find(jaw,/void/)])
 const bit=boxes(bar.children.filter(m=>m.isMesh))
 let frames=0
 function check(){
  for(const o of [jaw,rail,bar])o.updateMatrix()
  const teeth=lower(jaw.matrix),rod=bit(new Matrix4().multiplyMatrices(rail.matrix,bar.matrix))
  assert.ok(separated(upper,teeth),key+' bite at '+frames)
  assert.ok(separated(upper,rod)&&separated(teeth,rod),key+' bit at '+frames)
  frames++
 }
 check()
 if(animations.length){
  const mixer=new AnimationMixer(scene),clip=animations[0],action=mixer.clipAction(clip)
  action.setLoop(LoopOnce,1).play()
  action.clampWhenFinished=true
  const steps=Math.ceil(clip.duration*24)
  for(let i=0;i<=steps;i++){mixer.setTime(clip.duration*i/steps);check()}
  const closed=rail.rotation.x
  action.reset().play()
  mixer.setTime(0)
  assert.ok(Math.abs(rail.rotation.x-closed)>.8)
  // The film also drives the roaring jaw separately from the combine clip.
  for(let i=0;i<=40;i++){
   jaw.rotation.x=(3+27*i/40)*Math.PI/180
   rail.rotation.x=(36+28*i/40)*Math.PI/180
   check()
  }
 }
 console.log(key,'both lenses visible and recessed,',frames,'clear bite and bit poses')
}

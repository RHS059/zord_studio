// Test the actual packed Bind, Combine and Pose rigs without a renderer.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Box3,Quaternion,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {plantStance,restoreStance} from './mecha-scene.js'
import {poseEditor} from './pose.js'

const catalog=JSON.parse(readFileSync('src/scene-index.json'))
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
const rad=Math.PI/180
const point=o=>o.getWorldPosition(new Vector3())
const near=(actual,expected,label,tol=1e-5)=>assert.ok(Math.abs(actual-expected)<tol,label+' '+actual+' vs '+expected)

// Mesh primitives are batched by material on each node. Exclude descendants
// so a long forearm can't satisfy the test for a physical bridge.
function casting(node,finish){
 const bounds=new Box3()
 for(const part of node.children){
  if(part.isMesh&&part.material.name.split(' • ')[0]===finish)bounds.union(part.geometry.boundingBox)
 }
 return bounds
}

async function load(key){
 const {scene:data,plugin}=stageViews(catalog,key,chunks)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(({name})=>({name}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const get=name=>scene.getObjectByName(name)
 const [wolf,fork,master,elbow,cuff]=['Wolf','Wolf_fork','Wolf_master','Wolf_elbow','Wolf_cuff'].map(get)
 assert.ok(fork&&master&&elbow&&cuff,key+' missing cartridge')
 assert.equal(fork.parent,wolf)
 assert.equal(master.parent,fork)
 assert.equal(elbow.parent,master)
 assert.equal(cuff.parent,elbow)
 const rear=get('Wolf_rear_body'),fore=get('Wolf_fore_body')
 assert.equal(rear.parent,wolf)
 assert.equal(fore.parent,cuff)
 assert.equal(get('Haunch_R').parent,rear)
 assert.equal(get('Foreleg_L').parent,fore)
 assert.equal(get('Wolf_glove').parent,cuff)
 assert.ok(!get('Wolf_Mantle_1'),key+' retained a second hinge')
 const span=elbow.position.length()
 const bridge=casting(master,'black')
 assert.ok(span>.1&&bridge.min.y<-span&&bridge.max.y>0,key+' missing rigid bridge across pins')
 // Measure the enlarged link itself, inside the joined blue body.
 // Silver bosses on a narrow link should not satisfy this dimension.
 const section=bridge.getSize(new Vector3())
 assert.ok(section.z>.55&&section.x>.60,key+' undersized Wolf cartridge')
 for(const node of [fork,elbow])assert.ok(!casting(node,'white').isEmpty(),key+' missing insert at '+node.name)
 function check(){
  cuff.updateWorldMatrix(true,false)
  near(point(master).distanceTo(point(elbow)),span,key+' pin spacing')
  near(master.rotation.x,elbow.rotation.x,key+' pin synchronization')
  for(const node of [fork,master,elbow,cuff]){
   near(node.matrixWorld.determinant(),1,key+' nonrigid '+node.name,1e-4)
  }
 }
 return {get,scene,animations,master,elbow,fork,cuff,check,span}
}

// Give the real editor a minimal DOM and retain references to its live sliders.
const elements=new Map()
class Element{
 children=[];dataset={};htmlFor={};style={setProperty(){}}
 classList={toggle(){},contains(){return false}}
 set id(name){elements.set(name,this)}
 setAttribute(k,v){this[k]=v}
 append(o){this.children.push(o)}
 replaceChildren(){this.children=[]}
}
function ui(key){
 if(!elements.has(key))elements.set(key,new Element())
 return elements.get(key)
}
globalThis.document={getElementById:ui,createElement:()=>new Element(),body:new Element()}
globalThis.MutationObserver=class{observe(){}}
ui('sides').children=['R','L'].map(side=>Object.assign(new Element(),{dataset:{side}}))

let editor
for(const [key,poseKey] of [['asset','poseAsset'],['modernAsset','modernPose'],['enamelAsset','enamelPose']]){
 const actor=await load(key),poser=await load(poseKey)
 near(actor.span,poser.span,key+' pose and movie pin spacing')
 const rear=actor.get('Wolf_rear_body'),fore=actor.get('Wolf_fore_body')
 const mixer=new AnimationMixer(actor.scene)
 mixer.clipAction(actor.animations.find(c=>c.name==='Combine')).play()
 let peak=0,last=.31
 for(let frame=0;frame<=330;frame++){
  mixer.setTime(frame/24)
  actor.check()
  // Blender Z becomes glTF Y. The two rigid halves meet in the run,
  // then withdraw equally to the Pose stops before the cartridge rolls.
  const slide=fore.position.y
  near(slide,-rear.position.y,key+' unequal torso strokes')
  near(fore.position.z,rear.position.z,key+' lateral torso offset')
  if(frame>=223)for(const node of [rear,fore]){
   near(node.position.distanceTo(poser.get(node.name).position),0,key+' Pose stop '+node.name)
  }
  if(frame<=205)near(slide,.31,key+' torso open during run')
  if(frame>=223)near(slide,0,key+' torso not clear for elbow')
  assert(slide<=last+1e-5&&last-slide<.04,key+' torso jump at '+frame)
  last=slide
  if(!frame)near(actor.fork.rotation.y,Math.PI/2,key+' gait orientation',.001)
  const relative=actor.fork.quaternion.clone().multiply(actor.cuff.quaternion).normalize()
  near(relative.angleTo(new Quaternion()),0,key+' counter-rotation')
  if(frame<96)peak=Math.max(peak,Math.abs(actor.master.rotation.x))
 }
 // Each pin shares half the compact torso’s .04 rad gallop flexion.
 assert.ok(peak>.015,key+' static gallop')
 near(actor.fork.rotation.y,0,key+' cartridge not in arm orientation',1e-4)
 const rest=actor.master.quaternion.clone()
 plantStance(actor.scene,15)
 actor.check()
 near(actor.master.rotation.x,-6*rad,key+' loading stance')
 restoreStance(actor.scene)
 actor.check()
 assert.ok(actor.master.quaternion.equals(rest),key+' stance reset')

 if(!editor)editor=poseEditor(poser.scene,()=>{},()=>{})
 else editor.rebind(poser.scene)
 const {master,elbow,get}=poser
 const glove=get('Wolf_glove'),ape=get('Ape_elbow')
 const straight=point(glove)
 function inspect(degrees){
  poser.check()
  near(master.rotation.x,-degrees*rad/2,key+' upper angle')
  near(elbow.rotation.x,-degrees*rad/2,key+' lower angle')
 }
 editor.inspectWolfArm()
 inspect(65)
 assert.equal(ui('adjust-elbowL')['aria-valuetext'],'65°')
 assert.ok(point(glove).z>straight.z+.5,key+' glove did not follow forearm')
 editor.undo()
 inspect(0)
 const input=ui('adjust-elbowL')
 assert.ok(input.max>=95&&input.max<=140,key+' unsafe or shortened travel')
 function adjust(degrees){
  input.value=degrees
  input.oninput()
  inspect(degrees)
  near(ape.rotation.x,0,key+' opposite arm coupled')
 }
 for(let degrees=0;degrees<=input.max;degrees++)adjust(degrees)
 for(const degrees of [65,0,+input.max,30])adjust(degrees)
 ui('link').onclick()
 input.value=input.max
 input.oninput()
 inspect(+input.max)
 near(ape.rotation.x,-95*rad,key+' right arm limit')
 editor.reset()
 inspect(0)
 near(straight.distanceTo(point(glove)),0,key+' glove reset')
 console.log(key,'paired elbow, gallop, stance, pose and reset passed through',input.max+'°')
}

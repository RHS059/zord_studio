// Inspect the combined right arm through its real pose editor and film helper.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {poseEditor} from './pose.js'
import {poseFixture} from './pose-fixture.mjs'
import {plantStance,restoreStance} from './mecha-scene.js'
import {bendElbow} from './ninja-elbow.js'

const catalog=JSON.parse(readFileSync('src/scene-index.json'))
const volumes=catalog.packs.map(name=>inflateSync(readFileSync('dist/models/'+name)))
const ui=poseFixture(),rad=Math.PI/180
const world=o=>o.getWorldPosition(new Vector3())
const near=(a,b,label)=>assert.ok(Math.abs(a-b)<1e-5,label+' '+a+' vs '+b)

async function load(key){
 const {scene:data,plugin}=stageViews(catalog,key,volumes)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const get=name=>scene.getObjectByName(name)
 const [root,fork,upper,lower,cuff]=['Ape','Ape_fork','Ape_master','Ape_elbow','Ape_cuff'].map(get)
 assert.ok(fork&&upper&&lower&&cuff,key+' missing central linkage')
 assert.ok(fork.parent===root&&upper.parent===fork&&lower.parent===upper&&cuff.parent===lower)
 assert.ok(!get('Ape_Mantle_1'),key+' second linkage on flank')
 const mixer=new AnimationMixer(scene)
 if(animations.length){
  mixer.clipAction(animations.find(c=>c.name==='Combine')).play()
  mixer.setTime(14)
 }
 const span=world(upper).distanceTo(world(lower))
 near(span,.32,key+' two pin centers')
 const slides=[]
 for(const [parent,end,prefix] of [[root,fork,'Ape_proximal_'],[lower,cuff,'Ape_distal_']]){
  const n=parent.children.filter(o=>o.name.startsWith(prefix)).length
  assert.ok(n>0,key+' missing '+prefix+' sleeves')
  for(let i=1;i<=n+1;i++){
   const node=i>n?end:get(prefix+i)
   assert.ok(node?.parent===parent,key+' missing sleeve '+prefix+i)
   near(node.userData.elbowDraw,i/(n+1),key+' slide fraction '+node.name)
   slides.push({node,base:node.position.clone(),fraction:i/(n+1)})
  }
 }
 function check(degrees){
  near(upper.rotation.x,-degrees*rad/2,key+' upper pin')
  near(lower.rotation.x,-degrees*rad/2,key+' lower pin')
  near(world(upper).distanceTo(world(lower)),span,key+' fixed link')
  for(const {node,base,fraction} of slides){
   near(node.position.y,base.y-.19*fraction*degrees/95,key+' extension '+node.name)
   near(node.position.x,base.x,key+' lateral drift '+node.name)
   near(node.position.z,base.z,key+' transverse drift '+node.name)
  }
 }
 check(0)
 return {scene,get,upper,lower,check}
}

let editor,zoom
for(const [key,poseKey] of [['asset','poseAsset'],['modernAsset','modernPose'],['enamelAsset','enamelPose']]){
 const actor=await load(key),rig=await load(poseKey)
 plantStance(actor.scene,15)
 actor.check(13)
 restoreStance(actor.scene)
 actor.check(0)
 // The Falcon finale extends an already bent arm. Apply signed increments
 // to test the long and short strokes, then return to the original key.
 let angle=0
 for(const target of [75,36,95,0]){
  bendElbow(actor.get,'Ape',(angle-target)*rad)
  actor.check(target)
  angle=target
 }
 if(!editor)editor=poseEditor(rig.scene,()=>{},(nodes,side)=>{zoom={nodes,side}})
 else{
  editor.rebind(rig.scene)
  rig.check(65)
  editor.reset()
 }
 const glove=rig.get('Ape_glove'),straight=world(glove)
 editor.inspectArm('R')
 rig.check(65)
 assert.equal(ui('adjust-elbowR')['aria-valuetext'],'65°')
 assert.ok(world(glove).z>straight.z+.5,key+' fist must swing forward')
 editor.undo()
 rig.check(0)
 for(const pin of [rig.upper,rig.lower]){
  editor.pick(pin)
  ui('frameHand').onclick()
  assert.ok(zoom.side==='R'&&zoom.nodes.length===2&&zoom.nodes.includes(rig.upper)&&zoom.nodes.includes(rig.lower))
 }
 const input=ui('adjust-elbowR')
 assert.equal(+input.min,0)
 assert.equal(+input.max,95)
 let last=straight
 for(let degrees=0;degrees<=95;degrees++){
  input.value=degrees
  input.oninput()
  rig.check(degrees)
  near(rig.get('Wolf_master').rotation.x,0,key+' moved opposite side')
  const next=world(glove)
  assert.ok(last.distanceTo(next)<.075,key+' discontinuous fist path at '+degrees)
  last=next
 }
 input.ondblclick()
 rig.check(0)
 editor.undo()
 rig.check(95)
 const presets=rig.get('Rig').userData.pose.presets
 for(const button of ui('presets').children){
  const preset=presets.find(p=>p.name===button.textContent)
  button.onclick()
  rig.check(preset?.values.elbowR??0)
 }
 editor.reset()
 rig.check(0)
 near(world(glove).distanceTo(straight),0,key+' reset')
 editor.inspectArm('R')
 console.log(key,'right arm stance, film, 0–95° travel, sleeves, presets, undo and reset passed')
}

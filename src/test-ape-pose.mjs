// Exercise the actual solo controls, including their handoff to Combine.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {apeEditor} from './ape-pose.js'

const template=readFileSync('src/template.html','utf8')
const ui={}
for(const [,id,attrs,label] of template.matchAll(/id="(ape\w+)"([^>]*)>([^<]*)/g)){
 const attrsByName=Object.fromEntries([...attrs.matchAll(/([\w-]+)="([^"]*)"/g)].map(([,k,v])=>[k,v]))
 ui[id]={id,...attrsByName,hidden:attrs.includes('hidden'),textContent:label,
  dataset:{label:attrsByName['data-label']},style:{setProperty(){}},setAttribute(k,v){this[k]=v}}
}
globalThis.document={getElementById:id=>ui[id]}
const pose=apeEditor(()=>{})
const adjust=(key,value)=>{
 const input=ui['ape'+key]
 assert.ok(value>=+input.min&&value<=+input.max)
 input.value=value
 input.oninput()
 assert.equal(input['aria-valuetext'],value+'°')
}
const catalog=JSON.parse(readFileSync('src/scene-index.json'))
const packs=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
for(const key of ['asset','modernAsset','enamelAsset']){
 const {scene:data,plugin}=stageViews(catalog,key,packs)
 delete data.images
 delete data.textures
 data.materials=data.materials.map(()=>({}))
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(data,'')
 const mixer=new AnimationMixer(scene)
 mixer.clipAction(animations.find(a=>a.name==='Combine')).play()
 const ape=scene.getObjectByName('Ape')
 const node=name=>ape.getObjectByName('Ape__'+name)
 const props=node('display_props')
 const sample=t=>{mixer.setTime(t);scene.updateMatrixWorld(true)}
 const snapshot=()=>{
  const values=[]
  ape.traverse(o=>values.push(o.visible,...o.matrixWorld.elements))
  return values
 }
 sample(14)
 const folded=snapshot()
 sample(5)
 const deployed=snapshot()
 pose.enter(ape,key!=='asset')
 assert.equal(ui.apeDeck.hidden,false)
 assert.equal(props.visible,key!=='asset')
 if(key!=='asset'){
  assert.equal(+ui.apeElbow.value,40)
  assert.equal(+ui.apeKnee.value,30)
  assert.equal(ui.apeProps['aria-pressed'],'true')
  ui.apeReset.onclick()
 }
 assert.deepEqual(snapshot(),deployed)
 for(const side of ['R','L']){
  ui['ape'+side].onclick()
  assert.equal(+ui.apeTwist.value,Math.round(node('swivel_'+side).rotation.y*180/Math.PI))
  const other=side==='R'?'L':'R'
  const hand=node('hand_'+side),boot=node('shin_'+side)
  const world=o=>o.getWorldPosition(new Vector3())
  const wrist=world(hand),sole=boot.localToWorld(new Vector3(0,.5,0))
  const opposite=node('hand_'+other).matrixWorld.clone()
  adjust('Elbow',80)
  assert.ok(world(hand).z>wrist.z+.15,'fist must come forward')
  const elbow=node('forearm_'+side).matrixWorld.clone()
  const handBefore=hand.matrixWorld.clone()
  adjust('Twist',-90)
  assert.ok(elbow.equals(node('forearm_'+side).matrixWorld))
  assert.ok(!handBefore.equals(hand.matrixWorld))
  assert.ok(Math.abs(node('swivel_'+side).rotation.y+Math.PI/2)<1e-6)
  adjust('Twist',90)
  assert.ok(opposite.equals(node('hand_'+other).matrixWorld))
  adjust('Knee',60)
  assert.ok(boot.localToWorld(new Vector3(0,.5,0)).z<sole.z-.15,'boot must bend back')
  ui.apeProps.onclick()
  assert.equal(props.visible,true)
  ui.apeReset.onclick()
  assert.deepEqual(snapshot(),deployed)
 }
 adjust('Elbow',40)
 adjust('Knee',30)
 pose.leave()
 assert.equal(ui.apeDeck.hidden,true)
 assert.deepEqual(snapshot(),deployed)
 pose.enter(ape,true)
 ui.apeProps.onclick()
 assert.equal(props.visible,true)
 pose.leave()
 assert.deepEqual(snapshot(),deployed)
 sample(14)
 assert.deepEqual(snapshot(),folded)
 console.log(key,'independent elbows, forearm twist, knees, accessories, reset and Combine handoff verified')
}

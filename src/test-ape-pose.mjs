// Exercise the actual solo controls, including their handoff to Combine.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {AnimationMixer,Vector3} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {apeEditor} from './ape-pose.js'
import {maxElbowBend,maxKneeBend} from './ape-elbow.js'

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
const world=node=>node.getWorldPosition(new Vector3())
const rad=Math.PI/180
function sweepElbow(master,forearm,hand){
 const limit=+ui.apeElbow.max
 assert.ok(limit>=135&&Math.abs(limit*rad-maxElbowBend)<1e-6)
 assert.equal(forearm.parent,master)
 const upper=world(master),spacing=upper.distanceTo(world(forearm))
 assert.ok(Math.abs(spacing-.16)<1e-5,'keep the two Master pin centers .16 apart')
 const wrist=world(hand)
 // A one-degree step moves each pivot forward without jumping the moving
 // pin, changing the arm length or rotating an unselected joint.
 let a=0,b=0
 for(let degree=0;degree<=limit;degree++){
  adjust('Elbow',degree)
  const p=master.rotation.z,q=forearm.rotation.z
  assert.ok(p>=a-1e-6&&q>=b-1e-6&&Math.abs(p+q-degree*rad)<1e-6)
  assert.ok(Math.abs(p-q)<1e-6,'the two Master pivots must split the bend equally')
  assert.ok(world(master).distanceTo(upper)<1e-6)
  assert.ok(Math.abs(upper.distanceTo(world(forearm))-spacing)<1e-6)
  assert.ok(wrist.distanceTo(world(hand))<.03,'wrist discontinuity')
  wrist.copy(world(hand))
  a=p;b=q
 }
 assert.ok(Math.min(a,b)>45*rad,'both pivots contribute to full flexion')
 assert.ok(wrist.y>upper.y,'fist must rise above the elbow at full flexion')
}
function sweepLeg(node,side){
 const joint=name=>node(name+'_'+side)
 const pitch=joint('hip_pitch'),spread=joint('hip_spread'),thigh=joint('hip')
 const upper=joint('knee'),lower=joint('knee_lower'),shin=joint('shin')
 assert.ok(pitch.parent===node('pelvic_beam')&&spread.parent===pitch&&thigh.parent===spread)
 assert.ok(upper.parent===thigh&&lower.parent===upper&&shin.parent===lower)
 const near=(actual,want)=>assert.ok(Math.abs(actual-want)<1e-6,actual+' != '+want)
 const pin=world(upper),spacing=pin.distanceTo(world(lower))
 const sole=()=>shin.localToWorld(new Vector3(0,.5,0))
 const straight=sole()
 // Interpolated standing keys can be a fraction of a degree off zero.
 // At the neutral readout the editor restores the authored angle exactly.
 const rest=upper.rotation.z
 assert.ok(Math.abs(rest)<rad/4)
 near(lower.rotation.z,rest)
 assert.ok(Math.abs(spacing-.216)<1e-5,'keep the two knee pin centers .216 apart')
 near(ui.apeKnee.max*rad,maxKneeBend)
 assert.equal(+ui.apeKnee.max,90)
 for(let bend=0;bend<=+ui.apeKnee.max;bend++){
  adjust('Knee',bend)
  near(upper.rotation.z,bend?-bend*rad/2:rest)
  near(lower.rotation.z,bend?-bend*rad/2:rest)
  near(pin.distanceTo(world(upper)),0)
  near(pin.distanceTo(world(lower)),spacing)
 }
 assert.ok(sole().z<straight.z-.15,'boot must bend back')
 const opposite=node('shin_'+(side==='R'?'L':'R'))
 const other=opposite.matrixWorld.clone()
 const hand=joint('hand').matrixWorld.clone()
 const outward=side==='R'?-1:1
 const fixed=world(pitch)
 // Exercise the fitted hip axes separately, then together with a bent leg.
 for(const [key,pivot,axis,sign] of [
  ['Swing',pitch,'z',1],['Lift',spread,'x',outward],['Thigh',thigh,'y',-1]
 ]){
  const input=ui['ape'+key]
  const before=shin.matrixWorld.clone()
  assert.equal(input['aria-label'],(side==='R'?'Right ':'Left ')+input.dataset.label)
  for(const value of [+input.min,+input.max]){
   adjust(key,value)
   if(key==='Lift'&&value===+input.min)near(Math.round(sign*pivot.rotation[axis]/rad),value)
   else near(pivot.rotation[axis],sign*value*rad)
   near(world(pitch).distanceTo(fixed),0)
   near(upper.rotation.z+lower.rotation.z,-maxKneeBend)
   assert.ok(other.equals(opposite.matrixWorld))
   assert.ok(hand.equals(joint('hand').matrixWorld))
  }
  assert.ok(!before.equals(shin.matrixWorld),key+' must move the selected boot')
  if(key==='Swing')assert.ok(world(upper).z>pin.z+.2,'positive swing moves the knee forward')
  if(key==='Lift')assert.ok(outward*(pin.x-world(upper).x)>.15,'lift opens the selected leg outward')
 }
 near(pitch.rotation.z,ui.apeSwing.max*rad)
 near(spread.rotation.x,outward*ui.apeLift.max*rad)
 near(thigh.rotation.y,-ui.apeThigh.max*rad)
 // Keep full travel outside the two boot/fist contact regions. Inside
 // each one, check the actual lift angle and its visible readout.
 const lift=angle=>{
  near(spread.rotation.x,outward*angle*rad)
  assert.equal(+ui.apeLift.value,angle)
  assert.equal(ui.apeLiftValue.textContent,angle+'°')
 }
 adjust('Swing',-35)
 adjust('Thigh',outward*25)
 adjust('Elbow',0)
 lift(25)
 adjust('Elbow',20)
 lift(30)
 adjust('Elbow',60)
 lift(35)
 adjust('Thigh',-outward*25)
 adjust('Swing',65)
 adjust('Knee',0)
 lift(22)
 adjust('Knee',40)
 lift(35)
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
  assert.equal(+ui.apeElbow.value,135)
  assert.equal(+ui.apeKnee.value,30)
  assert.equal(+ui.apeSwing.value,20)
  assert.equal(+ui.apeLift.value,15)
  assert.equal(+ui.apeThigh.value,-10)
  assert.equal(ui.apeProps['aria-pressed'],'true')
  ui.apeReset.onclick()
 }
 assert.deepEqual(snapshot(),deployed)
 for(const side of ['R','L']){
  ui['ape'+side].onclick()
  assert.equal(+ui.apeTwist.value,Math.round(node('swivel_'+side).rotation.y*180/Math.PI))
  const other=side==='R'?'L':'R'
  const hand=node('hand_'+side)
  const wrist=world(hand)
  const opposite=node('hand_'+other).matrixWorld.clone()
  sweepElbow(node('master_'+side),node('forearm_'+side),hand)
  assert.ok(world(hand).z>wrist.z+.15,'fist must come forward')
  const elbow=node('forearm_'+side).matrixWorld.clone()
  const handBefore=hand.matrixWorld.clone()
  adjust('Twist',-90)
  assert.ok(elbow.equals(node('forearm_'+side).matrixWorld))
  assert.ok(!handBefore.equals(hand.matrixWorld))
  assert.ok(Math.abs(node('swivel_'+side).rotation.y+Math.PI/2)<1e-6)
  adjust('Twist',90)
  assert.ok(elbow.equals(node('forearm_'+side).matrixWorld))
  assert.ok(Math.abs(node('swivel_'+side).rotation.y-Math.PI/2)<1e-6)
  assert.ok(opposite.equals(node('hand_'+other).matrixWorld))
  sweepLeg(node,side)
  ui.apeProps.onclick()
  assert.equal(props.visible,true)
  ui.apeReset.onclick()
  assert.deepEqual(snapshot(),deployed)
 }
 adjust('Elbow',135)
 adjust('Knee',30)
 adjust('Swing',20)
 adjust('Lift',15)
 adjust('Thigh',-10)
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
 console.log(key,'Master elbows and knees, independent forearm twist and three-axis hips, accessories, reset and Combine handoff verified')
}

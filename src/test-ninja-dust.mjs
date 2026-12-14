// The real dust batches, no GPU. Inspect every corner of every new puff,
// not just its centre, so no sprite straddles the cut end of the viaduct.
import {Group,PerspectiveCamera,Vector3} from 'three'
import assert from 'node:assert/strict'
import {compileTimeline} from './timeline.mjs'
import {ninjaRoad,strideDistance} from './sequence.js'
import {dust} from './dust.js'
import {wolfLeap} from './ninja-steps.js'
import timeline from './timeline.json' with {type:'json'}

globalThis.Path2D=class {}
globalThis.document={createElement:()=>({getContext:()=>new Proxy({
 canvas:{},createImageData:(w,h)=>({data:new Uint8Array(w*h*4)})
},{get:(o,k)=>o[k]??(()=>{})})})}
const motion={matches:false}
globalThis.matchMedia=()=>motion
const reel=compileTimeline(timeline),travel=ninjaRoad(timeline)
const effects=new Group(),rig=new Group(),camera=new PerspectiveCamera(40,1.7,.02,350)
camera.position.set(-4,.6,14);camera.lookAt(0,2,6)
const draw=dust(effects,null,camera,rig)
const grit=effects.getObjectByName('Asphalt chips')
const mist=effects.getObjectByName('Suspended road dust').geometry
const {position,color}=mist.attributes
function sample(f,edit={}){
 const s=Object.assign(reel.at(f/reel.frameCount*reel.duration),edit)
 s.travel=travel(s)
 draw(s.t,strideDistance(s),rig,s)
 const cards=[]
 for(let i=0;i<mist.drawRange.count/6;i++){
  const r=color.getX(i*4),g=color.getY(i*4)
  if(Math.abs(r-.044)>.0001&&(Math.abs(r-.44)>.0001||Math.abs(g-.399)>.0001))continue
  for(let j=4*i;j<4*i+4;j++)cards.push(new Vector3().fromBufferAttribute(position,j))
 }
 assert(mist.drawRange.count/6<position.count/4&&grit.count<grit.instanceMatrix.count)
 return {cards,chips:grit.count,packed:grit.instanceMatrix.array.slice(0,16*grit.count)}
}
const {deck,lip,land,edge}=wolfLeap
let top=4,far=-Infinity
for(const yaw of [0,1.1,-1.4]){
 camera.rotation.y=yaw
 for(let f=313;f<=land;f+=.25){
  const a=sample(f)
  assert.equal(a.chips,0,'airborne gravel at '+f)
  if(f<=deck||f>=lip)assert.equal(a.cards.length,0,'ghost puffs at '+f)
  for(const {x,y,z} of a.cards){
   assert(y>=4&&y<4.2&&z<=edge&&x>=-2.06&&x<=1.18,'deck overshoot at '+f)
   far=Math.max(far,z);top=Math.max(top,y)
  }
 }
}
assert(far>2&&top>4)
const first=sample(land+1)
assert(first.chips>0&&first.cards.length>0)
for(const p of first.cards)assert(p.y<.56&&p.z>8.7)
const both=sample(land+3)
assert(both.chips>first.chips)
assert.equal(sample(1271).chips,0);assert(sample(1273).chips>0)
assert.equal(sample(1053).chips,64)
for(const recut of [{falconTime:null},{mastodon:'arms'},{mastodon:'cannons'}]){
 assert.equal(sample(land+3,recut).cards.length,0)
}
for(const f of [2,72,164,363.5,431,512,777,1273]){
 const expected=sample(f)
 sample(1325);sample(410)
 assert.deepEqual(sample(f),expected,'seek drift at '+f)
}
motion.matches=true
assert.equal(sample(land+3).chips,0)
assert(sample(land+3).cards.length<both.cards.length)
console.log('Deck bounds',far,top,'landing grit',first.chips,both.chips,'reverse, recuts and reduced motion passed')

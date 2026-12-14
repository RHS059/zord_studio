// Exercise lifecycle and projected event coordinates without a framebuffer.
// The shader itself is verified against real WebGL scene pixels in browser QA.
import assert from 'node:assert/strict'
import {PerspectiveCamera,Vector3} from 'three'
import {ninjaFinish} from './ninja-finish.js'

const camera=new PerspectiveCamera(42,16/9,.02,350)
camera.position.set(1,3,6)
camera.lookAt(0,3,0);camera.updateMatrixWorld()
const point=new Vector3(.6,3,0)
const ndc=point.clone().project(camera)
let width=1920,height=1080,dpr=1,target=null,plate,view,copies=0,draws=0,released=0
const renderer={
 autoClear:true,capabilities:{maxTextureSize:8192},
 getRenderTarget(){return target},getPixelRatio(){return dpr},
 getDrawingBufferSize(v){return v.set(width,height)},
 copyFramebufferToTexture(t){
  assert.equal(t.isFramebufferTexture,true)
  assert.deepEqual([t.image.width,t.image.height],[width,height])
  if(t!==plate)t.addEventListener('dispose',()=>released++)
  plate=t;copies++
 },
 render(triangle){
  draws++
  const {material,geometry}=triangle
  assert.equal(geometry.attributes.position.count,3)
  assert.equal(this.autoClear,false)
  assert(!material.depthWrite&&!material.depthTest&&!material.toneMapped)
  const u=material.uniforms
  assert.equal(u.plate.value,plate)
  assert.deepEqual(u.pixel.value.toArray(),[1/width,1/height])
  view={anchors:u.socket.value.map(s=>s.toArray()),low:u.lean.value}
 }
}
const finish=ninjaFinish(renderer,camera)
const sample=(age,low=false)=>{
 finish.reset();finish.contact(point,.6,age,1);finish.present(low)
 assert(renderer.autoClear)
 return view
}
const first=sample(0),a=first.anchors[0]
assert.equal(a[0],.5+.5*ndc.x);assert.equal(a[1],.5+.5*ndc.y)
assert(a[2]>0&&a[2]<=.18)
assert.equal(a[3],1)
assert.equal(first.anchors[1][3],0)
assert(!first.low)
const active=sample(.125)
assert(active.anchors[0][3]>.5&&active.anchors[0][3]<1)
for(const age of [.48,.7,-.001])assert(sample(age).anchors.every(q=>!q[3]))
assert.deepEqual(sample(.125),active)
assert.deepEqual(sample(.125,true),{...active,low:true})
assert.equal(released,0)
// A 390px portrait phone still selects the compact path on a 2x display.
width=780;height=1688;dpr=2
assert(sample(.125).low)
assert.equal(released,1)
finish.reset()
finish.contact(new Vector3(1,3,10),.6,.02,1)
finish.contact(new Vector3(100,3,0),.6,.02,1)
finish.present(false)
assert(view.anchors.every(q=>!q[3]))
const before=draws
target={}
finish.present(false)
target=null
height=0;finish.present(false)
assert.equal(draws,before)
assert.equal(copies,draws)
height=1080;width=1920;dpr=1
finish.dispose()
assert.equal(released,2)
assert.deepEqual(sample(0),first)
finish.dispose()
assert.equal(released,3)
ninjaFinish({},camera).present(false)
console.log('Ninja print: one copy and one draw, projection, replay, lean, bounds, resize and release passed')

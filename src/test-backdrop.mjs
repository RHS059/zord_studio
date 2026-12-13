// Exercise the actual sky, city geometry, shared camera, clipping and state
// restoration on a recorded rendering pass. No WebGL context is needed.
import assert from 'node:assert/strict'
import * as T from 'three'
import {backdrop} from '../authoring/views/backdrop.js'
const noop=()=>{}
const colors=()=>({addColorStop:noop})
const context=new Proxy({
 createLinearGradient:colors,createRadialGradient:colors,measureText:s=>({width:s.length*6}),
 getImageData:(_x,_y,w,h)=>({data:new Uint8ClampedArray(w*h*4)}),
 createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)})
},{get:(o,p)=>o[p]??noop})
let tools='',button,lit,repaints=0
globalThis.document={
 createElement:()=>({setAttribute(k,v){this[k]=v},getContext(){return context}}),
 getElementById:key=>key===tools?{prepend(b){button=b}}:null,
 head:{append:noop},body:{classList:{toggle(k,v){lit=v}}},
 documentElement:{classList:{contains:()=>tools==='embedTools'}}
}
for(tools of ['tools','embedTools','skin']){
 const events=[]
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(23,1,.005,280)
 const floor=new T.Group(),model=new T.Group()
 model.add(new T.Mesh(new T.BoxGeometry(3,10,5)))
 scene.add(model,floor)
 const control={target:new T.Vector3(.3,4.1,-.08)}
 const r={autoClear:true,localClippingEnabled:false,capabilities:{getMaxAnisotropy:()=>8},
   shadowMap:{enabled:true,needsUpdate:true},clearDepth(){events.push('clear')},
   render(world,lens){
    assert.equal(lens,camera)
    if(world===scene){
     events.push('actors')
     assert(this.shadowMap.enabled&&this.shadowMap.needsUpdate)
     assert(!this.localClippingEnabled)
     assert.equal(this.autoClear,!lit)
     return
    }
    events.push('city')
    assert(!this.shadowMap.enabled&&this.autoClear&&this.localClippingEnabled)
    assert(world.getObjectByName('Storm ceiling'))
    const town=world.getObjectByName('Downtown avenue')
    assert(town.visible&&town.parent===world)
    const road=town.getObjectByName('Avenue roadbed')
    assert(Math.abs(road.getWorldPosition(new T.Vector3()).y-floor.position.y)<1e-6)
    let clipped=0
    town.traverse(o=>{
     if(!o.isMesh||o.geometry.type==='PlaneGeometry')return
     const plane=o.material.clippingPlanes[0]
     assert(plane.isPlane&&Math.abs(plane.normal.length()-1)<1e-6)
     assert(plane.distanceToPoint(control.target)>0)
     clipped++
    })
    assert(clipped>0)
   }}
 const draw=backdrop(r,camera,scene,control,floor,()=>repaints++)
 for(const [x,y,z,ground] of [[20,4,20,0],[.3,94,-.08,3],[0,15,-47,-7],[.35,4.12,.8,.3]]){
  camera.position.set(x,y,z);camera.lookAt(control.target);camera.updateMatrixWorld()
  const matrix=camera.matrixWorld.clone()
  floor.position.y=ground
  for(const active of [true,false]){
   assert.equal(button['aria-pressed'],String(active))
   draw()
   assert.deepEqual(events.splice(0),active?['city','clear','actors']:['actors'])
   assert.equal(scene.children.length,2)
   assert(matrix.equals(camera.matrixWorld))
   assert(r.autoClear&&r.shadowMap.enabled&&r.shadowMap.needsUpdate&&!r.localClippingEnabled)
   button.onclick()
  }
 }
 r.render=()=>{throw Error('interrupted frame')}
 assert.throws(draw,/interrupted frame/)
 assert(r.autoClear&&r.shadowMap.enabled&&r.shadowMap.needsUpdate&&!r.localClippingEnabled)
}
assert.equal(repaints,24)
console.log('City and studio rendering passed 24 transitions, floor alignment, clipping, camera and shadow-state checks.')

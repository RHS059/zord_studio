import * as T from 'three'
import {inflateSync} from 'three/addons/libs/fflate.module.js'
import {nodes,insert} from './mastodon-hand.js'
const V=T.Vector3,Q=T.Quaternion,D=Math.PI/180
let cache
function parts(){
 if(cache)return cache
 const bytes=inflateSync(Uint8Array.from(atob(insert),c=>c.charCodeAt(0)))
 const integers=new Int16Array(bytes.buffer,bytes.byteOffset,bytes.byteLength>>1)
 let cursor=0
 function decode(n,scale){
  const values=new Float32Array(n)
  let sum=0
  for(let i=0;i<n;i++){
   sum=(sum+integers[cursor++])<<16>>16
   values[i]=sum/scale
  }
  return new T.BufferAttribute(values,3)
 }
 cache=nodes.map(([name,xyz,rot,children,spans])=>{
  const parts=spans.map(([mat,n,m])=>{
   const g=new T.BufferGeometry()
   g.setAttribute('position',decode(n,16384))
   g.setAttribute('normal',decode(n,32767))
   g.setIndex(new T.BufferAttribute(new Uint16Array(integers.subarray(cursor,cursor+m)),1))
   cursor+=m
   return {mat,g}
  })
  return {name,xyz,rot,children,parts}
 })
 return cache
}
// Closing stops fitted to the inner flats of the individual finger pads.
// The little finger is shorter. A shared curl would leave the ring
// finger hovering or force the other tips through the 0.153-wide bar.
const gripStops={Index:.72684577,Middle:.73681674,Ring:.79039202,Little:.71411878,Thumb:.84235}
// Reversing the parent X axis mirrors the whole pivot tree. Three adjusts
// winding per object, including when the finger phalanges are flexed.
export function hand(side,material){
 const actions=[]
 const pivots=parts().map(({name,xyz,rot,parts})=>{
  const p=new T.Group()
  p.name='Mastodon '+(side>0?'L':'R')+' • '+name
  p.position.set(...xyz)
  for(const {mat,g}of parts){
   const m=new T.Mesh(g,material(mat))
   m.name=p.name+' • '+mat
   m.castShadow=m.receiveShadow=true
   p.add(m)
  }
  if(rot.length){
   const digit=Object.keys(gripStops).find(key=>name.startsWith(key))
   actions.push({p,thumb:digit==='Thumb',stop:gripStops[digit]??0,
    channels:rot.map(([v,a,b])=>[new V(...v),a*D,(b-a)*D])})
  }
  return p
 })
 parts().forEach(({children},i)=>children.forEach(c=>pivots[i].add(pivots[c])))
 const root=pivots[0],q=new Q()
 // Both hands have the same fixed size in the folded cuff and deployed.
 // The insert's carbon shoulder ends at z=4514/16384 in its local frame.
 const unit=.880875,mountFace=4514/16384*unit
 root.scale.set(side*unit,-unit,unit)
 let grip
 if(side>0){
  // A coordinate frame in the radial palm, expressed in rig units.
  // The flats are at y=1556/16384. Offset by one handle radius to
  // seat the bar against both palm plates and all four finger pads.
  grip=new T.Group()
  grip.name='Mastodon L • Palm grip'
  grip.position.set(0,1556/16384+.0765/unit,-.5535/unit)
  grip.scale.set(1/unit,-1/unit,1/unit)
  pivots.find(p=>p.name.endsWith(' • Radial')).add(grip)
 }
 return {root,grip,mountFace,set(curl,seat=0,lock=seat){
  for(const {p,channels,thumb,stop}of actions){
   p.quaternion.identity()
   // Seat the four fingers before the thumb sweeps across the knuckles.
   const closure=curl+(stop-curl)*(thumb?lock:seat)
   const phase=thumb?closure*closure:closure*(2-closure)
   for(const [axis,start,d]of channels)p.quaternion.multiply(q.setFromAxisAngle(axis,start+d*phase))
  }
 }}
}

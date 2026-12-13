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
  if(rot.length)actions.push({p,channels:rot.map(([v,a,b])=>[new V(...v),a*D,(b-a)*D])})
  return p
 })
 parts().forEach(({children},i)=>children.forEach(c=>pivots[i].add(pivots[c])))
 const root=pivots[0],q=new Q()
 root.scale.set(side,1,1)
 return {root,set(curl){
  for(const {p,channels}of actions){
   p.quaternion.identity()
   // Seat the four fingers before the thumb sweeps across the knuckles.
   const phase=p.name.includes('Thumb')?curl*curl:curl*(2-curl)
   for(const [axis,start,d]of channels)p.quaternion.multiply(q.setFromAxisAngle(axis,start+d*phase))
  }
 }}
}

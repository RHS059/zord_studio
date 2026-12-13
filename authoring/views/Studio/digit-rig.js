import * as T from 'three'
import {mounted} from './mounted.js'

// The original hand uses local XYZ. The installed hand points down, and the
// palm faces inward. A left arm carries the right blank and vice versa.
export function bindDigits(unit,get,controllers){
 const origin=unit==='Warrior'?'Dragon':unit==='Thunder'?'Lion':''
 if(!origin||!get(origin+' • Fist IndexBase'))return null
 const specs={}
 for(const tag of ['R','L']){
  const s=tag==='R'?-1:1
  const {channels,poses}=mounted[(unit==='Warrior'?'RedWarrior-':'ThunderLion-')+(s===1?'R':'L')]
  const list=channels.filter(c=>c.group!=='Wrist')
  const read=(name,key)=>poses[name][key]
  for(const {node,key,axis:[x,y,z]} of list){
   const target=get(origin+' • Fist '+node+(s>0?'.001':''))
   const axis=new T.Vector3(-s*y,z,-s*x)
   const set=v=>target.quaternion.setFromAxisAngle(axis,T.MathUtils.degToRad(v[key+tag]??read('Fist',key)))
   controllers.push(set)
  }
  specs[tag]={list,read}
 }
 function values(tag,name){
  const {list,read}=specs[tag]
  return Object.fromEntries(list.map(({key})=>[key+tag,read(name==='Peace'?(/^(Index|Middle)/.test(key)?'Open':'Fist'):name,key)]))
 }
 // Curl the finger links first. The thumb crosses the knuckles only when
 // the index finger has cleared the shoulder of the palm.
 const path={}
 for(const tag of ['L','R']){
  const closed=values(tag,'Fist'),open=values(tag,'Open')
  const midway={...closed}
  for(const [key,angle] of Object.entries({ThumbSwing:55,ThumbLift:69,ThumbRoll:69,ThumbTip:16}))midway[key+tag]=angle
  const keys=Object.keys(closed)
  path[tag]=Array.from({length:101},(_,n)=>{
   const [a,b,t]=n<=65?[open,midway,n/65]:[midway,closed,(n-65)/35]
   return Object.fromEntries(keys.map(key=>[key,Math.round(a[key]+(b[key]-a[key])*t)]))
  })
 }
 function gripAmount(tag,v){
  let best=Infinity,match=0
  path[tag].forEach((pose,n)=>{
   let d=0
   for(const k in pose)d+=(v[k]-pose[k])**2
   if(d<best){best=d;match=n}
  })
  return match
 }
 return {specs,values,path,gripAmount}
}

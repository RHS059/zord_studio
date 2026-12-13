import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {makeRig,presets} from './rig.js'
const name=process.argv[2]||'../Model/Dragonzord.glb'
const raw=fs.readFileSync(name)
const root=(await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'')).scene
const p=makeRig(root)
fs.mkdirSync('public',{recursive:true})
for(const [name,values] of Object.entries(presets)){
 const data=p.apply({...values},true)
 const out={axes:'glTF local XYZ degrees, postmultiply neutral orientation',...data}
 fs.writeFileSync('public/'+name.toLowerCase()+'.json',JSON.stringify(out,null,2)+'\n')
 const feet=['Ankle_L','Ankle_R','Tail_01','Shoulder_L','Shoulder_R'].map(n=>{
  let y=Infinity
  p.bind.get(n).o.traverse(o=>{
   if(!o.isMesh)return
   const a=o.geometry.attributes.position,e=o.matrixWorld.elements
   for(let i=0;i<a.count;i++)y=Math.min(y,e[1]*a.getX(i)+e[5]*a.getY(i)+e[9]*a.getZ(i)+e[13])
  })
  return n+' '+y.toFixed(4)
 })
 console.log(name,data.translation.Pelvis,feet)
}

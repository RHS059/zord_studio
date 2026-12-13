// Verify the shipped maps and actual GLTFLoader material wiring, including
// separate image transforms on pose and animated models. No browser required.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {NoColorSpace,SRGBColorSpace,ShaderLib} from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import {finishArmor} from './mecha-materials.js'

const catalog=JSON.parse(readFileSync('src/scene-index.json'))
const volumes=catalog.packs.map(file=>inflateSync(readFileSync('dist/models/'+file)))
const renderer={capabilities:{getMaxAnisotropy:()=>16}}
const sources=new Map()
const grain=new Set()
const slots=['map','normalMap','roughnessMap','metalnessMap','emissiveMap']
const armor=['yellow • Bear • plating','red • Ape • plating','blue • Wolf • plating',
 'black • Frog • plating','silver','steel']
globalThis.self=globalThis
// Stand in only for pixel decoding. Image source bytes and the slot assignment
// still go through the stage loader and Three's built-in GLTF extensions.
globalThis.createImageBitmap=async blob=>{
 const header=new DataView(await blob.slice(0,24).arrayBuffer())
 assert.equal(header.getUint32(0),0x89504e47)
 return {width:header.getUint32(16),height:header.getUint32(20),close(){}}
}
for(const key of Object.keys(catalog.models)){
 const {scene,plugin}=stageViews(catalog,key,volumes)
 const modern=key==='modernPose'||key==='modernAsset'
 if(modern){
  assert.equal(scene.images.length,4)
  for(const {name,bufferView} of scene.images){
   const id=catalog.models[key][1+bufferView]
   if(sources.has(name))assert.equal(id,sources.get(name))
   sources.set(name,id)
  }
 }
 const gltf=await new GLTFLoader().register(plugin).parseAsync(scene,'')
 const materials=new Set()
 gltf.scene.traverse(o=>{if(o.isMesh)materials.add(o.material)})
 const milled=new Set()
 let maps=0
 for(const mat of materials){
  finishArmor(mat,renderer)
  for(const slot of slots){
   const tex=mat[slot]
   if(!tex)continue
   maps++
   assert.equal(tex.colorSpace,['map','emissiveMap'].includes(slot)?SRGBColorSpace:NoColorSpace)
   assert.equal(tex.anisotropy,16)
   if(modern)assert.deepEqual([tex.image.width,tex.image.height],[4096,4096])
  }
  const shader={uniforms:{},fragmentShader:ShaderLib.physical.fragmentShader}
  mat.onBeforeCompile(shader,renderer)
  const tile=shader.uniforms.millGrain?.value
  if(tile){
   assert.equal(tile.anisotropy,16)
   assert.equal(tile.colorSpace,NoColorSpace)
   assert.equal(tile.generateMipmaps,true)
   assert.match(shader.fragmentShader,/texture2D\(millGrain,/)
   milled.add(mat.name)
   grain.add(tile)
  }
 }
 if(modern){
  for(const name of armor)assert.ok(milled.has(name),key+' '+name+' missing fine relief')
 }else assert.equal(milled.size,0)
 if(key==='falconModern')assert.ok([...materials].some(m=>m.normalMap?.name==='Falcon • Normal'))
 if(scene.images?.length)assert.ok(maps>0)
 console.log(key,materials.size,'materials,',maps,'texture slots,',milled.size,'detail layers')
}
assert.equal(sources.size,4)
assert.equal(grain.size,1)

import * as T from 'three'
import {augmentCompanions} from './companion.js'
import {renderAsset} from '../authoring/views/buffers.js'
import {thunderFilm} from './thunderfilm.js'
import {megaTigerFilm,tigerFilm} from './tigerfilm.js'
import {mastodonCut} from './mastodon-film.js'
import {falconCut} from './finale.js'

// Reuse the actual Studio casts and motion data. No second model delivery
// format or file-per-actor endpoint. Read only the two non-executable fields.
let prepared
async function stageData(){
 const source=document.getElementById('studioBundle')
 const parts=await Promise.all(source.dataset.url.trim().split(/\s+/).map(async url=>{
  const r=await fetch(url)
  if(!r.ok)throw Error('Studio is unavailable')
  return r.arrayBuffer()
 }))
 const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'))
 const text=await new Response(stream).text()
 const field=id=>{
  const tag=text.indexOf('<script id="'+id+'"')
  const first=text.indexOf('>',tag)+1,last=text.indexOf('</script>',first)
  if(tag<0||first<=0||last<=first)throw Error('Missing Studio data')
  return text.slice(first,last)
 }
 const [blocks,manifest]=JSON.parse(field('map'))
 const packed=field('data')
 let compressed
 if(Uint8Array.fromBase64)compressed=Uint8Array.fromBase64(packed)
 else{
  const raw=atob(packed)
  compressed=new Uint8Array(raw.length)
  for(let i=0;i<raw.length;i++)compressed[i]=raw.charCodeAt(i)
 }
 const archive=new Blob([compressed]).stream().pipeThrough(new DecompressionStream('deflate'))
 const data=new Uint8Array(await new Response(archive).arrayBuffer())
 return {blocks,manifest,data}
}
async function cast(key){
 prepared??=stageData().catch(e=>{prepared=null;throw e})
 const {blocks,manifest,data}=await prepared
 return renderAsset(data,blocks,manifest[key])
}

export function filmLibrary(original){
 const entries={ninja:original,falcon:falconCut(original),
  mastodon:mastodonCut(original,'arms'),'mastodon-g':mastodonCut(original,'arms'),'mastodon-cannons':mastodonCut(original,'cannons'),
  thunder:thunderFilm,tiger:tigerFilm,'mega-tiger':megaTigerFilm}
 // Keep the individual productions independent. A finish change retrieves
 // a prepared cast and evaluates it at the existing music clock position.
 const cache=new Map()
 function prepare(id,edition){
  const film=entries[id]
  if(!film.create)return Promise.resolve(null)
  const key=id+'-'+edition
  if(!cache.has(key)){
   const load=async name=>{
    const gltf=await cast(name+'-'+edition)
    augmentCompanions(gltf.scene,name,edition)
    return gltf
   }
   const assemble=async()=>{
    const take=await film.create({T,edition,load})
    take.root.traverse(o=>{
     if(!o.isMesh||o.isInstancedMesh)return
     if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
     if(!o.material.transparent&&o.material.isMeshStandardMaterial)o.castShadow=o.receiveShadow=true
    })
    return take
   }
   cache.set(key,assemble().catch(e=>{cache.delete(key);throw e}))
  }
  return cache.get(key)
 }
 return {entries,prepare}
}

export function filmRoute(hash){
 return /^#(?:watch|film)-(mastodon-cannons|mastodon-g|mastodon|mega-tiger|tiger|thunder|falcon|ninja)(?:-(?:modern|classic|enamel))?$/.exec(hash)?.[1]??'ninja'
}
export function frameCamera(camera,shot){
 camera.position.copy(shot.position)
 camera.up.set(0,1,0)
 camera.lookAt(shot.target)
 camera.rotateZ(shot.roll||0)
 camera.fov=shot.fov
 camera.updateProjectionMatrix()
 camera.updateMatrixWorld()
}

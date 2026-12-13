import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {stageViews} from './scene.mjs'
import catalog from './scene-index.json'
const banks=new Map()
const get=id=>document.getElementById(id)
let received=0,expected=0
function progress(){
 const fraction=expected?Math.min(received/expected,1):0
 get('fetchProgress').value=fraction
 get('fetchText').textContent=fraction<1?'Loading models · '+Math.floor(fraction*100)+'%':'Preparing 3D view…'
}
async function bank(i){
 if(!banks.has(i)){
  expected+=__PACK_SIZES__[i]
  progress()
  const load=async()=>{
   const r=await fetch('./models/'+catalog.packs[i])
   if(!r.ok||!r.body)throw Error('Model transfer failed')
   const stream=r.body.pipeThrough(new TransformStream({transform(chunk,controller){
     received+=chunk.length; progress(); controller.enqueue(chunk)
   }})).pipeThrough(new DecompressionStream('deflate'))
   return new Uint8Array(await new Response(stream).arrayBuffer())
  }
  banks.set(i,load().catch(e=>{banks.delete(i);throw e}))
 }
 return banks.get(i)
}
export async function loadScene(id){
 const sources=[]
 const needed=new Set(catalog.models[id].map(k=>catalog.views[k][0]))
 await Promise.all([...needed].map(async i=>{sources[i]=await bank(i)}))
 const {scene,plugin}=stageViews(catalog,id,sources)
 return new GLTFLoader().register(plugin).parseAsync(scene,'')
}
export function watchRelease(){
 const notice=get('update'),current=document.querySelector('meta[name=revision]').content
 let skip='',running=false
 async function check(){
  if(document.hidden||running||!notice.hidden||!navigator.onLine)return
  running=true
  try{
   const response=await fetch('./release.json?check='+Date.now(),{cache:'no-store'})
   if(!response.ok)return
   const {revision}=await response.json()
   if(!/^[0-9a-f]{16}$/.test(revision)||revision===current||revision===skip)return
   notice.hidden=false
   get('later').onclick=()=>{notice.hidden=true;skip=revision}
   get('refresh').onclick=()=>{
    const url=new URL(location.href)
    url.searchParams.set('v',revision)
    location.replace(url)
   }
  }catch{ /* A lost connection leaves the open scene intact. */ }
  finally{running=false}
 }
 document.addEventListener('visibilitychange',check)
 window.addEventListener('online',check)
 setInterval(check,45000)
 check()
}

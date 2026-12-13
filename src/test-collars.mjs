// Exercise all frame samples from the packaged assembly animations. Omit maps
// in this CPU check so the GLTFLoader does not need a browser image decoder.
import {stageViews} from './scene.mjs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import assert from 'node:assert/strict'

const json=path=>JSON.parse(readFileSync(path))
const catalog=json('src/scene-index.json')
const chunks=catalog.packs.map(k=>inflateSync(readFileSync('dist/models/'+k)))
for(const key of ['asset','modernAsset','enamelAsset','poseAsset','modernPose','enamelPose']){
 const {scene:parsed,plugin}=stageViews(catalog,key,chunks)
 if(parsed.materials)parsed.materials=parsed.materials.map(()=>({}))
 delete parsed.images
 delete parsed.textures
 const {scene,animations}=await new GLTFLoader().register(plugin).parseAsync(parsed,'')
 const node=n=>scene.getObjectByName(n)
 const mixer=new AnimationMixer(scene)
 for(const a of animations)mixer.clipAction(a).play()
 const frames=animations.length?221:1
 installBearCollars(scene)
 const bearing=['L','R'].flatMap(s=>['Shoulder crosshead ','Foreleg trunnion '].map(n=>node(n+s)))
 const block=[]
 node('Bear').traverse(o=>{if(o.isMesh&&!o.userData.noPick){block.push(o);o.material.side=DoubleSide}})
 const ray=new Raycaster(),dir=new Vector3(),p=new Vector3(),q=new Vector3()
 let tested=0,peaks=0,short=Infinity,long=0
 for(let i=0;i<frames*4;i++){
  const f=i/4
  mixer.setTime(f/24);updateBearCollars(scene)
  for(const m of bearing){
   assert.ok(m?.visible&&m.userData.noPick,key+' fitting missing at '+f)
   const d=Math.abs(m.scale.x)
   assert.ok(d>.0001&&d<1)
   if(m.name.startsWith('Shoulder')){short=Math.min(short,d);long=Math.max(long,d)}
   if(i%16&&i!==frames*4-1)continue
   scene.updateMatrixWorld(true)
   const sign=Math.sign(m.scale.x)
   dir.set(sign,0,0).transformDirection(node('Bear').matrixWorld)
   const radial=m.geometry.attributes.position
   let gaps=[Infinity,Infinity]
   for(let k=-1;k<12;k++){
    p.set(0,0,0)
    if(k>=0)p.fromBufferAttribute(radial,2*k)
    p.multiplyScalar(.9999).applyMatrix4(m.matrixWorld)
    ray.set(q.copy(p).addScaledVector(dir,-1),dir)
    ray.far=d+2
    for(const hit of ray.intersectObjects(block,false)){
     const a=hit.distance-1
     if(a>=.0001&&a<=d-.0001)throw Error(key+' '+f+' '+m.name+' penetrated by '+hit.object.name+' at '+a+' / '+d)
     gaps[0]=Math.min(gaps[0],Math.abs(a))
     gaps[1]=Math.min(gaps[1],Math.abs(d-a))
    }
   }
   peaks=Math.max(peaks,...gaps)
   assert.ok(Math.max(...gaps)<.05,key+' '+f+' '+m.name+' gaps '+gaps+' width '+d)
   tested++
  }
 }
 console.log(key,4*frames,'poses, both pairs of bearings secured. Rear bearing span',short.toFixed(3),long.toFixed(3),'contact samples',tested,'max sampled clearance',peaks.toFixed(4))
}
import {installBearCollars,updateBearCollars} from './bear-collars.js'
import {AnimationMixer,DoubleSide,Raycaster,Vector3} from 'three'

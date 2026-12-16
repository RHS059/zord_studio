import {makeFold} from './rex-fold.js'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
const source=readFileSync("src/trex.js","utf8")
const controls={jaw:30,elbows:0,fold:0,knees:0,tail:0}
const inputs=Object.fromEntries(Object.keys(controls).map(id=>[id,{get value(){return controls[id]}}]))
inputs.foldAmount={}
const prepare=new Function('makeFold','T','scene','points','$','feet','tip','draw',source.slice(source.indexOf('function prepare('),source.indexOf('function backdrop('))+'; return prepare')(makeFold,T,new T.Scene(),[],id=>inputs[id],[new T.Mesh(),new T.Mesh()],{material:{},position:{}},()=>{})
for(const suffix of ['-a','-b','']){
 const data=readFileSync('src/trex'+suffix+'.glb')
 const {scene:model}=await new GLTFLoader().parseAsync(data.buffer.slice(data.byteOffset,data.byteOffset+data.byteLength),'')
 if(suffix==='-a'){
  // The round graphite trunnions need smooth highlights. The red throat guides are planar.
  for(const name of ['Neck','Helmet']){
   const joint=model.getObjectByName(name)
   let smooth=0,total=0,plates=0
   for(const mesh of joint.children.filter(c=>c.name.startsWith(name+'_shell'))){
    mesh.traverse(o=>{
     if(!o.isMesh)return
     if(name==='Neck'&&o.material.name==='Vermilion'){
      plates+=o.geometry.index.count/3
      return
     }
     const {index,attributes:{normal}}=o.geometry
     const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
     for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(normal,index.getX(i))
      b.fromBufferAttribute(normal,index.getX(i+1))
      c.fromBufferAttribute(normal,index.getX(i+2))
      if(a.distanceToSquared(b)>1e-8||a.distanceToSquared(c)>1e-8)smooth++
      total++
     }
    })
   }
   if(name==="Neck")assert(plates>0&&total>0,"Missing throat guides or trunnions")
   assert(smooth>total/2,name+' needs interpolated normals on its curved surfaces')
   console.log(name,smooth,'of',total,'triangles have interpolated normals')
  }
 }
 const rig=prepare(model,suffix?'trex'+suffix:'trex-original')
 const height=part=>new T.Box3().setFromObject(model.getObjectByName(part),true).min.y
 model.updateMatrixWorld(true)
 const baseline=height('AnkleL')
 let clearance=Infinity
 for (const jaw of [0,30,100])for(const elbows of [-20,0,38])for(const tail of [0,100])for(const knees of [-12,-6,0,6,12]){
  Object.assign(controls,{jaw,elbows,tail,knees})
  rig.pose()
  model.updateMatrixWorld(true)
  for(const side of ['L','R'])assert(Math.abs(height('Ankle'+side)-baseline)<1e-5)
  clearance=Math.min(clearance,height('Tail01'))
 }
 console.log(suffix||'original','90 poses verified, lowest tail vertex',clearance)
 assert(clearance>=0)
 for(const fold of [0,50,100,50,0]){
  // A stored fold must not disable either of the other two designs.
  Object.assign(controls,{fold,knees:12})
  rig.pose()
  model.updateMatrixWorld(true)
  const moving=suffix==='-a'&&fold>0
  assert.equal(inputs.knees.disabled,moving)
  assert.equal(inputs.foldAmount.textContent,(suffix==='-a'?fold:0)+'%')
  for(const side of ['L','R']){
   const lift=height('Ankle'+side)-baseline
   if(moving){
    assert(lift>.1)
    const half=model.getObjectByName('MasterKnee'+side).rotation.x
    assert(half>0&&half===model.getObjectByName('Knee'+side).rotation.x,'Manual knee override during leg retraction')
   }else assert(Math.abs(lift)<1e-5)
  }
 }
 controls.fold=0
}

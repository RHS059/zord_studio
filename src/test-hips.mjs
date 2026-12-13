// Verify the shipped workbench, including the Blender-to-glTF coordinate change.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {gunzipSync,inflateSync} from 'node:zlib'
import {Matrix4,MathUtils} from 'three'
import {renderAsset} from '../authoring/views/buffers.js'
import {bindHip,poses} from '../authoring/views/Hips/rig.js'

const files=readFileSync('dist/index.html','utf8').match(/id="hipsBundle" data-url="([^"]+)"/)[1]
const html=gunzipSync(Buffer.concat(files.split(/\s+/).map(path=>readFileSync('dist/'+path)))).toString()
const embedded=id=>html.split('<script id="'+id+'"')[1].split('>')[1].split('<')[0]
const [index,ranges]=JSON.parse(embedded('index'))
const bank=inflateSync(Buffer.from(embedded('data'),'base64'))
const {scene}=await renderAsset(new Uint8Array(bank),ranges,index.Master)
const rig=bindHip(scene)
const materials=new Set(),meshes=[]
rig.root.traverse(o=>{if(o.isMesh){materials.add(o.material);meshes.push(o)}})
assert.deepEqual(new Set(rig.channels.map(c=>c.key)),new Set(['XL','YL','ZL','XR','YR','ZR']))
assert.deepEqual(new Set([...materials].map(m=>m.userData.hipRole)),new Set(['center','X','Y','housing','Z','trim']))
for(const on of [true,false,true,false]){
 rig.setDiagram(on)
 for(const m of materials){
  const target=on?m.userData.hipColor:m.userData.hipGraphite
  assert.equal('#'+m.color.getHexString(),target.toLowerCase(),m.name)
 }
}
const rad=MathUtils.degToRad
const yUp=new Matrix4().makeRotationX(-Math.PI/2),zUp=yUp.clone().invert()
const identity=new Matrix4()
let samples=0
function close(actual,expected,label){
 for(let i=0;i<16;i++)assert(Math.abs(actual.elements[i]-expected.elements[i])<1e-6,label)
}
function test(pose){
 rig.apply(pose)
 close(rig.root.matrixWorld,identity,'Stationary center')
 for(const side of ['L','R']){
  // Compose translations and rotations in Blender's Z-up frame first.
  const sign=side==='L'?1:-1
  const matrix=new Matrix4().makeTranslation(14*sign,0,0)
  const angle=axis=>pose[axis+side]??0
  matrix.multiply(new Matrix4().makeRotationX(rad(angle('X'))))
  function check(axis){
   const joint=rig.channels.find(c=>c.key===axis+side).node
   close(joint.matrixWorld,yUp.clone().multiply(matrix).multiply(zUp),axis+side+' '+JSON.stringify(pose))
  }
  check('X')
  matrix.multiply(new Matrix4().makeRotationY(rad(sign*MathUtils.clamp(sign*angle('Y'),-95,15))))
  check('Y')
  matrix.multiply(new Matrix4().makeTranslation(0,0,-9.75))
  matrix.multiply(new Matrix4().makeRotationZ(rad(angle('Z'))))
  check('Z')
 }
 for(const m of meshes)assert(Math.abs(m.matrixWorld.determinant()-1)<1e-6,m.name+' changed volume')
 samples++
}
for(const pose of Object.values(poses))test(pose)
for(const {key,min,max,axis} of rig.channels){
 for(const value of [min,0,max,(min+max)/2,min,max,0])test({[key]:value})
 if(axis==='Y')for(const value of [-150,150])test({[key]:value})
}
for(let n=0;n<=72;n++)test({XL:n*5-180,XR:180-n*5,YL:15-n*1.5,YR:n*1.5-15,ZL:2*n-48,ZR:73-n*3})
test(poses.Reference)
console.log('Master hip verified:',meshes.length,'rigid meshes, six local axes, two finishes and',samples,'pose samples.')

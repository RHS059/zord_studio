import {MathUtils,Vector3} from 'three'

// Each component is an absolute local angle in the Blender authoring frame.
// The glTF basis maps Blender (X, Y, Z) onto Three.js (+X, -Z, +Y).
const axes={X:new Vector3(1,0,0),Y:new Vector3(0,0,-1),Z:new Vector3(0,1,0)}
export const poses={
 Reference:{XR:0,YR:10,ZR:0,XL:0,YL:-10,ZL:0},
 Neutral:{XR:0,YR:0,ZR:0,XL:0,YL:0,ZL:0},
 Stride:{XR:-48,YR:16,ZR:-24,XL:32,YL:-12,ZL:22},
 Wide:{XR:0,YR:65,ZR:-35,XL:0,YL:-65,ZL:35}
}

export function bindHip(scene){
 const root=scene.getObjectByName('Hip'),materials=new Set(),channels=[]
 if(!root)throw Error('Missing master hip')
 root.traverse(o=>{if(o.isMesh)materials.add(o.material)})
 for(const side of ['R','L']){
  let parent=root
  for(const [axis,label] of [['X','Swing'],['Y','Lift'],['Z','Thigh twist']]){
   // GLTFLoader sanitizes punctuation in Object3D.name. The original
   // authoring name remains in userData, including its .L / .R suffix.
   const name=(axis==='Z'?'Thigh_':'Hip_')+axis+'.'+side
   const node=parent.children.find(o=>o.userData.name===name)
   if(!node||node.userData.hipAxis!==axis)throw Error('Missing joint '+name)
   const [min,max]=axis==='Y'?(side==='L'?[-95,15]:[-15,95]):[-180,180]
   channels.push({node,axis,label,side,key:axis+side,min,max})
   parent=node
  }
 }
 function apply(pose){
  for(const {node,axis,key,min,max} of channels){
   const degrees=MathUtils.clamp(pose[key]??0,min,max)
   node.quaternion.setFromAxisAngle(axes[axis],MathUtils.degToRad(degrees))
  }
  root.updateWorldMatrix(true,true)
 }
 function setDiagram(on){
  for(const m of materials){
   const color=on?m.userData.hipColor:m.userData.hipGraphite
   if(color)m.color.set(color)
  }
 }
 return {root,channels,apply,setDiagram}
}

import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'

// Read one glTF scene description and pass only its requested attribute,
// animation or image spans into the renderer. Identical spans are shared.
export function renderAsset(data,blocks,ids) {
 if(!ids)throw new Error('This model is unavailable.')
 const bytes=key=>{
  const [start,length]=blocks[key]
  return data.subarray(start,start+length)
 }
 const scene=JSON.parse(new TextDecoder().decode(bytes(ids[0])))
 if(scene.bufferViews.length!==ids.length-1)throw new Error('Incomplete geometry.')
 const loader=new GLTFLoader()
 loader.register(()=>({
  name:'WorkshopGeometry',
  loadBufferView(i){
   const part=bytes(ids[i+1])
   if(part.byteLength!==scene.bufferViews[i].byteLength)throw new Error('Incomplete part.')
   return Promise.resolve(part.slice().buffer)
  }
 }))
 return loader.parseAsync(scene,'')
}

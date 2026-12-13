// The rendering index covers immutable, shared geometry, image and motion
// views. Each parser owns its own registration, even when poses load in parallel.
export function stageViews(catalog, key, volumes) {
 const [sceneId,...ids]=catalog.models[key]
 function view(index){
  const [source,start,length]=catalog.views[index]
  const bytes=volumes[source]
  if(!bytes||start<0||length<1||start+length>bytes.length)throw Error('Incomplete stage data')
  return bytes.subarray(start,start+length)
 }
 const scene=JSON.parse(new TextDecoder().decode(view(sceneId)))
 if(scene.bufferViews.length!==ids.length)throw Error('Unexpected scene layout')
 const plugin=()=>({
  name:'StageViews',
  afterRoot({scene}){
   // Optional accessories are enabled explicitly by the standalone Ape view.
   const rack=scene.getObjectByName('Ape__display_props')
   if(rack)rack.visible=false
  },
  async loadBufferView(i){
   const a=view(ids[i])
   if(scene.bufferViews[i].byteLength!==a.byteLength)throw Error('Unexpected view size')
   return a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength)
  }
 })
 return {scene,plugin}
}

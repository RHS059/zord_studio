// The horn shoes ride a matched pair of swept rails from nape to temple.
export function makeHorn(model){
 const sweep=59*Math.PI/180
 const shoes=['L','R'].map((name,i)=>{
  const leaf=model.getObjectByName('Horn'+name)
  return {leaf,side:i?-1:1,rest:leaf.position.clone()}
 })
 return t=>{
  const u=Math.max(0,Math.min(1,(t-.875)/.125))
  const a=sweep*u*u*(3-2*u)
  for(const {leaf,side,rest} of shoes){
   leaf.position.x=rest.x+side*.472*(Math.cos(a-sweep)-Math.cos(sweep))
   leaf.position.y=rest.y+.472*(Math.sin(a-sweep)+Math.sin(sweep))
   leaf.position.z=rest.z-.044*a/sweep
   leaf.rotation.z=side*a
  }
 }
}

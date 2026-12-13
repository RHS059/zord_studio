// Common 24 fps mechanical stops in both cuts. Each housing has its own
// eased pivot travel inside the cast, so interpolate the film clock once.
export const padFrames=2.64
export const stages=[0,.16,.32,.55,.78,1]
const ground=[916,922,930,938,946]
export const beats={arms:[...ground,1045],cannons:[...ground,1045]}
export const seat=950
export function foldAt(frame,mode){
 const keys=beats[mode]
 if(frame<=keys[0])return 0
 for(let i=1;i<keys.length;i++){
  if(frame>keys[i])continue
  const start=i===5?995:keys[i-1]
  const fraction=Math.max(0,frame-start)/(keys[i]-start)
  return stages[i-1]+fraction*(stages[i]-stages[i-1])
 }
 return 1
}

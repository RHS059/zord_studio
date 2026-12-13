// Shot frame ranges are zero-based and end-exclusive. Motion keys are
// [local shot frame, source GLB frame]. Retiming never changes Studio's clip.
const roots=new Set(['Ape','Crane','Frog','Bear','Wolf'])
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
function check(ok,message){if(!ok)throw new Error('Timeline — '+message)}
function keysAt(keys,local){
 const b=Math.max(1,keys.findIndex(k=>k[0]>=local))
 const [x,a]=keys[b-1], [y,c]=keys[b]
 return a+(c-a)*clamp((local-x)/(y-x),0,1)
}

export function compileTimeline(data) {
 const {fps,frameCount,modelFps,modelFrames,shots=[],chapters=[],events=[]}=data
 for(const n of [fps,modelFps])check(Number.isFinite(n)&&n>0,'invalid frame rate')
 for(const n of [frameCount,modelFrames])check(Number.isSafeInteger(n)&&n>0,'invalid frame count')
 const duration=frameCount/fps, sourceDuration=modelFrames/modelFps
 const ids=new Set()
 let cut=0
 const tracks=shots.map((s,index)=>{
  const {id,frame,endFrame,motion,loop,visible,actor}=s
  check(id&&!ids.has(id),'missing or repeated shot ID '+id)
  ids.add(id)
  check(frame===cut&&Number.isSafeInteger(endFrame)&&endFrame>frame,id+' has a gap, overlap or empty duration')
  cut=endFrame
  const length=endFrame-frame
  if(actor)check(actor==='Falcon'||roots.has(actor),id+' actor '+actor)
  if(visible)check(Array.isArray(visible)&&visible.every(r=>roots.has(r)),id+' visible roots')
  if(loop)check(loop.length===2&&loop[0]>=0&&loop[1]>loop[0]&&loop[1]<=modelFrames,id+' loop bounds')
  const keys=motion??[[0,frame*modelFps/fps],[length,endFrame*modelFps/fps]]
  check(keys.length>1&&keys[0][0]===0&&keys.at(-1)[0]===length,id+' motion must span the shot')
  for(const [i,[local,m]] of keys.entries()){
   check(Number.isFinite(local)&&Number.isFinite(m)&&m>=0&&(loop||m<=modelFrames),id+' motion key '+i)
   if(i)check(keys[i-1][0]<local,id+' keys out of order')
  }
  return {...s,index,start:frame/fps,end:endFrame/fps,duration:length/fps,motion:keys}
 })
 check(!tracks.length||cut===frameCount,'last shot must end at frameCount')
 for(const [i,c] of chapters.entries()){
  check(c.label&&Number.isInteger(c.frame)&&c.frame<=frameCount&&(!i?c.frame===0:c.frame>chapters[i-1].frame),'chapter '+i)
 }
 for(const e of events){
  check(e.id&&Number.isInteger(e.frame)&&e.frame>=0&&e.frame<frameCount,'invalid event '+e.id)
  if(e.endFrame!=null)check(Number.isInteger(e.endFrame)&&e.endFrame>e.frame&&e.endFrame<=frameCount,e.id+' endFrame')
  if(e.pan!=null)check(Math.abs(e.pan)<=1,e.id+' pan')
 }
 function at(seconds){
  const clock=clamp(seconds,0,duration)
  if(!tracks.length)return {clock,t:clock*sourceDuration/duration,elapsed:clock,u:clock/duration,start:0,end:duration,duration}
  // Stabilize the start of each take after seconds → fraction → seconds.
  const x=clock*fps,frame=Math.abs(x-Math.round(x))<1e-7?Math.round(x):x
  const track=tracks.findLast(s=>frame>=s.frame)
  const local=clamp(frame-track.frame,0,track.endFrame-track.frame)
  const source=keysAt(track.motion,local)
  const [first,last]=track.loop??[0,Infinity]
  const sample=first+(source-first)%(last-first)
  return {...track,clock,t:sample/modelFps,elapsed:local/fps,u:local/(track.endFrame-track.frame),source}
 }
 // Resume from Studio at the matching point in the film. An exact paused
 // film time takes precedence over this inverse lookup for repeated motion.
 function clockAt(t){
  if(!tracks.length)return duration*clamp(t/sourceDuration,0,1)
  if(t<=0)return 0
  if(t>=sourceDuration)return duration
  let best=0,error=Infinity
  for(let f=0;f<=frameCount;f++){
   const distance=Math.abs(t-at(f/fps).t)
   if(distance<error){best=f;error=distance;if(error<1e-7)break}
  }
  return best/fps
 }
 return {fps,frameCount,duration,sourceDuration,at,clockAt,events,chapters:chapters.map(c=>[c.label,c.frame/fps])}
}

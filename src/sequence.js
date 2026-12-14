import * as T from 'three'
import {isNinja,runSpeed} from './ninja-steps.js'

const V=T.Vector3, clamp=T.MathUtils.clamp, ease=T.MathUtils.smoothstep
export const chapters=[
 ['Run',0],['Launch',5],['Torso',7.6],['Arms',10.1],['Head',13],['Combined',15]
]

// The group is stationary in world space. Integrate the same velocity envelope
// as the foot planting in the 24 fps animation, including the last braking step.
export function roadDistance(t){
 const s=clamp(t-4,0,1)
 return Math.min(4,t)*5+5*(s-s*s*s+.5*s*s*s*s)
}

// Formation extends the running gait beyond the Studio clip's braking
// section. Keep ground, planted feet and debris on its unbroken odometer.
const paced=new Set(['ape-run','frog-bound','frog-land','frog-track','bear-breach','team-approach'])
export function strideDistance(shot){
 if(isNinja(shot)){
  if(shot.id==='wolf-bridge'||shot.id==='wolf-run')return 0
  if(paced.has(shot.id))return runSpeed*shot.t
 }
 return shot.id==='team-approach'?5*shot.t:roadDistance(shot.t)
}

// A cut can rewind or loop the GLB without rewinding the street. Accumulate
// just the distance covered in each take. A seek is independent of playback
// history, and Wolf crosses the stationary bridge in world space.
export function filmRoad({shots=[],modelFps,fps}){
 if(!shots.length)return shot=>roadDistance(shot.t)
 function distance(shot,frame){
  if(shot.id==='wolf-bridge')return 0
  if(shot.id==='team-approach')return 5*frame/modelFps
  const [a,b]=shot.loop??[0,Infinity]
  if(frame<b)return roadDistance(frame/modelFps)
  const cycles=Math.floor((frame-a)/(b-a))
  return cycles*(roadDistance(b/modelFps)-roadDistance(a/modelFps))+
    roadDistance((a+(frame-a)%(b-a))/modelFps)
 }
 let travel=0
 const origin=shots.map(s=>{
  const first=s.motion?.[0][1]??s.frame*modelFps/fps
  const last=s.motion?.at(-1)[1]??s.endFrame*modelFps/fps
  const offset=travel-distance(s,first)
  travel=offset+distance(s,last)
  return offset
 })
 return shot=>origin[shot.index]+distance(shot,shot.source)
}

// Slower trucking for the heavy run. Anchor the end of the track at
// the original gallery walls: the shorter approach simply starts closer.
// No catch-up pan on a cut. The two Wolf takes share a stopped street.
export function ninjaRoad(data){
 const legacy=filmRoad(data),cuts=data.shots
 const rates=cuts.map(s=>paced.has(s.id)?runSpeed:s.id==='wolf-run'?0:null)
 const offsets=new Float64Array(cuts.length)
 let adjust=0
 for(let i=cuts.length-1;i>=0;i--){
  if(rates[i]!=null){
   const [start,end]=[cuts[i].motion[0][1],cuts[i].motion.at(-1)[1]]
   adjust+=(5-rates[i])*(end-start)/data.modelFps
  }
  offsets[i]=adjust
 }
 return s=>{
  const d=legacy(s)
  if(!isNinja(s))return d
  const rate=rates[s.index]
  const spent=rate==null?0:(5-rate)*(s.source-cuts[s.index].motion[0][1])/data.modelFps
  return d+offsets[s.index]-spent
 }
}

export function runway(scene){
 const uniforms={scroll:{value:0},clock:{value:0}}
 const mat=new T.ShaderMaterial({
  uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   varying vec2 ground;
   void main(){
    vec4 p=modelMatrix*vec4(position,1.);
    ground=p.xz;
    gl_Position=projectionMatrix*viewMatrix*p;
   }`,
  fragmentShader:`
   varying vec2 ground;
   uniform float scroll,clock;
   float ink(float d,float width){
    float edge=max(.0001,fwidth(d));
    return 1.-smoothstep(width-edge*.55,width+edge*.55,abs(d));
   }
   float wrap(float x,float period){return mod(x+period*.5,period)-period*.5;}
   void main(){
    vec2 p=ground;
    float x=abs(p.x),z=p.y+scroll;
    float v=wrap(z,4.),u=wrap(p.x,4.);
    float radial=length(p);
    float lift=smoothstep(4.3,7.,clock);
    float fog=smoothstep(5.,27.,radial);
    float face=smoothstep(.01,.10,cameraPosition.y);
    float exitFade=1.-smoothstep(13.35,14.85,clock);
    float opacity=(1.-fog)*face*exitFade;
    vec3 gold=vec3(.98,.70,.11),steel=vec3(.27,.35,.41),paint=vec3(.985,.995,1.);
    vec3 slab=mix(vec3(.69,.75,.81),vec3(.84,.885,.92),1.-smoothstep(0.,10.,x));
    float tile=mod(floor((p.x+2.)*.25)+floor((z+2.)*.25),2.);
    slab+=vec3(.018)*tile;
    slab=mix(slab,steel,.32*max(ink(u,.012),ink(v,.012)));
    slab=mix(slab,paint,.78*max(ink(u-.042,.014),ink(v-.042,.014)));
    float seam=abs(x-8.35);
    slab=mix(slab,steel,.73*ink(seam,.32));
    slab=mix(slab,paint,.82*ink(seam-.28,.018));
    slab=mix(slab,gold,.95*ink(seam,.15)*step(.25,mod(z-.88*seam,1.)));
    float dash=ink(x-4.15,.058)*ink(v,.68);
    float ticks=ink(seam-.55,.135)*ink(wrap(z,.5),.024);
    slab=mix(slab,paint,.95*max(ticks,dash));
    float chevron=ink(wrap(z+abs(x-6.9)*.8,4.),.10)*ink(x-6.9,.53);
    slab=mix(slab,paint,.78*chevron);
    float groove=ink(x-9.43,.09)+ink(x-9.75,.022);
    slab=mix(slab,steel,.75*min(1.,groove));
    slab=mix(slab,paint,.78*smoothstep(7.,22.,-p.y));
    // As the legs deploy, the moving seams give way to the assembly circle.
    vec3 pad=mix(vec3(.87,.90,.93),paint,.36*(1.-smoothstep(0.,7.,radial)));
    float radius=4.7-1.4*smoothstep(8.,12.,clock);
    float angle=atan(p.y,p.x);
    float rim=ink(radial-radius,.015)+ink(radial-radius-.33,.014);
    pad=mix(pad,steel,.45*rim);
    pad=mix(pad,paint,.97*ink(radial-radius-.17,.13));
    pad=mix(pad,gold,.95*ink(radial-radius-.17,.083)*smoothstep(.89,.92,cos(angle*8.)));
    float pulse=min(min(abs(clock-9.58),abs(clock-13.12)),abs(clock-14.46));
    pad=mix(pad,paint,(1.-smoothstep(.02,.48,pulse))*.85*ink(radial-1.7-pulse*6.,.067));
    gl_FragColor=vec4(mix(slab,pad,lift),opacity*.93);
   }`
 })
 const ground=new T.Mesh(new T.PlaneGeometry(62,62),mat)
 ground.rotation.x=-Math.PI*.5
 ground.position.y=-.016
 ground.renderOrder=-5
 ground.visible=false
 // Keep the display surface out of the contact shadow render pass.
 ground.layers.set(1)
 scene.add(ground)
 return t=>{
  ground.visible=t>=0 && t<14.85
  uniforms.scroll.value=roadDistance(t)
  uniforms.clock.value=t
  const sky=ground.visible?1-ease(t,4,7):0
  document.documentElement.style.setProperty('--sky',sky.toFixed(3))
 }
}

function lens(t){
 const arc=(start,end)=>ease(t,start,end)
 const yaw=.43-.73*arc(-.35,5.15)-.33*arc(5.35,8.5)+.74*arc(8.7,12.7)+.26*arc(12.85,15)
 const pitch=.26-.14*arc(-.5,2.7)+.23*arc(2.55,5.45)-.26*arc(5.4,8.8)+.14*arc(8.8,11.65)-.15*arc(11.65,13.65)+.10*arc(13.65,15)
 const fov=33-5*arc(3.75,6.4)-6*arc(11.7,15)
 const dir=new V(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch))
 const right=new V(Math.cos(yaw),0,-Math.sin(yaw))
 const up=new V().crossVectors(dir,right)
 return {dir,right,up,fov}
}

// Capture each piece in camera coordinates. Retain the projected boxes instead
// of all vertices so viewport changes can reframe the action without resampling.
export function capture(root,t){
 const {dir,right,up,fov}=lens(t)
 const view=new T.Matrix4().makeBasis(right,up,dir).transpose(),tmp=new T.Matrix4()
 const box=new T.Box3(),extents=[]
 root.traverseVisible(o=>{
  if(!o.isMesh)return
  box.copy(o.geometry.boundingBox).applyMatrix4(tmp.multiplyMatrices(view,o.matrixWorld))
  extents.push(box.min.x,box.max.x,box.min.y,box.max.y,box.max.z,box.min.z)
 })
 return {dir,right,up,fov,extents:new Float32Array(extents)}
}
function fitShot({dir,right,up,fov,extents},aspect){
 const t=Math.tan(fov*Math.PI/360)
 const sx=t*aspect*.93,sy=t*.85
 let left=-Infinity,r=left,b=left,top=left,front=left,back=Infinity
 for(let i=0;i<extents.length;i+=6){
  const depth=extents[i+4]
  left=Math.max(left,depth-extents[i]/sx)
  r=Math.max(r,depth+extents[i+1]/sx)
  b=Math.max(b,depth-extents[i+2]/sy)
  top=Math.max(top,depth+extents[i+3]/sy)
  front=Math.max(front,depth);back=Math.min(back,extents[i+5])
 }
 const center=right.clone().multiplyScalar((r-left)*.5*sx).addScaledVector(up,(top-b)*.5*sy)
 const depth=(front+back)*.5
 center.addScaledVector(dir,depth)
 return {center,distance:Math.max(left+r,b+top)*.5-depth}
}
export function cameraTrack(samples,aspect){
 const pool=samples.map(s=>fitShot(s.shot,aspect)),n=pool.length-1
 const track=pool.map((sample,i)=>{
  const center=new V()
  let total=0,distance=0
  const steps=i<n*.29?11:8
  for(let k=-steps;k<=steps;k++){
   const near=pool[clamp(i+k,0,n)],weight=Math.exp(-3*k*k/(steps*steps))
   center.addScaledVector(near.center,weight);total+=weight
   distance+=near.distance*weight
  }
  center.divideScalar(total)
  distance/=total
  return {center,distance:Math.max(distance,sample.distance*.955)}
 })
 return progress=>{
  const f=progress*n,i=Math.floor(f),a=track[i],b=track[Math.min(i+1,n)]
  const {dir,fov}=lens(15*progress)
  return {target:a.center.clone().lerp(b.center,f-i),distance:T.MathUtils.lerp(a.distance,b.distance,f-i),dir,fov}
 }
}

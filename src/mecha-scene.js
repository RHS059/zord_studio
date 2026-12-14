import * as T from 'three'
import {bendElbow} from './ninja-elbow.js'

const V=T.Vector3, Q=T.Quaternion, {degToRad:rad,smoothstep,lerp,clamp}=T.MathUtils
const X=new V(1,0,0), Y=new V(0,1,0), Z=new V(0,0,1)
const rotate=(axis,degrees)=>new Q().setFromAxisAngle(axis,rad(degrees))
// Guard curl with the thumb braced across the middle finger (YZX degrees).
// The original toy has a fixed karate palm and no finger channels.
const guard={
 Index:[ [0,0,-49],[0,0,-92],[0,0,-24] ],
 Middle:[ [0,0,-47],[0,0,-91],[0,0,-23] ],
 Ring:[ [0,0,-47],[0,0,-91],[0,0,-23] ],
 Little:[ [-7,0,-43],[11.15,16.785,-66.966],[1.74,5.247,-36.68] ],
 Thumb:[ [13,-24,-11],[65,11,13],[46,22,-3] ]
}
const saved=new WeakMap()

// Three skips writes when two mixer samples are equal. Undo the loading
// stance before sampling so scrubbing and entering a film are reversible.
export function restoreStance(model){
 const list=saved.get(model)
 if(!list)return
 for(const [o,p,q] of list){o.position.copy(p);o.quaternion.copy(q)}
 saved.delete(model)
}

// The assembled body is 9.62 units (50 m). Use the existing cross slides,
// offset thigh links and two real ankle bearings. Keep both soles level.
export function plantStance(model,seconds,gen2=false){
 const w=smoothstep(seconds,13.55,14.97)
 if(!w)return
 const list=[]
 saved.set(model,list)
 const get=name=>{
  const o=model.getObjectByName(name)
  if(o)list.push([o,o.position.clone(),o.quaternion.clone()])
  return o
 }
 const legs=[]
 for(const [s,side] of [[-1,'R'],[1,'L']]){
  const hip=get('Hip_•_'+side),knee=get('Knee_•_'+side),ankle=get('Ankle_•_'+side)
  const a=knee.position,b=ankle.position
  const thigh=Math.hypot(a.y,a.z),shin=-b.y
  const offset=Math.atan2(-a.z,-a.y)
  const bank=rad(s<0?-5:6),toe=rotate(Y,s*(s<0?9:12)*w)
  const forward=s<0?.29:-.88
  const height=(-a.y+shin-.122+Math.sin(bank)*(a.x+b.x))/Math.cos(bank)
  const joint=Math.acos(clamp((height**2+forward**2-thigh**2-shin**2)/(2*thigh*shin),-1,1))
  const pitch=Math.atan2(-forward,height)-Math.atan2(shin*Math.sin(joint),thigh+shin*Math.cos(joint))-offset
  hip.position.x+=s*.07*w
  hip.quaternion.copy(toe).multiply(new Q().setFromAxisAngle(Z,bank*w)).multiply(new Q().setFromAxisAngle(X,pitch*w))
  knee.quaternion.setFromAxisAngle(X,(joint+offset)*w)
  const shank=hip.quaternion.clone().multiply(knee.quaternion)
  ankle.quaternion.copy(shank).invert().multiply(toe)
  const lift=a.clone().applyQuaternion(hip.quaternion).add(b.clone().applyQuaternion(shank)).y-a.y-b.y
  legs.push({hip,lift})
 }
 const sink=(legs[0].lift+legs[1].lift)/2
 for(const {hip,lift} of legs)hip.position.y+=sink-lift
 const frog=get('Frog'),bear=get('Bear'),crane=get('Crane')
 for(const [s,key,reach,bank,flex] of [[-1,'Ape',4,9,13],[1,'Wolf',-3,11,12]]){
  const arm=get(key),pivot=new V(s*1.91,7.68,0)
  const q=rotate(X,-reach*w).multiply(rotate(Z,s*bank*w))
  arm.position.sub(pivot).applyQuaternion(q).add(pivot)
  arm.quaternion.premultiply(q)
  arm.position.y-=sink
  bendElbow(get,key,-rad(flex)*w)
 }
 if(model.getObjectByName('Index_MCP_L')){
  const close=smoothstep(seconds,13.62,14.84)
  for(const [digit,angles] of Object.entries(guard)){
   const joints=digit==='Thumb'?['Opposition','MCP','IP']:['MCP','PIP','DIP']
   angles.forEach(([x,y,z],i)=>{
    // Roll the thumb outside the finger arc before folding it in.
    if(digit==='Thumb'&&!i)z-=43*4*close*(1-close)
    const hinge=get(digit+'_'+joints[i]+'_L')
    hinge.quaternion.slerp(new Q().setFromEuler(new T.Euler(rad(x),rad(y),rad(z),'YZX')),close)
   })
  }
 }
 for(const part of [frog,bear,crane])part.position.y-=sink
 // Clear the revised chest throughout the last bow; keep its neck pin fixed.
 crane.rotateY(rad(3)*w).rotateX(rad(gen2?5:13)*w)
}

// Project real silhouette points rather than fitting a padded bounding sphere.
// Place the lens at a pedestrian's eye height (1.7 m). Solve distance along
// the pavement separately from pitch so ultrawide and portrait remain low.
export function streetCamera(model,aspect,width,height,options={}){
 const fov=36, yaw=rad(options.yaw??14), eye=.327, half=rad(fov*.5)
 const across=new V(Math.cos(yaw),0,-Math.sin(yaw))
 const out=new V(Math.sin(yaw),0,Math.cos(yaw))
 const margin=options.margin??(width<=600&&aspect<1?0:width>900?330:112)
 const tan=Math.tan(half)
 const sx=tan*aspect*.94*Math.max(.5,1-margin/width)
 // Small portrait viewports have toolbars above and below the subject.
 const up=Math.atan(tan*clamp(1-2*(options.top??0)/height,.32,.915))
 const down=Math.atan(tan*clamp(1-2*(options.bottom??40)/height,options.bottom?.32:.72,.865))
 const v=new V(), hull=[],anchor=options.anchor??new V()
 // Keep screen-space extrema per depth slice. The conservative bound is
 // within one twentieth of a unit and avoids rescanning meshes per solve.
 model.updateWorldMatrix(true,true)
 model.traverseVisible(o=>{
  if(!o.isMesh)return
  const a=o.geometry.attributes.position
  for(let i=0;i<a.count;i++){
   v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld)
   v.x-=anchor.x;v.z-=anchor.z
   const z=v.dot(out),x=v.dot(across),y=v.y-eye
   const k=Math.max(0,Math.floor((z+12)*20))
   const row=hull[k]??=[0,0,0,z]
   row[0]=Math.min(row[0],y);row[1]=Math.max(row[1],y)
   row[2]=Math.max(row[2],Math.abs(x));row[3]=Math.max(row[3],z)
  }
 })
 let low=3,high=128,pitch=0
 for(let i=0;i<18;i++){
  const d=(low+high)/2
  let top=0,bottom=0
  for(const row of hull)if(row){
   top=Math.max(top,Math.atan2(row[1],d-row[3]))
   bottom=Math.min(bottom,Math.atan2(row[0],d-row[3]))
  }
  pitch=(top+bottom-up+down)/2
  const fits=top-bottom<=up+down&&hull.every(([min,,x,z])=>x<=(Math.cos(pitch)*(d-z)+Math.sin(pitch)*min)*sx)
  if(fits)high=d
  else low=d
 }
 const distance=high/Math.cos(pitch)
 const target=new V(anchor.x,eye+high*Math.tan(pitch),anchor.z)
 return {target,dir:out.multiplyScalar(Math.cos(pitch)).setY(-Math.sin(pitch)),distance,fov}
}

// Linear, half-float equirectangular light probe. Two banks of towers break
// up the reflected sky. The bright cloud gap is wide enough to run across
// a steel bevel. Three filters the HDRI into its own roughness mip chain.
let probe
export function overcastHDR(){
 if(probe)return probe
 const w=512,h=256, rgba=new Uint16Array(w*h*4)
 const half=T.DataUtils.toHalfFloat, tau=Math.PI*2
 const band=new Float32Array(w*5)
 for(let x=0;x<w;x++){
  const az=((x+.5)/w-.5)*tau,X=Math.cos(az),Z=Math.sin(az)
  const side=Math.abs(X),sector=Math.floor(az*4.46)
  const skyline=side*(.82+.16*Math.sin(sector*97.31))
  band.set([X,Z,skyline,.4+.6*Math.abs(Math.sin(7*sector+2)),Math.pow(Math.abs(Math.cos(az*103)),16)],x*5)
 }
 for(let row=0,p=0;row<h;row++){
  const alt=((row+.5)/h-.5)*Math.PI,y=Math.sin(alt),c=Math.cos(alt)
  const rail=Math.pow(Math.abs(Math.cos(75*alt)),14)
  for(let i=0;i<band.length;i+=5){
   const x=band[i]*c,z=band[i+1]*c
   const light=Math.max(0,-.41*x+.74*y+.528*z)
   const facing=Math.max(0,.58*x+.52*y-.627*z)
   const cloud=Math.sin(5*x+3*z+Math.sin(y*12))*.13+Math.sin(11*z-17*x-5*y)*.07+Math.sin(41*x-35*y+47*z)*.035
   const sky=.88+.64*y+cloud+Math.pow(light,17)*2.85+Math.pow(light,75)*6.8+Math.pow(facing,32)*3.65
   const city=.135+band[i+3]*(.27+.24*y)-band[i+3]*(.20*band[i+4]+.13*rail)
   const street=.099+.17*Math.exp(y*4)+.11*Math.pow(z,10)
   const value=y<0?street:y<band[i+2]?city:sky
   const cool=y<=0?.032:y<band[i+2]?.108:.080-.096*light**8
   rgba[p++]=half(value*(1-cool));rgba[p++]=half(value)
   rgba[p++]=half(value*(1+cool*1.16));rgba[p++]=half(1)
  }
 }
 probe=new T.DataTexture(rgba,w,h,T.RGBAFormat,T.HalfFloatType)
 probe.name='Cloud break over downtown'
 probe.mapping=T.EquirectangularReflectionMapping
 probe.colorSpace=T.LinearSRGBColorSpace
 probe.magFilter=probe.minFilter=T.LinearFilter
 probe.needsUpdate=true
 return probe
}

// A few centimetres of pavement fragments and a sheet of ground vapor,
// anchored in world space so zooming and orbiting keep their parallax.
export function streetContact(set){
 const group=new T.Group()
 group.name='Street-level vapor and spall'
 group.visible=false
 set.add(group)
 let state=93015
 const random=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
 const size=128, pixels=new Uint8Array(size*size*4)
 const n=Float32Array.from({length:size*size},random)
 function field(x,y){
  const i=Math.floor(x),j=Math.floor(y)
  const u=smoothstep(x-i,0,1),v=smoothstep(y-j,0,1)
  const at=(x,y)=>n[(x&127)+((y&127)<<7)]
  return lerp(lerp(at(i,j),at(i+1,j),u),lerp(at(i,j+1),at(i+1,j+1),u),v)
 }
 for(let j=0,p=0;j<size;j++)for(let i=0;i<size;i++){
  const u=i/(size-1),v=j/(size-1)
  const wind=field(4*u,3*v)
  const wave=.55*field(10*u+wind,5*v+wind)+.31*field(23*u,12*v+wind)+.14*field(51*u,39*v)
  const fade=Math.max(0,1-(u*2-1)**2-(v*2-1)**2)**2
  pixels[p++]=pixels[p++]=pixels[p++]=255
  pixels[p++]=Math.round(fade*smoothstep(wave,.17,.78)*255)
 }
 const map=new T.DataTexture(pixels,size,size)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 const mist=new T.SpriteMaterial({map,color:0xb8c4cc,transparent:true,depthWrite:false,opacity:.32})
 const near=mist.clone(),chips=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({roughness:.93}),84)
 chips.name='Broken asphalt'
 chips.receiveShadow=true
 group.add(chips)
 const puff=(x,y,z,w,h,material)=>{
  const sprite=new T.Sprite(material)
  sprite.position.set(x,y,z);sprite.scale.set(w,h,1)
  group.add(sprite)
 }
 for(let i=0;i<18;i++){
  const s=i%2?-1:1
  puff(s*(1.8+random()*8),.29+random()*.6,-6-35*random(),7+random()*17,1.7+random()*2,mist)
 }
 const stamp=new T.Object3D(),color=new T.Color()
 let i=0
 for(const [x,z,yaw] of [[-1.46,.65,-9],[1.28,-.53,12]]){
  for(let j=0;j<42;j++){
   const a=(j+random())/42*Math.PI*2
   const off=.19+random()**2*.79
   const px=(.68+off)*Math.sin(a),pz=.47+(1.30+off)*Math.cos(a),r=.018+.076*random()**2
   stamp.position.set(px,0,pz).applyAxisAngle(Y,rad(yaw)).add(new V(x,-.015,z))
   stamp.rotation.set(random()*.21,random()*6.28,random()*.28)
   stamp.scale.set(r*1.58,r*(.32+random()*.42),r)
   stamp.updateMatrix()
   chips.setMatrixAt(i,stamp.matrix)
   chips.setColorAt(i++,color.setHSL(.59,.12,.023+random()*.05))
  }
  for(const side of [-1,1]){
   puff(x+side*.83,.096,z+.86,1.65,.44,near)
   puff(x+side*.48,.15,z-.99,2.4,.65,near)
  }
 }
 return (active,seconds)=>{
  group.visible=active
  if(!active)return
  const t=smoothstep(seconds,14.3,15)
  chips.visible=t>0
  chips.position.y=-.115*(1-t)
  near.opacity=.43*t
 }
}

/*
 * White Tiger and Mega Tigerzord use the same first 768 frames.
 * Source motion: 01:36–02:08, then 02:35–02:53. The cut skips the pilot,
 * the rider and the unrelated inserts. Model coordinates are Y up, Z forward.
 * The actor's right is negative X. All time inputs are absolute seconds.
 */
import {updateCompanions} from './companion.js'
import {thunderFX} from './thunderfx.js'
import {installTigerFeet} from './tiger-feet.js'

const {PI,sin,cos,hypot,atan2,acos,min,max}=Math
const rad=PI/180
const sat=x=>max(0,min(1,x))
const phase=(t,a,b)=>sat((t-a)/(b-a))
const rise=(t,a,b)=>{const u=phase(t,a,b);return u*u*(3-2*u)}
const bell=(t,a,p,b)=>rise(t,a,p)-rise(t,p,b)
// The pads stop at contact. The load on the chassis keeps moving,
// decelerates to the most compressed pose, then releases more slowly.
const compression=(t,contact,low,release,rest)=>{
 const u=phase(t,contact,low)
 return u*(2-u)-rise(t,release,rest)
}
const mix=(a,b,u)=>a+(b-a)*u
const sides=[['R',-1],['L',1]]
const chapters=[['Awaken',0],['Paws',4.125],['Roar',9.75],['Charge',12.625],['Leap',19.75],['Transform',22.5],['Warrior',29.875]]
export const tigerFilm={duration:32,chapters,create:args=>produce(args,false)}
export const megaTigerFilm={
 duration:1345/24,
 chapters:[['Tiger',0],['Charge',12.625],['Warrior',22.5],['Unicorn',32],['Lion',33.875],['Griffin',35.75],['Firebird',37.625],['Formation',40.375],['Shoulders',44.125],['Legs',46.25],['Armor',48.5],['Helmet',52.25],['Mega Tiger',53.75]],
 create:args=>produce(args,true)
}

// Local rest transforms, including pivots without a track, must be restored on
// every seek. Using the source samplers also preserves the exact final pose at 8s.
function bind(T,asset){
 const byName=new Map(),rest=[],curves=[]
 asset.scene.traverse(o=>{
  byName.set(o.name,o)
  if(o.isMesh){
   o.castShadow=o.receiveShadow=true
   // Classic exports the Unicorn throat as a mesh on its own pivot.
   // Its roar still needs to start at rest when scrubbing backwards.
   if(!o.name.endsWith('_•_throat'))return
  }
  rest.push([o,o.position.clone(),o.quaternion.clone()])
 })
 const get=name=>byName.get(name)
 for(const tr of asset.animations[0]?.tracks||[]){
  const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(tr.name)
  curves.push([get(nodeName)[propertyName],tr.createInterpolant()])
 }
 get.scene=asset.scene
 get.sample=seconds=>{
  for(const [o,p,q] of rest){o.position.copy(p);o.quaternion.copy(q);o.visible=true}
  for(const [p,curve] of curves)p.fromArray(curve.evaluate(seconds))
 }
 return get
}

// The GLB batches the temple pins with other gold and silver trim.
// Work on film-local copies. Each complete cylinder translates rigidly
// along its axle, with no change to the shared meshes or the seated pose.
function templePins(crest){
 const pieces=[]
 crest.traverse(o=>{
  if(!o.isMesh)return
  const {index,attributes:{position:p}}=o.geometry
  const layer=o.material.name.split(' ')[0]
  const dimensions={Black:[.38,.529,.212],Gold:[.52,.548,.145],Silver:[.54,.567,.103]}[layer]
  if(!dimensions||!index)return
  const [inner,outer,radius]=dimensions,indices=[],pin=new Int8Array(p.count)
  for(let i=0;i<p.count;i++){
   const x=p.getX(i)
   if(Math.abs(x)>inner&&Math.abs(x)<outer&&hypot(p.getY(i)-8.659,p.getZ(i)-.224)<radius){
    indices.push(i)
    pin[i]=Math.sign(x)
   }
  }
  // Never tear a triangle if a future export changes the batching.
  if(!indices.length)return
  for(let i=0;i<index.count;i+=3){
   const side=pin[index.getX(i)]
   if(side!==pin[index.getX(i+1)]||side!==pin[index.getX(i+2)])return
  }
  const geometry=o.geometry.clone()
  o.geometry=geometry
  pieces.push({geometry,p,indices,pin})
 })
 let previous=0
 return distance=>{
  if(distance===previous)return
  previous=distance
  for(const {geometry,p,indices,pin} of pieces){
   const out=geometry.attributes.position
   for(const i of indices)out.setX(i,p.getX(i)+pin[i]*distance)
   out.needsUpdate=true
   geometry.computeBoundingBox()
   geometry.computeBoundingSphere()
  }
 }
}

async function produce({T,load},combined){
 const [tiger,squad,mega]=await Promise.all((combined?['Tiger','Thunder','MegaTiger']:['Tiger']).map(async name=>bind(T,await load(name))))
 const setPins=combined&&templePins(mega('Imperial_crest'))
 const root=new T.Group()
 root.name=combined?'Mega Tigerzord • combination':'White Tiger • awakening'
 const V=T.Vector3,Q=T.Quaternion
 const at=(o,x=0,y=0,z=0)=>o.localToWorld(new V(x,y,z))
 const X=new V(1,0,0),Y=new V(0,1,0)
 const worldQ=o=>o.getWorldQuaternion(new Q())
 const aim=(o,q)=>o.quaternion.copy(worldQ(o.parent).invert()).multiply(q)
 const fx=thunderFX(T,root)
 for(const a of [tiger,squad,mega])if(a)root.add(a.scene)
 tiger.sample(0)
 const tail=tiger('Gold_tail'),base=tiger('Tiger')
 const feet=installTigerFeet(base)
 const tailSeat=base.worldToLocal(at(tail))
 const legs=sides.map(([tag,s])=>{
  const n=name=>tiger(name+'_'+tag)
  const hip=n('Ankle'),slide=n('HockSlide'),pad=n('HindPad'),upper=n('Shoulder'),elbow=n('Elbow'),paw=n('Front_paw')
  const a=at(elbow).sub(at(upper)),b=at(paw).sub(at(elbow)),c=at(pad).sub(at(hip))
  return {s,hip,slide,pad,upper,elbow,paw,cover:n('Pauldron'),p0:at(paw),h0:at(pad),
   a:a.length(),b:b.length(),upperRef:atan2(a.z,-a.y),lowerRef:atan2(b.z,-b.y),hindRef:atan2(c.z,-c.y)}
 })

 // Each foreleg is a two-link arm with a leveling paw. At the rear the
 // telescoping hock absorbs the vertical displacement. No link scales.
 function plant(l,front,rear){
  const {upper,elbow,paw,cover,a,b,upperRef,lowerRef,hip,pad,slide,hindRef}=l
  const reach=front.clone().sub(at(upper))
  const d=min(a+b,max(b-a+.001,hypot(reach.y,reach.z)))
  const turn=atan2(reach.z,-reach.y)
  const thigh=turn-acos(max(-1,min(1,(a*a+d*d-b*b)/(2*a*d))))
  const shin=turn+acos(max(-1,min(1,(b*b+d*d-a*a)/(2*b*d))))
  aim(upper,new Q().setFromAxisAngle(X,6*rad+upperRef-thigh))
  aim(elbow,new Q().setFromAxisAngle(X,-10*rad+lowerRef-shin))
  aim(paw,new Q())
  // Lift each tower on its guide before the shoulder sweeps through.
  const swivel=upperRef-thigh
  cover.position.y+=.393*rise(swivel,0,.53)
  cover.rotation.x-=min(.11,max(0,swivel*.41))
  // The rear ankle travels on a diagonal guide. Bias the carrier
  // back as it swings so the sleeve clears the lower edge of the shin.
  const v=rear.clone().sub(at(hip)),swing=atan2(v.z,-v.y)-hindRef
  aim(hip,new Q().setFromAxisAngle(X,PI*.5-swing))
  const fold=hip.rotation.x
  hip.position.y-=max(0,-fold)*.408+max(0,fold-.176)*.398
  hip.position.z+=max(0,-fold)*.56
  slide.position.copy(slide.parent.worldToLocal(rear.clone())).sub(pad.position)
  aim(pad,new Q())
 }
 // A short impulse lets the camera lag behind the first load and then
 // ring down. Every sample is a function of the absolute score position.
 const shock=(time,start,hz=5.7)=>{
  const d=time-start
  return d<=0||d>.74?0:Math.sin(d*hz*2*PI)*Math.exp(-7.8*d)
 }
 const debris=new T.InstancedMesh(new T.IcosahedronGeometry(1),new T.MeshStandardMaterial({
  color:0x504e49,roughness:.92,metalness:.04
 }),144)
 debris.name='Pavement fragments'
 debris.frustumCulled=false
 debris.castShadow=false
 debris.count=0
 debris.instanceMatrix.setUsage(T.DynamicDrawUsage)
 root.add(debris)
 const chip=new T.Object3D()
 function scatter(point,age,power,seed,count=20){
  if(age<0||age>1.28)return
  const [x,z]=point
  for(let i=0;i<count;i++){
   const n=i+seed*37
   const rand=k=>{const a=sin(n*10.273+k*81.1)*3602;return a-Math.floor(a)}
   const a=2*PI*rand(1),v=(1.03+rand(2)*2.82)*power,r=(.012+rand(3)*.046)*power
   const launch=age-.047*rand(4)
   if(launch<=0)continue
   // One ballistic bounce followed by a short skid into the dust.
   const fall=2*v/12
   const after=max(0,launch-fall)
   const h=max(0,after>0?after*(.29*v-6*after):launch*(v-6*launch))
   const dist=.32+power*(1.5+rand(5)*3.33)*(min(fall,launch)+.07*(1-Math.exp(-6*after)))
   if(debris.count>=144||launch>fall+.44)continue
   chip.position.set(x+cos(a)*dist,r*.91+h-1.98*r*rise(after,.21,.44),z+sin(a)*dist)
   chip.rotation.set(a+9*min(launch,fall*1.29),3*a,7*min(launch,fall*1.29))
   chip.scale.set(r,r*.56,r*1.27)
   chip.updateMatrix()
   debris.setMatrixAt(debris.count++,chip.matrix)
  }
  debris.instanceMatrix.needsUpdate=true
 }
 // Solve around the fixed shin pins. Upper links sweep back and the hips
 // lower without translating or scaling the boots on the pavement.
 function bend(rig,degrees){
  if(!degrees)return
  const theta=degrees*rad
  let shift
  for(const [tag] of sides){
   const f=rig('Femur_'+tag),shin=rig('Shin_'+tag),origin=at(shin)
   f.rotateX(-theta)
   shin.rotateX(theta)
   // The folded guard rides the Mega Tiger knee pin. Roll it back
   // against the femur and guide its inner lip past the belt.
   const plate=rig('Folded_greave_'+tag)
   if(plate){
    const pin=at(shin),turn=new Q().setFromAxisAngle(X,theta*.67)
    const pos=at(plate).sub(pin).applyQuaternion(turn).add(pin)
    pos.x+=(tag==='R'?-1:1)*.057*rise(theta,0,.283)
    plate.position.copy(plate.parent.worldToLocal(pos))
    aim(plate,turn.multiply(worldQ(plate)))
   }
   const delta=origin.sub(at(shin))
   f.position.x+=delta.x
   shift=delta
  }
  const center=rig('Tiger')
  center.position.y+=shift.y
  center.position.z+=shift.z
  const waist=rig('Waist_hinge')
  waist.position.y+=theta*.139
  waist.rotateX(theta*.22)
 }
 const hz=1.47,contact=.34,stride=1.6,velocity=stride*hz/contact
 // Integral of a smooth speed ramp. The same distance drives the city,
 // the dust and the feet, including acceleration out of the crouch.
 function road(t){
  function ramp(a,b){
   const u=phase(t,a,b)
   return max(0,t-b)+(b-a)*u**3*(1-.5*u)
  }
  return velocity*(ramp(12.625,13.217)-ramp(21.117,21.292))
 }
 function runStep(time,offset,stance){
  const p=(time-12.625)*hz+offset
  const q=p-Math.floor(p),u=phase(q,stance,1)
  const age=q/hz,plantTime=time-age
  const lock=road(plantTime+.5*stance/hz)
  const next=road(plantTime+(.5*stance+1)/hz)
  // Shorter rear contact uses the same ground speed. While a paw is
  // down, its Z plus the street's displacement is exactly constant.
  // The rising paw eases away from the ground but retains downward
  // speed on return. The cubic peaks at two thirds of the swing.
  return {z:mix(lock,next,rise(u,0,1))-road(time),y:6.75*u*u*(1-u),age,plantTime,lock}
 }
 function animal(t){
  const up=rise(t,.875,3.875)
  const pounce=compression(t,5.08,5.34,5.43,6.28)
  const stomp=compression(t,8.245,8.56,8.72,9.75)
  const roar=bell(t,1.875,3.1,4.75)+bell(t,6.375,7.25,8.45)+bell(t,9.52,10.32,11.75)
  const run=rise(t,12.16,12.99)-rise(t,19.815,20.26),cycle=(t-12.625)*hz*2*PI
  const leap=phase(t,19.875,21.292),arc=4*leap*(1-leap)
  const hit=compression(t,21.292,21.57,21.73,22.47)
  const nod=bell(t,5.11,5.45,6.42)+1.3*bell(t,8.29,8.68,9.78)+1.6*bell(t,21.32,21.69,22.49)
  const wind=bell(t,3.24,3.822,4.69)+bell(t,6.6,7.07,8.11)
  const flex=bell(t,11.75,12.515,12.975)+.53*bell(t,19.46,19.744,19.948)
  const settle=bell(t,21.74,22.23,22.48)
  const sway=.69*shock(t,5.08,3.4)+shock(t,8.245,3.2)+shock(t,21.292,2.3)
  const tension=(1-up)*.355+.265*pounce+.37*stomp+.143*wind+.328*flex+.51*hit-.025*settle+.017*(1+sin(t*5))*(1-rise(t,21.4,22.5))
  // Left and right paws arrive .12 cycles apart. Forequarters take
  // the first load and the rear pair drives the push half a cycle later.
  const beat=(cycle/(2*PI)+.12)%1
  const frontLoad=bell(beat,0,.23,.49),rearLoad=bell(beat,.49,.71,1)
  const bounce=run*(.203+.19*frontLoad+.145*rearLoad)
  base.position.y+=2.73*arc-tension-bounce-.058*sway
  base.rotation.x+=rad*(1.75*(1-up)+1.25*flex+1.33*run*(frontLoad-rearLoad)-8.5*sin(2*PI*leap)+2.54*hit+1.95*stomp+.91*pounce-1.83*wind+.69*sway)
  const head=tiger('Tiger_Head')
  head.rotateX(rad*(7*(1-up)-9*roar+4*nod-2*wind+3.2*run*sin(cycle-.65)-6*arc-2*settle))
  head.position.z+=1.15*Math.abs(head.rotation.x)
  head.rotateY(rad*(-4*bell(t,1,3.75,6)+4*bell(t,6.5,8.5,11.25)))
  head.position.z+=1.12*Math.abs(head.rotation.y)
  tiger('Tiger_Mandible').rotation.x+=rad*(22*roar+4*run*(1+.36*sin(2*cycle))+.9*roar*sin(34*t)+2.5*hit)
  const glint=bell(t,.32,.66,1.7)+.62*bell(t,9.725,10.14,11.36)
  const airborne=(a,b)=>{const r=phase(t,a,b);return 4*r*(1-r)}
  let correction=0
  for(const l of legs){
   const s=l.s
   const front=l.p0.clone(),rear=l.h0.clone()
   const fore=runStep(t,s<0?0:.12,.34),back=runStep(t,s<0?.51:.63,.286)
   const start=s>0?3.825:7.03,apex=s>0?4.551:7.785,touch=s>0?5.08:8.245
   const pawArc=bell(t,start,apex,touch)
   // Settle the paw horizontally before driving it into the road.
   const pawLift=rise(t,start,apex)-phase(t,apex,touch)**2
   // Lead with the claws, then set the hocks down on the second hit.
   const lift=airborne(19.875,21.292),push=airborne(19.904,21.396)
   const abandon=1-rise(t,19.875,20.128)
   front.z+=fore.z*abandon+.563*pawArc+lift*(s>0?.58:.72)
   front.y+=.435*fore.y*run+.71*pawLift+lift*(3.16-.38*sin(leap*PI*2))
   // Shift the hind prints on the first airborne swing only.
   const setback=.266*rise(t,12.515,12.821)
   rear.z+=(back.z-setback)*abandon-.2*push
   rear.y+=.247*back.y*run+push*(2.48+.39*sin(leap*PI*2))
   l.front=front;l.rear=rear
   // Lower both shoulders together whenever a leading foot would be
   // beyond reach. Blend the limit to avoid snapping the extended elbow.
   const socket=at(l.upper),reach=(l.a+l.b-.006)**2-(socket.z-front.z)**2
   const required=socket.y-front.y-Math.sqrt(max(.001,reach))
   const overlap=max(0,.052-Math.abs(required-correction))
   correction=max(correction,required)+overlap*overlap/.208
   if(run>.12){
    for(const [step,p] of [[fore,l.p0],[back,l.h0]]){
     if(step.plantTime<12.624||step.plantTime>=19.875)continue
     const z=p.z+step.lock-road(t)+(p===l.p0?.6:.24-setback)
     fx.dust([p.x,0,z],step.age,.88*run,0x938d86,12+s)
     scatter([p.x,z],step.age,.76*run,12+s,9)
    }
   }
   fx.dust([s*2.26,0,4.9],t-touch,s>0?1.04:1.27,0x9c958d,8+s)
   fx.dust([s*2.26,0,4.9],t-21.292,1.46,0x958f87,3+s)
   fx.dust([s*.9,0,-2.38],t-21.396,1.24,0xa39a91,15+s)
   fx.dust([s*2.87,0,4.33],t-21.49,1.12,0xa8a19a,19+s)
   scatter([s*2.26,4.9],t-touch,s>0?1.12:1.34,8+s)
   scatter([s*2.26,4.9],t-21.292,1.44,3+s)
   scatter([s*.9,-2.38],t-21.396,1.2,15+s)
   if(glint>0)fx.glow(at(head,s*.453,.22,1.46),.49,.82*glint,0xff3c23)
  }
  base.position.y-=correction*(1-rise(t,21.74,22.5))
  for(const l of legs)plant(l,l.front,l.rear)
  tail.position.copy(tail.parent.worldToLocal(base.localToWorld(tailSeat.clone())))
  const flick=bell(t,11.19,12.18,13.12)
  aim(tail,worldQ(base).multiply(new Q().setFromAxisAngle(Y,rad*(4*run*sin(cycle*.5)+3*flick-3*settle)))
    .multiply(new Q().setFromAxisAngle(X,rad*(32*flick+run*(11+5*sin(cycle-.8))+10*arc+12*bell(t,21.4,21.76,22.49)+2.7*nod))))
 }
 // Lens changes are made at cuts. On a phone, dolly back to keep the
 // required horizontal field without distorting the body proportions.
 function frame(t,aspect=16/9){
  t=max(0,min(t,combined?1345/24:32))
  feet.restore()
  fx.reset()
  debris.count=0
  const phaseAt=(a,b)=>phase(t,a,b),e=(a,b)=>rise(t,a,b)
  const terrain='city'
  let pulse=0,flare=0,lightning=0,daylight=.52
  let travel=road(t)
  const impacts=[[5.08,.74],[8.245,.91],[21.292,1.54],[26.36,1.08],[28.21,.22],[29.265,.34],[41.89,.83],[43.925,1.05],[45.44,.49],[45.75,.45],[47.628,1.55],[49.35,.54],[50.297,.62],[51.79,.49],[53.37,.22],[54.03,.57]]
  const kick=impacts.reduce((a,[t0,gain])=>a+gain*shock(t,t0,4.72),0)
  const gait=(e(12.625,13.19)-e(19.75,19.99))*sin((t-12.625)*hz*4*PI-.37)
  const shot=(id,target,offset,span,width,roll=0)=>{
   // Fit the active donor after the authored roar and folding offsets.
   // Otherwise the throat bellows and Lion shutters stay in their rest pose.
   if(cut)updateCompanions((sockets?mega:squad).scene)
   if(Array.isArray(target))target=new V(...target)
   const eye=new V(...offset), d=eye.length(), f=Math.max(span,width/Math.max(.30,aspect))
   let distance=d*Math.sqrt(f/span)
   eye.multiplyScalar(distance/d).add(target)
   if(eye.y<.28){
    const extra=eye.y-target.y
    const next=.28-target.y
    const k=Math.sqrt((distance**2-next**2)/Math.max(1e-6,distance**2-extra**2))
    eye.x=target.x+(eye.x-target.x)*k
    eye.z=target.z+(eye.z-target.z)*k
    eye.y=.28
   }
   if(Math.abs(eye.x)>9.13){
    const dx=eye.x-target.x,dz=eye.z-target.z
    eye.x=Math.sign(eye.x)*9.13
    // Use the clear avenue, even in portrait. Compress the lateral
    // move and widen the lens continuously when a shot crosses broadside.
    eye.z=target.z+dz*Math.sqrt(1+(dx*dx-(eye.x-target.x)**2)/(dz*dz+12))
    distance=eye.distanceTo(target)
   }
   target.y+=min(1,span/6)*(.15*kick+.032*gait)
   eye.y=max(.22,eye.y-.047*kick-.012*gait)
   roll+=.58*kick+.087*gait
   return {id:'tiger-'+id,terrain,travel,pulse,flare,lightning,daylight,
    position:eye,target,fov:2*Math.atan(.5*f/distance)/rad,roll:roll*rad}
  }
  const cut=combined&&t>=32, sockets=cut&&t>=44.125
  tiger.scene.visible=!cut||(!sockets&&t>=40.375)
  if(combined){squad.scene.visible=cut&&!sockets;mega.scene.visible=sockets}
  if(t<32||!combined){
   const h=tiger('Tiger_Head')
   daylight=.12+.66*e(0,4)+.18*e(14,18)-.5*e(21,28)
   if(t<22.5){
    tiger.sample(0)
    feet.update(0)
    animal(t)
    if(t<1.875){
     const u=phaseAt(0,1.875)
     return shot('awaken',at(h,.18,.04,1.30),[3.77+.42*u,-.63+.45*u,3.78-.77*u],2.51-.35*u,2.85,-2+2*u)
    }
    if(t<4.125){
     const u=e(1.875,4.4)
     return shot('rise',at(h,0,-.35,.58),[5.47-1.5*u,-1.8-.6*u,5.09+2.17*u],4.2+1.5*u,5.1,-1.8*u)
    }
    if(t<5.625){
     const u=phaseAt(4.125,5.625)
     return shot('claws',[2.27,.96,4.98],[3.32-1.71*u,-.71,3.39+.56*u],2.61,3.22,-2.4+2*u)
    }
    if(t<9.75){
     const u=e(5.6,9.75),shake=.08*bell(t,8.22,8.29,8.68)*sin(t*50)
     return shot('brace',[0,3.02+shake,3],[8.99-7.35*u,-2.69,11.52+1.81*u],8.21,11.98,1.5-2.74*u)
    }
    if(t<11.375){
     const u=phaseAt(9.75,11.375)
     return shot('roar',at(h,.12,-.28,1.19),[4.54-.96*u,-1.21,3.46+.57*u],2.98-.48*u,3.28,.77+1.8*u)
    }
    if(t<12.625){
     const u=e(11.375,12.52)
     return shot('tail',at(tail,0,0,-2.27),[6.82,-1.42-.76*u,-2.24+2*u],4.3,6.35,2.4-4*u)
    }
    if(t<14){
     const u=e(12.625,14)
     return shot('launch',[-1.16,1.08,-2.26],[-4.2,-.62,.1-2.6*u],3.13,3.61,3.5*u)
    }
    if(t<15.625){
     const u=phaseAt(14,15.625)
     return shot('sprint',at(h,.23,-.25,.55),[6.04-1.4*u,-1.24,3.83+1.8*u],4.32,5.16,1.13-u*3)
    }
    if(t<18.5){
     const u=phaseAt(15.625,18.5)
     return shot('pursuit',[0,3.13,1.65],[-4.58+8.16*u,-2.69,26.32-12.15*u],13.53-5.1*u,12.5-3.48*u,-1.1*u)
    }
    if(t<19.75){
     const u=phaseAt(18.5,19.75)
     return shot('stride',[1.92,1.22,2.67-3.49*u],[6.61,-.85,2.11-1.53*u],4.87,6.84,-3+3*u)
    }
    if(t<22.5){
     const u=phaseAt(19.75,22.5)
     // Keep a fixed low eye against the buildings. A small delayed pan
     // leaves the rise and fall visible rather than riding the arc.
     const look=3.29+1.71*bell(t,19.975,20.76,21.68)
     return shot('leap',[0,look,1.06],[8.98-4.33*u,.4-look,12.37+2.49*u],12.23-2.69*u,14.34-1.98*u,2.8-3.2*u)
    }
   }
   // The source 8-second mechanical track remains intact. Follow individual
   // catches with inserts instead of replacing transformations at the cuts.
   const k=8*phaseAt(22.5,30)
   tiger.sample(k)
   // The hocks rotate forward to become the Warrior's ankles. Keep their
   // horizontal datum anchored to the street throughout the roll-up.
   travel+=legs[0].h0.z-at(legs[0].pad).z
   // Extend the toe after measuring the original pad. The shell
   // advances relative to its ankle, leaving the street fixed.
   feet.update(k)
   // The support edge changes from pad to shin as each foot turns.
   // Correct the small height errors between authored contact keys.
   if(t>=23.875&&t<26.36){
    const shin=tiger('Shin_R')
    shin.updateWorldMatrix(true,false)
    base.position.y-=new T.Box3().setFromObject(shin,true).min.y
   }
   const thump=compression(t,26.36,26.62,26.76,27.49)
   bend(tiger,24*thump+2.55*bell(t,27.43,27.62,27.88))
   tiger('Tiger_Mandible').rotateX(rad*(4.6*bell(t,26.364,26.637,27.27)))
   const lock=bell(t,29.125,29.38,30.2),finish=e(29.75,31.65)
   if(lock>0||finish>0){
    tiger('Elbow_R').rotateX(-rad*(9.5*lock+4.8*finish))
    tiger('Elbow_L').rotateX(-rad*(9*lock+12*finish))
    tiger('Waist_hinge').rotateY(rad*(3.75*lock-6.5*finish))
    tiger('WarriorLift').rotateY(rad*8*finish)
   }
   pulse=bell(t,28.14,28.21,28.46)+bell(t,29.19,29.27,29.45)
   for(const s of [-1,1]){
    fx.dust([s*.88,0,.54],t-26.36,1.13,0xa49d94,18+s)
    scatter([s*.88,.79],t-26.36,1.23,31+s)
    fx.spark([s*.35,8.88,.77],t-28.21,.46,0xffe9a8,13+s)
   }
   fx.spark(at(tail),t-29.265,.62,0xffd085,18)
   if(t<24.125){
    const u=phaseAt(22.5,24.125)
    return shot('unsheathe',at(tail,0,0,-.53),[-4.48+1.72*u,.85,-4.62],3.84+1.64*u,6.29,-1.8*u)
   }
   if(t<26.125){
    const u=e(24.125,26.125)
    return shot('haunches',[0,4.38+.91*u,1.26],[9.08-3.92*u,-4.06-.66*u,11.11+3.62*u],12.89,13.59,3.55-3*u)
   }
   if(t<27.25){
    const u=phaseAt(26.125,27.25)
    return shot('chest',at(h,0,-.01,.52),[2.77-2.57*u,-1.45,6.21+.78*u],4.6,5.52,-1.87+1.44*u)
   }
   if(t<28.625){
    const u=phaseAt(27.25,28.625)
    return shot('helmet',[0,8.77,.32],[1.42-2.24*u,.85-1.12*u,3.87],2.51-.58*u,2.23,-1.4+2.5*u)
   }
   if(t<29.875){
    const u=phaseAt(28.625,29.875)
    return shot('grip',at(tiger('Wrist_R'),-.07,-.12,.8),[-4.11,-1.51+1.2*u,3.42-.53*u],3.77-.77*u,4.75,-4+3*u)
   }
   const u=e(29.875,32)
   return shot('warrior',[0,5.03,.42],[-8.6+5.45*u,-4.66,15.71+1.57*u],13.2-1.04*u,11.92,2.13-2.13*u)
  }
  travel-=3.3
  daylight=.78
  // One arc spans the formation, tower roll and boot inserts. Retain
  // vertical speed through the cuts, with the apex between camera angles.
  const ascent=phaseAt(41.89,44.23)
  const altitude=5.926*(1-(1-ascent)**2.84)-(5.926-1.64)*phaseAt(44.23,47.628)**2
  if(!sockets){
   const n=squad,flight=n('Firebird')
   const muster=e(41.25,43.95)
   n.sample(5.43*muster)
   n('Dragon').visible=false
   const near=t<33.875?'Unicorn':t<35.75?'Lion':t<37.625?'Griffin':'Firebird'
   const launch={Unicorn:32,Lion:33.875,Griffin:35.75,Firebird:37.625}[near]
   const u=phaseAt(launch,launch+(near==='Firebird'?2.75:1.875))
   const together=t>=40.375
   for(const k of ['Unicorn','Lion','Griffin','Firebird'])n(k).visible=together||k===near
   if(!together){
    const a=n(near),paw=near==='Lion',flying=near==='Firebird'
    if(flying){
     a.position.set(-1.5+3*u,8.1+.98*sin(PI*u),-7+10*u+5*u*u)
     a.quaternion.setFromEuler(new T.Euler(rad*(103-20*e(38.14,40.31)),rad*12,rad*(-22+33*u),'ZYX'))
     for(const [side,s] of [['port',-1],['starboard',1]]){
      n('Firebird_•_wing_•_'+side).rotateY(rad*s*12*sin(10*u))
      n('Firebird_•_primaries_•_'+side).rotateY(rad*s*16*sin(10*u-.61))
     }
     return shot('flight',at(a,.1,-.1,0),[8.91-13*u,-4.66+3.36*u,7+6.44*u],6.65,10.54,-10+17*u)
    }
    const side=near==='Griffin'?-1:1
    a.position.x=0;a.position.z=-4.8+5.1*(1-(1-u)**1.76)
    a.rotation[paw?'z':'y']=rad*side*mix(-8,6,rise(u,0,.96))
    const roar=bell(u,.045,.53,.996)
    if(paw)n('Lion_•_Chin').rotateX(16*rad*roar)
    else{
     n(near+'_•_level_head').rotateX(-13*rad*roar)
     n(near+'_•_throat').rotateX(8*rad*roar)
    }
    for(const s of [-1,1])fx.dust([s*(paw?2:.89),0,-4.5],u*1.45,1.24,0xe5cfb3,s)
    const target=paw?new V(0,1.46,a.position.z+.91):new V(0,2.24,a.position.z+.12)
    return shot(near.toLowerCase(),target,[side*(7.11-3.3*u),paw?-.98:-1.76,6.84-1.26*u],paw?4.63:5.13,paw?8.27:6.5,-side*(3-3*u))
   }
   const s=e(40.375,44.125)
   tiger.sample(8)
   feet.update(8)
   // Fly the tail clear of the wrist before the four plates roll over.
   const released=e(40.92,41.85)
   const gather=bell(t,41.19,41.69,41.917)
   bend(tiger,24*gather)
   tiger('Tiger_Head').rotateX(-rad*.55*gather)
   tail.position.z+=1.75*e(40.39,40.92)
   tail.position.copy(tail.parent.worldToLocal(at(tail).add(new V(-5.66*released,14*released,3.5*released))))
   base.position.y+=altitude
   for(const [tag,sign] of sides){
    const boot=n(sign<0?'Unicorn':'Griffin')
    const lock=e(42.49,43.94)
    boot.position.x=sign*mix(5.98,1.64,lock)
    boot.position.z=mix(10.31,0,e(42.08,43.6))
    const air=phaseAt(42.04,43.925)
    boot.position.y+=.73*4*air*(1-air)
    // Set both runners to their pavement datum at the exact boot beat.
    boot.position.y-=e(43.65,43.925)*(sign>0?.0317015:0)
    boot.rotation.y=sign*PI*(1-e(41.71,43.32))
    tiger('Elbow_'+tag).rotateX(-rad*23*e(40.6,42.32))
    tiger('Shoulder_'+tag).rotateZ(sign*rad*9*e(40.8,42.32))
    fx.dust([sign*.84,0,.71],t-41.89,1.22,0xa6978c,sign+11)
    scatter([sign*.84,.93],t-41.89,.97,17+sign)
    fx.dust([sign*1.6,0,.52],t-43.925,1.27,0xa4998c,sign+14)
    scatter([sign*1.6,.81],t-43.925,1.18,27+sign)
   }
   const lion=n('Lion')
   const escort=e(41.19,42.83)
   lion.position.set(0,.734+17.547*escort-5.57*e(43.52,44.26),10.84-17*e(42.51,43.64))
   lion.quaternion.setFromEuler(new T.Euler(-PI*.5+escort*PI*.5,PI,0,'YXZ'))
   const fly=phaseAt(40.375,42.4)
   flight.position.set(0,12.25+4.54*fly,2.3+35*fly)
   flight.quaternion.setFromEuler(new T.Euler(rad*(99+14*fly),rad*(-7+11*fly),-2*rad,'ZYX'))
   const rack=e(41.94,43.95)
   pulse=bell(t,43.89,43.95,44.3)
   return shot('formation',[0,5.89+2.89*s,4-3*rack],[3.24-4.3*s,-4.32,25.44-5*rack],17.76+1.31*rack,27.45-13.48*rack,-.88+1.18*rack)
  }

  // At the shoulder cut the shot is inside the boot sockets. The loaded
  // receiver rig uses a separate shin carrier and the actual locking hinges.
  const m=mega
  m.sample(0)
  const slide=(o,x,y,z)=>o.position.copy(o.parent.worldToLocal(at(o).add(new V(x,y,z))))
  const impact=compression(t,47.628,47.974,48.1,48.98)
  const recoil=bell(t,48.86,49.16,49.49)
  const pitch=bell(t,47.66,48.07,48.99)
  const collarLoad=bell(t,50.297,50.48,51.03)
  const lift=altitude-1.64
  m('Tiger').position.y+=lift
  const lockBack=e(47.92,49.38)
  const finish=e(53.6,55.65)
  const loom=e(51.78,53.38)
  const extended=bell(t,53.43,54.4,55.91)
  bend(m,22*impact+3.2*recoil+6.41*collarLoad)
  m('Waist_hinge').rotateX(rad*(2.84*pitch-1.15*recoil+1.42*bell(t,49.354,49.545,50.12)+1.26*collarLoad))
  m('WarriorLift').rotateX(rad*(1.15*bell(t,47.74,48.16,49.11)-1.16*recoil))
  m('Waist_hinge').rotateY(-rad*1.25*finish)
  m('WarriorLift').rotateY(rad*8*finish)
  m('Tiger_Mandible').rotateX(rad*(3.6*extended))
  for(const [tag,sign] of sides){
   const cap=m('Pauldron_'+tag),panel=m('Lion_•_Paw_'+sign)
   const h=e(44.21+(sign>0?.31:0),45.45+(sign>0?.31:0))
   const k=e(48.48,50.32),align=e(48.48,49.89)
   cap.rotateZ(sign*rad*90*(1-h))
   slide(cap,0,-.36*(1-h),0)
   // The collars travel rigidly on the Lion's paws, then descend onto
   // the horizontal Tiger towers. Keep the sleeves on their mating faces.
   const collar=m('Scapular_collar_'+tag)
   const seat=panel.worldToLocal(at(collar))
   const mount=worldQ(panel).invert().multiply(worldQ(collar))
   m('Elbow_'+tag).rotateX(-rad*((sign<0?15:21)*extended+7*finish+10.3*bell(t,47.692,48.14,49.07)+4.1*bell(t,50.33,50.54,51.12)))
   slide(panel,sign*3.21*(1-align),5.79*(1-k)+16*(1-e(47.75,48.98)),-5.42*(1-align)-10*(1-e(47,48.82)))
   panel.rotateZ(sign*rad*52*(1-align))
   collar.position.copy(collar.parent.worldToLocal(panel.localToWorld(seat)))
   aim(collar,worldQ(panel).multiply(mount))
   // The assembled shoes remain on their ground datum while the upper
   // links lower the receiver. These are separate carriers on the same pin.
   const boot=sign<0?'Unicorn':'Griffin'
   for(const key of [boot,boot+'_•_raise_chassis'])slide(m(key),0,-lift,0)
   fx.spark([sign*2.35,9.38+lift,.65],t-45.44-(sign>0?.31:0),.82,0xffdd98,sign+8)
   fx.spark([sign*1.17,4.15,.38],t-47.62,1.16,0x93daff,sign+18)
   fx.dust([sign*1.8,0,.76],t-47.628,1.65,0xa09b96,sign+31)
   scatter([sign*1.78,1.03],t-47.628,1.47,sign+35,28)
   fx.spark([sign*2.42,10.2,-.25],t-50.297,.81,0xffd283,sign+2)
  }
  const lion=m('Lion')
  slide(lion,0,1.58*(1-lockBack),-5.65*(1-lockBack))
  const bird=m('Firebird')
  slide(bird,-1.87*(1-e(50.38,51.14))+.132*bell(t,51.29,51.704,51.82),4.72*(1-e(50.28,51.15)),7.5*(1-e(50.81,51.82))+26*(1-e(49.21,50.42)))
  bird.rotateY(-.57*(1-e(50.28,51.38)))
  for(const [key,sign] of [['port',-1],['starboard',1]]){
   m('Firebird_•_wing_•_'+key).rotateY(sign*1.31*(1-e(50.28,51.25)))
  }
  // Lead the mask by the depth of its brow, then draw the pins in
  // when the rim has reached the temple recesses.
  const clearance=4.94*(1-loom)+27*(1-e(51.07,52.31))
  setPins(.061*rise(clearance,0,.08))
  slide(m('Imperial_crest'),0,clearance,.026*rise(clearance,.065,.26))
  fx.spark([0,8.74,-1.73],t-49.35,1.32,0xffd38d,34)
  fx.spark([-3.68,6.44,2.81],t-51.79,1.11,0xffd590,24)
  fx.spark([0,10.54,1.27],t-53.37,.78,0xffdca2,6)
  pulse=bell(t,45.32,45.45,45.77)+bell(t,47.58,47.64,47.98)+bell(t,49.27,49.41,49.62)+bell(t,51.71,51.83,52.1)+bell(t,53.31,53.39,53.75)
  if(t<46.25){
   const u=e(44.125,46.25)
   return shot('shoulders',[-2.72,9.56+lift,.18],[-5.11+3.46*u,-.75+.5*u,4.45+2.45*u],3.96+1.13*u,4.9+1.4*u,-4+5*u)
  }
  if(t<47.375){
   const u=phaseAt(46.25,47.375)
   return shot('boots',[-1.1,5.51+.5*lift,.24],[-4.13,-3.94,5.19+1.32*u],7.44,8.2,2.7-2.6*u)
  }
  if(t<48.5){
   const u=phaseAt(47.375,48.5)
   return shot('latch',[1.27,4.81+.16*lift,.29],[2.71+1.45*u,-2.62,5.13],5.75-.25*u,4.33,-1.7+1.8*u)
  }
  if(t<50.5){
   const u=e(48.5,50.5)
   return shot('collar',[0,9.31+u*.16,-1.05],[4.21-6.72*u,.77-2.21*u,-10.35],7.21,12.56,2.9-3*u)
  }
  if(t<52.25){
   const u=e(50.5,52.25)
   return shot('bracer',at(bird,.1,0,0),[-6.93+2.36*u,-3.96+2.49*u,7.93-1.42*u],7.92-1.87*u,8.69-1.15*u,5-6*u)
  }
  if(t<53.75){
   const u=phaseAt(52.25,53.75)
   return shot('crown',[0,10.49+.53*(1-loom),.52],[1.48-1.42*u,.04-.88*u,4.29],3.25-.68*u,3.25-.87*u,1.42-1.76*u)
  }
  daylight=.34-.51*finish
  const eruption=e(53.91,54.17)
  flare=bell(t,54,54.49,55.96)
  pulse+=flare*.68
  for(const s of [-1,1]){
   fx.dust([2.06*s,0,-.07],t-54.03,1.57,0xeeeeff,s)
   for(let i=0;i<6;i++){
    const p=[s*(4.87+.16*i),1.89*i+.85,-2.89]
    fx.spark(p,t-54.115-.137*i,1.82,i%2?0xffd6a8:0xbadfff,i+30*s)
    fx.glow(p,3.46,.49*flare,0xffb659)
   }
   fx.bolt([s*6.4,15.11,-2.19],[s*5.21,.13,-2.22],t,.088,0x97daff,eruption*(1-e(54.78,55.7)))
  }
  return shot('mega',[-.13,5.89,.26],[9.04-5.67*finish,-5.43,17.2+2.45*finish],15.86-1.54*finish,15.22,1.4-1.4*finish)
 }
 return {root,frame}
}

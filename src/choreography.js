/** Film choreography uses the original GLB channels as independent motion
 * sources. Joint angles, pivots and distances remain in model space. */
import {wallRun} from './wall-run.js'
import {ninjaStride} from './ninja-stride.js'
import {setElbowBend} from './ape-elbow.js'
import {bendElbow} from './ninja-elbow.js'
import {Euler,Quaternion,Vector3} from 'three'
const D=Math.PI/180, tau=2*Math.PI
const mix=(a,b,t)=>a+(b-a)*t
const clip=t=>Math.max(0,Math.min(1,t))
function ease(a,b,u){const x=clip((u-a)/(b-a));return x*x*(3-2*x)}
const bell=(a,b,c,u)=>ease(a,b,u)*(1-ease(b,c,u))
// A loaded joint accepts momentum immediately, decelerates into the
// stop and returns more slowly. Unlike a pose blend it has entry speed.
function compression(a,b,c,u){
 const q=clip((u-a)/(b-a))
 return q*(1.5-.5*q*q)*(1-ease(b,c,u))
}
const rot=(x=0,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(D*x,D*y,D*z,'YXZ'))
const V=(x,y,z)=>new Vector3(x,y,z)
// The soles meet the road five frames before the Bear catch. The two
// contacts share one compression and separate ground and latch effects.
export const plantLead=5
const roots=['Frog','Ape','Wolf','Bear','Crane']
const centers={Frog:[2.04,0,0],Ape:[6.20,0,1.29],Wolf:[-6.20,0,1.35],Bear:[-2.50,0,0]}
const ranks={Wolf:[-6.40,0,-.2],Bear:[-2.40,0,.38],Ape:[1.3,0,-.55],Frog:[5.1,0,0]}

// The fourth lane opens around the incoming Mastodon. Use the same
// offset for the dust contact map and the rig.
export function laneShift(shot,name){
 if(shot?.mastodon==='arms'&&name==='Bear')return -2.17
 if(shot?.mastodon==='cannons'&&name==='Wolf')return -2.62
 if(shot?.mastodon==='cannons'&&name==='Frog')return .48
 return 0
}

// Allows effects to transform the same planted sole locations into this take.
export function streetTransform(shot,rootName){
 const d=centers[rootName]??[0,0,0]
 if(shot?.id?.startsWith('team-')&&ranks[rootName])return d.map((a,i)=>a+ranks[rootName][i]+(i?0:laneShift(shot,rootName)))
 return d.slice()
}

export function choreography(model,timeline,clips){
 const bones={},channels={},handClips={Ape:[],Wolf:[]},headClips={Ape:[],Wolf:[]}
 // Retime the carrier with the helmet in the wrist close-up. Its two
 // slides must stay seated when the film delays head retraction.
 const helmet=['Ape__head','Ape__helmet_lift','Ape__helmet_saddle','Seal_carrier_R']
 const bind=[]
 for(const key of roots){
  const root=model.getObjectByName(key)
  channels[key]=[]
  root.traverse(o=>{
   if(!o.name)return
   bones[o.name]=o
   if(!o.isMesh)bind.push([o,o.position.clone(),o.quaternion.clone()])
  })
 }
 for(const c of clips)for(const track of c.tracks){
  const [name,attr]=track.name.split('.')
  const target=bones[name]
  if(!target)continue
  let parent=target
  while(parent.parent!==model)parent=parent.parent
  const data=[target[attr],track.createInterpolant()]
  const actor=parent.name
  channels[actor].push(data)
  if(handClips[actor]){
   const carrier=bones[actor+'_glove']
   for(let p=target.parent;p;p=p.parent)if(p===carrier){
    handClips[actor].push(data);break
   }
   if(helmet.includes(name)||name==='Wolf_head'||name==='Mandible')headClips[actor].push(data)
  }
 }
 function read(key,frame){
  const t=frame/24
  for(const [out,spline] of channels[key])out.fromArray(spline.evaluate(t))
  return bones[key]
 }
 function base(frame){
  for(const [o,p,q] of bind){o.position.copy(p);o.quaternion.copy(q)}
  for(const n of roots)read(n,frame)
 }
 function shift(n,x,y,z){bones[n].position.add(V(x,y,z))}
 function spin(name,x,y=0,z=0){bones[name].quaternion.premultiply(rot(x,y,z))}
 function turn(n,pivot,r){
  const o=bones[n]
  o.position.sub(pivot).applyQuaternion(r).add(pivot)
  o.quaternion.premultiply(r)
 }
 function runner(shot,n){
  shift(n,...streetTransform(shot,n))
  if(n==='Ape'){
   // Pump the near fist up to the collar. Keep the two hands a half
   // stride apart and retain the live shoulder sockets on the abdomen.
   const phase=tau*(shot.t/.9+.15)
   for(const side of ['R','L']){
    const up=.5+.5*(side==='R'?-1:1)*Math.cos(phase)
    spin('Ape__shoulder_'+side,0,0,32*up)
    const master=bones['Ape__master_'+side],fore=bones['Ape__forearm_'+side]
    setElbowBend(master,fore,master.rotation.z+fore.rotation.z+D*(7+48*up))
   }
  }
 }
 const {Wolf,Frog,Bear,Crane}=bones
 // The source starts braking after frame 96. Continue the gait using
 // matching full strides of each actor from its own steady run. Blend
 // in joint space before braking, so neither feet nor chassis reset.
 const strideFrames={Ape:21.6,Frog:21.6,Wolf:20,Bear:16}
 const extended=Object.entries(strideFrames).map(([actor,period])=>({
  actor,span:period*Math.ceil(36/period),
  tracks:channels[actor].map(([out,spline])=>[out,spline,out.clone()])
 }))
 function convoy(shot){
  const frame=shot.source,blend=ease(64,88,frame)
  for(const {actor,span,tracks} of extended){
   if(shot.mastodon==='arms'&&(actor==='Ape'||actor==='Wolf'))continue
   if(blend>0)for(const [out,spline,next] of tracks){
    next.fromArray(spline.evaluate((frame-span)/24))
    if(blend>=1)out.copy(next)
    else if(out.isQuaternion)out.slerp(next,blend)
    else out.lerp(next,blend)
   }
   runner(shot,actor)
  }
  // Keep the wing hinges in their flight range while the other actors run.
  read('Crane',shot.u*94)
  const p=shot.clock*2.46
  Crane.position.set(-3.9+.39*Math.sin(.7*p),4.42+.17*Math.cos(p),-2.8+.3*Math.sin(.6*p))
  Crane.quaternion.copy(rot(3*Math.sin(p),4*Math.cos(.7*p),6*Math.cos(.9*p)))
 }
 // The front pads take the landing, then the heels push away. Measure the
 // separation on the rig at handover, as the feet differ between editions.
 read('Frog',22)
 const padZ=()=>bones['Palm_fold_•_R'].getWorldPosition(V()).z
 const ankleZ=()=>bones['Ankle_•_R'].getWorldPosition(V()).z
 const footprint=padZ()-ankleZ()
 function frog(shot){
  const {id,u}=shot
  if(id==='frog-rise'){
   // Compress on all four feet, then let the planted rear pair
   // launch the unit. Match position and lift rate into torso-lock.
   const f=u*35,air=clip((f-13)/22)
   read('Frog',shot.source)
   const folded=Frog.position.y
   const h=2.33+air*(2.55+air*(-2.32+1.86*air))
   Frog.position.set(0,air>0?h:folded,mix(-2.97,-1.41,ease(0,1,air)))
   spin('Frog',-10*bell(.09,.62,1,air),0,-3.5*bell(.1,.48,1,air))
   return
  }
  if(id==='frog-track'){
   // Single extended leap in profile, with the palms catching the air first.
   read('Frog',4+12*u)
   const k=Math.sin(Math.PI*u)
   Frog.position.set(0,3.21+2.26*k,-9+18*u)
   spin('Frog',-4*k)
   for(const side of ['L','R']){
    // The assembled foreleg inherits its thigh. During this alternate animal leap,
    // express it in the original crown frame while applying the two independent arcs.
    const fore=bones['Forelimb_•_'+side],hip=bones['Hip_•_'+side]
    const crown=bones.Crown_slide
    const relative=fore.parent===hip
    const size=relative&&fore.scale.clone()
    if(relative)crown.attach(fore)
    const stretch=ease(.035,.36,u)*(1-ease(.67,1.07,u))
    for(const [joint,bend] of [['Hip',56],['Knee',45],['Ankle',35],
         ['Forelimb',-60],['Elbow',-23],['Palm_fold',-11]]){
     bones[joint+'_•_'+side].quaternion.slerp(rot(bend),stretch)
    }
    if(relative){
     // Reparenting decomposes two matrices. Preserve the rigid casting
     // scale so roundoff never accumulates on replays or backward seeks.
     hip.attach(fore)
     fore.scale.copy(size)
    }
   }
   return
  }
  const front=id==='frog-land',land=front?.53:.45,launch=land+.195
  const a=clip(u/land),b=clip((u-launch)/(1-launch))
  const pose=u<land?mix(10,18,a):u<launch?mix(18,23,(u-land)/(launch-land)):mix(23,31,b)
  read('Frog',pose)
  const rise=(front?4.5:3.8)*(1-a*a+b*(2-b))
  // Integrate the same street speed as filmRoad. The air arcs arrive
  // and depart with zero tangential speed at the supporting foot. Hold
  // that contact in street coordinates even when scrubbing backwards.
  const travel=(front?50:45)*5/24,distance=(front?11:16)+travel
  const middle=(land+launch)/2
  const runIn=-middle*(1-a)**1.5,runOut=(1-middle)*b**1.5
  const pin=(front?-5:-8)+2.60+distance*(middle+runIn+runOut)
  const foot=pose<22?padZ():ankleZ()+footprint
  shift('Frog',2.04,rise,pin-foot-shot.source*5/24)
 }
 function crane(shot){
  const {id,u}=shot
  if(id==='crane-fold'){
   // Delay the visor reveal until the bill clears the face.
   read('Crane',257+63*u)
   Crane.position.set(0,14+.09*Math.sin(Math.PI*u),0)
   Crane.quaternion.copy(rot(1.3*(1-u),-9*(1-ease(.03,.54,u)),5*(1-ease(0,.47,u))))
  }else{
   const rise=id==='crane-rise',bank=ease(.02,.89,u)
   Crane.position.set(.41*Math.sin(Math.PI*u),14+.33*Math.sin(Math.PI*u),0)
   Crane.quaternion.copy(rot(-4+6*u,rise?-22*(1-bank):-16*bank,rise?-26+33*bank:22-43*bank))
  }
 }
 function wolf(shot){
  const {id,u}=shot
  if(id==='wolf-run'){
   runner(shot,'Wolf')
   bones.Mandible.quaternion.copy(rot(0,0,-5-23*bell(.13,.42,.82,u)-12*ease(.8,.99,u)))
   spin('Wolf_head',0,0,-4*bell(.1,.5,.8,u))
   return
  }
  if(id==='wolf-roar'){
   read('Wolf',120)
   Wolf.position.set(0,Wolf.position.y+8,-11.5)
   const howl=bell(.01,.37,.86,u)
   spin('Wolf_head',0,0,-8*howl)
   bones.Mandible.quaternion.copy(rot(0,0,-6-26*howl+1.8*Math.sin(17*u)))
   return
  }
  const f=u*(shot.endFrame-shot.frame)
  // Leap between two distinct deck heights. The run-out inherits the
  // touchdown leg phase. Blue light peaks near the crest of the arc.
  if(f<6){
   read('Wolf',120+46*ease(0,6,f))
   Wolf.position.set(0,8+Wolf.position.y,-11.5)
  }else if(f<47){
   const k=(f-6)/41
   read('Wolf',mix(166,191,k))
   spin('Wolf',mix(0,23,k)-20*ease(.78,1,k))
   // Reach the bridge in stride. Preserve the ballistic root trajectory
   // while transitioning paw and hock channels to the first loaded pose.
   const catchWeight=ease(39,47,f)
   if(catchWeight>0){
    for(const [out,spline] of channels.Wolf){
     const target=out.clone().fromArray(spline.evaluate(5/24))
     if(out.isQuaternion)out.slerp(target,catchWeight)
     else out.lerp(target,catchWeight)
    }
   }
   // The two meshes have different hip heights. Meet the actual keyed
   // takeoff and planted forepaw so neither cut moves the body vertically.
   const travel=channels.Wolf.find(([out])=>out===Wolf.position)[1]
   const lift=8+travel.evaluate(166/24)[1]
   const land=4+travel.evaluate(5/24)[1]
   Wolf.position.set(0,mix(lift,land,k)+12.7*k*(1-k),mix(-11.5,-1,k))
  }else{
   read('Wolf',5+(f-47)*15/57*24/5)
   Wolf.position.set(Wolf.position.x-6.2,Wolf.position.y+4,-1+(f-47)*15/57)
  }
 }
 function bear(shot){
  const {id,u}=shot
  if(id==='bear-launch'){
   // Load the forepaws at the end of the charge. Accelerate off them
   // before turning the shoulder deck, with the heavier rear half trailing.
   runner(shot,'Bear')
   if(shot.mastodon){
    // The rear legs become the receiving sockets on the ground. The
    // Mastodon take measures the two rigid castings' shared contact pose.
    const f=shot.clock*24
    if(f>=916)read('Bear',150+80*ease(916,940,f))
    return
   }
   const t=clip((u*51-37)/14)
   if(t>0){
    Bear.position.set(.04*Math.sin(Math.PI*t),1.93+6.42*(1.74*t*t-.74*t*t*t),-.49-.21*ease(0,1,t))
    spin('Bear',-13*bell(0,.59,1,t),0,3*bell(.05,.65,1,t))
   }
   return
  }
  if(id!=='bear-roar'){runner(shot,'Bear');return}
  read('Bear',120)
  runner(shot,'Bear')
  const snarl=bell(.03,.31,.86,u)
  bones['Bear_•_jaw'].quaternion.copy(rot(3+27*snarl))
  bones['Bear_•_mouth_rail'].quaternion.copy(rot(36+28*snarl))
  spin('Bear_•_face_slide',-7*snarl)
 }
 // Hip centres are expressed relative to the road. Each ankle has an
 // independent target. The two rigid links include the offset between the
 // axis of the thigh bearing and the knee, which is nearly 15 degrees.
 const height=4.68, hipZ=.37, leadZ=1.45, trailZ=-.70
 const fallAt=timeline.events.find(e=>e.id==='body').frame-timeline.shots.find(s=>s.id==='torso-lock').frame
 const thigh=V(0,-1.627,-.437), shin=1.95
 const length=thigh.length(), offset=Math.atan2(-thigh.z,-thigh.y)
 const acos=x=>Math.acos(Math.max(-1,Math.min(1,x)))
 const kneePose=99*D, rearThigh=4.5*D
 const riseY=a=>thigh.y*Math.cos(a)-thigh.z*Math.sin(a)
 const support=(node,radians)=>{
  let y=0
  const c=Math.cos(radians),s=Math.sin(radians),p=V(),q=new Quaternion()
  // Only this casting is in contact. Its rigid children include the
  // next joint, which must not influence the support measurement.
  function sample(group){
   for(const child of group.children){
    if(!child.isMesh){
     if(child===bones['Ankle_•_L'])continue
     sample(child);continue
    }
    const a=child.geometry.attributes.position
    for(let i=0;i<a.count;i++){
     p.fromBufferAttribute(a,i)
     for(let part=child;part!==node;part=part.parent){
      p.multiply(part.scale).applyQuaternion(q.copy(part.quaternion)).add(part.position)
     }
     y=Math.max(y,s*p.z-c*p.y)
    }
   }
  }
  sample(node)
  return y
 }
 // Measure the loaded knee cap and toe profile in each finish. These are
 // cached once per model and are independent of the current playback time.
 const ankleL=bones['Ankle_•_L'], kneeL=bones['Knee_•_L']
 const restY=support(kneeL,kneePose)-riseY(rearThigh)
 const sole=support(ankleL,0)
 const toeY=restY+riseY(rearThigh)-shin*Math.cos(kneePose)
 let low=80,high=113
 for(let i=0;i<17;i++){
  const m=(low+high)/2
  if(support(ankleL,m*D)>toeY)low=m
  else high=m
 }
 const toeAngle=(low+high)*.5
 const toeTable=Array.from({length:49},(_,i)=>support(ankleL,toeAngle*D*i/48))
 function setLeg(side,h,k,a,tilt,ext=0){
  const hip=bones['Hip_•_'+side],knee=bones['Knee_•_'+side],ankle=bones['Ankle_•_'+side]
  // The existing hip cross-slide opens for the deep lunge. Bring both
  // knees onto the same tracks as their soles before the first contact.
  hip.position.set((side==='L'?1:-1)*1.344,-.203,.767)
  knee.position.set((side==='L'?1:-1)*.052,thigh.y,thigh.z)
  ankle.position.set((side==='L'?1:-1)*.159,-shin-ext,0)
  hip.quaternion.copy(rot(h/D-tilt))
  knee.quaternion.copy(rot((k-h)/D))
  ankle.quaternion.copy(rot((a-k)/D))
 }
 function plantedLeg(side,y,z,tilt,ankleZ){
  const dy=y-sole,dz=ankleZ-z
  const joint=acos((dy*dy+dz*dz-length*length-shin*shin)/(2*length*shin))
  const h=Math.atan2(-dz,dy)-Math.atan2(shin*Math.sin(joint),length+shin*Math.cos(joint))-offset
  setLeg(side,h,h+joint+offset,0,tilt)
 }
 function pelvis(y,z,tilt){
  Frog.quaternion.copy(rot(tilt))
  Frog.position.copy(V(0,-.203,.767).applyQuaternion(Frog.quaternion).negate().add(V(0,y,z)))
  plantedLeg('R',y,z,tilt,leadZ)
 }
 const settleLoad=f=>.076*bell(-3,3,17,f)
 function stand(load=0,offsetZ=0,attached=['Bear','Crane','Ape','Wolf']){
  const y=height-load,z=hipZ+offsetZ
  pelvis(y,z,0)
  plantedLeg('L',y,z,0,trailZ)
  for(const n of attached)shift(n,0,y-4.807,z-.437)
 }
 function torso(shot){
  // Replace the old second run with a single uninterrupted descent,
  // impact hold, weight transfer and slow push back to standing.
  const live=shot.elapsed*24
  const f=live+12*ease(62,92,live),plant=fallAt-plantLead, strike=fallAt+4
  // Carry descent velocity past first sole contact. Settle into the
  // kneeling stop over nine frames, then load the newly planted rear heel.
  const q=clip((f-plant)/(strike-plant))
  const loaded=q*(1.75-q*(.5+.25*q)), recovery=ease(strike+8,101,f)
  const ready=ease(24,plant,f)
  const falling=clip((f-22)/(plant-22))
  const flight=1.83*(1-clip((22-f)/22)**2)*(1-falling**2*(.62+.38*falling))
  read('Frog',148+63*ease(0,26,f))
  read('Bear',shot.mastodon?230:150+80*ease(0,37,f))
  Frog.position.set(0,4.42+flight,mix(-1.41,-.33,ease(0,21,f)))
  Bear.position.set(0,8.35+flight,mix(-.7,0,ease(0,27,f)))
  spin('Bear',-6*bell(0,15,29,f))
  if(f<=24)return
  // Reach with the right foot and fold the other shin under the hip.
  const original=[]
  if(f<plant){
   for(const name of ['Frog','Hip_•_R','Hip_•_L','Knee_•_R','Knee_•_L','Ankle_•_R','Ankle_•_L']){
    const o=bones[name];original.push([o,o.position.clone(),o.quaternion.clone()])
   }
  }
  const y=mix(mix(3.61,restY,loaded),height,recovery)-settleLoad(f-104)
  const z=mix(mix(-.34,-1.1,ease(plant-1,strike,f)),hipZ,recovery)
  const catchLoad=shot.mastodon?0:compression(fallAt,strike,strike+11,f)
  const pitch=7*ready+8*ease(plant,strike+3,f)-3.9*ease(strike+3,strike+11,f)-11.1*ease(66,100,f)+1.45*catchLoad
  pelvis(y,z,pitch)
  if(f<=strike){
   const h=mix(-3,4.5,loaded)
   setLeg('L',h*D,mix(87,99,loaded)*D,mix(94,toeAngle,loaded)*D,pitch)
  }else if(recovery<1){
   // The rear toe lifts, then the foot rolls heel-down as it swings into
   // the trailing support position. Keep its entire sole above the street.
   const swing=Math.sin(Math.PI*recovery), roll=1-ease(.32,.998,recovery)
   const phase=roll*48, i=Math.min(47,Math.floor(phase))
   const toe=mix(toeTable[i],toeTable[i+1],phase-i)+.094*swing
   const h=D*(4.5-8.9*ease(.59,1,recovery)+5.6*swing)
   const pitchFoot=toeAngle*D*roll
   const gap=y+riseY(h)-toe
   const k=acos(gap/shin)
   const slide=.145*ease(21,40,(k-pitchFoot)/D)
   setLeg('L',h,acos(gap/(shin+slide)),pitchFoot,pitch,slide)
  }else plantedLeg('L',y,z,0,trailZ)
  // Bear catches before the low point and pitches over the pelvis as
  // the load comes on. From latch onward the mount transform is rigid.
  const settle=ease(24,fallAt,f)
  const saddle=V(0,2.15,.33).applyQuaternion(Frog.quaternion).add(Frog.position)
  Bear.position.lerp(saddle,settle)
  Bear.quaternion.slerp(Frog.quaternion,settle)
  if(f<plant){
   for(const [o,p,q] of original){o.position.lerp(p,1-ready);o.quaternion.slerp(q,1-ready)}
   const lift=flight*ready
   shift('Frog',0,lift,0);shift('Bear',0,lift*settle,0)
  }
  if(!shot.mastodon&&f>plant-5&&f<fallAt){
   // Get square with the pitched saddle first, then drive down its
   // normal. Give the locking stroke finite speed at the contact frame.
   const guide=ease(plant-5,plant+1,f),d=fallAt-f
   const travel=V(0,d*(.126-.010*d),0).applyQuaternion(Frog.quaternion)
   const receiver=V(0,2.15,.33).applyQuaternion(Frog.quaternion).add(Frog.position)
   Bear.position.lerp(receiver.add(travel),guide)
   Bear.quaternion.slerp(Frog.quaternion,guide)
  }
 }
 const chase=wallRun(bones,read,channels)
 function connect(shot){
  const f=(shot.id==='head-lock'?1184:1076)+shot.elapsed*24
  const age=f-1184,red=f-1145
  const k=clip((age+39)/39),seat=clip(age/7)
  read('Frog',360)
  read('Bear',360)
  const craneSeat=read('Crane',360).position.y
  // Three independently timed impacts. The knees load before each hit
  // and absorb the latch impulse without lifting either of the soles.
  // The already seated yoke shifts its weight over the planted hips.
  const yoke=shot.mastodon==='arms'
  const ninja=!shot.mastodon
  const catchLoad=ninja?.037*compression(0,4,14,red)+.039*compression(0,4,14,age)+.027*compression(7,10,18,age):0
  const load=catchLoad+(yoke?settleLoad(f-1087)+.108*bell(1094,1113,1140,f)+.078*bell(1138,1155,1181,f)+.097*compression(7,10,20,age):
   settleLoad(f-1087)+.052*bell(-12,-2,10,red)+.117*compression(0,4.4,16,red)
   +.064*bell(-14,-2,11,age)+.142*compression(0,4.6,16,age)+.097*compression(7,10,20,age))
  const shiftZ=yoke?.095*bell(1091,1117,1145,f)-.046*bell(1140,1156,1184,f):-.047*bell(-9,5,18,red)-.073*bell(-10,6,21,age)
  if(f<1087)torso({elapsed:(f-995)/24})
  else stand(load,shiftZ,['Bear'])
  if(!yoke)for(const [n,s,impact] of [['Ape',-1,red],['Wolf',1,age]]){
   if(impact<0){
    chase(n,f,load,shiftZ)
    if(shot.mastodon==='cannons'){
     // Arc below the already attached shoulder plates, flattening the
     // launch parabola as the turned wrists approach the bearing slots.
     const near=ease(-18,-8,impact)*Math.min(1,-impact/4.65)
     shift(n,s*.43*near,-2.94*near,0)
    }
    if(ninja&&impact>-9){
     // The root isn't the coupling. Solve from the actual keyed pin,
     // not the center of the turning animal. The last two frames slide
     // along the bearing axis; nothing snaps vertically at the edit.
     const o=bones[n],guide=ease(-9,-2,impact)
     const pin=s<0?V(.07,1.20,0):V(.52,0,0)
     const gap=-impact*(.40+.07*ease(1,5,-impact))
     spin(n,0,0,s*6*ease(-6,-2,impact))
     const dock=V(s*(1.91+gap),7.553-load,shiftZ-.067)
     o.position.lerp(dock.sub(pin.applyQuaternion(o.quaternion)),guide)
    }else if(impact>-2.5)turn(n,V(s*1.91,7.553-load,shiftZ-.067),rot(0,0,s*6*ease(-2.5,0,impact)))
    continue
   }
   read(n,360)
   const open=ease(10,20,age),sag=compression(0,4.8,15,impact)
   // The loaded arm absorbs the hit; its forearm and the opposite
   // shoulder follow a few frames later. Keep each pin at its seat.
   const echo=ninja?compression(1,5,13,age)*(s<0?1:0)+.6*compression(8,11,18,age):0
   const flex=bell(2,8,20,impact)
   shoulder(n,s,2*open+(ninja?4.8:3.1)*sag+2.7*echo,
    mix(6,13,open)+(ninja?5.9:4.2)*sag+1.6*echo,(ninja?11:7.2)*flex+3.5*echo)
   shift(n,0,height-load-4.807,hipZ+shiftZ-.437)
  }
  // The wrist close-up plays the slide into the forearm. Keep the face
  // at its pre-slide detent up to that cut so it only retracts once.
  if(f>=1130&&!yoke)for(const [out,spline] of headClips.Ape)if(out.isVector3)out.fromArray(spline.evaluate(221/24))
  if(shot.mastodon==='cannons'&&age>=0){
   // Both hands ride their own plungers during the helmet cut. That
   // frees the former glove close-ups for the dorsal shoulder locks.
   for(const [n,delay] of [['Ape',0],['Wolf',2]]){
    const retract=ease(3,10,age-delay),seat=ease(7,15,age-delay)
    for(const [out,spline] of headClips[n])out.fromArray(spline.evaluate((220+30*retract)/24))
    for(const [out,spline] of handClips[n])out.fromArray(spline.evaluate((262+28*ease(9,18,age-delay))/24))
    const g=bones[n+'_glove']
    g.visible=age>=3
    g.position.y-=1.82*(1-seat)
   }
  }
  const push=1-ease(.25,1,k)
  const approach=1-ease(.03,.95,k),soar=bell(0,.39,1,k)
  const clearance=.94*(1-seat)*(.95+.80*seat)+1.9*push+1.58*soar+1.54*(1-ease(0,.47,k))
  const bank=1-ease(1174,1187,f)
  Crane.position.set(-3.2*approach-13*bank,craneSeat+clearance+16*bank,-5.02*approach-8*bank)
  if(yoke)Crane.position.y+=11*bank
  spin('Crane',-5*approach,12*approach,6*soar-8*approach)
  shift('Crane',0,height-4.807-load*seat,hipZ-.437+shiftZ*seat)
  if(ninja){
   // Capture the neck centerline before the plunge. Compress around the
   // seated socket, lift the visor and let the actuator settle to neutral.
   const guide=ease(-2,3,age),dip=compression(7,10,15,age)
   const level=bell(-9,1,6,age)
   Crane.position.z+=shiftZ*(1-seat)*guide
   spin('Crane',8*level+4.5*dip-2.3*bell(11,15,20,age),-7*level,4*level)
  }
 }
 function shoulder(n,s,reach,side,bend){
  turn(n,V(s*1.91,7.68,0),rot(-reach,0,0).multiply(rot(0,0,s*side)))
  bendElbow(key=>bones[key],n,-bend*D)
 }
 function wristDock(shot){
  const {u,id}=shot
  const red=id==='ape-glove',n=red?'Ape':'Wolf',s=red?-1:1
  const frame=u*26,hit=11
  const k=clip((frame-3)/(hit-3))
  const a=1-k*k*(2.13-1.13*k)+.041*bell(0,3,6,frame)
  const impact=compression(hit,hit+2.8,hit+11,frame)
  // Both arms hold their sockets between close-ups, then transition
  // together to the landing pose rather than resetting the off-camera arm.
  const brace=red?0:ease(.68,.96,u)
  shoulder('Ape',-1,mix(2,12,brace),mix(13,7,brace)+(red?1.5*impact:0),21*brace)
  shoulder('Wolf',1,mix(2,8,brace),mix(13,9,brace)+(red?0:1.5*impact),18*brace)
  // Make room in the forearm before seating the wrist, then replay
  // the authored finger channels alone. No shell or mesh change.
  const retract=(red?221:220)+(red?25:29)*ease(.025,.332,u)
  for(const [out,spline] of headClips[n])out.fromArray(spline.evaluate(retract/24))
  const curl=262+28*ease(.425,.913,u)
  for(const [out,spline] of handClips[n])out.fromArray(spline.evaluate(curl/24))
  const g=bones[n+'_glove']
  g.position.y-=1.82*a
  const guide=1-ease(3,hit-2,frame)
  g.position.x+=s*.36*a*guide
  g.quaternion.premultiply(rot(4*a*guide,0,s*18*a*guide))
  if(red)bones.Wolf_glove.visible=false
  stand(.054*impact,-.03*impact)
 }
 function mastodonClose(shot){
  const f=shot.clock*24
  if(shot.mastodon==='arms'){
   // The open palm closes into a fist before the opposite forearm raises the shield.
   const hit=compression(1216,1219,1229,f)+compression(1247,1250,1257,f)
   stand(.063*hit,-.032*hit,['Bear','Crane'])
  }else{
   const brace=ease(1205,1231,f)
   const impact=compression(1236,1240,1256,f)
   const locks=compression(1246,1248,1253,f)+compression(1253,1255,1257,f)
   shoulder('Ape',-1,2+10*brace+4*impact,13-6*brace,21*brace)
   shoulder('Wolf',1,2+6*brace+5*impact,13-4*brace,18*brace)
   stand(.075*bell(1223,1234,1247,f)+.226*impact+.028*locks,.105*impact-.037*locks)
  }
 }
 function planted(hero,drop,punch,forearm=punch,finish=hero){
  // Swing about the real shoulder sockets before translating the entire
  // stack. This keeps the arm roots seated through the knee compression.
  shoulder('Ape',-1,12+36*punch+17*hero,7+8*hero,21+21*forearm+33*finish)
  shoulder('Wolf',1,8+8*punch-46*hero,9+29*hero,18+13*forearm-10*finish)
  spin('Crane',0,-11*hero)
  for(const n of ['Ape','Wolf','Bear','Crane'])turn(n,V(0,6.2,0),rot(0,-8*hero))
  stand(.18*drop+.119*hero,.123*hero-.084*drop)
 }
 function finale(shot){
  const {id,u}=shot
  if(id==='city-reveal'){
   // Weight transfers to the rear leg before the lead shoulder drives.
   const coil=bell(.14,.39,.78,u)
   const drive=ease(.41,.84,u)-.18*coil+.045*bell(.76,.88,1,u)
   const fist=ease(.53,.92,u)-.12*bell(.29,.53,.75,u)+.06*bell(.85,.94,1,u)
   planted(0,1.32*coil,drive,fist)
   if(!shot.mastodon)spin('Crane',5*coil-1.7*bell(.60,.79,1,u),-6*bell(.19,.55,1,u))
  }else if(id==='chest-flash')planted(0,0,1)
  else{
   const frame=id==='hero'?15+20*u:15*u
   const hero=ease(.7,14,frame)+.033*bell(11,15,22,frame)
   const finish=ease(3,17,frame)+.08*bell(14,18,26,frame)
   planted(hero,.29*compression(15,19,30,frame),1-hero,1-finish,finish)
   if(!shot.mastodon){
    // Lead with the eyes. Counter the torso's turn toward camera left;
    // the final low-angle lens is on camera right, below the visor.
    const sight=ease(0,11,frame)+.054*bell(8,12,20,frame)
    spin('Crane',5.2*sight+1.6*compression(15,18,26,frame),48*sight)
   }
  }
 }
 const runTrack=ninjaStride(bones,read,streetTransform)
 let last=0
 return (shot,timeSeconds)=>{
  if(!shot){
   base(last)
   bones.Ape_glove.visible=bones.Wolf_glove.visible=true
   return
  }
  last=shot.t*24
  base(last)
  const id=shot.id
  const show=['ape-glove','wolf-glove','city-reveal','chest-flash','hero-rise','hero'].includes(id)
  bones.Ape_glove.visible=bones.Wolf_glove.visible=shot.mastodon!=='arms'&&(show||id==='mastodon-catch'||id==='mastodon-salute')
  if(id.startsWith('team-'))convoy(shot)
  else if(id==='ape-run')runner(shot,'Ape')
  else if(id.startsWith('frog-'))frog(shot)
  else if(id.startsWith('wolf-')&&id!=='wolf-glove')wolf(shot)
  else if(id.startsWith('bear-'))bear(shot)
  else if(id.startsWith('crane-'))crane(shot)
  else if(id==='torso-lock')torso(shot)
  else if(id==='arms-lock'||id==='head-lock'||id==='mastodon-yoke')connect(shot)
  else if(shot.mastodon&&shot.frame>=1205&&shot.frame<1257)mastodonClose(shot)
  else if(id.endsWith('-glove'))wristDock(shot)
  else if(show)finale(shot)
  if(!shot.mastodon&&!('falconTime' in shot)&&shot.frame<995)runTrack(shot)
 }
}

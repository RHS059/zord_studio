import * as T from 'three'
import {thunderFX} from './thunderfx.js'
import {Vector3,Quaternion,Euler,MathUtils,PlaneGeometry,ShaderMaterial,Mesh,AdditiveBlending,Vector2,PerspectiveCamera} from 'three'
import {updateFalconCollars} from './falcon-collars.js'
import {medallionKeys} from './finale-clip.js'

const {lerp:mix,smoothstep:ease,clamp}=MathUtils
const V=(x=0,y=0,z=0)=>new Vector3(x,y,z)
const D=Math.PI/180
const rot=(x,y=0,z=0)=>new Quaternion().setFromEuler(new Euler(x*D,y*D,z*D,'ZXY'))
const F=24, join=1105
const pulse=(f,a,b,c)=>ease(f,a,b)*(1-ease(f,b,c))

// The long street tracking shots already have close-ups in the same film.
// Shorten that coverage, keeping the lock shots at their native 24 fps.
// Each triple is [original start, original end, new frame count].
const spans=[[0,141,141],[215,417,202],[453,496,43],[496,561,50],
 [561,604,43],[604,696,77],
 // Trim the head of Formation. Keep its entire final 76 frames together
 // at native speed, including the transition through the Combine marker.
 [746,1295,549]]
export function falconCut(reel){
 let n=0
 const sections=spans.map(([start,end,length])=>{
  const offset=n;n+=length
  return {offset,start,end,length}
 })
 const chapters=reel.chapters.map(([label,t])=>{
  if(label==='Formation')return [label,sections.at(-1).offset/F]
  const s=sections.find(s=>s.start<=t*F+.00001&&s.end>t*F+.00001)
  return s?[label,(s.offset+(t*F-s.start)*s.length/(s.end-s.start))/F]:null
 }).filter(Boolean)
 chapters.push(['Launch',(join+76)/F],['Dock',(join+111)/F],['Flight',(join+169)/F])
 function at(time){
  const f=clamp(time*F,0,reel.frameCount)
  if(f<join-1e-6){
   const {offset,start,end,length}=sections.findLast(s=>f+1e-6>=s.offset)
   return {...reel.at(mix(start,end,(f-offset)/length)/F),falconTime:null}
  }
  const s=f-join,air=s>=111,pass=s>=36&&s<76
  const rush=pulse(s,166,181,203)*.94+pulse(s,201,212,231)*.86
  return {...reel.at(1294.99999/F),falconTime:s/F,
   cloudTravel:[.4*Math.sin(s*.05),s<111?0:3*Math.sin((s-111)*.032),Math.max(s-96,0)*.115],
   daylight:pass||air?.96:.5,terrain:'city', jetstream:rush+.09*ease(s,117,135)}
 }
 return {...reel,at,chapters}
}

function flares(scene){
 const uniforms={flash:{value:0},center:{value:new Vector2()},ratio:{value:1}}
 const mat=new ShaderMaterial({uniforms,transparent:true,blending:AdditiveBlending,
  depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:'varying vec2 p; void main(){p=position.xy;gl_Position=vec4(p,0.,1.);}',
  fragmentShader:`varying vec2 p;uniform float flash,ratio;uniform vec2 center;
   void main(){
    vec2 q=(p-center)*vec2(ratio,1.);
    float d=length(q),b=abs(q.y);
    float core=2.6*exp(-14.*d)+2.2*exp(-9.*d-29.*b);
    float streak=exp(-64.*b-1.8*abs(q.x))+.25*exp(-150.*b);
    float halo=exp(-4.*d)+.33*exp(-12.*abs(d-.27));
    vec3 col=vec3(.91,.974,1.)*core+vec3(.34,.71,1.)*streak+vec3(.04,.33,1.)*halo;
    gl_FragColor=vec4(col+vec3(.54,.72,.86)*pow(flash,5.),flash);
   }`})
 const mesh=new Mesh(new PlaneGeometry(2,2),mat)
 mesh.name='Falcon contact pulse'
 mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=998
 scene.add(mesh)
 const lens=new PerspectiveCamera()
 return (f,point,shot,aspect)=>{
  const intensity=pulse(f,154.5,159.5,174)
  mesh.visible=intensity>0
  if(!mesh.visible)return
  lens.aspect=aspect;lens.position.copy(shot.position);lens.lookAt(shot.target)
  lens.rotateZ(shot.roll||0);lens.fov=shot.fov
  lens.updateProjectionMatrix();lens.updateMatrixWorld()
  const p=point.clone().project(lens)
  uniforms.center.value.set(p.x,p.y)
  uniforms.ratio.value=aspect
  uniforms.flash.value=intensity
 }
}

// The original packed bird includes each CAD pose. Clip 7 supplies the
// sliding rails, folding talons and wing hinges that lead into that seat.
function dockMotion(rig){
 const keys=medallionKeys.map(([name,key,values])=>{
  const channel=rig.root.getObjectByName(name)[key]
  return {channel,values:values.map(v=>channel.clone().fromArray(v))}
 })
 return (u,beat)=>{
  rig.apply('Docked')
  const q=clamp(u,0,1)*30
  const i=Math.min(Math.floor(q),29),blend=q-i
  for(const {channel,values} of keys){
   if(channel.isQuaternion)channel.slerpQuaternions(values[i],values[i+1],blend)
   else channel.lerpVectors(values[i],values[i+1],blend)
  }
  if(beat!==0)for(const k of ['L','R']){
   const side=k==='L'?1:-1
   rig.root.getObjectByName('Shoulder_'+k).rotateZ(side*.26*beat)
   rig.root.getObjectByName('Fold_'+k).rotateZ(side*.16*beat)
  }
 }
}

function camera(from,to,vertical,roll,aspect,safe=1.3){
 const cone=Math.tan(vertical*D/2)*Math.max(1,safe/Math.max(.35,aspect))
 if(cone>1.04)from.sub(to).multiplyScalar(cone/1.04).add(to)
 return {position:from,target:to,fov:2*Math.atan(Math.min(cone,1.04))/D,roll:roll*D}
}
export function falconFinale({model,rig,root}){
 const {body,root:bird}=rig
 const pose=dockMotion(rig)
 const flare=flares(root)
 // Reuse the street plume and contact spark renderer across productions.
 const wake=thunderFX(T,root)
 const get=n=>model.getObjectByName(n)
 const bear=get('Bear'),helm=get('Crane'),frog=get('Frog')
 const actors=[frog,bear,helm,get('Ape'),get('Wolf')]
 const patches=root.getObjectByName('Pavement contact'),town=root.getObjectByName('Downtown avenue')
 const fx=root.getObjectByName('Film effects')
 const disk=V(0,-.734,.387),plate=V(0,.046,rig.classic?-1.058:-1.049)
 let active=false
 return (take,aspect)=>{
  if(take?.falconTime==null){
   if(!active)return null
   if(bird.parent===root)bird.visible=false
   if(patches)patches.visible=true
   flare(-1);wake.reset()
   active=false
   return null
  }
  active=true
  const f=Math.round(take.falconTime*F*1e6)/1e6
  const air=f>=111,pass=f>=36&&f<76
  if(fx)fx.visible=false
  if(town)town.visible=true
  if(patches)patches.visible=f<90
  if(root.fog&&air)root.fog.density=.011
  if(bird.parent!==root)root.add(bird)
  bird.visible=air||pass
  rig.sunlight(false)
  for(const tip of rig.ornaments)tip.o.visible=true

  // Start from the locked torso, arms, wrist plates and helmet. Compress
  // the knee around the pinned ankle, then rotate the entire stack only
  // after the soles have cleared the road.
  // The compression takes 14 frames. Drive off the street in six,
  // matching the final extension speed to the takeoff velocity.
  const crouch=ease(f,70,84)*(1-clamp((f-84)/6,0,1)**2.24),stride=ease(f,90,119)
  const drop=.79*crouch
  const blast=pulse(f,88.6,90.4,98)
  // The bird closes at 0.14 model units/frame. Keep the initial
  // deflection below that speed. The shoulders follow the torso and
  // the helmet, forearms and wingtips respond last.
  const impact=pulse(f,158,162,173)-.24*pulse(f,168,175,185)
  const shoulders=pulse(f,159,165,176)-.24*pulse(f,172,179,190)
  const trailing=pulse(f,161,168,179)-.22*pulse(f,175,183,193)
  wake.reset()
  if(f>=88&&f<111)for(const s of [-1,1]){
   const z=s<0?1.45:-.70,t=(f-(s<0?88:88.8))/F
   wake.dust([s*1.55,0,z],t,1.12,0x969ca7,7+s)
   wake.dust([s*1.57,0,z+.44],t-.09,1.66,0x797e87,21+s)
  }
  model.updateMatrixWorld(true)
  for(const [s,side] of [[-1,'R'],[1,'L']]){
   const hip=get('Hip_•_'+side),knee=get('Knee_•_'+side),ankle=get('Ankle_•_'+side)
   const dy=hip.matrixWorld.elements[13]-ankle.matrixWorld.elements[13]-drop
   const dz=ankle.matrixWorld.elements[14]-hip.matrixWorld.elements[14]
   const length=Math.hypot(knee.position.y,knee.position.z),shin=-ankle.position.y
   const offset=Math.atan2(-knee.position.z,-knee.position.y)
   const joint=Math.acos(clamp((dy*dy+dz*dz-length*length-shin*shin)/(2*length*shin),-1,1))
   const h=Math.atan2(-dz,dy)-Math.atan2(shin*Math.sin(joint),length+shin*Math.cos(joint))-offset
   hip.quaternion.copy(rot(mix(h/D,s<0?-7:-2,stride),0,s*3*stride))
   knee.quaternion.copy(rot(mix((joint+offset)/D,s<0?16:8,stride)))
   ankle.quaternion.copy(rot(mix((-h-joint-offset)/D,21,stride)))
  }
  const lead=ease(f,82,108)
  for(const [name,side] of [['Ape',-1],['Wolf',1]]){
   // Lead with the red fist and tuck the other arm alongside the body.
   const o=get(name),pivot=V(side*1.91,.52,0).add(bear.position)
   const swing=rot((side<0?-113:22)*lead+23*crouch+shoulders*(side<0?4.8:-5.4),0,side*5*lead)
   o.position.sub(pivot).applyQuaternion(swing).add(pivot)
   o.quaternion.premultiply(swing)
   const ext=(side<0?39:10)*ease(f,89,116)-6.7*trailing
   get(name+'_elbow').rotateX(ext*D)
   for(let i=1;i<=7;i++)get(name+'_Mantle_'+i).rotateX(ext*i/8*D)
  }
  helm.rotateY((-12*pulse(f,12,47,83)+6*pulse(f,166,190,234))*D)
  helm.rotateX((-32*lead+5*trailing+7*pulse(f,73,82,92)-5*pulse(f,85,93,110))*D)
  // Tip the load forward over the lead sole before driving up. The
  // hips counter-rotate around the same axis so neither foot slides.
  const lean=8*pulse(f,72,85,96)-3*pulse(f,90,99,110)
  if(lean){
   const hinge=V(0,4.68,.37),windup=rot(lean)
   for(const part of actors){
    part.position.sub(hinge).applyQuaternion(windup).add(hinge)
    part.quaternion.premultiply(windup)
   }
   const counter=windup.invert()
   for(const side of ['R','L'])get('Hip_•_'+side).quaternion.premultiply(counter)
  }
  // Ballistic climb transitions into forward flight. Carry velocity
  // across the launch cut and move through real blocks of the avenue.
  const lift=clamp(f-90,0,16),coast=clamp(f-106,0,44)
  const ascend=lift*(.295+.03*lift)+1.255*coast*(1-coast/88)
  const pitchOver=clamp(f-97,0,38)
  const thrust=clamp(f-165,0,24)
  const distance=1.18*(pitchOver**2/76+Math.max(0,f-135))
    +.43*(thrust**2/48+Math.max(0,f-189))
  const rise=-.35*impact+.64*pulse(f,165,181,194)-3.16*ease(f,185,214)+1.05*ease(f,212,241)
  const lateral=-1.54*pulse(f,121,153,178)+3.8*pulse(f,168,203,238)
  const pivot=V(0,6.36,0),center=pivot.clone().add(V(lateral,ascend+rise-drop,distance))
  const turn=ease(f,99,136)
  const pitch=74*turn+3.4*impact+10*ease(f,161,184)+9*pulse(f,184,204,233)
  const bank=-16*pulse(f,99,126,157)+22*pulse(f,163,191,216)-18*ease(f,204,234)
  const plane=rot(pitch,-11*pulse(f,110,135,171)+13*pulse(f,170,196,217),bank)
  for(const part of actors){
   part.position.sub(pivot).applyQuaternion(plane).add(center)
   part.quaternion.premultiply(plane)
  }
  model.updateMatrixWorld(true)
  const target=plate.clone().applyMatrix4(bear.matrixWorld)
  // Retain closing velocity through the last two frames, then transfer
  // momentum to the combined stack. No sliding beyond the mating face.
  const approach=clamp((f-112)/46,0,1),u=(1-approach)*(1+approach-.93*approach*approach)
  if(f>=158)wake.spark(target,(f-158)/F,.92,0xafeaff,7)
  if(bird.visible){
   const phase=(f-42)*.173
   const flap=Math.sin(phase-.21*Math.cos(phase))*(1-ease(f,115,135))
   pose(ease(f,115,147),flap)
   if(pass){
    const t=(f-36)/40
    body.position.set(-4.08+.82*t,16.83-3.41*t-.17*flap,-37+15*t+6*t*t)
    body.rotation.set(.118+.034*Math.cos(phase),.043,-.142+.31*t)
   }else if(f>=158){
    for(const k of ['L','R']){
     const side=k==='L'?1:-1
     const flex=pulse(f,160,166,177)-.36*pulse(f,172,180,191)
     bird.getObjectByName('Fold_'+k).rotateZ(side*.1*flex+.034*bank/22)
    }
   }
   if(!pass){
    body.quaternion.copy(bear.quaternion).multiply(rot(-90))
    body.rotateX(9*D*u);body.rotateZ(12*D*u)
    body.position.copy(target).sub(disk.clone().applyQuaternion(body.quaternion))
    // The final movement is purely normal to the receiving face.
    body.position.add(V(4.46*u*u,-13*u*u,-6.05*u).applyQuaternion(bear.quaternion))
   }
   updateFalconCollars(body)
   bird.updateWorldMatrix(true,true)
  }
  let shot
  if(f<36){
   const t=ease(f,10,36)
   const visor=helm.position.clone().add(V(-.08,.53-.39*t,.35))
   shot=camera(V(.15-.79*t,8.71-.94*t,1.95+3.46*t),visor,19+15*t,1.1-2.4*t,aspect,.91)
  }else if(pass){
   const t=(f-36)/40
   const eye=V(-3.37+.54*t,8.91,6.81-1.37*t), shoulder=V(-1.88,7.59-.26*t,0)
   const line=body.position.clone().sub(eye).normalize().multiplyScalar(eye.distanceTo(shoulder)).add(eye)
   shot=camera(eye,shoulder.lerp(line,.55),35+7*t,-1,aspect,1.12)
  }else if(f<98){
   const t=(f-76)/22
   shot=camera(V(-1.74+1.42*t,.29,4.83+.68*t+.37*blast),V(0,1.21+1.09*ease(f,89,97),0),38+3*blast,1.2-.69*t,aspect,1.2)
  }else if(f<111){
   const a=(f-98)/13
   shot=camera(V(5.45,.42,8.9),center.clone().add(V(0,-1.6+1.32*a,0)),53-14*a,1-3*a,aspect,1.08)
  }else if(f<169){
   const p=ease(f,111,160),orbit=ease(f,120,148)
   const focus=center.clone().lerp(body.position,.345+.25*p)
   // Stay inside the avenue until the lens clears the roofs. Chase
   // both forms from the front, then arc around to show the socket.
   const eye=focus.clone().add(V(9+16*orbit-13*p*p,1.1+3.8*orbit-2.9*p*p,32-29*orbit))
   shot=camera(eye,focus,39+8*p+2*impact,5.2-9*p,aspect,1.44)
  }else{
   const p=ease(f,169,240)
   const focus=center.clone().add(V(0,.67,1.5))
   const eye=focus.clone().add(V(-7.5+18.25*p,8.2-10.4*p,24-9*p))
   shot=camera(eye,focus,31+6*p,-9+16*p,aspect,1.4)
  }
  // Short, damped lens kick on pavement release and metal contact.
  const shock=blast+.7*pulse(f,97,98,104)+.83*impact
  shot.position.x+=.052*shock*Math.sin(2.57*f)
  shot.target.y+=.096*shock*Math.cos(1.82*f)
  shot.roll+=.015*shock*Math.sin(1.46*f)
  flare(f,target,shot,aspect)
  return shot
 }
}

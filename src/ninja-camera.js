/** The Ninja edit. Lenses ride the lane, not the runners' footsteps.
 * All tracks are evaluated from shot time and the current articulated pose.
 * Y is up; positions are in avenue space, before any street scroll. */
import {MathUtils,Vector3} from 'three'
const {smoothstep:ease,lerp}=MathUtils
const v=(x,y,z)=>new Vector3(x,y,z)
const recoil=f=>f<=0?0:Math.sin(f*1.19)*Math.exp(-.31*f)

export function ninjaCamera(r){
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 return function lens(s){
  const {id,u}=s,f=s.frame+(s.endFrame-s.frame)*u
  const quiet=!!reduced?.matches
  // Keep subject tracking on small screens, easing back toward the avenue
  // on transverse passes rather than taking the lens through a building.
  const narrow=1-ease(r.camera.aspect,.45,.91)
  const pan=quiet?.5:u,bow=ease(pan,0,1)
  const jitter=hit=>quiet?0:recoil(f-hit)
  const shot=(eye,target,angle,width,roll=0)=>r.frame(eye,target,angle,quiet?0:roll,width)
  const track=(p,delta,...args)=>shot(p.clone().add(delta),p,...args)

  switch(id){
   case 'ape-run':{
    // Pavement insert. Let the first two steps pass at lens height,
    // then pull alongside to reveal the entire running silhouette.
    const rise=quiet?1:ease(u,.06,.57)
    const p=r.point('Ape__head')
    p.x*=.46;p.z=-.04+.29*rise+.22*p.z
    p.y=lerp(1.14,2.01+.19*(p.y-3.61),rise)
    return shot([-4.18-2.95*rise+1.19*pan,.48+.42*rise,.37+4.98*bow],p,
     39+8*rise,1.08,-1.1+2.05*rise)
   }
   case 'frog-bound':{
    // Roofline pursuit: look down the length of the jump and close on
    // the first hand plant, keeping the direction of travel screen-right.
    const p=r.center('Frog'),hit=jitter(69)
    p.z+=.24-.59*pan
    return shot([-4.2-2.2*bow,12.9-3.05*bow+.062*hit,p.z-9.17+2.45*bow],
     p,52+4*bow,1.39,.6-2.6*bow)
   }
   case 'frog-land':{
    // Opposing lens on the curb. The street stays level as Frog goes
    // up and over it. The impact reads against a nearly fixed horizon.
    const p=r.center('Frog'),hit=jitter(119)
    const step=ease(pan,.09,.95)
    const z=p.z+11.7-2.83*step
    p.y=.76*p.y+.73-.11*hit
    return shot([-6.37+4.24*step,.56+.085*hit,z],p,43+4*step,1.34,-1.3+1.8*step)
   }
   case 'frog-track':{
    // Long lens carriage, deliberately independent of all three bounds.
    // The runner crosses the rail. A portrait carriage stays forward of
    // profile to keep its pullback along the road, not across the curb.
    const body=r.center('Frog')
    const z=lerp(-7,7,u)
    const p=v(.35*body.x,2.82+.21*(body.y-2.82),lerp(body.z,z,.34)+.45)
    return shot([-9.31+3.32*narrow**3,1.02+.9*pan,z+lerp(-3.6+8.33*pan,6.7,narrow)],
     p,52-pan,1.69,-.97+1.68*pan)
   }
   case 'crane-pass':{
    // A bank viewed from above; watch the avenue slide underneath the wings.
    const p=r.center('Crane'),a=2.28-1.63*bow
    p.z+=.16
    return track(p,v(-3.98*Math.sin(a),4.46-3.21*pan,3.98*Math.cos(a)),
     35+6*pan,1.32,4.6-7.9*bow)
   }
   case 'wolf-roar':{
    const p=r.point('Wolf_head')
    p.y+=.06;p.z+=.16
    return track(p,v(-1.96+2.58*bow,-.38-.66*pan,3.48+.88*pan),37+3*pan,1.09,1-1.2*bow)
   }
   case 'wolf-bridge':{
    // Follow the takeoff from roof height; cut on the falling forepaw,
    // four frames before it hits. Stay on the open side of the cable stays.
    const p=r.center('Wolf')
    if(f<356){
     const k=quiet?.5:ease(f,313,356)
     p.y=.84*p.y+1.36;p.z+=.66
     return shot([7.9-1.35*k,12.34-4.41*k,p.z+5.02-3.69*k],p,39+3*k,1.48,1.5-3.9*k)
    }
    const k=quiet?.5:(f-356)/61,hit=jitter(360)
    const z=(f-360)*15/57+.28
    p.y=5.04+.3*(p.y-5)-.09*hit;p.z+=.41
    return shot([4.71+1.65*k,4.13+.33*k+.07*hit,z+4.18-3.43*k],p,quiet?47:48-9*k,1.47,1.68-2.7*k)
   }
   case 'wolf-run':{
    const p=r.point('Wolf_head')
    p.y=1.28+.31*(p.y-1.5)
    p.z=1.14+.19*(p.z-1.14)
    return shot([1.4-2.6*bow,.53+.42*pan,6.79-1.85*pan],p,36+3*pan,1.09,1.3-1.8*pan)
   }
   case 'bear-roar':{
    const p=r.point('Bear_•_jaw')
    p.y-=.05;p.z+=.25
    return track(p,v(-2.9+4.37*bow,1.05-2.27*bow,3.34+.37*pan),34+3*bow,1.11,-1.5+1.9*pan)
   }
   case 'bear-breach':{
    // Overtake from behind the lattice. Keep the lens outside the red
    // steel; the passing uprights give the breach its own foreground.
    const p=r.center('Bear')
    p.y=1.58+.2*(p.y-1.58);p.z=.43+.35*p.z
    return shot([7.52+.65*bow,1.12-.59*bow,lerp(-2.52+8.49*pan,3.9+2.6*pan,narrow)],
     p,41-2*pan,1.72,-.25+1.32*bow)
   }
   case 'team-approach':{
    // One crane move through the chapter cue. Hold all five lanes in a
    // single composition; no per-step chasing or sudden reframing.
    const k=lerp(pan,.5,.61*(1-ease(r.camera.aspect,.42,1.28)))
    return shot([-5.68+4.37*k,7.7-5.48*k,15.54-1.44*k],[.08+.31*k,2.37+.19*k,.28],
     39,1.81,-.74+.74*bow)
   }
   case 'crane-rise':{
    const p=r.center('Crane')
    return track(p,v(-2.58-2.25*bow,-3.03+2.09*pan,3.96-3.25*pan),36,1.14,-3.15+5.12*pan)
   }
   case 'crane-fold':{
    const p=r.center('Crane'),visor=ease(u,.36,.88)
    p.lerp(r.point('Visor_slide'),.34*visor)
    return track(p,v(-3.26+3.56*bow,1.24-1.45*bow,3.84-.66*pan),
     34+2*pan,1.26,2.6*(1-bow))
   }
   case 'bear-launch':{
    const p=r.center('Bear'),lift=ease(u,.69,1)
    p.y+=.25+.29*lift
    return shot([-6.52+2.75*bow,.55+1.68*lift,3.53+2.36*bow],p,42+5*lift,1.43,1.55-2*bow)
   }
   case 'frog-rise':{
    const p=r.center('Frog')
    return shot([5.24-2.42*bow,4.35-3.61*bow,5.66+.86*pan],p,45+5*bow,1.44,1.15-2.4*bow)
   }
   case 'torso-lock':{
    // Stay on the opposite curb through the entire landing. Tilt with
    // the rail but keep the front sole and the kneeling leg on screen.
    const up=ease(f,995,1017)*(1-ease(f,1017,1038))
    const load=ease(f,1029,1049),rise=ease(f,1057,1091)
    const hit=.69*jitter(1040)+jitter(1045)
    const p=v(0,3.78+1.75*up-1.15*load+1.15*rise,-.34+.59*rise)
    p.lerp(r.point('Bear',[0,-.99,.62]),.26*ease(f,1029,1043)*(1-ease(f,1050,1064)))
    return shot([-4.17-4.93*load+1.62*rise,.52+.059*hit,10.28-5.32*load+2.86*rise],p,
     63+5*up-12*load+11*rise,1.04,-.74+1.31*pan+.66*hit)
   }
   case 'arms-lock':
   case 'head-lock':{
    if(f<1187)return wall(r,f,quiet,shot,jitter)
    const p=r.point('Crane'),k=quiet?.5:ease(f,1187,1205),hit=jitter(1191)
    p.lerp(r.point('Visor_slide'),.63*ease(f,1191,1202))
    p.y+=.12+.038*hit
    return track(p,v(-1.36+1.83*k,.06+.026*hit,5.61-1.71*k),37+2*k,1.25,-.91+.91*k+.56*hit)
   }
   case 'ape-glove':
   case 'wolf-glove':{
    const side=s.actor==='Ape'?-1:1,key=s.actor+'_glove'
    const k=ease(u,.09,.57),hit=jitter(s.frame+11)
    const p=r.center(key),socket=r.point(key,side<0?[-.42,.17,.57]:[.38,-.05,.53])
    p.y+=.36*(1-k)
    p.lerp(socket,.42*k*(1-ease(u,.54,.9)))
    const pitch=side<0?1.6-2.6*bow:-1.51+1.89*bow
    return track(p,v(side*(1.32+1.28*bow),pitch+.063*hit,4.76-1.53*bow),
     42-7*bow,1.12,side*(2.5-3.2*bow+.65*hit))
   }
   case 'city-reveal':{
    const k=ease(u,.41,1),hit=jitter(1271)
    return shot([-6.87+6.45*bow,.57+3.96*k+.08*hit,13.63-3.71*k],[0,4.36+2.47*k,.5],
     44-6*k,1.16,-1.04+1.83*bow+.57*hit)
   }
   case 'chest-flash':
   case 'hero-rise':
   case 'hero':{
    // The emblem insert becomes one unbroken pullback. Grow the radius
    // before sweeping around so the lens never crosses the breastplate.
    const a=id==='chest-flash'?u:1
    const k=id==='chest-flash'?0:id==='hero-rise'?u:1
    const tail=id==='hero'?u:0
    const badge=r.point('Bear_•_retracting_crossbar',[.03,.05,.28])
    const lift=ease(k,0,.91),arc=ease(k,.18,1),set=quiet?0:tail
    const focus=badge.clone().lerp(v(0,4.28,.58),lift)
    const eye=badge.add(v(-1.09+.68*a,.34-.4*a,2.61-.33*a))
    eye.lerp(v(6.48+1.11*set,.51+.47*set,11.8-.71*set),lift)
    if(!quiet)eye.x+=3.9*(arc-lift)
    return shot(eye,focus,33+13*lift-.91*set,1.28-.19*lift,1.1*(1-lift))
   }
  }
 }
}

function wall(r,f,quiet,shot,jitter){
 const take=(cut,...args)=>({...shot(...args),cut})
 if(f<1094){
  const u=quiet?.5:ease(f,1076,1094)
  return take('split',[-3.87+2.4*u,7.6-1.88*u,19.4+1.44*u],[0,3.7,.06],39+3*u,1.8,-1+u)
 }
 const ape=f<1150,side=ape?-1:1,actor=ape?'Ape':'Wolf'
 const start=ape?1094:1150,kick=ape?1121:1161,close=ape?1135:1174,hit=ape?1145:1184
 const body=r.center(actor)
 if(f<kick){
  const u=quiet?.5:ease(f,start,kick)
  const p=body.clone();p.x=lerp(p.x,side*10.35,.65)
  // Look up past the planted hands, then reverse the height on Wolf.
  const high=ape?-2.52+1.86*u:3.34-1.54*u
  return take(ape?'ape-climb':'wolf-run',
   [side*(5.75+2.75*u),Math.max(.48,p.y+high),6.40],p,46+3*u,1.12,side*(2.8-2.4*u))
 }
 if(f<close){
  const u=quiet?.5:ease(f,kick,close)
  const p=body.clone();p.y-=.22
  return take(ape?'ape-flip':'wolf-flip',
   [side*(3.84+3.23*u),5.54+2.4*u,8.17+.68*u],p,47-2*u,1.27,side*(-3+3.42*u))
 }
 const u=ease(f,close,hit),shock=jitter(hit)
 const guide=r.point('Bear',[side*1.43,.49,.69])
 // Catch both the folding limb and socket in one plane. Land the guide
 // near the optical center and hold it there during the recoil.
 const p=body.clone().lerp(guide,.65*ease(f,hit-6,hit))
 p.y+=.051*shock
 const move=quiet?.5:u
 return take(ape?'ape-lock':'wolf-lock',
  [side*(6.14-2.47*move),8.31-2.85*move+.072*shock,7.42+.46*move],p,
  44+5.3*u,1.03,side*(2.7-2.4*u+.75*shock))
}

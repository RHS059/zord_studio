/** Ninja: the street is the reference frame. Measure the machines against
 * the kerb, viaduct and window rows instead of riding their accelerations.
 * 0.31 scene units is a 1.63 m eye against a ~9.5 unit / 50 m assembly. */
import {MathUtils,Vector3} from 'three'
const {smoothstep:ease,lerp}=MathUtils
const v=(x,y,z)=>new Vector3(x,y,z)
const eye=.31
// A single delayed settling response. No vibration on the contact frame.
const settle=t=>ease(t,1,4)*(1-ease(t,4,13))

export function ninjaCamera(r){
 const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 return function lens(s){
  const {id,u}=s,f=s.frame+(s.endFrame-s.frame)*u
  const quiet=!!reduced?.matches,pan=quiet?.5:ease(u,0,1)
  const narrow=1-ease(r.camera.aspect,.45,.91)
  const load=hit=>quiet?0:settle(f-hit)
  const shot=(from,p,angle,width)=>r.frame(from,p,angle,0,width,9.86,.275)
  const track=(p,delta,...args)=>shot(p.clone().add(delta),p,...args)

  switch(id){
   case 'ape-run':{
    // Hold through the first planted step before tilting to the full stride.
    const open=quiet?1:ease(f,7,31)
    return shot([-5.86-.44*open,eye,2.65+1.08*pan],
     [0,.99+1.04*open,.09+.19*pan],30+17*open,1.21)
   }
   case 'frog-bound':{
    // A fixed height by the gutter. Frog eclipses the windows behind it.
    const p=r.center('Frog')
    p.z+=.32;p.y=lerp(p.y,3.05,.18)
    return shot([-8.48,eye-.023*load(69),7.96+2.65*pan],p,45+6*pan,1.58)
   }
   case 'frog-land':{
    const p=r.center('Frog')
    p.y=lerp(p.y,3.02,.22)
    return shot([-1.61,eye-.025*load(119),15.88],p,39+8*pan,1.48)
   }
   case 'frog-track':{
    const body=r.center('Frog'),z=lerp(-4,4,u)
    // A nearly level pan over the front and rear contact pairs.
    const p=v(0,2.58+.21*(body.y-2.58),lerp(body.z,z,.51)+.37)
    return shot([-9.32+2.1*narrow,eye,lerp(.35,5.81,u)+4.7*narrow],p,50,1.74)
   }
   case 'crane-pass':{
    // A long lens from across the street; the wing motion carries the bank.
    const p=r.center('Crane')
    p.x*=.8;p.y=lerp(p.y,14.3,.26)
    return shot([-6.19,10.18,3.06-1.28*pan],p,24,1.33)
   }
   case 'wolf-roar':{
    const p=r.point('Wolf_head')
    p.y-=.16;p.z+=.08
    return shot([3.76-.54*pan,5.92,-4.86],p,32,1.16)
   }
   case 'wolf-bridge':
   case 'wolf-run':{
    // One rail for roof, deck, lip and asphalt. These two timeline cues
    // share an absolute clock; never restart a pan at the old f417 cut.
    // Look slightly ahead to include the lip and receiving road together.
    const k=(f-313)/140,wide=ease(f,377,402)*(1-ease(f,425,448))
    const p=r.center('Wolf')
    const release=ease(f,337,361),landing=ease(f,404,430)
    p.x=0
    p.y=lerp(p.y,lerp(5.10,1.29,landing),release*.76)
    p.y-=.67*wide+.062*load(428)
    // Open the bottom of the frame before the landing. The asphalt
    // and end beam should clear the player's lower control strip.
    p.y-=.36*ease(f,404,414)*(1-ease(f,417,426))
    p.z=lerp(p.z+.39,r.point('Wolf').z+1.05,release)
    const x=8.41-.99*ease(k,.56,1)-1.05*narrow
    const z=1.91+10.91*k+3.32*narrow
    // Cap field of view, not the size of the camera rail. The generic
    // portrait pullback would accelerate the eye as the pitch changes.
    const field=26.7+9.5*wide+4.67*landing
    const span=.206+.141*ease(f,340,447)+.168*wide*(1-.78*narrow)
    const width=span/Math.tan(field*Math.PI/360)
    // Start at human eye height on the viaduct. Descend beside its
    // piers, then hold a fixed kerb height before Wolf leaves the lip.
    const level=eye+4*(1-ease(f,333,395))-.024*load(428)
    return shot([x,level,z],p,field,width)
   }
   case 'bear-roar':{
    const p=r.point('Bear_•_jaw');p.y-=.03
    return shot([-2.16+.69*pan,eye,5.56],p,36,1.19)
   }
   case 'bear-breach':{
    // Let the gantry pass through the foreground, not the camera.
    return shot([7.72,eye,lerp(-1.55+4.48*pan,4.14,narrow)],[0,1.51,.24],41,1.73)
   }
   case 'team-approach':{
    // A pedestrian's view straight down the avenue. Keep the leading
    // soles and flying Crane inside the same frame for the entire charge.
    return shot([-3.38+1.67*pan,eye,15.56-.65*pan],[.12,2.54,.18],39,1.82)
   }
   case 'crane-rise':{
    const p=r.center('Crane')
    return track(p,v(-3.09-.51*pan,-4.38,2.49),34,1.21)
   }
   case 'crane-fold':{
    const p=r.center('Crane')
    p.lerp(r.point('Visor_slide'),.26*ease(u,.36,.88))
    return track(p,v(-1.16+.73*pan,-.59,4.47-.52*pan),34,1.26)
   }
   case 'bear-launch':{
    const p=r.center('Bear');p.y+=.19
    return shot([-5.84,eye,4.72],p,45,1.47)
   }
   case 'frog-rise':{
    return shot([3.67,eye,6.49],r.center('Frog'),47,1.52)
   }
   case 'torso-lock':{
    // No change of vantage during compression: the planted foot remains
    // the ruler as the torso settles and the rear knee meets the avenue.
    const up=ease(f,995,1017)*(1-ease(f,1017,1038))
    const down=ease(f,1029,1049),rise=ease(f,1059,1091)
    const p=v(0,3.78+1.71*up-1.12*down+1.15*rise,-.34+.59*rise)
    p.lerp(r.point('Bear',[0,-.99,.62]),.24*ease(f,1029,1043)*(1-ease(f,1050,1064)))
    return shot([-8.65,eye-.024*load(1045),5.57],p,62+5*up-10*down+9*rise,1.12)
   }
   case 'arms-lock':
   case 'head-lock':{
    if(f<1187)return wall(r,f,shot,load)
    const p=r.point('Crane')
    p.lerp(r.point('Visor_slide'),.62*ease(f,1191,1202))
    p.y+=.08+.03*load(1191)
    return track(p,v(-.56,-.19,4.72),37,1.25)
   }
   case 'ape-glove':
   case 'wolf-glove':{
    const side=s.actor==='Ape'?-1:1,key=s.actor+'_glove'
    const p=r.center(key),socket=r.point(key,side<0?[-.42,.17,.57]:[.38,-.05,.53])
    const k=ease(u,.09,.57)
    p.y+=.32*(1-k)
    p.lerp(socket,.36*k*(1-ease(u,.54,.9)))
    return track(p,v(side*2.23,-1.03-.03*load(s.frame+11),4.17),37,1.16)
   }
   case 'city-reveal':{
    // Retain a full-sized human eye line through the recoil and recovery.
    return shot([-4.93+.43*pan,eye-.024*load(1271),13.16],[0,4.23,.51],43,1.18)
   }
   case 'chest-flash':
   case 'hero-rise':
   case 'hero':{
    // One axial reveal with a long held ending. No orbit around the badge.
    const k=ease(f,1301,1325)
    const badge=r.point('Bear_•_retracting_crossbar',[.03,.05,.28])
    const focus=badge.clone().lerp(v(0,4.19,.52),k)
    const from=badge.add(v(1.08,-.54,2.34)).lerp(v(7.03,eye,11.34),k)
    return shot(from,focus,34+11*k,1.28-.15*k)
   }
  }
 }
}

function wall(r,f,shot,load){
 const take=(cut,...args)=>({...shot(...args),cut})
 if(f<1094)return take('split',[-1.47,eye,19.78],[0,3.21,.06],41,1.84)
 const ape=f<1150,side=ape?-1:1,actor=ape?'Ape':'Wolf'
 const kick=ape?1121:1161,close=ape?1135:1174,hit=ape?1145:1184
 const body=r.center(actor)
 if(f<kick){
  const p=body.clone();p.x=lerp(p.x,side*10.35,.65)
  return take(ape?'ape-climb':'wolf-run',[side*7.08,eye,6.88],p,44,1.18)
 }
 if(f<close){
  const p=body.clone();p.y-=.22
  return take(ape?'ape-flip':'wolf-flip',[side*4.85,eye,7.28],p,35,1.34)
 }
 const guide=r.point('Bear',[side*1.43,.49,.69])
 const p=body.clone().lerp(guide,.65*ease(f,hit-6,hit))
 p.y+=.049*load(hit)
 return take(ape?'ape-lock':'wolf-lock',[side*3.84,5.26,7.9],p,49,1.04)
}

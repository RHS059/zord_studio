import {poseThunderStance,restoreThunderStance} from './thunder-stance.js'
import {updateCompanions} from './companion.js'
import {poseDragon,restoreDragon} from './dragon-pose.js'
import {thunderFX} from './thunderfx.js'

/**
 * Thunder Megazord. The source runs at 30000/1001 fps. The edit below is
 * in 24 fps presentation frames. The source durations include the cockpit,
 * command room and ranger cuts, which have no equivalent in this film.
 * The 30 fps mechanical clip plays on a separate timebase. Each shot reads
 * the authored joints from scratch, including after a reverse or a seek.
 */
const D=Math.PI/180
const {cos,sin,PI}=Math
const chapters=[
 ['Lion',0],['Firebird',45],['Unicorn',90],['Griffin',135],
 ['Dragon',180],['Storm',225],['Convoy',446],['Transform',578],
 ['Warrior',802],['Combine',921],['Boots',1006],['Armor',1087],
 ['Crown',1168],['Thunder',1236]
].map(([name,f])=>[name,f/24])
const order=['Lion','Firebird','Unicorn','Griffin','Dragon']
const colors={Lion:0xffeb94,Firebird:0xff82cb,Unicorn:0x73acff,Griffin:0xffd737,Dragon:0xff5742}
const sides=[[-1,''],[1,'001']]

export const thunderFilm={
 duration:1345/24,
 chapters,
 async create({T,load}){
  const {Vector3:V,MathUtils:{clamp,lerp:mix,smoothstep:smooth}}=T
  const asset=await load('Thunder')
  const model=asset.scene
  const root=new T.Group()
  root.name='Thunder film'
  root.add(model)
  const fx=thunderFX(T,root)
  const nodes={},rest=[]
  model.traverse(o=>{
   if(o.name)nodes[o.name]=o
   if(o.isMesh){
    o.castShadow=o.receiveShadow=true
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
   }
   if(!o.isMesh||o.name==='Dragon_•_tail_blade'||o.name.endsWith('_•_throat')||/^Dragon_•_shoulder(001)?_2$/.test(o.name))rest.push([o,o.position.clone(),o.quaternion.clone()])
  })
  const tracks=asset.animations[0].tracks.map(k=>{
   const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(k.name)
   return [nodes[nodeName][propertyName],k.createInterpolant()]
  })
  const {Dragon,Unicorn,Griffin,Firebird,Lion}=nodes
  const d=name=>nodes['Dragon_•_'+name]
  const xyz=a=>a.isVector3?a.clone():new V(...a)
  function read(seconds,visible=order){
   restoreThunderStance(model)
   restoreDragon(Dragon)
   for(const [o,p,q] of rest){o.position.copy(p);o.quaternion.copy(q)}
   for(const [p,curve] of tracks)p.fromArray(curve.evaluate(seconds))
   for(const k of order)nodes[k].visible=visible.includes(k)
  }
  const point=(node,offset=[0,0,0])=>node.localToWorld(xyz(offset))
  read(4.5)
  const takeoffY=Dragon.position.y
  const footPlane=new T.Box3().setFromObject(Dragon,true).min.y
  const hipLength=Math.abs(d('thigh').position.y+d('knee').position.y)
  const shinLength=Math.abs(d('ankle').position.y)
  // Compute red soles against the actual hinge offset. The symmetrically
  // planted knees now flex without sliding either foot along the ground.
  function stance(angle,spread){
   const a=hipLength,b=shinLength
   const reach=Math.hypot(a+b*cos(angle),b*sin(angle))
   const hipTilt=-Math.atan2(b*sin(angle),a+b*cos(angle))
   const split=Math.asin(spread/reach)
   Dragon.position.y-=a+b-reach*cos(split)
   const slide=.31*smooth(angle,.28,1.19)
   Dragon.position.y+=slide
   for(const [side,suffix] of sides){
    d('hip'+suffix).position.y-=slide
    d('hip'+suffix).rotation.set(hipTilt,0,side*split,'ZXY')
    d('knee'+suffix).rotation.x=angle
    d('ankle'+suffix).quaternion.copy(d('hip'+suffix).quaternion)
      .multiply(d('knee'+suffix).quaternion).invert()
   }
  }
  // The split hand is a coupled pair. Both forearm casts receive the
  // identical elbow turn about their common axle.
  function fists(raise,spread,elbow,thrust){
   for(const [side,suffix] of sides){
    const out=side<0?thrust:0
    // The shoulder's inner saddle travels out on the collar when the
    // arm lifts. Use less than half of the full Thunder coupling stroke.
    d('shoulder'+suffix).position.x+=side*.137*smooth(raise+out+spread,.8,77)
    d('shoulder'+suffix).rotation.set(-(raise+out)*D,0,side*spread*D,'ZXY')
    for(const name of ['elbow','paired_elbow'])d(name+suffix).rotation.x=-(elbow-out*.68)*D
   }
  }
  // Each Lion shield follows the shoulder saddle. The glove follows
  // both hinges, leaving the elbow room to flex inside the cutaway.
  function gauntletPose(right,left){
   for(const [side,suffix] of sides){
    const arm=d('elbow'+suffix), linked=d('paired_elbow'+suffix)
    const shoulder=d('shoulder'+suffix)
    function bind(node,bone){
     bone.updateWorldMatrix(true,false)
     node.updateWorldMatrix(true,false)
     const local=bone.matrixWorld.clone().invert().multiply(node.matrixWorld)
     return ()=>{
      bone.updateWorldMatrix(true,false)
      const next=node.parent.matrixWorld.clone().invert().multiply(bone.matrixWorld).multiply(local)
      next.decompose(node.position,node.quaternion,new V())
     }
    }
    const cuff=bind(nodes['Lion_•_Gauntlet_'+side],arm)
    const shield=bind(nodes['Lion_•_Paw_'+side],shoulder)
    const angle=-(side<0?right:left)*D
    shoulder.rotateX(angle*.78)
    arm.rotateX(angle*.05);linked.rotateX(angle*.05)
    cuff();shield()
   }
  }
  // The two hips share an X-axis. Counter-rotate the leg roots and carry
  // fitted upper shells about that axis. Neither planted sole moves.
  const hinge=new V(1,0,0),upright=new V(0,1,0)
  function carry(angle,armor=false){
   const axle=point(d('hip'))
   const q=new T.Quaternion().setFromAxisAngle(hinge,angle*D)
   for(const actor of armor?[Dragon,Lion,Firebird]:[Dragon]){
    actor.position.sub(axle).applyQuaternion(q).add(axle)
    actor.quaternion.premultiply(q)
   }
   q.invert()
   for(const [,suffix] of sides)d('hip'+suffix).quaternion.premultiply(q)
  }
  function flex(t,amount){
   // Broad downstroke, shorter return. Outer feathers trail their spars.
   const beat=p=>sin(p)+.17*sin(2*p+.42)
   for(const [s,name] of [[-1,'port'],[1,'starboard']]){
    const phase=t*3.88+.044*s
    nodes['Firebird_•_wing_•_'+name].rotateX(amount*beat(phase)*.31)
    nodes['Firebird_•_primaries_•_'+name].rotateX(amount*beat(phase-.83)*.23)
   }
  }
  function soar(t,yaw,bank){
   poseDragon(Dragon,(t-7.5)*1.91)
   d('lower_jaw').rotateX(D*(-7+9*sin(t*3.51-.72)))
   Dragon.rotateOnWorldAxis(upright,yaw*D)
   Dragon.rotateZ(bank*D)
   // Bank gently into the turn, keeping the crest and the dorsal
   // wave visible from the low street camera.
   const facing=t*24<290?1-smooth(t*24,245,289):t*24<510?0:1-smooth(t*24,538,579)
   Dragon.rotateX(-(.47+.061*sin(t*2.2))*facing)
  }
  // The chassis itself runs on tracks. Only the neck and head have play.
  // The two strips of disturbed road are deposited at their birth sites.
  function tread(name,frame,speed,strength=1){
   const o=nodes[name],lion=name==='Lion',r=lion?2.51:1.04
   const phase=2*PI*frame/8.1
   if(lion){
    nodes['Lion_•_Chin'].rotateX(.043*sin(phase-.6)-.09*cos(.31*phase))
   }else{
    nodes[name+'_•_lift_neck'].rotateX(.03*sin(phase-.2))
    nodes[name+'_•_level_head'].rotateX(.036*sin(phase-1.12)+.088*cos(.22*phase))
   }
   for(const s of [-1,1]){
    const p=point(o,[s*r,lion?1.49:0,0])
    fx.trail(p.x,p.z,frame/24,speed,strength,31+s*7+(lion?3:0))
   }
  }
  return {root,frame(seconds,aspect=16/9){
   const t=clamp(seconds,0,1345/24)
   // A chapter seek can land a fraction of an ulp before the cut.
   const f=Math.round(t*24*1e9)/1e9
   const pct=(a,b)=>clamp((f-a)/(b-a),0,1)
   const ease=(a,b)=>smooth(f,a,b)
   const peak=(a,b,c)=>ease(a,b)*(1-ease(b,c))
   const flash=(frame,decay=6)=>Math.exp(-Math.abs(f-frame)/decay)
   const age=frame=>(f-frame)/24
   const terrain='city'
   let id='thunder',daylight=.72,lightning=0,flare=0,travel=0,pulse=0
   // Follow the same street through the sequence. Accelerate into the
   // flight, then come to rest before the ground crew enters the shot.
   const ramp=(a,b)=>{const u=pct(a,b);return u*u*(2-u)}
   const shock=(at,period=7,life=7)=>{
    const v=f-at
    return v>=0?Math.exp(-v/life)*sin(2*PI*v/period):0
   }
   const recoil=.036*shock(646)+.04*shock(696)+.045*shock(722)
    +.036*shock(777)+.048*shock(837)+.11*shock(861,8,8)
    +.052*shock(1011)+.073*shock(1028)+.046*shock(1081)
    +.063*shock(1137)+.035*shock(1164)+.038*shock(1193)
    +.066*shock(1236)+.031*shock(1296)
   // Build velocity over the first half of a stroke. The tangent at
   // each end is adjustable independently of the contact frame.
   const stroke=(a,b,entry,exit)=>{
    const u=pct(a,b)
    return u*(entry+u*(3-2*entry-exit+u*(entry+exit-2)))
   }
   fx.reset()
   // Preserve lateral composition on portrait devices. Walk any camera
   // that would pass through a building back along the avenue.
   function view(from,target,fov,roll=0,safe=1){
    updateCompanions(model)
    const position=xyz(from),aim=xyz(target)
    const a=Math.max(.36,aspect||1)
    const tan=Math.tan(fov*D/2)*Math.max(1,safe/a)
    if(tan>1.025)position.sub(aim).multiplyScalar(tan/1.025).add(aim)
    const radius=position.distanceTo(aim)
    position.y+=recoil*.52
    aim.y-=recoil*.63
    aim.x+=recoil*.21
    roll+=recoil*5
    if(Math.abs(position.x)>10.18||position.y<.275){
     const sign=position.z<aim.z?-1:1
     position.x=clamp(position.x,-10.18,10.18)
     position.y=Math.max(.29,position.y)
     position.z=aim.z+sign*Math.sqrt(Math.max(.04,radius*radius-(position.x-aim.x)**2-(position.y-aim.y)**2))
    }
    return {id,position,target:aim,fov:2*Math.atan(Math.min(1.025,tan))/D,roll:roll*D,travel,pulse,terrain,daylight,lightning,flare}
   }
   function follow(target,offset,fov,roll=0,safe=1){
    return view(xyz(target).add(xyz(offset)),target,fov,roll,safe)
   }
   // Run along the avenue, with the camera on the near curb. The
   // shoulder wave passes through the frame in profile. On narrow
   // screens retreat along the street, avoiding either building face.
   function profile(distance,drop,longitudinal,focus,fov,roll=0){
    const p=point(Dragon).add(new V(0,.04,.54))
    const target=p.lerp(point(d('snout')),focus)
    const camera=point(Dragon).add(new V(distance,drop,longitudinal))
    const narrow=1-smooth(aspect,.34,1.18)
    camera.z+=narrow*(10-7*focus)
    target.z+=narrow*.85*(1-focus)
    camera.y-=narrow*(1.9-focus)
    return view(camera,target,fov+(3.2+5*narrow)*(1-focus),roll-11*narrow,Math.min(1.795,1.32*aspect+.50))
   }
   function strike(at,a,scale,color){
    const strength=Math.max(flash(a,2.8),flash(a+4,2.1)*.62)
    if(strength<.012)return
    const p=xyz(at)
    fx.bolt(p.clone().add(new V(-1.5*scale,13*scale,-1)),p,t,.075*scale,color,strength)
    fx.bolt(p,p.clone().add(new V(1.7,-2,1.5).multiplyScalar(scale)),t+.28,.046*scale,color,strength*.9)
    fx.glow(p,scale*3.3,strength*.92,color)
    lightning=Math.max(lightning,.8*strength)
    pulse=Math.max(pulse,.40*strength)
   }
   // 2:28–2:50. Cut directly to the electrical handoffs, with no ranger
   // inserts, dinosaur replicas or split-screen footage in the sky.
   if(f<225){
    const i=Math.floor(f/45),name=order[i],start=i*45,u=pct(start,start+45)
    id='thunder-call-'+i
    const power=smooth(u,.14,.75)
    read(0,[name])
    const part=nodes[name]
    travel=7.8*i+1.64*u+6.16*u*u
    if(i===1){
     const bank=ease(50,69)
     part.position.set(2.45-4.91*ramp(45,90),5.24-.74*peak(45,56,70)+1.74*power,1.11*u*u)
     part.rotation.set(1.53-.12*bank,-.46-.49*power,.27-.68*bank+.18*ease(72,90),'YXZ')
     flex(t,1)
     strike(point(part,[0,.14,0]),56,1.13,colors.Firebird)
     return follow(point(part),[-4.84-1.74*u,-2.57-.55*u,9.8-2.2*power],40+5*u,4-8*power,1.54)
    }
    if(i===4){
     daylight=.72-1.4*ease(181,239)
     Dragon.position.set(-4.36+1.02*u,16.74-.84*peak(180,188,201)+1.82*ramp(190,225),-2.43+3.18*u*u)
     soar(t,99-6.3*ease(180,225),-2+4*power)
     const muzzle=point(d('snout'))
     strike(muzzle,189,1.83,colors.Dragon)
     fx.dust([-1,0,-7.8*u],age(181),2.14,0xddcdb4,8)
     fx.impact([-1,0,-7.8*u],age(181),1.45)
     return profile(10.2-.85*u,-5.9-1.12*u,-1.31+1.26*u,0,47.9+1.2*u,1.37-2*u)
    }
    const lion=i===0,s=i===2?-1:1
    part.position.set(0,part.position.y,-1.36+2.51*u*u)
    if(lion)part.rotation.set(-PI*.5,-.18+.14*power,0,'YXZ')
    else part.rotation.y=s*(-.31+.21*power)
    tread(name,f-start-1,1.3+9.24*u,1.26)
    const p=point(part).add(new V(0,lion?.82:.94,.22))
    strike(point(lion?nodes['Lion_•_Chin']:nodes[name+'_•_level_head']),start+10,1.17,colors[name])
    const yaw=s*((lion?.65:1.22)-.48*power)
    const radius=(lion?10.71:8.92)-1.68*ramp(start,start+45)
    return follow(p,[sin(yaw)*radius,.45-p.y-.13*power,cos(yaw)*radius],39+3*u,s*(1.6-3*u),lion?1.34:1.4)
   }
   // 2:57–3:04. The snout drops before the ascent. The camera stays
   // below the crown and lets the head and tail cross at different speeds.
   if(f<334){
    id='thunder-tempest'
    daylight=.72-1.4*ease(181,239)
    read(0,['Dragon'])
    const u=pct(225,334),swoop=peak(225,254,283)
    travel=39+23*u+13*u*u
    Dragon.position.set(-3.34+2.42*u,18.56-2.44*swoop+4.67*ramp(254,327)-10*ease(249,322),.75+4.3*u)
    soar(t,92.7+7.3*sin(PI*1.58*u),2+6*swoop-8*peak(258,293,325))
    const head=point(d('snout'),[0,0,.16])
    strike(head,269,1.52,0xb4ddff)
    if(f<290){
     const k=stroke(242,290,.12,.63)
     return profile(9.35-3.5*k,-7.02+4.6*k,-.05+9.05*k,.91*k,49.1-9.1*k,-.63+2.3*k)
    }
    const k=pct(290,334)
    strike(head,308,1.14,0x77bcff)
    return follow(head,[5.79-3.48*k,-1.82-2.04*k,3.24+1.83*k],38+2*k,-4+6*k,1.15)
   }
   // 3:04–3:09. Tracks skim the asphalt while Firebird banks over them.
   if(f<446){
    const i=Math.floor((f-334)/28),name=['Unicorn','Lion','Griffin','Firebird'][i]
    const u=(f-334-i*28)/28
    id='thunder-pass-'+i
    travel=75+8.55*i+6.91*u+1.64*u*u
    read(0,[name])
    daylight=.39+.33*ease(417,446)
    const o=nodes[name]
    if(i===3){
     o.position.set(1.66-3.66*u,4.84+.94*sin(PI*u),1.85*u)
     o.rotation.set(PI/2,-.67-.29*u,.21-.47*u,'YXZ')
     flex(t,1.13)
     return follow(point(o),[-4.62+5.29*u,-2.17-1.53*u,7.31],45+7*u,7-14*u,1.72)
    }
    o.position.set(0,o.position.y,-1.5+1.64*u+2.36*u*u)
    const lion=i===1,s=i===0?-1:1
    if(lion)o.rotation.set(-PI*.5,.08,0,'YXZ')
    else o.rotation.y=-.06*s
    tread(name,f-334-i*28,7.36+6.75*u,1.59)
    const p=point(lion?nodes['Lion_•_Chin']:nodes[name+'_•_level_head'])
    p.y-=lion?.07:.54
    return follow(p,[s*(5.02-1.74*u),.33-p.y,3.52+1.08*u],36,s*(1.1-2.2*u),1.25)
   }
   if(f<510){
    id='thunder-formation'
    read(0)
    const k=pct(446,510)
    travel=109+18.6*k+4.7*k*k
    for(const [o,x,lead,delay] of [[Unicorn,-5.52,0,0],[Lion,0,.64,2.5],[Griffin,5.52,-.35,5]]){
     o.position.set(x,o.position.y,lead+1.8*k)
     if(o===Lion)o.rotation.set(-PI*.5,0,0,'YXZ')
     else o.rotation.y=0
     tread(o.name,f-446-delay,7.65+3.53*k,1.36)
    }
    Dragon.position.set(-2.51+1.03*k,8.74+.69*sin(PI*1.3*k),-7.77+1.88*k)
    soar(t,65+6*k,1.94*cos(PI*2*k-.8))
    Firebird.position.set(5.16-.79*k,5.47+.45*sin(3*k),-1.34)
    Firebird.rotation.set(PI/2,-.16,-.11+.14*k,'YXZ')
    flex(t,.94)
    return view([3.44-6.44*k,.61+.45*k,23.01-.76*k],[0,6.12,.15+1.3*k],40.2+k,-1+k,1.54)
   }
   if(f<578){
    id='thunder-dive'
    read(0,['Dragon'])
    const k=pct(510,578),dip=peak(510,546,575)
    travel=132.3+20*k+7*k*k
    Dragon.position.set(-3.93+1.51*k,14.37-4.21*dip+1.06*ramp(552,578)-5*ease(534,578),-4.73+4.82*k)
    soar(t,95+5.75*sin(PI*1.6*k),-3+12*dip-6*ramp(546,578))
    const lead=stroke(531,578,.13,.7)
    return profile(10.5-2.3*lead,-5.4+2.69*lead,-1.23+9.57*lead,.75*lead,
     48.8-4.9*lead,-2+4.7*k)
   }
   // 3:15–3:26. The two end castings make the turn with the armature.
   // Release, acceleration and braking use the keyed donor time base.
   if(f<802){
    daylight=-.63
    travel=159.3+14*(1-(1-pct(578,675))**2)
    flare=.68+.13*sin(4*t)
    lightning=.82*flash(578,3)
    pulse=.36*flash(578,4)
    const key=f<631?mix(.62,1.33,pct(578,631)):
     f<675?mix(1.33,2.11,pct(631,675)):
     f<711?mix(2.11,2.41,pct(675,711)):
     f<758?mix(2.41,3.17,pct(711,758)):
     mix(3.17,4.49,pct(758,802))
    read(key,['Dragon'])
    poseDragon(Dragon,0,1-smooth(key,.73,1.41))
    const core=point(Dragon)
    const head=point(d('snout'))
    const release=ease(624,651)*(1-ease(766,791))
    d('tail_blade').rotateY(PI*.78*peak(702,733,774))
    for(const o of [d('snout'),d('tail_blade')]){
     const p=point(o)
     fx.glow(p,1.65,.47*release,0xffb441)
     fx.bolt(core,p,t+1.17,.043,0xbbd9ff,.86*release)
     fx.spark(p,age(722),.53,0xbfd9ff,3)
    }
    for(const s of [-1,1]){
     const hit=core.clone().add(new V(s*(4.3+2*sin(t*3+s)),.8*sin(t*5),-3))
     fx.glow(hit,8,.47,0xff6525)
    }
    if(f<631){
     id='thunder-ignition'
     strike(head,600,1.72,0xe1ceff)
     const k=pct(578,631)
     return follow(head.clone().lerp(core,.14+.26*k),[-3.32,-2.1-1.26*k,6.78+1.1*k],44,5-14*k,1.15)
    }
    if(f<711){
     const left=f>=675
     id=left?'thunder-left':'thunder-right'
     const k=left?ramp(675,711):ramp(631,675)
     const suffix=left?'001':''
     const p=point(d('paired_wrist'+suffix)).lerp(point(d('wrist'+suffix)),.5)
     if(!left)strike(p,646,1.1,0xddc2ff)
     else fx.spark(p.clone().add(new V(-.26,.42,.64)),age(696),.86,0xffebc0)
     const sign=left?-1:1
     p.y+=.43-.13*k
     return left?follow(p,[1.22-.65*k,1.16+.72*k,4.08-1.28*k],36-5*k,4,1.27)
       :follow(p,[2.31-1.14*k,-.40-.31*k,4.29-.56*k],42-9*k,-4,1.42)
    }
    if(f<758){
     id='thunder-turnover'
     const k=pct(711,758)
     const pivot=point(d('knee')).lerp(point(d('knee001')),.5)
     const p=pivot.lerp(core,.47)
     return follow(p,[4.13-7.41*k,-3.13,13.87],51,-9+15*k,1.54)
    }
    id='thunder-lift'
    const k=stroke(758,802,.13,.56),helmet=point(d('Warrior_helm'),[0,.43,.25])
    const p=helmet.clone().lerp(point(d('snout')),.50-.37*k)
    strike(helmet,777,.62,0xb48bff)
    fx.spark(point(d('snout')),age(791),.81,0xffc178,8)
    return follow(p,[2.39-2.76*k,-1.09+.74*k,7.36-2.41*k],42-6*k,-3+4*k,1.21)
   }
   // The lifted fist leads. Both legs spread in flight and then take
   // the compression through their actual hinges. The hips, chest and
   // elbows each reach maximum deflection at a different instant.
   if(f<921){
    id='thunder-guard'
    travel=173.3
    read(4.5,['Dragon'])
    const reach=ease(805,838),brace=ease(839,858),recover=ease(884,916)
    const drop=pct(837,861)
    // The feet stop at 861. The knees absorb the remaining vertical
    // speed, stay loaded for six frames and drive the rise before the arms.
    const load=stroke(861,871,1.82,0)-ease(877,904)
    const pitch=ease(861,873)-ease(879,906),backlash=peak(895,906,919)
    Dragon.position.y=takeoffY-footPlane*drop*drop+.42*peak(802,828,860)
    const bend=12+6*ease(827,861)+50*load-4*backlash
    stance(bend*D,.12+.72*ease(803,856))
    const drive=peak(820,838,862)
    const swing=ease(863,875)-ease(882,907)
    fists(9+46*reach-45*brace-14*swing+12*recover,
      15+20*reach-16*brace+8*pitch+2*recover,31+28*brace-14*swing-8*recover,
      64*drive+8*backlash)
    carry(-7*drive+4*(brace-recover)+13*pitch-4*backlash)
    for(const s of [-1,1]){
     const foot=point(d(s<0?'ankle':'ankle001'))
     fx.impact([foot.x,0,foot.z+.15],age(861),1.13,6+s)
     fx.dust([foot.x,0,foot.z+.38],age(861),1.9,0xb8aea4,20+s)
     fx.dust([foot.x,.02,foot.z-.66],age(863),1.5,0x978e86,8+s)
     fx.dust([foot.x+s*.7,.01,foot.z-.22],age(869),1.36,0xaaa29a,26+s)
    }
    if(f<850){
     daylight=-.58
     const k=stroke(802,850,.32,.61)
     const p=point(Dragon,[0,.30+.66*drive,.51])
     strike(point(d('wrist')),837,.93,0x9dccff)
     return follow(p,[3.19-5.42*k,-4.95+1.43*k,8.33+1.15*k],46,-5+8*k,1.32)
    }
    if(f<868){
     id='thunder-impact'
     // Keep the curb in the frame. Tracking the ankle here cancels
     // the entire drop against the road and hides the contact speed.
     const k=pct(850,868)
     return view([4.19-1.73*k,.34,7.12],[0,1.83-.49*ease(851,862),.2],42+2*k,-1,1.4)
    }
    id='thunder-warrior'
    const k=stroke(868,921,.96,.15)
    return view([3.31-4.19*k,.4+.09*k,12.49-.83*k],[0,3.88+.05*k,.15],43-2*k,1.4-1.4*k,1.03)
   }
   // A high crossing shot establishes the street and the work of the
   // three carriages. Then descend to vehicle height for the last charge.
   if(f<978){
    id='thunder-rally'
    const k=pct(921,978)
    travel=150.3+15*k+8*k*k
    read(0,['Unicorn','Griffin','Lion','Firebird'])
    const all=[Unicorn,Lion,Griffin]
    for(let i=0;i<3;i++){
     const o=all[i]
     o.position.x=(i-1)*5.54
     o.position.z=-2.51+4.81*k*k+(i===1?.52:0)
     if(i===1)o.rotation.set(-PI*.5,0,0,'YXZ')
     else o.rotation.y=0
     const p=point(i===1?nodes['Lion_•_Chin']:nodes[o.name+'_•_level_head'])
     strike(p,928+i*15,.87,[0x729fff,0x4af9bf,0xffd154][i])
     tread(o.name,f-922-i*2,6.53+10.71*k,1.46)
    }
    Firebird.position.set(5.47-6.01*k,5.92+.81*sin(PI*k),-4.12+3.85*k)
    Firebird.rotation.set(PI*.5,-.66,-.22+.42*k,'YXZ')
    flex(t,.76)
    if(f<944){
     const u=pct(921,944)
     return view([-8.91+3.08*u,16.54-3.46*u,12.22+.93*u],[-.48,1.77,.13],45,-4+5*u,1.61)
    }
    const u=pct(944,978)
    return view([-1.61+6.68*u,.46+.24*u,10.61+2.3*u],[-.08+5.5*u,1.8+.57*u,1.12+3.84*u],36+5*u,-2+4*u,1.4)
   }
   // 3:45 onward. The shoe carriages retract before entry, then the
   // Firebird folds at the waist and the sliding gauntlets meet the wrists.
   travel=173.3
   const source=f<1006?mix(4.42,5.33,stroke(978,1006,0.25,1.18)):
    f<1051?mix(5.33,7.03,stroke(1006,1051,0.39,0.16)):
    f<1087?mix(7.03,8.13,stroke(1051,1087,0.45,0.27)):
    f<1141?mix(8.13,10.5,stroke(1087,1141,0.61,0.47)):
    f<1168?mix(10.5,10.97,stroke(1141,1168,0.41,0.96)):
    f<1205?mix(10.97,11.61,stroke(1168,1205,0.48,0.44)):
    mix(11.61,12,stroke(1205,1236,0.7,0.15))
   read(source,f<1006?['Dragon']:f<1051?['Dragon','Unicorn','Griffin']:f<1087?['Dragon','Unicorn','Griffin','Firebird']:order)
   // Retain the inner shoulder carrier until the chest assembly has
   // drawn level with it. Only then can the Lion take the load.
   if(f<1117){
    for(const [side,suffix] of sides){
     const shoulder=d('shoulder'+suffix)
     const width=1.62+.105*smooth(Math.abs(shoulder.rotation.z),.08,.6)
     shoulder.position.x=mix(side*width,shoulder.position.x,ease(1092,1117))
    }
   }
   // Feed the axle through the shoulder block as the pectorals widen.
   // The opposite end of the sleeve remains seated in the shoulder ball.
   for(const [side,suffix] of sides){
    const s=d('shoulder'+suffix),pin=d('shoulder'+suffix+'_2')
    const extend=ease(1099,1117)
    pin.position.add(new V(-side*.076,-.037,0).applyQuaternion(s.quaternion.clone().invert()).multiplyScalar(extend))
   }
   if(f<1006){
    id='thunder-leap'
    daylight=.31
    const k=stroke(978,1006,0.25,1.18)
    // Push against the pavement before releasing it. Then let a
    // ballistic rise meet the stationary apex of the authored boot clip.
    const launch=stroke(987,1006,2,0),coil=peak(978,983,988)
    Dragon.position.y-=footPlane*(1-launch)
    const weight=1-ease(987,1006)
    stance((18*weight+43*coil)*D,.84*weight)
    fists(22*weight+16*peak(978,984,995),11+10*weight,51*weight-18*coil,0)
    carry(12*coil-5*peak(986,995,1006))
    if(f<=987){
     // Constrain the support edge while the donor settles into the
     // launch stance. Both foot carriers release on the same frame.
     Dragon.updateWorldMatrix(true,true)
     const sole=new T.Box3()
     Dragon.position.y-=Math.min(...sides.map(([,suffix])=>sole.setFromObject(d('ankle'+suffix),true).min.y))
    }
    for(const s of [-1,1]){
     fx.impact([s*1.53,0,0],age(987),.81,s+11)
     fx.dust([s*1.53,0,0],age(987),1.4,0xada196,s+7)
    }
    return view([-4.15+3.21*k,.43+.25*k,12.27+.94*k],[0,3.95+4.19*ease(987,1005),0],45,6-9*k,1)
   }
   if(f<1051){
    id='thunder-boots'
    const k=stroke(1006,1051,0.39,0.16)
    for(const s of [-1,1]){
     fx.impact([s*.97,0,.66],age(1011),.81,6+s)
     fx.dust([s*.97,0,.66],age(1011),1.41,0xb0a899,5+s)
     fx.dust([s*1.52,0,.41],age(1028+s),.86,0xa59a91,s+12)
     fx.spark([s*.97,4.02,.68],age(1028+s),1.13,0xb0ceff,19+s)
    }
    carry(5.4*peak(1034,1042,1050))
    const p=point(d('ankle')).lerp(point(d('ankle001')),.5)
    return follow(p.lerp(new V(0,2.49,.52),.57),[3.48-5.87*k,-2.31,8.26-.88*k],44+2*k,2-4*k,1.25)
   }
   // Seat the Firebird below the closed back panel. The gloves
   // release behind the mane, swing past the boots, then enter the
   // original rails before the wrist close-up.
   Firebird.position.y-=.035*ease(1051,1077)
   if(f>=1087){
    const clear=.8*peak(1109,1115,1131)
    const release=(.14+.66*ease(1097,1105))*(1-ease(1105,1113))
    for(const [side] of sides){
     const glove=nodes['Lion_•_Gauntlet_'+side]
     glove.position.x+=side*clear
     glove.position.z-=release
    }
    // Leave room for the jaw to rotate below the retaining ring
    // and lift it onto the front of the folded Dragon apron.
    const jaw=nodes['Lion_•_Chin']
    jaw.position.z+=.155*ease(1118,1133)
    jaw.position.y-=.24*(1-ease(1128,1141))
   }
   // The Lion and Firebird share the waist pivot when seated. Carry
   // their fittings through the catches while the boots stay stationary.
   const catches=-2.36*peak(1081,1086,1098)+4.14*peak(1137,1144,1159)
    -1.47*peak(1154,1162,1177)+2.03*peak(1193,1198,1210)
   if(catches)carry(catches,true)
   if(f<1087){
    id='thunder-winglock'
    const k=stroke(1051,1087,0.45,0.27)
    const p=point(Firebird).lerp(new V(0,5.4,.01),.4*k)
    fx.spark([-.65,4.97,.94],age(1081),1.2,0xffbd64)
    return follow(p,[8.51-1.7*k,.17-1.1*k,.16+6.07*k],42+1.3*k,3-5*k,1.58)
   }
   if(f<1141){
    id='thunder-armor'
    const k=stroke(1087,1141,0.61,0.47)
    const p=point(Lion).lerp(new V(0,7.16,.72),.64)
    fx.spark([0,7.3,2],age(1137),1.9,0xffeaba)
    return follow(p,[6.14-9.72*k,-3.86-.36*k,14.32-1.72*k],45+3*k,2-3*k,1.46)
   }
   if(f<1168){
    id='thunder-gauntlets'
    const k=stroke(1141,1168,0.41,0.96)
    const p=point(nodes['Lion_•_Gauntlet_-1']).lerp(point(d('wrist')),.38)
    fx.spark([p.x,p.y,.63],age(1164),1,0xffe8a2)
    return follow(p,[-3.66+1.77*k,-1.22+.82*k,5.4-1.58*k],44-6*k,2-4*k,1.29)
   }
   const guard=ease(1216,1245),lift=peak(1290,1318,1344)
   gauntletPose(42*guard+29*lift-8*peak(1244,1250,1266),
    29*guard+34*peak(1298,1324,1345)-5*peak(1245,1253,1265))
   if(f>=1205){
    carry(1.85*peak(1207,1221,1237)-1.95*peak(1230,1240,1252)
     +.81*peak(1246,1255,1272)-2.21*peak(1294,1319,1345),true)
   }
   if(f<1205){
    id='thunder-crown'
    const k=stroke(1168,1205,0.48,0.44)
    const p=point(d('Warrior_helm'),[0,.72,.3]).lerp(point(nodes['Lion_•_Crown']),.48*(1-k))
    fx.spark([0,9.21,.91],age(1193),1.07,0xffe398)
    return follow(p,[1.29-1.44*k,.31-.75*k,8.18-3.91*k],37-3*k,-1+k,1.17)
   }
   if(f<1236){
    id='thunder-emerald'
    const k=stroke(1205,1236,0.7,0.15)
    const p=point(Lion,[0,0,1.91])
    pulse=peak(1211,1223,1235)
    fx.glow([0,7.27,2.18],1.65+1.2*k,.15+.91*pulse,0x5cffe7)
    for(const s of [-1,1])fx.bolt([s*5.4,9.36,1.57],[0,7.27,2.18],t,.042,0x8beaff,pulse)
    return follow(p,[.32*(1-k),-.36+.3*k,4.7-2.41*k],39,-1+k,1.12)
   }
   const plant=clamp((f-1236)/32,0,1)
   poseThunderStance(model,plant,true)
   const drift=Dragon.position.x
   fx.impact([2.79,0,-.31],age(1261),.74,21)
   fx.dust([2.79,0,.27],age(1261),1.13,0xaca293,31)
   const glow=flash(1236,10)
   if(f<1267){
    id='thunder-release'
    const k=pct(1236,1267)
    pulse=.96*glow;lightning=.73*glow
    for(const s of [-1,1]){
     const p=point(nodes[s<0?'Wrist_R':'Wrist_L'])
     fx.bolt([s*6.8,12.01,-3.21],p,t+s,.12,0x6fceff,glow)
     fx.glow(p,2.5,glow,0x72e3ff)
    }
    return view([-4.8+1.96*k+drift,1.59+.69*k,15.31+.79*k],[drift,4.70,.23],45,-2+1.2*k,1.04)
   }
   if(f<1295){
    id='thunder-sabaton'
    const k=pct(1267,1295)
    return view([-2.96+7.18*k,.47,5.69],[-1.88+5.52*k,1.85+.51*k,.83-.47*k],39,-1+2*k,1.11)
   }
   id='thunder-hero'
   const k=pct(1295,1345),pull=.93*(1-(1-pct(1295,1325))**3)+.07*k
   const y=7.14-2.55*pull+.65*Math.sin(PI*pull)
   return view([drift+.21+5.17*pull,6.87-3.15*pull,4.09+13.5*pull+1.06*Math.sin(PI*pull)],[drift,y,1.14-1.06*pull],40-2*pull,3-3*pull,1.04)
  }}
 }
}

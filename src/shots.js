/**
 * Film cameras. All positions in Three.js space, +Y up, street along +Z.
 * Local tracking uses the actual animated joints after the actor blocking.
 * The two Wolf shots and the two final takes share continuous camera moves.
 */
import {Vector3 as V,MathUtils as M} from 'three'
import {wallCamera} from './wall-camera.js'
const {smoothstep}=M
const xyz=(a,b,u)=>new V(...a).lerp(new V(...b),u)
const add=(p,d)=>p.clone().add(new V(...d))
const look=(r,p,d,f,roll=0,safe=1)=>r.frame(add(p,d),p,f,roll,safe)
const at=(r,key,x=0,y=0,z=0)=>add(r.point(key),[x,y,z])
const mid=(r,key,x=0,y=0,z=0)=>add(r.center(key),[x,y,z])
function ape(r,{u}){
 const p=at(r,'Ape__head',0,-.74+.42*u,.04)
 return look(r,p,[.66-1.21*u,-1.55+.38*u,5.15-1.72*u],43-4*u,-1+1.8*u,1.76)
}
function bear(r,{u,id}){
 if(id==='bear-launch'){
  const lift=smoothstep(u,.70,1),load=smoothstep(u,.22,.69)
  const p=at(r,'Bear',0,.12-.46*load-.94*lift,.58)
  p.y=.42*p.y+.58*(2.06-.51*load+5.22*lift)
  return r.frame([4.42-1.29*u,.51+.44*lift,5.43-.77*load+1.19*lift],p,42+9*lift,-1.21+.85*u,1.24)
 }
 const p=at(r,'Bear_•_jaw',0,-.36,-.45)
 return look(r,p,[5.05-.35*u,-.25+.62*u,2.15-1.18*u],36+2.7*u,2.2-4*u,1.18)
}
function wolf(r,s){
 // Hard optical pull off the roof, then pan across the viaduct.
 const t=(s.sourceFrames[0]+s.u*(s.sourceFrames[1]-s.sourceFrames[0]))
 const zoom=smoothstep(t,854,877),follow=smoothstep(t,904,1006)
 const body=mid(r,'Wolf',0,.19,.41)
 const wide=xyz([0,6,-6.3],[0,4.33,11],follow)
 const aim=body.clone().lerp(wide,.66*zoom)
 const near=add(body,[3.38,-2.5,5.44])
 const far=xyz([9.77,1.31,4],[9.76,1.77,14.42],follow)
 return r.frame(near.lerp(far,zoom),aim,33+23*zoom-17*follow,-1.7+follow*2,1.54)
}
// One uninterrupted tracking move, including the Combine chapter marker.
// The camera eases to lane center as the Crane peels off overhead.
function team(r,{u}){
 const pan=u*u*(3-2*u)
 return r.frame([1.54-2.1*pan,.64+.30*u,16.63-1.97*u],
   [-.13+.16*pan,2.51+.19*u,.08],36.16+1.51*u,.68*(1-pan),1.79)
}
function glove(r,{actor,u,frame,endFrame}){
 const sign=actor==='Wolf'?1:-1
 const travel=smoothstep(u,.02,.45),end=smoothstep(u,.39,.96)
 // From the plate to the coloured wrist pivot and the closing fingers.
 const dir=1.15-.25*travel-(sign>0?.115:.235)*end
 const offset=4.81-.66*travel-.43*end+(sign>0?.62:.18)*travel
 const p=r.center(actor+'_glove')
 const lag=Math.max(0,u*(endFrame-frame)-11)
 const kick=Math.sin(lag*1.31)*Math.exp(-.29*lag)
 // Track the wrist rim in local coordinates as it seats, not the
 // changing center of the closing fingers. Then rack back to the fist.
 const rim=r.point(actor+'_glove',sign<0?[-.42,.17,.57]:[.38,-.05,.53])
 p.y+=.54-.46*travel-.08*end
 p.lerp(rim,.54*smoothstep(u,.14,.41)*(1-smoothstep(u,.54,.82)))
 p.y+=.041*kick
 p.z+=.054*kick
 const fov=46-9*travel-(sign>0?0:3)*end
 return look(r,p,[sign*offset*Math.sin(dir),-.47+.49*u,offset*Math.cos(dir)],fov,sign*(5-4.25*end),1.12)
}
function emblem(r,u){
 // Tilt toward the actual chrome edge, not the jaw behind it. Leave
 // room at both ends for the crossbar discharge, even in portrait.
 const target=r.point('Bear_•_retracting_crossbar',[.07,.05,.28])
 return {target,from:add(target,[1.18-.6*u,-.27+.15*u,2.31-.29*u])}
}
function finish(r,s){
 const k=s.id==='hero-rise'?s.u:1
 const u=s.id==='hero'?s.u:0
 const drift=1-(1-k)**3
 if(!s.mastodon){
  // Carry the last chest frame into one uninterrupted pullback.
  const {from,target}=emblem(r,1)
  return r.frame(from.lerp(new V(7.08+.3*u,1.04,10.69+.64*u),drift),
   target.lerp(new V(0,4.21,.53),drift),31+16*drift-1.36*u,-1.5+1.7*drift,1.38-.24*drift)
 }
 const target=at(r,'Bear',0,-.1,.82).lerp(new V(0,4.21,.53),drift)
 return r.frame(xyz([1.98,5.21,3.55],[7.08+.3*u,1.04,10.69+.64*u],drift),target,34+13*drift-1.36*u,4-3.8*drift,1.04)
}
export const takes={
 'ape-run':ape,
 'frog-bound'(r,{u}){
   const p=mid(r,'Frog',0,.02,1.9-2.97*u)
   // Pan from the kerb. Leave the lens near the road through the arc
   // so that the buildings stay upright in frame when the feet land.
   return r.frame([p.x+8.24,.57,p.z+3.49-3.17*u],p,43-3.5*u,-3+3.5*u,1.68)
 },
 'frog-land'(r,{u}){
   const p=mid(r,'Frog',0,.03-.03*u,0)
   return r.frame([p.x-1.36+1.59*u,.53,p.z+13.64-6.83*u],p,40+4*u,1.72-3*u,1.28)
 },
 'frog-track'(r,{u}){
   return look(r,mid(r,'Frog',0,.05,1.15-2.12*u),[9.44,-.42,1.03-2.13*u],44-3*u,-2+4*u,1.68)
 },
 'crane-pass'(r,{u}){
   const p=mid(r,'Crane',0,-.38+.35*u,.97-1.15*u)
   return look(r,p,[3.42-.1*u,-2.49+1.52*u,8.11-7.86*u],36-2*u,9-11*u,1.38)
 },
 'wolf-roar':wolf,'wolf-bridge':wolf,
 'wolf-run'(r,{u}){
   return look(r,at(r,'Wolf_head',0,-.097,.05),[3.6-.48*u,-.24,.9-.85*u],30.8+2.5*u,2.17-u,1.24)
 },
 'bear-roar'(r,{u}){
   return look(r,at(r,'Bear_•_jaw',0,-.14,.34),[1.76-1.08*u,-1.31,3.07+.43*u],35+3*u,2-1.25*u,1.06)
 },
 'bear-breach':bear,
 'falcon-sun'(r,{u}){
   return r.frame([.04,10.13+1.06*u,14.3-1.28*u],[0,20,0],31,0,1.68)
 },
 'falcon-pass'(r,{u}){
   const k=u*u,bank=Math.sin(k*Math.PI)
   return r.frame([.36+1.44*k+1.48*bank,9.2+7.92*k+1.55*bank,19.03-21.4*k],[0,20,.3+.48*k],39+10*k,1.4+5*k,1.42)
 },
 'team-approach':team,
 'crane-rise'(r,{u}){
   const p=mid(r,'Crane',0,-1.41+1.53*u,.12)
   return look(r,p,[3.18,-2.17+1.47*u,10.47-9.22*u],36-4*u,-4+8*u,1.68)
 },
 'crane-fold'(r,{u}){
   const p=mid(r,'Crane',0,-.01,.13)
   return look(r,p,[1.43*(1-u),-1.01+.97*u,4.53-1.55*u],33+1.8*u,2.5-2.5*u,1.09)
 },
 'bear-launch':bear,
 'frog-rise'(r,{u}){
   const kick=smoothstep(u,.345,.77)
   const p=at(r,'Frog',0,-.43-.59*kick,1.06-.58*kick)
   return r.frame([-3.4+2.89*u,.47+.44*kick,4.58+.86*kick],p,46+6*kick,1.19-1.88*u,1.37)
 },
 'torso-lock'(r,{u,mastodon}){
   // From the kerb, tilt down with the falling assembly and let the
   // camera drift toward the trailing knee as the weight settles.
   const f=u*81,hit=smoothstep(f,34,54),rise=smoothstep(f,62,96)
   const lift=smoothstep(f,0,22)*(1-smoothstep(f,22,43))
   const impulse=(d,w)=>d<0?0:Math.sin(d*w)*Math.exp(-.235*d)
   const shock=.79*impulse(f-45,1.44)+1.05*impulse(f-54,1.05)
   let to=[0,3.85+1.72*lift-1.15*hit+1.11*rise,-.42+rise*.71]
   if(!mastodon){
    // The locking rail, rather than the falling mass center, leads
    // the tilt briefly. Keep both feet in view for the kneeling stop.
    const rail=r.point('Bear',[0,-.99,.62])
    to=xyz(to,rail.toArray(),.28*smoothstep(f,34,48)*(1-smoothstep(f,55,69)))
   }
   const from=[6.58+1.56*hit-2.96*rise+.036*shock,.505+.060*shock,7.92-2.54*hit+1.72*rise]
   return r.frame(from,to,63+6*lift-11*hit+15*rise,.54-.91*u+.68*shock,1.09)
 },
 'arms-lock':wallCamera,
 'head-lock'(r,shot){
   // The latch holds in the foreground for three frames. Cut to helmet
   // height four frames before the Crane actually lands.
   if(shot.u*21<3)return wallCamera(r,shot)
   const f=21*shot.u,t=Math.max(0,f-7),u=(f-3)/18
   const shock=Math.sin(t*1.5)*Math.exp(-t*.285)
   const p=at(r,'Crane',0,.05+.053*shock,.12)
   if(!shot.mastodon){
    const reveal=smoothstep(t,2,11)
    p.lerp(r.point('Bear',[0,1.26,.43]),.33*(1-reveal))
    p.lerp(r.point('Visor_slide'),.72*reveal)
   }
   return look(r,p,[.24-.39*u,.22+.05*shock,6.85-.53*u+.128*shock],39-1.43*u,-.6+u+.68*shock,1.34)
 },
 'ape-glove':glove,'wolf-glove':glove,
 'city-reveal'(r,{u,mastodon,falconTime}){
   if(!mastodon&&falconTime==null){
    // Hold the full stance through the landing compression, then follow
    // the rising fist. A fast early push-in used to lose both feet.
    const k=.09*smoothstep(u,0,.36)+.91*smoothstep(u,.39,.96)
    const p=at(r,'Bear',0,-2.13+1.45*k,.45+.32*k)
    return look(r,p,[.15+2.7*k,-4.24+3.32*k,15.82-7.7*k],42+3.5*k,1.35-4*k,1.16+.27*k)
   }
   const p=at(r,'Bear',0,-2.13+2.23*u,.45)
   const k=1-(1-u)**2
   return look(r,p,[.15+3.2*k,-4.24+3.86*k,15.82-9*k],42+1.87*u,1.35-4*u,1.28)
 },
 'chest-flash'(r,{u,mastodon}){
   if(!mastodon){
    const {from,target}=emblem(r,u)
    return r.frame(from,target,34-3*u,-1.5,1.38)
   }
   return look(r,at(r,'Bear_•_mouth_rail',0,.17,.52),[1.54-.34*u,-.31,2.21-.65*u],33-3*u,-1.6,1.16)
 },
 'hero-rise':finish,'hero':finish
}

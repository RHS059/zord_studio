// User reference 171411. A shared driving value keeps the two halves of
// each dragon limb together after they have docked into an arm.
const both=values=>Object.fromEntries(Object.entries(values).flatMap(([key,v])=>[[key+'R',v],[key+'L',v]]))
export const warriorPresets={
 Rest:{},
 Stance:{...both({reach:49,raise:7,swivel:41,elbow:56,bend:-10,rollHand:54,tiltHand:-1,step:46,turnLeg:53,knee:46,toe:-23}),nod:-3},
 Strike:{...both({step:21,turnLeg:37,knee:21,toe:-20}),reachR:12,raiseR:80,elbowR:0,swivelR:4,rollHandR:50,reachL:74,raiseL:32,swivelL:73,elbowL:94,bendL:1,rollHandL:17,tiltHandL:-5,clawL:41,turn:-46,twist:-8}
}
export const warriorGroups={
 Body:[['turn','Head turn',-58,58],['nod','Look up',-12,14],['roll','Head tilt',-9,9],['twist','Torso turn',-28,28],['lean','Lean forward',-10,12],['tilt','Side bend',-10,10]],
 Arms:[['reach','Shoulder forward',-50,135],['raise','Raise sideways',0,95],['swivel','Upper arm twist',-78,90],['elbow','Elbow bend',0,98]],
 Hands:[['bend','Wrist forward',-24,24],['rollHand','Wrist twist',-95,95],['tiltHand','Wrist tilt',-17,17],['claw','Open fingers',0,41]],
 Legs:[['step','Hip forward',-28,65],['stance','Leg outward',0,30],['turnLeg','Hip turn',-25,65],['knee','Knee bend',0,80],['foot','Lift toes',-28,28],['toe','Shin turn',-30,30]]
}
export function warriorRig({get,drive,pivot,base,targets,feet,rot,T}){
 const dragon=get('Dragon'),head=get('Dragon • face')||get('Dragon • Warrior helm')
 const body=pivot('Waist',base,0,5.20,dragon.position.z,dragon)
 const waist=get('Dragon • tail blade')
 if(waist)base.attach(waist)
 targets.Body=[head]
 drive(body,v=>rot(v.lean,v.twist,-v.tilt,'YXZ'))
 drive(head,v=>rot(-v.nod,v.turn,-v.roll,'YXZ'))
 for(const tag of ['R','L']){
  const s=tag==='L'?1:-1,part=name=>get('Dragon • '+name+(s>0?'.001':''))
  const hip=part('hip'),thigh=part('thigh'),knee=part('knee'),ankle=part('ankle'),shin=part('shin')
  const shoulder=part('shoulder')
  base.attach(hip)
  targets['Arms'+tag]=[shoulder]
  const hand=[]
  for(const pre of ['','paired '])part(pre+'wrist').traverse(o=>{if(o.isMesh)hand.push(o)})
  targets['Hands'+tag]=hand
  targets['Legs'+tag]=[hip]
  const seat=shoulder.position.clone()
  drive(shoulder,v=>{
   const reach=v['reach'+tag],raise=v['raise'+tag]
   const travel=Math.min(1,Math.hypot(reach,raise)/76)
   shoulder.position.copy(seat)
   shoulder.position.x+=s*.34*travel
   shoulder.position.z+=.096*travel
   return rot(-reach,0,s*raise,'XZY')
  })
  for(const pre of ['','paired ']){
   drive(part(pre+'biceps'),v=>rot(0,-s*v['swivel'+tag],0))
   drive(part(pre+'elbow'),v=>rot(13-v['elbow'+tag],0,0))
   if(!part('Fist IndexBase'))drive(part(pre+'claws'),v=>rot(0,0,s*v['claw'+tag]))
  }
  // Each half of the wrist follows its own branch. Rotate the two around the
  // center of their shared cuff, carrying the offset along the same arc.
  const wrists=[part('wrist'),part('paired wrist')]
  const center=wrists[0].getWorldPosition(new T.Vector3()).lerp(wrists[1].getWorldPosition(new T.Vector3()),.5)
  for(const wrist of wrists){
   const origin=wrist.parent.worldToLocal(center.clone()),offset=wrist.position.clone().sub(origin)
   drive(wrist,v=>{
    const turn=rot(-v['bend'+tag],-s*v['rollHand'+tag],s*v['tiltHand'+tag],'YXZ')
    wrist.position.copy(offset).applyQuaternion(turn).add(origin)
    return turn
   })
  }
  drive(thigh,v=>rot(-v['step'+tag],s*v['turnLeg'+tag],s*v['stance'+tag],'YZX'))
  drive(knee,v=>rot(v['knee'+tag],0,0))
  if(shin)drive(shin,v=>rot(0,s*v['toe'+tag],0))
  drive(ankle,v=>rot(-v['foot'+tag],shin?0:s*v['toe'+tag],0,'YXZ'))
  ankle.traverse(o=>{if(o.isMesh)feet.push(o)})
 }
}


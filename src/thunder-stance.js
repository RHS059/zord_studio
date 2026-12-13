import {Vector3,Quaternion,Euler,MathUtils} from 'three'
const rad=Math.PI/180
const rigs=new WeakMap()
const yawAxis=new Vector3(0,1,0)
const angle=(x,y,z,order='XYZ')=>new Quaternion().setFromEuler(new Euler(x,y,z,order))

// Keep the primary clip intact. Three's mixer skips unchanged tracks, so
// rewind our offsets before every new sample, including editor round trips.
function rigFor(scene){
 const nodes={}
 scene.traverse(o=>{if(o.name)nodes[o.name]=o})
 const rest=[]
 const track=o=>{
  rest.push([o,new Vector3(),new Quaternion()])
  return o
 }
 const dragon=track(nodes.Dragon),lion=track(nodes.Lion),bird=track(nodes.Firebird)
 const collar=track(nodes['Dragon_•_collar']),crown=track(nodes['Lion_•_Crown'])
 const limbs=[-1,1].map(s=>{
  const d=name=>track(nodes['Dragon_•_'+name+(s>0?'001':'')])
  const name=s<0?'Unicorn':'Griffin'
  return {
   s,hip:d('hip'),thigh:d('thigh'),knee:d('knee'),sole:track(nodes[name]),
   shin:track(nodes[name+'_•_raise_chassis']),
   arm:d('shoulder'),elbow:d('elbow'),pair:d('paired_elbow'),
   cuff:track(nodes['Lion_•_Gauntlet_'+s]),paw:track(nodes['Lion_•_Paw_'+s])
  }
 })
 return {dragon,lion,bird,collar,crown,limbs,rest,active:false}
}
export function restoreThunderStance(scene){
 const rig=rigs.get(scene)
 if(!rig?.active)return
 for(const [o,p,q] of rig.rest){o.position.copy(p);o.quaternion.copy(q)}
 rig.active=false
}

// Follow an existing armature without reparenting anything. Helmet, elbow
// sleeves and pauldrons each keep their own local rail clearance.
function latch(shell,joint){
 joint.updateWorldMatrix(true,false)
 shell.updateWorldMatrix(true,false)
 const relative=joint.matrixWorld.clone().invert().multiply(shell.matrixWorld)
 return ()=>{
  joint.updateWorldMatrix(true,false)
  shell.parent.updateWorldMatrix(true,false)
  relative.premultiply(joint.matrixWorld).premultiply(shell.parent.matrixWorld.clone().invert())
  relative.decompose(shell.position,shell.quaternion,new Vector3())
 }
}

// The two tread beds are fixed to the pavement once loaded. The large
// shank shell turns about its own trunnion with the Dragon's inserted shin.
// Solve the actual thigh and shank lengths to the center of that trunnion.
function brace({s,hip,thigh,knee,sole,shin},dragon,step,lift,delta){
 const stride=s>0?step:0
 sole.position.x+=1.82*stride
 sole.position.z-=.52*stride
 sole.position.y+=s>0?lift:0
 const yaw=12*rad*stride
 sole.rotation.y=yaw
 const ankle=sole.position.clone().sub(dragon.position).sub(hip.position.clone().applyQuaternion(dragon.quaternion))
 const a=-(thigh.position.y+knee.position.y)
 const b=-ankle.y-a-delta.y+(s>0?lift:0)
 const reach=ankle.lengthSq()
 const bend=Math.acos(MathUtils.clamp((reach-a*a-b*b)/(2*a*b),-1,1))
 ankle.applyAxisAngle(yawAxis,-yaw)
 const out=Math.atan2(ankle.x,-ankle.y)
 const liftThigh=Math.atan2(-ankle.z,Math.hypot(ankle.x,ankle.y))-Math.atan2(b*Math.sin(bend),a+b*Math.cos(bend))
 const q=angle(liftThigh,yaw,out,'YZX')
 hip.quaternion.copy(dragon.quaternion).invert().multiply(q)
 knee.rotation.x=bend
 shin.quaternion.copy(sole.quaternion).invert().multiply(q).multiply(knee.quaternion)
}

export function poseThunderStance(scene,u,film=false){
 if(u<=0)return
 let rig=rigs.get(scene)
 if(!rig){rig=rigFor(scene);rigs.set(scene,rig)}
 for(const [o,p,q] of rig.rest){p.copy(o.position);q.copy(o.quaternion)}
 rig.active=true
 const {dragon,lion,bird,collar,crown,limbs}=rig
 const fraction=(a,b)=>MathUtils.smoothstep(u,a,b)
 const step=fraction(.16,.78),load=fraction(.76,.86)-fraction(.86,1)
 const lift=.085*Math.sin(step*Math.PI)
 const delta=new Vector3(.86*fraction(.29,.93)-.074*Math.sin(Math.PI*step),-.149*step-.024*load,-.18*step)
 // The guard lifts out of its nested well and looks down toward the street.
 const nod=fraction(.02,.74)
 const lock=latch(crown,collar)
 collar.position.y+=.334*nod
 collar.position.z+=.112*nod
 collar.quaternion.multiply(angle(.171*nod,.125*nod,0,'YXZ'))
 lock()
 for(const limb of limbs){
  const {arm,elbow,pair,paw,cuff,s}=limb
  const elbowLock=latch(cuff,elbow),shoulderLock=latch(paw,arm)
  const extension=fraction(.05,.77)
  arm.rotateZ(s*2*extension*rad)
  if(!film)arm.rotateX(-(s>0?4:10)*extension*rad)
  const bend=-(s>0?12:19)*extension*rad
  elbow.rotateX(bend)
  pair.rotateX(bend)
  shoulderLock();elbowLock()
 }
 for(const part of [dragon,lion,bird])part.position.add(delta)
 for(const limb of limbs)brace(limb,dragon,step,lift,delta)
}

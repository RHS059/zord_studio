const cuts={"Breast":{"gold":[[0,144,"Guard"],[716,860,"Collar"]],"green":[[0,84,"Guard"]],"black":[[0,28,"Guard"],[288,488,"Guard"]],"void":[[0,124,"Guard"]],"silver":[[0,192,"Guard"],[1020,1108,"Collar"]],"ruby":[[0,252,"Guard"]],"palegold":[[0,108,"Guard"],[636,660,"Collar"]],"noir":[[0,88,"Collar"]]},"Belt_R":{"palegold":[[0,260,"Wrap"]],"gold":[[188,452,"Wrap"]],"brass":[[0,76,"Wrap"]],"green":[[0,76,"Wrap"]]},"Hip_R":{"dark":[[248,304,"Cuff"]],"gold":[[0,96,"Cuff"]],"emerald":[[0,16,"Cuff"]]},"Knee_R":{"steel":[[1216,1260,"Leaf"]],"palegold":[[0,44,"Leaf"]],"green":[[0,44,"Leaf"]],"gold":[[0,64,"Leaf"]]},"Belt_L":{"palegold":[[0,260,"Wrap"]],"gold":[[188,452,"Wrap"]],"brass":[[0,76,"Wrap"]],"green":[[0,76,"Wrap"]]},"Hip_L":{"dark":[[248,304,"Cuff"]],"gold":[[0,96,"Cuff"]],"emerald":[[0,16,"Cuff"]]},"Knee_L":{"steel":[[1216,1260,"Leaf"]],"palegold":[[0,44,"Leaf"]],"green":[[0,44,"Leaf"]],"gold":[[0,64,"Leaf"]]}}
// Face intervals are taken from the rigid castings before the Dragonzord's material batching.
// Each triangle has one destination. The folded arms, visor and helmet stay on the original pivots.
const units=new WeakMap()
function prepare({tiger,green,THREE:T,V}){
 green.pose(0)
 const body=green('Pelvis')
 body.updateWorldMatrix(true,true)
 const bins=new Map(),world=new V()
 let before=0,after=0
 const add=(name,m,pt)=>{
   if(!bins.has(name))bins.set(name,new Map())
   const b=bins.get(name)
   if(!b.has(m))b.set(m,{coords:[],norm:[]})
   const entry=b.get(m)
   entry.coords.push(...pt[0]);entry.norm.push(...pt[1])
 }
 function visit(o,owner=''){
   if(o.name==='Tail saddle'||/^(Neck|Mantle_[LR])$/.test(o.name))return
   if(!o.isMesh)owner=o.name
   else{
    const geo=o.geometry,mat=o.material,a=geo.attributes.position,n=geo.attributes.normal
    const parts=cuts[owner]?.[mat.name]||[],index=geo.index.array
    before+=index.length/3
    const norm=new T.Matrix3().getNormalMatrix(o.matrixWorld),vertex=new V(),normal=new V()
    for(let i=0;i<index.length;i+=3){
     let name=parts.find(([a,b])=>i>=3*a&&i<3*b)?.[2]??'Carrier'
     if(/^Tail_0[3456]$/.test(owner))name=owner
     if(/^(Ankle|Toe)_/.test(owner))name='Sole'
     if(/^(Door)_/.test(owner))name='Skirt'
     if(!['Carrier','Guard'].includes(name)&&!name.startsWith('Tail')){
      const s=world.fromBufferAttribute(a,index[i]).applyMatrix4(o.matrixWorld).x
      name+=s<0?'_R':'_L'
     }
     for(let j=0;j<3;j++)add(name,mat,[vertex.fromBufferAttribute(a,index[i+j]).applyMatrix4(o.matrixWorld).toArray(),normal.fromBufferAttribute(n,index[i+j]).applyNormalMatrix(norm).toArray()])
    }
   }
   for(let c of o.children)visit(c,owner)
 }
 visit(body)
 const result={}
 for(const key of ['Mantle_L','Mantle_R','Neck']){
  const p=green(key)
  result[key]={p,home:p.getWorldPosition(new V()),q:p.getWorldQuaternion(new T.Quaternion())}
 }
 for(let [name,mats] of bins){
  const p=new T.Group();p.name='Dragon • '+name
  const bounds=new T.Box3()
  for(let [m,v] of mats){
   const geometry=new T.BufferGeometry()
   geometry.setAttribute('position',new T.Float32BufferAttribute(v.coords,3))
   geometry.setAttribute('normal',new T.Float32BufferAttribute(v.norm,3))
   geometry.computeBoundingBox()
   bounds.union(geometry.boundingBox)
   const mesh=new T.Mesh(geometry,m)
   mesh.name=name+' • '+m.name;mesh.castShadow=mesh.receiveShadow=true
   p.add(mesh);after+=v.coords.length/9
  }
  let home=bounds.getCenter(new V()),q=new T.Quaternion()
  if(name.startsWith('Tail_')){home=green(name).getWorldPosition(new V());q=green(name).getWorldQuaternion(new T.Quaternion())}
  if(name==='Carrier')home.set(0,0,0)
  for(let mesh of p.children){
   mesh.geometry.translate(-home.x,-home.y,-home.z)
   mesh.geometry.applyQuaternion(q.clone().invert())
   mesh.updateMatrix()
  }

  result[name]={p,home,q}
 }
 if(before!==after)throw Error('Lost a Dragonzord casting')
 const neck=[]
 for(const track of tiger.clips[0].tracks){
   const {nodeName,propertyName}=T.PropertyBinding.parseTrackName(track.name)
   if(['WarriorLift','WarriorCrown','WarriorMask'].includes(nodeName)){
    neck.push([tiger(nodeName)[propertyName],track.createInterpolant()])
   }
 }
 Object.defineProperty(result,'tuck',{value:seconds=>{
   for(const [target,curve] of neck)target.fromArray(curve.evaluate(seconds))
 }})
 return result
}
// All travel is absolute. The receiving glTF is restored by the shared
// assembly rig before each seek, including reparenting the two mantle pods.
export default function build(ctx,t,id){
 const {THREE:T,root,tiger,green,warrior,rad,ease,mix,sides,V,Q}=ctx
 if(!units.has(green))units.set(green,prepare(ctx))
 const list=units.get(green)
 const v=(x,y,z)=>new V(x,y,z), rot=(x,y,z)=>new Q().setFromEuler(new T.Euler(x*rad,y*rad,z*rad,'YXZ'))
 const at=(a,b)=>ease(t,a,b)
 const join=at(.34,.63),x=-5.2*(1-join),arm=at(.38,.585)
 // The Dragon ankle ball meets the Tiger's folded paw directly.
 const leg=at(.379,.59),bank=24*rad*leg,dx=5.37,dz=-3.42,deck=1.26
 const flight=at(.326,.511),dock=at(.658,.761)
 const lift=deck*flight+1.39*(flight-dock)
 warrior(true,t/.37,x,lift+.137*leg-.91*(1-Math.cos(bank)),0)
 // Follow the original neck track in reverse until the white mask and cap
 // have both rotated inside their cubby. The dark neck remains the latch.
 const tuck=at(.398,.565)
 if(tuck)list.tuck(mix(6.12,4.02,tuck))
 for(const [s,k]of sides){
  const thigh=tiger('Femur_'+k),shin=tiger('Shin_'+k)
  thigh.position.add(v(s*.083,-.137,-s*.206).multiplyScalar(leg))
  thigh.rotateY(s*11*rad*leg).rotateZ(s*bank)
  shin.rotateZ(-s*bank)
  const shoulder=tiger('Shoulder_'+k)
  shoulder.position.x+=s*.016*arm
  shoulder.rotateZ(s*9*rad*arm)
  const tower=tiger('Pauldron_'+k)
  const fold=at(.373,.587)
  tower.position.z-=1.16*fold
  tower.position.x+=s*.52*fold
  tower.position.y+=.83*at(.365,.423)-.48*at(.546,.617)
  // Bring the inner edge of the folded tower directly onto the
  // Tiger shoulder after the high corner has cleared the cab.
  const seat=v(-s*.0158,-.2907,.38676).applyQuaternion(tower.parent.getWorldQuaternion(new Q()).invert())
  tower.position.addScaledVector(seat,at(.564,.656))
  tower.rotateZ(-s*54*rad*fold)
  tower.rotateX(-14*rad*fold)
  tower.rotateY(-s*58*rad*fold)
  tiger('Elbow_'+k).rotateX((s>0?-15:-6)*rad*arm)
 }
 // The black arms fold into their gold mantle wells on the native elbow,
 // wrist and carriage tracks. Later the complete jaw turns on the same pivot
 // to put the silver battle face forward underneath its original crest.
 green.pose(4.82*at(.125,.504)+1.76*at(.504,.575),0)
 green('Crest').rotateX(37*rad*at(.541,.78))
 const mount=(a,p,q)=>{
  a.parent.updateWorldMatrix(true,false)
  a.position.copy(a.parent.worldToLocal(p.clone()))
  a.quaternion.copy(a.parent.getWorldQuaternion(new Q()).invert().multiply(q))
 }
 function display(name,pos,quat){
  const {p}=list[name]
  p.position.copy(pos);p.quaternion.copy(quat);root.add(p)
  return p
 }
 // The remaining chassis travels out of the shot. Only the camera
 // bounds change, so orbiting or reversing still shows the same parts.
 const parked=display('Carrier',v(dx+19*at(.328,.689),-.702*at(.212,.369),dz-20*at(.191,.526)),new Q())
 parked.userData.offstage=at(.27,.43)
 function put(name,offset,goal,angles,a,b,lane,ride=deck){
   const {home,q}=list[name],target=v(...goal);target.y+=ride
   // Relief at the base of each removable decoration was part of the
   // original single casting. Start the entire piece flush on that die.
   const type=name.split('_')[0],s=name.endsWith('_R')?-1:1
   const rim={Leaf:[0,.0097,.1718],Cuff:[s*.0358,-.0042,.0118],Collar:[s*.0475,.0522,.467],
              Wrap:[s*.0241,0,.3527],Guard:[0,0,.642]}[type]||[0,0,0]
   const pos=home.clone().add(v(dx,0,dz)).add(v(...rim).lerp(v(...offset),at(.041,.268)))
   const approach=at(a,b)
   const waypoint=target.clone().add(v(...lane))
   if(name.startsWith('Sole')){
    pos.z-=.49*(at(.04,.094)-at(.135,.265))
   }
   pos.z=mix(pos.z,waypoint.z,at(.269,.459))
   pos.y=mix(pos.y,waypoint.y,at(.31,.559))
   pos.x=mix(pos.x,waypoint.x,at(.456,.638))
   pos.lerp(target,approach)
   const quat=q.clone().slerp(rot(...angles),at(.329,.562))
   return display(name,pos,quat)
 }
 for(const [s,k]of sides){
   put('Mantle_'+k,[s*3.78,1.85,1.93],[s*2.865,7.687,.91],[-6,-s*66,-s*11],.66,.843,[s*3.45,.41,5.34])
   put('Collar_'+k,[s*.28,.3,2.51],[s*1.59,7.945,1.31],[0,0,-s*8],.649,.805,[s*1.29,.41,3.65])
   put('Wrap_'+k,[s*.14,0,2.04],[s*.725,5.019,.719],[0,0,0],.66,.818,[s*.51,0,2.83])
   put('Leaf_'+k,[0,.11,1.92],[s*1.389,3.075,1.334-s*.206],[-6,s*11,-s*4.7],.649,.829,[s*.42,-.6,2.91])
   put('Cuff_'+k,[s*3.21,-.38,1.06],[s*2.762,5.465,s>0?1.704:1.893],[-13,-s*90,0],.67,.852,[s*2.35,0,3.11])
   put('Sole_'+k,[s*2.26,.04,-1.55],[s*1.454,.655,.285-s*.206],[0,s*7,0],.465,.646,[s*2.7,.11,.59],0)
   put('Skirt_'+k,[s*.2,.12,2.42],[s*1.29,4.211,-1.628],[0,180+s*11,0],.671,.824,[s*.99,1.41,-3.43])
 }
 put('Guard',[0,0,3.43],[0,4.635,1.202],[0,0,0],.789,.934,[0,.03,3.541])
 // Leave the head, neck drums, crest and jaw on their native pivots.
 put('Neck',[0,2.63,0],[0,8.592,-.036],[0,0,0],.661,.835,[0,3.48,0])
 // The left forearm takes the four tapering distal sections as a unit and
 // the gold tail of the White Tiger locks into the rear of the housing.
 const base=v(4.390,6.655+deck,.968),axis=rot(-123,0,0)
 let h=list.Tail_03.home.clone().add(v(dx,0,dz)).addScaledVector(v(5.83,1.2,-2.189),at(.135,.287)).add(v(0,0,-.66*at(.036,.131)))
 h.lerp(v(12.59,6.92+deck,2.26),at(.295,.605)).lerp(base,at(.634,.919))
 let tip=h.clone()
 for(const [i,l] of [[3,1.12],[4,1.02],[5,.93],[6,0]]){
  const n='Tail_0'+i,{q}=list[n]
  const orientation=q.clone().slerp(axis,at(.168,.518))
  display(n,tip,orientation)
  tip.add(v(0,0,-l).applyQuaternion(orientation))
 }
 if(t>.379){
   const blade=tiger('Gold_tail')
   blade.updateWorldMatrix(true,false)
   const swing=at(.492,.717)
   const start=blade.getWorldPosition(new V()),startQ=blade.getWorldQuaternion(new Q())
   const seat=at(.731,.948)
   const socket=base.clone().add(v(0,.368,-.361))
   start.addScaledVector(v(0,0,1.524).applyQuaternion(blade.parent.getWorldQuaternion(new Q())),at(.379,.456))
   start.addScaledVector(v(-1.25,.17,6.183),at(.437,.562))
   start.lerp(v(8.55,4.816+deck,9.965),swing)
   start.lerp(socket,seat)
   start.y+=.328*(at(.711,.857)-at(.911,.956))
   mount(blade,start,startQ.slerp(rot(34,-8,0),at(.501,.705)))
 }
}

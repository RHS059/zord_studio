import {BufferGeometry,Color,Float32BufferAttribute,Group,Mesh,MeshStandardMaterial,Quaternion,Vector3} from 'three'

// Units in the carrier's coordinate system. X is the axle, Y up, Z forward.
// The face revision is an unscaled set of rigid links; no vertex, track or
// joint is reshaped during fitting. Scale is uniform and constant across cuts.
const scale=.85, offsetZ=.55, torsoY=-1.285
const beastY=-1.93-.000398*scale
const graphite=0x24262b, steel=0x9699a0, brass=0xe99415, rubber=0x141518, iron=0x51545b

// The cartridge is one capped solid. Split vertices only at shading / UV
// seams: develop each actual trapezoid to avoid cone distortion at the
// chamfers. Arc normals are continuous, both caps have separate flat charts.
function cartridge(profile,material,label,tile){
 const n=32,vertices=[],normals=[],uv=[],colors=[],index=[]
 const axis=Math.PI/n, half=Math.sin(axis), sweep=Math.cos(axis)
 const origin=.5+tile%10, column=5*Math.floor(tile/10)
 const point=(i,row,nr,ny,u,v)=>{
  const a=i%n*axis*2,c=Math.cos(a),s=Math.sin(a)
  vertices.push(row[1]*c,row[0],row[1]*s)
  normals.push(nr*c,ny,nr*s)
  colors.push(...new Color(row[2]).toArray())
  uv.push((u+column)/10,(origin+v)/10)
 }
 let v=-(profile.at(-1)[0]-profile[0][0])/2-.13
 for(let j=1;j<profile.length;j++){
  const a=profile[j-1],b=profile[j],dh=b[0]-a[0],dr=b[1]-a[1]
  const length=Math.hypot(dh,dr),h=Math.hypot(dh,sweep*dr)
  const wa=half*a[1],wb=half*b[1],step=2*Math.max(wa,wb)+.007
  const nr=dh/length,ny=-dr/length
  for(let i=0;i<n;i++){
   const k=vertices.length/3, u=step*(i+.5)
   point(i,  a,nr,ny,u+wa,v)
   point(i,  b,nr,ny,u+wb,v+h)
   point(i+1,a,nr,ny,u-wa,v)
   point(i+1,b,nr,ny,u-wb,v+h)
   index.push(k,k+1,k+2,k+2,k+1,k+3)
  }
  v+=h+.007
 }
 for(const side of [-1,1]){
  const row=side<0?profile[0]:profile.at(-1),base=vertices.length/3
  for(let i=0;i<n;i++){
   const angle=i*axis*2
   point(i,row,0,side,3.36+side*.41+row[1]*Math.cos(angle),-side*row[1]*Math.sin(angle))
  }
  for(let i=2;i<n;i++)index.push(base,base+(side<0?i-1:i),base+(side<0?i:i-1))
 }
 const geometry=new BufferGeometry()
 for(const [name,data,width] of [['position',vertices,3],['normal',normals,3],['uv',uv,2],['color',colors,3]])
  geometry.setAttribute(name,new Float32BufferAttribute(data,width))
 geometry.setIndex(index)
 geometry.computeBoundingBox()
 const m=new Mesh(geometry,material)
 m.name='Gen2 '+label
 m.castShadow=m.receiveShadow=true
 m.userData.noPick=true
 return m
}

export function mountBear(gen2){
 const mount=new Group()
 mount.name='Gen2 connectors'
 mount.scale.setScalar(1/scale)
 mount.position.set(0,-torsoY/scale,-offsetZ/scale)
 gen2.add(mount)
 const material=new MeshStandardMaterial({vertexColors:true,roughness:.4,metalness:.58})
 // Preserve engagement as the front suspension traverses sideways during
 // a planted turn. Both short inner barrels travel with their native links.
 for(const [side,label,tile] of [[-1,'R',10],[1,'L',11]]){
  const shoulder=gen2.getObjectByName('G2_Front_shoulder'+label)
  if(!shoulder)continue
  const inner=cartridge([
   [-.286,.087,graphite],[-.279,.101,rubber],[-.265,.106,iron],[-.241,.106,iron],
   [-.234,.110,graphite],[-.216,.110,graphite],[-.204,.103,rubber],[-.197,.096,rubber]
  ],material,'front trunnion '+label,tile)
  inner.rotation.z=-side*Math.PI/2
  shoulder.add(inner)
 }
 // The shoulder plug follows the seated limb about the real ±1.91 pivot.
 // A short two-bearing trunnion joins it back to the stationary side shell;
 // neither the shell nor its motion is modified to fake the fit.
 const shoulders=[-1,1].map((side,i)=>{
  const name=side<0?'right axle':'left axle'
  const collar=cartridge([
   [.949,.114,graphite],[.973,.132,iron],[1.087,.132,iron],[1.106,.135,steel],
   [1.114,.180,graphite],[1.135,.199,graphite],[1.157,.197,iron],[1.171,.187,brass],
   [1.180,.179,brass],[1.187,.168,iron],[1.202,.151,rubber],[1.213,.126,rubber]
  ],material,name,i)
  const link=cartridge([
   [0,.103,graphite],[.018,.118,rubber],[.065,.118,rubber],[.087,.112,iron],
   [.102,.106,steel],[.172,.106,steel],[.176,.096,graphite]
  ],material,name+' sleeve',6+i)
  const head=cartridge([
   [1.218,.119,rubber],[1.250,.165,iron],[1.276,.183,graphite],[1.316,.199,steel],
   [1.332,.201,steel],[1.346,.205,graphite],[1.366,.209,graphite],[1.381,.207,iron],
   [1.393,.197,rubber],[1.395,.184,rubber],[1.396,.149,brass],[1.405,.132,steel],
   [1.536,.132,steel],[1.554,.128,iron],[1.559,.113,graphite]
  ],material,name+' socket',8+i)
  const hub=new Group()
  hub.name='Gen2 '+name+' swivel'
  collar.rotation.z=head.rotation.z=-side*Math.PI/2
  head.position.x=-side*1.91
  hub.add(head)
  mount.add(collar,link,hub)
  const datum=new Vector3(side*1.91,.52,0)
  const pin=side<0 ? new Vector3(.07,1.20,0) : new Vector3(.52,0,0)
  return {side,collar,link,hub,datum,pin}
 })
 const endpoint=new Vector3(),axis=new Vector3(0,1,0),relative=new Quaternion()
 let carrier,pose
 // Carrier-relative pivot for the head is y=1.212. A rounded crown fits
 // inside the receiver without covering the lower lip of the tilted helmet.
 const neck=cartridge([
  [.823,.094,graphite],[.899,.103,iron],[.926,.104,steel],[.933,.208,graphite],
  [.947,.229,iron],[.988,.229,iron],[.997,.218,steel],[1.005,.206,brass],
  [1.012,.198,graphite],[1.027,.142,rubber],[1.087,.142,rubber],
  [1.101,.157,steel],[1.130,.157,iron],[1.178,.122,iron],[1.210,.096,iron],
  [1.233,.064,iron],[1.240,.027,iron]
 ],material,'neck seat',2)
 // Central slide ends just above the Frog's intact upper face (-.951).
 // The pose rig raises its neutral torso .073 compared with the film.
 const saddle=cartridge([
  [.604,.289,graphite],[.626,.350,iron],[.680,.350,graphite],[.698,.345,rubber],
  [.711,.322,brass],[.724,.322,brass],[.737,.315,graphite],[.760,.282,rubber],
  [.814,.282,rubber],[.832,.264,iron],[.865,.264,iron]
 ],material,'lower saddle',3)
 const shoe=cartridge([
  [.773,.204,iron],[.874,.204,steel],[.885,.228,graphite],[.902,.249,iron],
  [.928,.249,graphite],[.943,.224,rubber],[.949,.166,rubber]
 ],material,'pelvic slide',4)
 const back=cartridge([
  [.741,.104,rubber],[.803,.104,iron],[.826,.157,steel],[.858,.157,iron],
  [.889,.195,graphite],[.956,.195,graphite],[.972,.17,brass],[.996,.17,brass],
  [1.004,.157,iron],[1.042,.157,iron],[1.049,.14,graphite]
 ],material,'dorsal latch',5)
 saddle.rotation.x=shoe.rotation.x=Math.PI
 back.rotation.x=-Math.PI/2
 mount.add(neck,saddle,shoe,back)
 gen2.scale.setScalar(scale)
 function setFold(value){
  const t=Math.min(1,Math.max(0,value))
  gen2.position.set(0,beastY+(torsoY-beastY)*t,offsetZ)
  const a=Math.min(1,Math.max(0,(t-.79)/.19))
  const retract=1-a*a*(3-2*a)
  mount.visible=a>0
  if(!mount.visible)return
  if(carrier!==gen2.parent){
   carrier=gen2.parent
   pose=!!carrier?.getObjectByName('Neck_seat')
   const parent=pose?carrier:carrier?.parent
   for(const entry of shoulders)entry.arm=parent?.getObjectByName(entry.side<0?'Ape':'Wolf')
  }
  if(carrier)carrier.getWorldQuaternion(relative).invert()
  for(const {side,collar,link,hub,arm,datum,pin} of shoulders){
   const offset=-side*.55*retract
   collar.position.set(offset,.52,0)
   hub.position.copy(datum)
   hub.position.x+=offset
   hub.quaternion.identity()
   if(arm&&retract===0){
    endpoint.copy(pin)
    carrier.worldToLocal(arm.localToWorld(endpoint))
    if(endpoint.distanceToSquared(datum)<.0064)arm.getWorldQuaternion(hub.quaternion).premultiply(relative)
   }
   // Limit extension to the sliding center sleeve; the two socket shoes
   // remain rigid and the two end faces never project into the receiver.
   link.position.set(side*1.138+offset,.52,0)
   endpoint.set(-side*.639,0,0).applyQuaternion(hub.quaternion).add(hub.position).sub(link.position)
   link.scale.y=endpoint.length()/.176
   link.quaternion.setFromUnitVectors(axis,endpoint.normalize())
  }
  neck.position.y=-.38*retract
  back.position.set(0,.046,.29*retract)
  saddle.position.y=.27*retract
  shoe.position.y=.37*retract-(pose ? .073 : 0)
 }
 setFold(1)
 return {setFold,scale,beastY,torsoY,offsetZ}
}

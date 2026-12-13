import * as T from 'three'
import {foundry,xy} from './thunder-metal.js'

// All castings are attached once, in the donor's local joint coordinates.
// Warrior +Z is Dragon's dorsal side. Each greave has a plated spine on
// that side, a slotted belly shoe on the other and the original green
// motif facing outboard. The moving parts still follow the GLB keys.
const fitted=new WeakSet()
export function refineDragon(dragon,edition,compact){
 if(!dragon||fitted.has(dragon)||edition==='Classic')return
 fitted.add(dragon)
 const joint=id=>dragon.getObjectByName('Dragon_•_'+id)
 const modern=edition==='Modern'
 const garnet='wine',black='black',vent='void',iron='dark',steel='steel'
 const red=modern?0x86112a:'red',light=modern?0x9e172a:'coral',gold='gold',brass='brass'
 const {plate,build}=foundry(edition)
 function casting(parent,c,path,a,b,lip=0,project=xy){
  plate(parent,c,project,path,a,b,lip)
 }
 const disc=(x,y,r,n=10)=>Array.from({length:n},(_,i)=>[x+r*Math.cos(2*Math.PI*i/n),y+r*Math.sin(2*Math.PI*i/n)])
 const both=[-1,1]
 const shells=[]
 // Reclaim the toy's mounting pegs, screw slots and single-piece nose
 // bumper. Keep the articulated fingers, neck seal and crown rails intact.
 dragon.traverse(o=>{
  if(!o.isMesh)return
  const p=o.parent.name,base=o.material.name
  if((/_(?:thigh|shin)\d*$/.test(p)&&base==='red')||
    (/_elbow\d*$/.test(p)&&(base==='red'||base==='wine'))||
    (p.endsWith('_snout')&&base==='red'))shells.push(o)
  else if(base!=='ivory'&&!/Fist|wrist|claws|ankle|toe_carriage/.test(p)){
   // Preserve the visor, nose, lips and underlying facial planes. Their
   // narrow faces carry the expression, even in a close three-quarter shot.
   if(p.endsWith('Warrior_helm')&&/^(silver|steel|dark|wine|amber|void)/.test(base))return
   compact(o.geometry,.023,.86)
  }
 })
 for(const o of shells)o.removeFromParent()
 for(const s of both){
  const suffix=s>0?'001':''
  for(const upper of [true,false]){
   const link=joint((upper?'thigh':'shin')+suffix)
   // Vary the entire cross section, including the side enamel and
   // pinstriping. Leave the slide, ankle fork and joint seats untouched.
   const top=upper?-.311:-.361,bottom=upper?-1.131:-1.38
   const taper=y=>T.MathUtils.clamp((y-top)/(bottom-top),0,1)
   const ratio=y=>upper?1.012-.143*taper(y):.865+.135*taper(y)
   for(const o of link.children){
    if(!o.isMesh||/steel|rubber/.test(o.material.name))continue
    const g=o.geometry,p=g.attributes.position,n=g.attributes.normal
    for(let i=0;i<p.count;i++){
     const y=p.getY(i),x=p.getX(i)
     if(!upper&&y< -1.43)continue
     const r=ratio(y),slope=(ratio(y+.01)-ratio(y-.01))/.02
     p.setX(i,x*r)
     const v=new T.Vector3().fromBufferAttribute(n,i)
     v.x/=r;v.y-=x*slope*v.x;v.normalize()
     n.setXYZ(i,v.x,v.y,v.z)
    }
    p.needsUpdate=n.needsUpdate=true
    g.computeBoundingBox();g.computeBoundingSphere()
   }
   // The central ridge narrows toward the bearing, with a recessed
   // return on the lower flank and a chamfer around the breather.
   const section=(x,y,z)=>[x*ratio(upper?top-y:bottom+y),upper?top-y:bottom+y,z]
   const length=top-bottom
   const profile=[[-.227,.016],[.227,.016],[.31,.135],[.256,length-.133],[.155,length],[0,length+.037],[-.155,length],[-.256,length-.133],[-.31,.135]]
   casting(link,black,profile,.463,.493,0,section)
   casting(link,upper?red:light,profile.map(([x,y])=>[x*.94,y*.952+.016]),.493,.563,.126,section)
   const fin=[[-.17,.12],[.17,.12],[.102,length-.21],[0,length-.101],[-.102,length-.21]]
   casting(link,upper?garnet:red,fin,.563,.583,.137,section)
   casting(link,upper?iron:garnet,[[-.112,.164],[.112,.164],[.082,.403],[-.082,.403]],.583,.587,0,section)
   for(let i=0;i<3;i++){
    const y=.183+i*.074,w=.105-.01*i
    casting(link,i===0?gold:steel,[[-w,y],[w,y],[w-.005,y+.04],[-w+.005,y+.04]],.587,.601,0,section)
   }
   if(!upper)casting(link,gold,[[-.055,.473],[.055,.473],[0,.84]],.583,.59,0,section)
   const reverse=[[-.22,.017],[.22,.017],[.272,.167],[.195,length-.05],[0,length],[-.195,length-.05],[-.272,.167]]
   casting(link,garnet,reverse,-.463,-.513,.112,section)
   casting(link,red,[[-.19,.117],[.19,.117],[.085,length-.141],[-.085,length-.141]],-.513,-.548,.135,section)
  }
  const knee=joint('knee'+suffix)
  const shield=[[-.16,.188],[.16,.188],[.3,.068],[.244,-.101],[0,-.215],[-.244,-.101],[-.3,.068]]
  casting(knee,iron,shield,.282,.399,.14)
  casting(knee,red,shield.map(([x,y])=>[x*.785,y*.795]),.399,.472,.139)
  casting(knee,black,[[-.143,.076],[.143,.076],[0,-.11]],.472,.482)
  casting(knee,gold,[[-.104,.056],[.104,.056],[0,-.076]],.482,.496)
  const axis=(y,z,x)=>[s*x,y,z]
  casting(knee,garnet,disc(0,0,.156,10),.394,.417,0,axis)
  casting(knee,brass,disc(0,0,.118,8),.417,.431,.13,axis)
  casting(knee,iron,disc(0,0,.074,6),.431,.441,0,axis)
  for(const f of both){
   const bracer=joint((f<0?'paired_':'')+'elbow'+suffix)
   const front=(x,y,z)=>[s*x,y,z*f]
   casting(bracer,garnet,disc(0,-.56,.232,10),.401,.434,0,front)
   casting(bracer,iron,disc(0,-.56,.178,8),.434,.449,.14,front)
   casting(bracer,red,disc(0,-.56,.135,8),.449,.463,.13,front)
   casting(bracer,brass,disc(0,-.56,.071,6),.463,.47,0,front)
   casting(bracer,black,[[-.219,-.796],[.219,-.796],[.158,-1.067],[-.158,-1.067]],.388,.414,0,front)
   for(let i=0;i<3;i++){
    const y=-.818-i*.077,w=.2-.018*i
    casting(bracer,i===2?brass:iron,[[-w,y],[w,y],[w-.016,y-.05],[-w+.016,y-.05]],.414,.433,0,front)
   }
  }
 }
 const helm=joint('Warrior_helm'),snout=joint('snout')
 // Give the mask a harder gaze by lifting the outer corners. The
 // brow, eye, visor recess and cheek castings all follow the same cut.
 for(const o of helm.children){
  if(!o.isMesh)continue
  const g=o.geometry,p=g.attributes.position
  for(let j=0;j<p.count;j++){
   const x=Math.abs(p.getX(j)),y=p.getY(j),z=p.getZ(j)
   const w=T.MathUtils.smoothstep(z,.29,.36)*(1-T.MathUtils.smoothstep(y,.469,.636))*T.MathUtils.smoothstep(y,.17,.285)
   p.setY(j,y+w*(T.MathUtils.clamp(x-.191,-.147,.147)*.158))
  }
  p.needsUpdate=true;g.computeBoundingBox();g.computeBoundingSphere()
 }
 const up=(x,z,y)=>[x,y,-z*.714]
 const collar=(r,b,a,c)=>casting(helm,c,disc(0,0,r,10),b,a,.08,up)
 collar(.303,-.161,-.124,iron)
 collar(.283,-.124,-.065,black)
 collar(.301,-.065,-.029,steel)
 const crown=[[0,.647],[.09,.577],[.076,.491],[0,.437],[-.076,.491],[-.09,.577]]
 casting(helm,brass,crown,.582,.623,.09)
 casting(helm,red,[[0,.62],[.061,.565],[0,.466],[-.061,.565]],.623,.639,.19)
 // Match each tooth to its own seat along the jaw's changing pitch.
 // The red liner tapers inside the two converging rows of sockets.
 const jaw=joint('lower_jaw')
 const remap=(o,change)=>{
  const g=o.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...change(p.getX(i),p.getY(i),p.getZ(i)))
  p.needsUpdate=true
  g.computeBoundingBox();g.computeBoundingSphere()
 }
 remap(jaw.children.find(o=>o.material.name.startsWith('wine')),(x,y,z)=>[x*(.586+.31*(y+.91)),y,z+.004])
 remap(jaw.children.find(o=>o.material.name==='ivory'),(x,y,z)=>[x,y,z+.036-.124*(y+.95)])
 for(const s of both){
  const lower=(x,y,z)=>[s*x,y,z-.124*(y+.95)]
  const upper=(x,y,z)=>[s*x,y,z-.052*(y+1.52)]
  casting(jaw,red,[[.103,-.98],[.187,-.98],[.276,-.389],[.173,-.389]],.112,.182,.022,lower)
  casting(snout,garnet,[[.125,-1.565],[.224,-1.565],[.289,-.996],[.189,-.996]],-.083,-.124,.026,upper)
 }
 // Armored double intake, angled up to catch the grille in Warrior
 // mode. The nose, clear of the lower jaw, is the folded breast plate.
 const tip=(x,z,y)=>[x,y,z]
 const facemask=[[-.182,-.129],[.182,-.129],[.252,-.058],[.231,.053],[.088,.112],[-.088,.112],[-.231,.053],[-.252,-.058]]
 casting(snout,garnet,facemask,-1.529,-1.67,.084,tip)
 casting(snout,red,facemask.map(([x,z])=>[x*.952,z*.914]),-1.67,-1.725,.15,tip)
 for(const s of both){
  const mirror=poly=>poly.map(([x,y])=>[s*x,y])
  const intake=mirror([[.032,-.018],[.078,.035],[.166,.028],[.136,-.048],[.04,-.053]])
  casting(snout,iron,intake,-1.725,-1.736,0,tip)
  casting(snout,vent,intake.map(([x,y])=>[x*.775+s*.022,y*.72-.003]),-1.736,-1.743,0,tip)
  const side=(y,z,x)=>[s*x,y,z]
  // Ride the existing triangular recess below each brow.
  casting(snout,brass,[[-.923,-.145],[-.666,-.062],[-.719,-.377]],.538,.552,.1,side)
  casting(snout,black,[[-.878,-.148],[-.697,-.107],[-.724,-.316]],.552,.559,0,side)
  casting(snout,gold,[[-.838,-.161],[-.722,-.137],[-.738,-.26]],.559,.566,.15,side)
  casting(snout,garnet,[[-.914,.056],[-.775,.169],[-.354,.226],[-.464,.129],[-.798,.042]],.537,.561,.085,side)
  casting(snout,light,[[-.837,.073],[-.767,.152],[-.414,.203],[-.528,.147]],.561,.583,.143,side)

  // Both cheek bars follow the rise of the jaw casting. Inner steel
  // sits below the opening teeth and ends before the chin tapers.
  const mandible=(y,z,x)=>[s*(x+.143*(y+.2)),y,z-.312*(y+.2)]
  casting(jaw,garnet,[[-.161,-.073],[-.221,.004],[-.545,.014],[-.596,-.024],[-.504,-.079],[-.239,-.082]],.229,.269,.102,mandible)
  casting(jaw,steel,[[-.206,-.054],[-.264,-.021],[-.515,-.016],[-.489,-.054]],.269,.277,0,mandible)
  const sweep=(x,y,z)=>[s*x,y,z+.087*(y+.4)]
  casting(snout,garnet,[[.051,-.226],[.296,-.214],[.175,-.364],[.127,-.433]],.238,.26,.061,sweep)
  casting(snout,light,[[.083,-.244],[.262,-.236],[.136,-.379]],.26,.273,.106,sweep)
  // Upper pectoral service vents follow the bank angle of the black
  // casting. Keep the inner edge outside the folded horn guides.
  const mantle=(x,y,z)=>[s*x,y,z-.26*(x-.8)+.84*(1.04-y)]
  const frame=[[.771,1.09],[1.101,1.09],[1.151,1.023],[1.072,.962],[.764,.962]]
  casting(dragon,iron,frame,.858,.887,.076,mantle)
  for(let i=0;i<4;i++){
   const x=.8+i*.072
   casting(dragon,vent,[[x,1.068],[x+.054,1.068],[x+.074,.981],[x+.02,.981]],.887,.892,0,mantle)
  }
  const tongue=joint('platform_tongue')
  casting(tongue,garnet,mirror([[.023,.245],[.146,.193],[.143,1.067],[.023,1.203]]),-.06,-.073,.072)
  casting(tongue,red,mirror([[.031,.363],[.124,.304],[.12,1.044],[.031,1.158]]),-.073,-.086,.109)
  const suffix=s>0?'001':''
  const out=(y,z,x)=>[s*x,y,z]
  // Open inside corners preserve full travel of the circular axle and
  // leave the heel latch visible from the side of the Dragon.
  const stem=joint('shin'+suffix),ankle=joint('ankle'+suffix)
  const flank=[[-1.511,-.288],[-1.518,.297],[-1.651,.341],[-1.872,.193],[-1.814,-.153]]
  casting(stem,garnet,flank,.435,.46,.104,out)
  casting(stem,red,flank.map(([y,z])=>[.833*y-.276,.838*z]),.46,.477,.109,out)
  for(let i=0;i<3;i++){
   const z=-.18+i*.133
   casting(stem,i===2?brass:black,[[-1.579,z],[-1.579,z+.071],[-1.715,z+.125],[-1.715,z+.069]],.477,.484,0,out)
  }
  casting(ankle,brass,disc(0,0,.053,6),.455,.466,0,out)
  const arm=joint('elbow'+suffix)
  const boss=disc(-.034,.189,.114,8)
  for(const f of both){
   const bearing=f<0?joint('paired_elbow'+suffix):arm
   const seat=(y,z,x)=>[s*x,y,f*z]
   casting(bearing,iron,boss,.339,.366,.12,seat)
   casting(bearing,brass,disc(-.034,.189,.071,6),.366,.376,0,seat)
  }
  // Sliding toe pads run between the heel rails. The lip is broader
  // only ahead of z=.688, where it clears the channel at full stow.
  const toe=joint('toe_carriage'+suffix)
  const bumper=[[-.356,-.09],[.356,-.09],[.4,-.04],[.4,.045],[.31,.106],[-.31,.106],[-.4,.045],[-.4,-.04]]
  casting(toe,iron,bumper,.696,.747,.079)
  for(const k of both){
   casting(toe,red,[[.011,-.038],[.296,-.038],[.35,.016],[.295,.067],[.011,.067]].map(([x,y])=>[x*k,y]),.747,.768,.15)
   const tread=(x,z,y)=>[k*x,y,z]
   casting(toe,iron,[[.091,.047],[.251,.047],[.278,.538],[.235,.654],[.087,.654]],.087,.099,.065,tread)
   casting(toe,steel,[[.112,.102],[.186,.102],[.205,.593],[.111,.593]],.099,.107,0,tread)
  }
  const guard=(x,z,y)=>[x,y-.526*(z-.29),z]
  casting(ankle,iron,[[-.219,.288],[.219,.288],[.286,.412],[.286,.557],[.224,.599],[-.224,.599],[-.286,.557],[-.286,.412]],-.124,-.059,.076,guard)
  casting(ankle,garnet,[[-.18,.32],[.18,.32],[.243,.535],[.18,.572],[-.18,.572],[-.243,.535]],-.059,-.047,0,guard)
  for(let i=0;i<3;i++){
   const z=.335+i*.076,w=.165+.014*i
   casting(ankle,i?red:brass,[[-w,z],[w,z],[w+.009,z+.062],[-w-.009,z+.062]],-.047,-.031,.1,guard)
  }
 }
 const tail=joint('tail_point')
 const jewel=[[0,-.178],[.126,-.301],[0,-.576],[-.126,-.301]]
 casting(tail,brass,jewel,.201,.289,.24)
 casting(tail,garnet,[[0,-.245],[.075,-.318],[0,-.457],[-.075,-.318]],.289,.296,.102)
 build()
}

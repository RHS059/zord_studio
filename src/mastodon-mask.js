import * as T from 'three'
import {H,group,ease,mix,panel,scalePath} from './mastodon-tools.js'

// Swept, tapering octagonal sections. Frames follow the bend so the
// polished flats continue into the upturned tip on both sides.
function tuskGeometry(s){
 const spine=[
  [0,0,0,.309],[.019,-.154,.185,.293],[.058,-.288,.424,.261],
  [.105,-.337,.636,.232],[.14,-.285,.814,.202],
  [.174,-.143,1.011,.162],[.197,.049,1.206,.129],
  [.205,.264,1.355,.095],[.173,.507,1.305,.053],[.146,.613,1.256,.014]
 ]
 const vertices=[],uv=[],idx=[]
 for(let i=0;i<spine.length;i++){
  const [x,y,z,d]=spine[i],a=spine[Math.max(0,i-1)],b=spine[Math.min(i+1,spine.length-1)]
  const angle=Math.atan2(b[1]-a[1],b[2]-a[2])
  const ring=panel(d,d*1.12,d*.228)
  for(let j=0;j<8;j++){
   const [r,h]=ring[j]
   vertices.push(s*x+r,y+h*Math.cos(angle),z-h*Math.sin(angle))
   uv.push(j/8,i/9)
   if(i>0){
    const k=i*8+j,m=i*8+(j+1)%8
    idx.push(k-8,k,m,m,m-8,k-8)
   }
  }
 }
 for(let i=1;i<=6;i++)idx.push(0,i,i+1,72,72+i+1,72+i)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx)
 const g=geo.toNonIndexed()
 g.computeVertexNormals()
 return g
}
export function buildMask(body,tools){
 const {box,drum,shell,face,pin,mesh}=tools
 const head=group(body,'shield clevis')
 const mask=group(head,'mask')
 const base=group(head,'linkage')
 const ears=[],tusks=[],links=[]
 // Transverse bearing on the reverse supports either shield position.
 drum(base,'iron',0,-.014,.002,.515,.183,'z',24)
 drum(base,'inset',0,-.014,-.097,.458,.094,'z',24)
 // The narrow end of this same steel stud seats on the exposed toe
 // pad when the rear leg rolls through the striped cuff.
 const stud=group(base,'guard pivot',0,-.014,-.117)
 const post=.488
 drum(stud,'steel',0,0,-post*.5,.069,post,'z',16,.107)
 shell(mask,'inset',0,0,.405,[[-.694,.312],[-.537,.611],[-.413,.67],[.413,.67],[.537,.611],[.694,.312],[.633,-.387],[.402,-.669],[-.402,-.669],[-.633,-.387]],.701,.049)
 box(mask,'lacquer',0,.211,.476,1.319,.719,.828,.059,.205)
 box(mask,'socket',0,-.121,.79,1.222,.431,.243,.035,.089)
 const contour=[[0,.551],[.358,.58],[.595,.388],[.643,.129],[.562,.093],[.151,.019],[0,.028]]
 const cheek=[[.146,-.114],[.532,-.046],[.603,.028],[.618,-.222],[.509,-.375],[.49,-.489],[.241,-.493],[.155,-.248]]
 const wings=[[.006,.31],[.195,.379],[.345,.627],[.786,.75],[.906,.332],[.919,-.09],[.812,-.48],[.572,-.779],[.311,-.6],[.181,-.355],[.008,-.211]]
 for(const s of [-1,1]){
  const mirror=path=>path.map(([x,y])=>[x*s,y])
  // Angled facets and recessed lenses contain the jade slit completely
  // behind both brow and cheek. Side facets carry the eye to profile.
  const side=group(mask,s>0?'left visor':'right visor',0,0,1.001)
  side.rotation.y=s*.249
  shell(side,'lacquer',0,0,-.058,mirror(contour),.239,.025)
  shell(side,'crown',0,0,-.054,mirror(cheek),.218,.018)
  shell(side,'abyss',0,0,-.04,mirror([[.157,-.082],[.134,.052],[.557,.147],[.532,-.04]]),.12,.012)
  shell(side,'jade',0,0,.017,mirror([[.222,-.049],[.209,.005],[.49,.067],[.51,.025],[.435,-.028]]),.034,.006)
  shell(side,'eye',0,0,.034,mirror([[.243,-.028],[.232,.001],[.479,.05],[.433,.003]]),.009,.002)
  box(side,'inset',s*.398,-.207,-.005,.242,.051,.127,.005,.007).rotation.z=s*.278
  drum(mask,'socket',s*.665,.08,.448,.334,.176,'x',16)
  drum(mask,'nickel',s*.729,.08,.448,.237,.2,'x',16)
  const ear=group(head,s>0?'left ear':'right ear',s*.591,.024,.644)
  ears.push({ear,s})
  const inset=(k)=>mirror(scalePath(wings,k,.445*(1-k),0))
  shell(ear,'inset',0,0,0,mirror(wings),.164,.029)
  shell(ear,'gold',0,0,.094,inset(.969),.044,.008)
  shell(ear,'red',0,0,.121,inset(.885),.023,.005)
  shell(ear,'lacquer',0,0,.14,mirror([[.047,.254],[.229,.344],[.374,.56],[.65,.626],[.766,.312],[.789,-.061],[.699,-.421],[.543,-.682],[.355,-.539],[.246,-.31],[.054,-.187]]),.026,.008)
  for(const stripe of [
   [[.026,.175],[.213,.207],[.373,.347],[.811,.454],[.824,.411],[.394,.309],[.237,.165],[.022,.129]],
   [[.042,-.118],[.228,-.134],[.365,-.216],[.825,-.244],[.81,-.286],[.351,-.259],[.216,-.173],[.046,-.162]]
  ])shell(ear,'gold',0,0,.156,mirror(stripe),.018,.003)
  const collar=group(mask,'cheek guard',s*.483,-.355,.779)
  collar.rotation.x=.579
  drum(collar,'inset',0,0,.085,.252,.349,'z',12)
  drum(collar,'lacquer',0,0,.265,.233,.162,'z',12,.208)
  drum(collar,'iron',0,0,.346,.198,.037,'z',12)
  const tooth=group(collar,'tusk',0,0,.342)
  tusks.push({tooth,s})
  mesh(tooth,'silver',tuskGeometry(s),0,0,0)
  for(let i=0;i<3;i++)box(mask,'iron',s*.304,-.472-i*.047,.952,.145,.018,.032,.002)
 }
 // The central silver window curves from the crown over the nose.
 const crest=group(mask,'forehead crest',0,.089,1.061)
 crest.rotation.x=-.066
 shell(crest,'silver',0,.013,0,[[-.183,.509],[.183,.509],[.18,-.41],[.119,-.52],[-.119,-.52],[-.18,-.41]],.15,.019)
 box(crest,'inset',0,.033,.082,.299,.873,.067,.014)
 box(crest,'jade',0,.157,.13,.256,.246,.028,.006,.006)
 for(const x of [-.078,.026,.08])box(crest,'socket',x,.172,.153,.026,.164,.031,.004,.004)
 box(crest,'brass',0,-.207,.139,.269,.364,.047,.008,.027)
 box(crest,'red',0,-.205,.169,.179,.306,.025,.004)
 box(crest,'inset',0,-.207,.187,.128,.266,.021,.003)
 for(let i=-2;i<=2;i++)box(crest,'crown',0,-.207+i*.041,.201,.114,.014,.012,.001)
 box(mask,'silver',0,.648,.78,.382,.066,.612,.011).rotation.x=.088
 box(mask,'inset',0,.683,.76,.276,.023,.422,.006)
 const top=group(mask,'trunk flange',0,-.599,.671)
 box(top,'socket',0,.038,.04,.631,.282,.472,.038,.062)
 let pivot=top
 for(let i=0;i<5;i++){
  const len=[.357,.397,.447,.391,.456][i]
  const w=[.483,.424,.426,.452,.531][i]
  const link=group(pivot,'trunk '+(i+1),0,i===0?0:-links[i-1].len,0)
  links.push({link,len})
  drum(link,'socket',0,0,0,.149,w+.005,'x',14)
  drum(link,'steel',0,0,0,.113,w+.038,'x',12)
  drum(link,'iron',0,0,0,.061,w+.055,'x',8)
  box(link,'nickel',0,-len*.5,0,w*.87,len+.025,.315,.021,.044)
  box(link,'steel',0,-len*.507,0,w,len*.834,.374,.022,.048)
  for(const a of [-1,1])box(link,'silver',a*w*.239,-len*.5,.171,w*.428,len*.721,.081,.014,.023)
  if(i===4){
   const end=group(link,'trunk tip',0,-len,0)
   end.rotation.x=H
   box(end,'silver',0,0,0,.537,.363,.102,.02,.042)
   box(end,'inset',0,0,.055,.451,.276,.042,.009)
   for(const s of [-1,1]){
    drum(end,'silver',s*.109,0,.101,.086,.063)
    drum(end,'socket',s*.109,0,.122,.054,.048)
   }
  }
  pivot=link
 }
 const v=new T.Vector3(),normal=new T.Vector3(),back=new T.Vector3()
 const turn=new T.Quaternion(),inverse=new T.Quaternion()
 // A small tolerance resolves float32 face contact at either end.
 const faceSeat=2.0425001,backPlate=1.7620001
 function set(t,tank,opts,left,gait,stride){
  const release=ease(t,0,.16)
  const pack=ease(t,.507,.617),swingOut=ease(t,.804,.889)
  const display=!tank&&opts.displayShield
  const q=display?ease(t,.882,.998):ease(t,.925,1)
  const angle=display?-.103:H-(opts.shield??.52)*.707
  const yaw=Math.PI*ease(t,.18,.605)
  head.rotation.y=tank?yaw:mix(yaw,angle,ease(t,.831,.969))
  stud.quaternion.identity()
  // Both modes reach the very same forward stance before the Bear
  // lifts the assembly. Seat the broad disc on the actual rear treads.
  const cradle=left.wing.parent
  const free=mix(faceSeat,2.893,release)
  const arc=ease(t,.111,.531)
  // Latch before the cradle has finished pitching. From this point
  // the shield acts as a skid, so it must turn with the feet.
  const land=ease(t,.618,.712)
  head.rotation.x=(cradle.rotation.x-H)*ease(t,.636,.702)
  head.rotation.z=Math.PI*(ease(t,.388,.572)-ease(t,.711,.78))
  back.set(0,-backPlate,.288).applyQuaternion(cradle.quaternion).add(cradle.position)
  head.position.set(5.22*arc*(1-pack),
   mix(-.011+1.696*arc,back.y,land),
   mix(mix(free,-4.817,ease(t,.321,.564)),back.z,ease(t,.643,.712)))
  if(!tank&&t>.78){
   // Withdraw straight out, clear both shoulders, then bring the
   // guard around to the exposed toe on the turning forearm.
   head.position.x+=5.34*swingOut
   head.position.z-=.739*ease(t,.78,.804)
   head.position.z+=4.87*ease(t,.866,.944)
   if(display)v.set(5.812,-1.703,-.186)
   else{
    // Follow the actual rear foot through the punch. The shield
    // swivels about the stud. Its tip stays fixed against the pad.
    v.set(.288,-.199,.6325+post)
    turn.identity()
    for(let p=left.sole;p!==body;p=p.parent){
     v.applyQuaternion(p.quaternion).add(p.position)
     turn.premultiply(p.quaternion)
    }
    normal.set(0,.014,.117).applyQuaternion(head.quaternion)
    v.add(normal)
    turn.premultiply(inverse.copy(head.quaternion).invert())
    stud.quaternion.slerp(turn,ease(t,.961,1))
   }
   head.position.lerp(v,q)
  }
  const swing=Math.sin(2*Math.PI*stride)
  mask.rotation.x=.049*gait*swing
  for(const {ear,s}of ears)ear.rotation.y=s*(.38-.282*pack+.042*swing*gait)
  for(const {tooth,s}of tusks){
   tooth.rotation.x=-.613-.208*(opts.trunk||0)+.229*pack
   tooth.rotation.y=s*(.031+.13*pack)
  }
  const lift=(opts.trunk||0)*(1-pack)
  const rest=[-.291,-.421,-.329,-.475,-.12]
  const fold=[-.18,-.221,-.158,-.294,-.198]
  links.forEach(({link},i)=>{
   link.rotation.x=mix(rest[i],fold[i],pack)-[.699,.37,.17,.061,.196][i]*lift
   link.rotation.z=.058*gait*Math.sin(2*Math.PI*stride-.401*i)
  })
 }
 return {head,set}
}

import * as T from 'three'
import {toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js'
import {H,group,ease,mix} from './mastodon-tools.js'

// Join clockwise cross-sections along a rigid casting. Keeping one
// normal per facet gives the milled edges a crisp highlight at the bend.
function castingGeometry(sections){
 const w=sections[0].length,tip=(sections.length-1)*w
 const pos=[],uv=[],idx=[]
 sections.forEach((ring,i)=>ring.forEach((p,j)=>{
  pos.push(...p)
  uv.push(j/w,i/(sections.length-1))
  if(i){
   const k=i*w+j,m=i*w+(j+1)%w
   idx.push(k-w,k,m-w,m-w,k,m)
  }
 }))
 for(let i=1;i<w-1;i++)idx.push(0,i,i+1,tip,tip+i+1,tip+i)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 geo.setIndex(idx)
 const g=geo.toNonIndexed()
 g.computeVertexNormals()
 return g
}

// Each station records both edges of the hook (height, reach), then
// lateral offset and half width. The inside corner at the point is
// deliberately much sharper than the long outside cutting plane.
function tuskGeometry(s,half){
 const profile=[
  [.127,.145,-.076,-.194,-.003,.185],
  [-.062,.294,-.294,-.031,.043,.188],
  [-.231,.448,-.488,.177,.087,.184],
  [-.35,.593,-.64,.432,.137,.178],
  [-.379,.727,-.677,.681,.205,.165],
  [-.337,.861,-.632,.912,.263,.149],
  [-.247,1.007,-.451,1.126,.302,.133],
  [-.107,1.147,-.214,1.288,.324,.114],
  [.049,1.234,.056,1.413,.33,.089],
  [.242,1.168,.26,1.309,.326,.059],
  [.423,1.066,.437,1.119,.303,.025],
  [.453,1.059,.456,1.082,.298,.009]
 ]
 const swept=castingGeometry(profile.map(([iy,iz,oy,oz,x,w])=>{
  // A recessed key between the two silver cheeks follows the full arc.
  const path=half?[[.043,0],[.64,0],[1,.153],[1,.803],[.533,1],[.043,1]]:
   [[-.043,.042],[.043,.042],[.043,.958],[-.043,.958]]
  if(half<0)path.reverse()
  return path.map(([u,v])=>[s*x+(half||1)*u*w,mix(iy,oy,v),mix(iz,oz,v)])
 }))
 return toCreasedNormals(swept,.51)
}

// Fold the outer faces of each half around the side of the joint.
// The width of the central slot stays constant as the trunk tapers.
function trunkShell(s,w,len,depth,index){
 const h=depth*.5,b=w*.5
 const start=index===0?.021:.064,end=index===4?len:len-.064
 return castingGeometry([
  [start,h-.039,b-.014],[start+.039,h,b],[end-.035,h,b],[end,h-(index===4?.009:.031),b-.007]
 ].map(([y,z,x])=>{
  const outline=[[.008,z],[x-.059,z],[x,z-.061],[x,-z+.063],[x-.062,-z],[.008,-z]]
  if(s<0)outline.reverse()
  return outline.map(([a,c])=>[s*a,-y,c])
 }))
}
export function buildMask(body,tools){
 const {box,drum,shell,face,mesh}=tools
 const head=group(body,'shield clevis')
 const mask=group(head,'mask')
 const base=group(head,'linkage')
 const ears=[],tusks=[],links=[]
 // The two D-shaped seats leave a channel down the centre of the
 // rear plate. The silver arm and handle nest in this channel while
 // the head is latched to the animal or the forward cannon assembly.
 function pad(side,r){
  const limit=Math.acos(.106/r)
  return Array.from({length:25},(_,i)=>{
   const a=(i/12-1)*limit
   return [side*r*Math.cos(a),r*Math.sin(a)]
  })
 }
 const axleY=.652,axleZ=-.056,arm=.228,rise=1.018,reach=.792
 const covers=[]
 for(const s of [-1,1]){
  shell(base,'iron',0,-.014,.002,pad(s,.515),.183,.004)
  shell(base,'inset',0,-.014,-.097,pad(s,.458),.094,.001)
  box(base,'socket',s*.118,.565,.003,.057,.295,.184,.011,.02)
  drum(base,'iron',s*.113,axleY,axleZ,.065,.049,'x',16)
  // The paired doors make a continuous contact face through the
  // half-turn on the treads, then swing clear of the handle.
  const leaf=group(base,'bearing cover',s*.106,-.014,-.144)
  covers.push({leaf,s})
  shell(leaf,'socket',0,0,.0035,[
   [0,.444],[-s*.053,.454],[-s*.106,.458],
   [-s*.106,-.458],[-s*.053,-.454],[0,-.444]
  ],.007,0)
  drum(base,'socket',s*.106,-.014,-.14,.004,.86,'y',10)
 }
 drum(base,'nickel',0,axleY,axleZ,.032,.251,'x',16)
 const lever=group(base,'handle hinge',0,axleY,axleZ)
 drum(lever,'silver',0,0,0,.074,.15,'x',24)
 box(lever,'steel',0,0,-arm/2,.116,.116,arm,.012,.013)
 drum(lever,'nickel',0,0,-arm,.069,.154,'x',24)
 for(const s of [-1,1])drum(lever,'iron',s*.079,0,-arm,.031,.012,'x',10)
 const knuckle=group(lever,'handle knuckle',0,0,-arm)
 const handle=group(knuckle,'shield handle',0,0,-reach)
 // The uninterrupted centre of the bar seats against the two palm
 // plates. Short grooves at the ends leave the grip diameter unchanged.
 const radius=.0765
 drum(handle,'silver',0,0,.0495,radius,.90675,'z',48)
 for(const [start,end,key] of [
  [-.47025,-.447,'silver'],[-.447,-.4275,'iron'],[-.4275,-.403875,'steel'],
  [.502875,.54,'steel'],[.54,.583,'iron'],[.583,.633,'silver'],
  [.633,.676,'iron'],[.676,reach,'silver']
 ])drum(handle,key,0,0,(start+end)/2,key==='iron'?.072:radius,end-start,'z',48)
 // Horizontal sections of the helmet, from the crown to the jaw.
 // The change in depth on either side of the eye forms a recessed orbit.
 function ring(y,w,nose,temple,rake=0){
  const flank=[
   [.165,y,nose], [mix(.165,w,.39),y+.39*rake,mix(nose,temple,.286)],
   [mix(.165,w,.74),y+.74*rake,mix(nose,temple,.585)],
   [mix(.165,w,.91),y+.91*rake,mix(nose,temple,.786)],
   [w,y+rake,temple], [w*.996,y+rake*.61,mix(temple,.16,.5)],
   [w*.938,y+rake*.33,.162], [w*.78,y,.057]
  ]
  return [...flank,...flank.map(([x,y,z])=>[-x,y,z]).reverse()]
 }
 // Use the tangents of the horizontal and vertical sections for the
 // enamel normals. The diagonal of a triangulated patch should never
 // cause a highlight on the crown. Break at the brow and cheek bevels.
 function casting(key,rows,creases=[]){
  const g=castingGeometry(rows),normals=g.getAttribute('normal')
  const points=rows.map(row=>row.map(p=>new T.Vector3(...p)))
  const n=rows[0].length
  let start=0,index=0
  for(const stop of [...creases,rows.length-1]){
   const strip=[]
   for(let i=start;i<=stop;i++){
    const row=points[i]
    strip[i]=row.map((_,j)=>{
     const across=row[(j+1)%n].clone().sub(row[(j+n-1)%n])
     const down=points[Math.min(stop,i+1)][j].clone().sub(points[Math.max(start,i-1)][j])
     return down.cross(across).normalize()
    })
   }
   for(let i=start;i<stop;i++){
    const a=strip[i],b=strip[i+1]
    for(let j=0;j<n;j++){
     const k=(j+1)%n
     for(const v of [a[j],b[j],a[k],a[k],b[j],b[k]])normals.setXYZ(index++,v.x,v.y,v.z)
    }
   }
   start=stop
  }
  mesh(mask,key,g,0,0,0)
 }
 casting('lacquer',[
  ring(.76,.321,.833,.613),
  ring(.702,.482,.891,.634,-.004),
  ring(.651,.541,.919,.652,-.006),
  ring(.478,.659,1.021,.711,-.006),
  ring(.446,.678,1.046,.729),
  ring(.416,.682,1.057,.733),
  ring(.125,.679,1.086,.739,.088),
  ring(.105,.671,1.077,.727,.088),
  ring(.075,.614,1.014,.683,.075)
 ],[4,6])
 casting('inset',[
  ring(.189,.564,.961,.66),
  ring(.107,.617,1.003,.687,.054),
  ring(-.199,.604,1.007,.692,.121),
  ring(-.312,.533,.954,.631)
 ])
 casting('lacquer',[
  ring(-.185,.608,1.017,.687,.213),
  ring(-.217,.658,1.068,.717,.201),
  ring(-.246,.662,1.069,.725,.195),
  ring(-.393,.606,1.08,.706,.106),
  ring(-.507,.546,1.066,.698,.05),
  ring(-.756,.38,1.071,.709),
  ring(-.825,.318,1.042,.665),
  ring(-.861,.271,.981,.639)
 ],[1,2,4])
 // The die-cut gold rim keeps the same width along the arc, corners
 // and shallow notch at the top. The red enamel follows just the bow.
 const arc=[]
 for(let i=0;i<=14;i++){
  const t=i/14
  arc.push([.727+.097*t+.537*t*(1-t),.805-1.374*t])
 }
 const wings=[[.002,.367],[.171,.406],[.254,.66],...arc,[.514,-1.042],[.062,-.813],[.005,-.401]]
 function offset(path,d){
  const normal=(a,b)=>new T.Vector2(b[1]-a[1],a[0]-b[0]).normalize()
  return path.map(([x,y],i)=>{
   const u=normal(path.at(i-1),path[i]),v=normal(path[i],path[(i+1)%path.length])
   const k=d/(1+u.dot(v))
   return [x+k*(u.x+v.x),y+k*(u.y+v.y)]
  })
 }
 const bow=offset(wings,.043).slice(3,4+arc.length)
 const stripeInside=offset(wings,.107).slice(3,4+arc.length)
 // Keep the diagonal ends of the red stripe flush with the rim.
 stripeInside[0]=[bow[0][0]-.066,bow[0][1]-.02]
 stripeInside[stripeInside.length-1]=[bow.at(-1)[0]-.068,bow.at(-1)[1]+.034]
 const stripeBow=[...bow,...stripeInside.reverse()]
 for(const s of [-1,1]){
  const mirror=path=>path.map(([x,y])=>[x*s,y])
  // A slanted eye seat wraps the lens onto the temple, keeping the jade
  // sliver visible below the brow even at a three-quarter side view.
  const side=group(mask,s>0?'left visor':'right visor',s*.151,0,1.042)
  side.rotation.y=s*.531
  shell(side,'abyss',0,0,-.062,mirror([[.003,.035],[.483,.144],[.508,.115],[.453,-.018],[.052,-.168],[.006,-.14]]),.139,.009)
  shell(side,'socket',0,0,.008,mirror([[.068,-.014],[.449,.099],[.456,.069],[.396,.002],[.094,-.077]]),.023,.006)
  shell(side,'jade',0,0,.021,mirror([[.087,-.037],[.153,-.012],[.421,.067],[.391,.032],[.347,.013],[.135,-.05]]),.013,.003)
  shell(side,'eye',0,0,.028,mirror([[.112,-.036],[.16,-.017],[.403,.056],[.348,.024],[.151,-.039]]),.006,.001)
  drum(mask,'socket',s*.649,.018,.421,.217,.168,'x',18)
  drum(mask,'iron',s*.708,.018,.408,.179,.151,'x',18)
  const ear=group(head,s>0?'left ear':'right ear',s*.688,0,.673)
  ears.push({ear,s})
  shell(ear,'inset',0,0,-.028,mirror(wings),.117,.016)
  shell(ear,'gold',0,0,.037,mirror(wings),.038,.007)
  shell(ear,'socket',0,0,.052,mirror(offset(wings,.039)),.021,.004)
  shell(ear,'lacquer',0,0,.062,mirror(offset(wings,.053)),.014,.003)
  shell(ear,'red',0,0,.071,mirror(stripeBow),.012,.003)
  for(const stripe of [
   [[.019,.034],[.351,.155],[.411,.257],[.817,.404],[.83,.362],[.445,.221],[.385,.117],[.023,-.011]],
   [[.029,-.183],[.393,-.294],[.446,-.406],[.806,-.526],[.786,-.567],[.413,-.443],[.359,-.331],[.032,-.228]]
  ]){
   // Paired ribs and a fine dark line follow the dogleg together.
   shell(ear,'abyss',0,0,.073,mirror(offset(stripe,-.018)),.02,.004)
   shell(ear,'gold',0,0,.086,mirror(offset(stripe,-.011)),.021,.005)
   shell(ear,'inset',0,0,.097,mirror(offset(stripe,.016)),.006,.001)
  }
  // The cheek narrows into a tapered fairing and a fluted retaining
  // band. The band tilts with the root of the hook in the bearing.
  const collar=group(mask,'cheek guard',s*.587,-.974,1.079)
  collar.rotation.x=1.02
  const fairing=[[.009,-.777],[.081,-.707],[.175,-.49],[.228,-.271],[.236,-.175],[.219,-.149]]
  mesh(collar,'lacquer',new T.LatheGeometry(fairing.map(p=>new T.Vector2(...p)),24),0,0,0).rotation.x=H+.078
  drum(collar,'inset',0,0,-.179,.237,.077,'z',24,.246)
  const tooth=group(collar,'tusk')
  tusks.push({tooth,s})
  drum(tooth,'abyss',0,0,-.088,.239,.176,'z',20,.218)
  drum(tooth,'socket',0,0,-.088,.24,.116,'z',20)
  for(let k=0;k<16;k++){
   const a=k*Math.PI/8
   box(tooth,'lacquer',.24*Math.cos(a),.24*Math.sin(a),-.089,.026,.069,.109,.004,.005).rotation.z=a
  }
  drum(tooth,'inset',0,0,-.017,.246,.034,'z',20,.218)
  for(const half of [-1,0,1])mesh(tooth,half?'silver':'socket',tuskGeometry(s,half),0,0,0).rotation.x=-1.02
 }
 // A pair of continuous chrome rails run up the muzzle and bend onto
 // the roof. Their side profiles also form the walls of the two wells.
 const crest=group(mask,'forehead crest')
 const bridge=face(crest,1,'nasal bridge')
 const profile=[
  [-.083,.734],[-.133,.779],[-.846,.779],[-.906,.755],[-1.098,.461],
  [-1.127,.388],[-1.153,.062],[-1.138,-.465],[-1.107,-.552],[-1.061,-.594],
  [-.855,-.577],[-.794,.162],[-.083,.426]
 ]
 shell(bridge,'inset',0,0,0,profile,.443,.013)
 shell(bridge,'lacquer',0,0,0,[
  [-.106,.808],[-.831,.808],[-.896,.753],[-1.113,.429],[-1.109,.397],
  [-.906,.566],[-.098,.644]
 ],.419,.008)
 const rail=[
  [-.8,.773],[-.86,.79],[-.916,.77],[-1.119,.467],[-1.154,.388],
  [-1.185,.06],[-1.175,-.454],[-1.145,-.54],[-1.112,-.57],[-1.052,-.565],
  [-1.094,-.38],[-1.114,.041],[-1.081,.375],[-.857,.7],[-.793,.716]
 ]
 for(const s of [-1,1])shell(bridge,'silver',0,0,s*.189,rail,.061,.008)
 box(crest,'silver',0,.767,.909,.408,.079,.079,.011,.009).rotation.x=.627
 box(crest,'silver',0,-.026,1.16,.398,.054,.054,.009,.008)
 box(crest,'silver',0,-.549,1.112,.398,.058,.082,.011,.025).rotation.x=-.333
 const badge=group(crest,'green tablet',0,.196,1.154)
 badge.rotation.x=-.084
 box(badge,'abyss',0,0,-.018,.308,.402,.044,.009,.006)
 shell(badge,'jade',0,0,.009,[
  [-.134,.166],[-.02,.166],[-.02,-.079],[.019,-.079],[.019,.166],
  [.132,.166],[.132,-.16],[.087,-.16],[.087,.105],[.061,.105],
  [.061,-.16],[-.061,-.16],[-.061,.105],[-.087,.105],[-.087,-.16],
  [-.134,-.16]
 ],.032,.005)
 const grille=group(crest,'nose grille',0,-.294,1.152)
 grille.rotation.x=.042
 // The gold bezel widens towards the rounded lower chrome sill.
 shell(grille,'brass',0,0,0,[
  [-.122,.218],[.122,.218],[.132,.207],[.151,-.17],[.146,-.196],
  [.129,-.214],[.112,-.218],[-.112,-.218],[-.129,-.214],
  [-.146,-.196],[-.151,-.17],[-.132,.207]
 ],.062,.01)
 box(grille,'abyss',0,0,.032,.225,.389,.034,.008,.015)
 box(grille,'red',0,0,.048,.198,.367,.023,.005,.01)
 box(grille,'inset',0,0,.057,.147,.321,.019,.004,.008)
 for(let i=-2;i<=2;i++)box(grille,'socket',0,i*.059,.068,.123,.049,.017,.003,.005)
 const top=group(mask,'trunk flange',0,-.9,.924)
 box(top,'inset',0,.132,-.094,.526,.167,.28,.022,.045)
 const widths=[.546,.486,.46,.47,.528]
 let pivot=top
 for(let i=0;i<5;i++){
  const len=[.399,.476,.446,.41,.589][i]
  const w=widths[i]
  const d=[.454,.405,.377,.359,.424][i]
  const link=group(pivot,'trunk '+(i+1),0,i===0?0:-links[i-1].len,0)
  links.push({link,len})
  // Horizontal knuckles are inset into the link, with a recessed axle
  // and a raised cap visible on each side of the bend.
  const r=[.135,.148,.134,.124,.121][i]
  const span=i===0?.477:Math.max(w,widths[i-1])
  drum(link,'socket',0,0,0,r,span+.005,'x',20)
  box(link,'socket',0,-len*.5,0,w*.72,len-.147,d-.038,.012,.033)
  for(const s of [-1,1])mesh(link,'silver',trunkShell(s,w,len,d,i),0,0,0)
  // The first axle seats inside the jaw. The other four carry recessed
  // fasteners framed by a chamfered steel lip.
  if(i>0){
   drum(link,'iron',0,0,0,r*.9,span+.023,'x',20)
   drum(link,'silver',0,0,0,r*.398,span+.048,'x',16)
   const bevel=[[.934,.003],[.934,.018],[.814,.034],[.61,.034],[.522,.021],[.522,.008]]
   const section=bevel.map(([radius,z])=>new T.Vector2(radius*r,z))
   for(const s of [-1,1]){
    const ring=new T.LatheGeometry(section,20)
    mesh(link,'steel',ring,s*span*.5,0,0).rotation.z=-s*H
    drum(link,'steel',s*.073,0,0,r+.009,.12,'x',20)
   }
  }
  if(i===4){
   const end=group(link,'trunk tip',0,-len,0)
   end.rotation.x=H
   for(const s of [-1,1]){
    box(end,'silver',s*.123,0,.017,.232,.383,.075,.013,.035)
    box(end,'steel',s*.11,0,.059,.208,.33,.038,.008,.023)
   }
   box(end,'abyss',0,0,.076,.369,.249,.03,.005,.019)
   // Revolve a hollow rim from its outside wall to the inner bevel.
   const lip=[[.082,.087],[.082,.108],[.07,.124],[.051,.124],[.036,.109],[.036,.087]]
   for(const s of [-1,1]){
    const rim=new T.LatheGeometry(lip.map(p=>new T.Vector2(...p)),24)
    mesh(end,'silver',rim,s*.09,0,0).rotation.x=H
   }
  }
  pivot=link
 }
 const v=new T.Vector3(),back=new T.Vector3(),gripOffset=new T.Vector3()
 const handMatrix=new T.Matrix4(),handTurn=new T.Quaternion(),parkTurn=new T.Quaternion()
 // Positive handle Z is the channel across the curled fingers. The
 // other two axes keep the crown above the trunk in the palm frame.
 const basis=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(
  new T.Vector3(0,1,0),new T.Vector3(0,0,1),new T.Vector3(1,0,0)))
 const gripY=axleY+arm*Math.sin(rise),gripZ=axleZ-arm*Math.cos(rise)-reach
 // A small tolerance resolves float32 face contact at either end.
 const faceSeat=2.0425001,backPlate=1.7620001
 function set(t,tank,opts,left,gait,stride){
  const release=ease(t,0,.16)
  const pack=ease(t,.507,.617),swingOut=ease(t,.804,.889)
  const held=!tank&&opts.holdShield
  const uncover=tank?0:ease(t,.813,.858)
  for(const {leaf,s}of covers)leaf.rotation.y=-s*Math.PI*uncover
  const open=tank?0:ease(t,.858,.938)
  lever.rotation.x=mix(-H,rise,open)
  knuckle.rotation.x=-rise*open
  const yaw=Math.PI*ease(t,.18,.605)
  head.rotation.y=tank?yaw:mix(yaw,-.103,ease(t,.831,.957))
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
   // Withdraw the head from both bearing pads before clearing the
   // shoulder. Deploy the folding grip only once the back is clear.
   head.position.x+=5.34*swingOut
   head.position.z-=.739*ease(t,.78,.804)
   head.position.z+=4.87*ease(t,.866,.944)
   if(held){
    // Track the palm itself. Centre the bar in front of the finger
    // channel, then slide it down the channel before the thumb closes.
    left.grip.updateWorldMatrix(true,false)
    handMatrix.copy(body.matrixWorld).invert().multiply(left.grip.matrixWorld)
    v.setFromMatrixPosition(handMatrix)
    handTurn.setFromRotationMatrix(handMatrix).multiply(basis)
    // Pass the cuff on the outside before moving onto the grip axis.
    head.position.x+=.66*swingOut
    head.position.z+=1.92*ease(t,.866,.929)
    const align=ease(t,.924,.965),insert=ease(t,.965,.994)
    const approach=1.215*(1-insert)+.77*(1-ease(t,.949,.965))
    gripOffset.set(0,-gripY,-gripZ+approach).applyQuaternion(handTurn)
    head.position.lerp(v.add(gripOffset),align)
    head.quaternion.slerp(handTurn,align)
   }else{
    const park=ease(t,.882,.998)
    if(opts.parkShield){
     // The folded trunk extends 2.86 below this pivot. Aim above the
     // street until the rig eases the lowest vertex onto its mark.
     v.set(0,3,0)
     if(opts.parkRotation){
      v.applyQuaternion(opts.parkRotation)
      parkTurn.identity().slerp(opts.parkRotation,park)
      head.quaternion.premultiply(parkTurn)
     }
     v.add(opts.parkShield)
    }else v.set(5.812,-1.703,-.186)
    head.position.lerp(v,park)
   }
  }
  const swing=Math.sin(2*Math.PI*stride)
  mask.rotation.x=.049*gait*swing
  for(const {ear,s}of ears)ear.rotation.y=s*(.466-.368*pack+.032*swing*gait)
  const lift=(opts.trunk||0)*(1-pack)
  for(const {tooth,s}of tusks){
   tooth.rotation.x=-.124*lift+.183*pack
   tooth.rotation.y=s*(.019+.088*pack)
  }
  const rest=[-.122,-.418,-.384,-.22,-.464]
  const fold=[-.18,-.221,-.158,-.294,-.198]
  links.forEach(({link},i)=>{
   const curl=lift>=0?[.381,.27,.267,.17,.22][i]:[.034,.042,.019,.026,.032][i]
   link.rotation.x=mix(rest[i],fold[i],pack)-curl*lift
   link.rotation.z=.027*gait*Math.sin(2*Math.PI*stride-.401*i)
  })
 }
 return {head,set}
}

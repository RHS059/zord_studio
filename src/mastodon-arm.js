import * as T from 'three'
import {group,scalePath,ease,H} from './mastodon-tools.js'
import {hand} from './mastodon-hand-assembly.js'
import {buildLeg} from './mastodon-leg.js'

// The crest of the black casting continues over both rotating cheeks.
// Each cross section is in arm coordinates, running from nose to tail
// along the roof, then back along the sill. The crest is deliberately
// forward of the axle, with a much longer slope over the silver elbow.
const ridge=[
 [.879,.477],[.39,.768],[.236,.815],[.058,.81],[-.235,.763],
 [-.871,.601],[-1.216,.466]
]
const rootEdge=[...ridge,[-1.049,-.28],[-.939,-.49],[.352,-.556],[.668,-.452],[.784,-.312]]
const outerEdge=[
 [.839,.389],[.353,.666],[.213,.707],[.066,.702],[-.222,.658],
 [-.864,.519],[-1.146,.39],[-.99,-.26],[-.908,-.417],
 [.344,-.503],[.617,-.422],[.733,-.283]
]

// Cut a broad flat chamfer into the upper edge and a smaller one into
// the bottom. Keep the inside wall flat against the cross-shaft ends.
function cheekGeometry(side,inboard){
 const positions=[],indices=[],n=rootEdge.length
 const inner=rootEdge.slice(),outer=outerEdge.slice()
 // The inner return is cut back at the front. The paired castings
 // pass above the central stud and clear the rotor through its sweep.
 if(inboard){
  inner[0]=[.646,.616]
  outer[0]=[.589,.528]
  inner.splice(n-3,3,[.212,-.544],[.31,-.452],[.36,-.312])
  outer.splice(n-3,3,[.192,-.483],[.269,-.396],[.298,-.281])
 }
 const rings=[[.4692,inner],[.64,inner],[.756,outer],
  [.777,scalePath(outer,.974)]]
 for(const [depth,path] of rings){
  for(const [z,y] of path)positions.push(-side*z,y,depth)
 }
 for(let k=1;k<rings.length;k++)for(let i=0;i<n;i++){
  const a=(k-1)*n+i,b=(k-1)*n+(i+1)%n
  indices.push(a,a+n,b,b,a+n,b+n)
 }
 const end=n*(rings.length-1)
 for(const [a,b,c] of T.ShapeUtils.triangulateShape(inner.map(p=>new T.Vector2(...p)),[])){
  indices.push(a,b,c,end+c,end+b,end+a)
 }
 if(side<0)for(let i=0;i<indices.length;i+=3){
  const a=indices[i]
  indices[i]=indices[i+2]
  indices[i+2]=a
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geometry.setIndex(indices)
 const facets=geometry.toNonIndexed()
 facets.computeVertexNormals()
 // The two edges of the rolled bevel have different radii. Keep a
 // continuous highlight over each ruled face, with a crisp edge where
 // the roof meets the bevel and where the bevel meets the enamel.
 const normals=facets.attributes.normal
 for(let ring=0;ring<3;ring++){
  const first=ring*n*6
  const band=inner.map((_,i)=>{
   const a=first+6*i
   return new T.Vector3().fromBufferAttribute(normals,a)
    .add(new T.Vector3().fromBufferAttribute(normals,a+3)).normalize()
  })
  for(let i=0;i<n;i++)for(let j=0;j<6;j++){
   const a=first+6*i+j,normal=band[i].clone()
   const edge=indices[a]%n
   const neighbor=band[edge===i?(i+n-1)%n:edge]
   if(ring!==0&&normal.dot(neighbor)>.91)normal.add(neighbor).normalize()
   normals.setXYZ(a,normal.x,normal.y,normal.z)
  }
 }
 return facets
}

function hood(arm,id,tools,s){
 const {box,shell,mesh,face}=tools
 const cap=group(arm,id+' shoulder hood')
 for(const side of [-1,1]){
  const flank=face(cap,side,id+' escutcheon')
  mesh(flank,'lacquer',cheekGeometry(side,side!==s),0,0,0)
  if(side!==s)continue
  // The folded flange follows the cheek over the bearing. Its bevel
  // leaves a narrow, stepped opening above the exposed piano hinge.
  const flange=[[.488,-.426],[.384,-.658],[.097,-.776],[-.548,-.776],
   [-.619,-.818],[-.76,-.818],[-.863,-.601],[-.889,-.404]]
  shell(flank,'socket',0,0,.55,flange.map(([z,y])=>[-z*side,y]),.161,.012)
  shell(flank,'lacquer',0,0,.635,[
   [.356,-.488],[.315,-.643],[.092,-.7],[-.552,-.7],[-.639,-.782],
   [-.751,-.782],[-.836,-.59],[-.83,-.461]
  ].map(([z,y])=>[-z*side,y]),.037,.009)
  const enamel=(key,d,path,depth=.012,r=.003)=>
   shell(flank,key,0,0,d,path.map(([z,y])=>[-z*side,y]),depth,r)
  // The gold arc ends just above the sill, framing the silver-edged M.
  enamel('inset',.78,[
   [.774,.34],[.327,.598],[.182,.639],[.03,.632],[-.24,.588],[-.78,.446],[-1.071,.35],
   [-.944,-.215],[-.866,-.37],[.338,-.446],[.586,-.371],[.674,-.246]
  ])
  enamel('gold',.789,[
   [.743,.32],[.306,.568],[.178,.607],[.028,.603],[-.224,.56],[-.764,.415],[-1.035,.33],
   [-.918,-.207],[-.823,-.309],[-.835,.191],[-.291,.33],[.004,.376],
   [.203,.386],[.321,.36],[.56,.22],[.51,-.309],[.635,-.252]
  ],.017,.006)
  enamel('abyss',.791,[
   [.535,.196],[.308,.327],[.193,.35],[.01,.342],[-.275,.294],[-.801,.152],
   [-.78,-.359],[.302,-.437],[.48,-.371]
  ])
  enamel('border',.801,[
   [.503,.175],[.299,.295],[.192,.319],[.014,.31],[-.263,.265],[-.772,.128],
   [-.753,-.34],[.302,-.413],[.45,-.351]
  ])
  // Cut wider slots in the red face than in its dark backing. Each slot
  // shows an even pair of shadow lines and the silver plate beneath.
  const letter=h=>[
   [.455,.147],[.276,.26],[.18,.28],[-.127+h,.259],[-.142+h,-.095],
   [-.142-h,-.095],[-.127-h,.247],[-.252,.223],[-.719,.098],
   [-.707,-.3],[-.451-h,-.314],[-.457-h,.011],[-.457+h,.011],[-.451+h,-.32],
   [.16-h,-.362],[.184-h,.022],[.184+h,.022],[.16+h,-.367],[.406,-.319]
  ]
  enamel('inset',.808,letter(.039),.009,.002)
  enamel('crimson',.816,scalePath(letter(.05),.987),.016,.005)
 }
 // Slim longitudinal joint between the two stamped halves of the roof.
 const top=face(arm,1,id+' roof')
 const roof=[...ridge,[-1.203,.339],[-.7,.315],[.57,.263],[.877,.35]]
 for(const side of [-1,1]){
  const plate=shell(top,'lacquer',0,-.008,side*.237,roof.map(([z,y])=>[-z,y]),.462,.009)
  // Clip the two back corners along the planes of the top and underside.
  // The long middle tongue then covers the biceps through the elbow turn.
  const vertices=plate.geometry.attributes.position
  for(let i=0;i<vertices.count;i++){
   const x=vertices.getX(i),y=vertices.getY(i),z=vertices.getZ(i)
   if(x<1.15)continue
   const cut=Math.max(0,Math.abs(z+plate.position.z)-.218)*.65
   const slope=y>.4 ? .135/.345 : -.024/.503
   vertices.setXYZ(i,x-cut,y+cut*slope,z)
  }
  plate.geometry.computeVertexNormals()
 }
 shell(top,'inset',0,-.015,0,roof.map(([z,y])=>[-z,y]),.034,.003)
 box(arm,'socket',0,.805,.245,.571,.023,.087,.005,.016).rotation.x=.163
 box(arm,'crown',0,.814,.248,.524,.016,.065,.004,.013).rotation.x=.163
 return cap
}
export function buildArm(cradle,s,tools,material){
 const {box,drum,face,shell}=tools
 const id=s>0?'Left':'Right'
 // This is the longitudinal hinge visible on the outer lower edge of
 // each shoulder. Its distance from the centerline never changes.
 const wing=group(cradle,id+' wing',s*1.408,0,0)
 // Recessed black sill above the front piston heads. The hinge knuckles
 // are exposed, with a broad square return at the back of the sill.
 box(wing,'socket',-s*.754,.122,0,1.25,.035,1.844,.005,.029)
 box(wing,'iron',-s*1.28,.008001,.81,.135,.224,.194,.006,.013)
 // This low latch touches the Bear's haunch throughout the final swivel.
 box(wing,'iron',-s*.570,.008001,-.208,.112,.224,.06,.006,.007)
 box(wing,'lacquer',-s*.722,.206,.582,1.125,.147,.588,.014,.053)
 box(wing,'socket',-s*.722,.275,.588,.978,.061,.489,.009,.04)
 for(let i=-2;i<=2;i++)box(wing,'iron',-s*.726,.302,.591+i*.085,.684,.035,.049,.005)
 box(wing,'lacquer',-s*.287,.196,-.673,.47,.126,.488,.012,.023)
 box(wing,'lacquer',-s*.091,.2,.016,.21,.128,1.802,.013,.023)
 box(wing,'socket',-s*.226,.274,.663,.132,.324,.617,.013,.035)
 box(wing,'inset',-s*.224,.2,-.348,.134,.139,.961,.014,.036)
 box(wing,'lacquer',-s*.312,.287,1.041,.423,.303,.343,.016,.029)
 box(wing,'lacquer',-s*.109,.3195,1.033,.201,.35,.358,.012,.032)
 box(wing,'socket',-s*.135,.217,.152,.146,.196,.533,.012,.027)
 const trim=face(wing,s,id+' wing trim')
 box(trim,'inset',-.124*s,.201,.017,1.392,.104,.033,.004,.012)
 box(trim,'crown',-.155*s,.207,.039,1.253,.069,.024,.005,.011)
 box(trim,'lacquer',.731*s,.08,.017,.308,.356,.144,.012,.029)
 // The tapered return at the rear end of the hinge folds with its
 // knuckle. A narrow step clears the neighbouring fixed barrel.
 shell(trim,'lacquer',0,0,.082,[
  [.61,.221],[.871,.221],[.944,.286],[1.16,.286],[1.184,.042],
  [1.04,-.084],[.692,-.158],[.59,-.112],[.59,.098]
 ].map(([z,y])=>[s*z,y]),.126,.011)
 for(const z of [-.729,0,.729]){
  box(wing,'lacquer',-s*.098,.099,z,.173,.123,.268,.011)
  drum(wing,'socket',0,0,z,.124,.316)
  drum(wing,z===.729?'nickel':'inset',0,0,z,.129,.292)
 }
 drum(wing,'nickel',0,0,.913,.087,.114)
 const turn=group(wing,id+' shoulder rotor',-s*1.204,0,0)
 drum(turn,'socket',0,.266,0,.188,.254,'y')
 // The drum is eccentric relative to the shoulder enclosure. That short
 // throw carries it around to the outside of the bearer when rotated.
 box(turn,'iron',s*.223,.308001,0,.723,.331,.346,.026,.061)
 // A radiused crown, concentric with the pivot below, keeps the steel
 // shoe tangent as the arm settles. The shaft ends at the bearing face.
 const crown=[new T.Vector2(0,.119),new T.Vector2(.246,.119)]
 for(const a of [.66,.49,.35,.28,.21,.14,.07,0]){
  crown.push(new T.Vector2(.4*Math.sin(a),.4*Math.cos(a)))
 }
 tools.mesh(turn,'nickel',new T.LatheGeometry(crown,16),s*.628,.152,0)
 // Re-express this fixed hinge in stand-up coordinates, so a cinematic
 // arm lift can rotate around its seating pin without moving that pin.
 const axis=group(turn,id+' seated pivot',s*.628,.152,0)
 const standing=new T.Quaternion().setFromEuler(new T.Euler(-H,0,-s*H))
 axis.quaternion.copy(standing).invert()
 const swivel=group(axis,id+' shoulder swivel')
 const socket=group(swivel,id+' shoulder',s,0,0)
 const arm=group(socket,id+' upper arm')
 arm.quaternion.copy(standing)
 const cap=hood(arm,id,tools,s)
 box(arm,'socket',0,0,0,.927,.997,1.251,.039,.181)
 drum(arm,'iron',0,0,0,.367,.9384,'x')
 drum(arm,'socket',0,-.45,0,.389,.193,'y')
 drum(arm,'steel',0,-.559,0,.262,.0826,'y')
 // A thick silver casting with a black return lip wraps around the
 // two red catch tabs. The inner flats carry the detachable mask.
 box(arm,'inset',0,-.062,.68,.932,1.016,.45,.031,.092)
 box(arm,'socket',0,-.584,.618,.908,.262,.448,.025,.071)
 box(arm,'inset',0,-.528,-.649,.904,.283,.507,.023,.056)
 box(arm,'nickel',0,-.071,.862,.926,.868,.211,.033,.09)
 box(arm,'steel',0,-.066,.929,.854,.828,.099,.023,.075)
 box(arm,'steel',s*.387,-.065,.939,.157,.84,.263,.021,.061)
 box(arm,'iron',s*.461,-.069,.936,.015,.716,.155,.002,.024)
 box(arm,'iron',s*.398,-.071,1.014,.103,.747,.168,.014,.045)
 box(arm,'socket',0,-.057,.985,.383,.374,.052,.007,.045)
 for(const a of [-1,1])box(arm,'red',a*.083,-.062,1.016,.127,.241,.092,.01,.013)
 // The black returns under the mask sit inside the rails' upper lips.
 box(arm,'socket',0,-.453,.958,.849,.233,.368,.021,.047)
 box(arm,'lacquer',0,-.549,.875,.847,.214,.541,.024,.053)
 box(arm,'inset',s*.392,-.524,-.218,.108,.321,1.379,.012,.04)
 box(arm,'lacquer',s*.269,-.624,-.613,.258,.312,.597,.012,.038)
 // The belly broadens below the transverse elbow bearing.
 const keel=face(arm,s,id+' belly')
 box(keel,'socket',1.028*s,-.57,-.126,.172,.431,.522,.017,.035)
 const bottom=group(arm,id+' belly pan',0,-.815,0)
 bottom.rotation.x=H
 shell(bottom,'lacquer',0,0,0,[
  [-.372,-.947],[.397,-.947],[.397,-.995],[.042,-1.318],
  [-.072,-1.418],[-.332,-1.415],[-.376,-1.368]
 ].map(([x,z])=>[s*x,z]),.315,.014)
 box(keel,'socket',1.137*s,-.512,-.166,.337,.31,.359,.017,.028)
 box(arm,'socket',0,-.745,-.685,.235,.293,.426,.017,.031)
 box(arm,'socket',s*.353,-.641,-.003,.194,.351,.612,.018,.038)
 // Offset the skirt lips to either side of the rotor shoe. They
 // close the sill without stopping the bearing at full extension.
 box(arm,'socket',s*.343,-.748,-.376,.095,.267,.318,.008,.024)
 box(arm,'socket',s*.354,-.714,.296,.094,.245,.118,.007,.013)
 box(arm,'socket',s*.35,-.621,.392,.122,.191,.162,.009,.017)
 box(arm,'socket',s*.303,-.599,.813,.117,.23,.103,.009,.014)
 const upper=group(arm,id+' biceps')
 // Recess the polished coupling beneath a tapered saddle. Its two
 // end sections leave room for the cheeks to swing around the rotor.
 box(upper,'socket',0,-.037,-.868,.919,.784,.911,.031,.098)
 box(upper,'iron',0,-.048,-1.082,.928,.83,.116,.015,.092)
 box(upper,'lacquer',0,.369,-1.144,.54,.18,.19,.012,.035)
 box(upper,'lacquer',0,.399,-1.271,.321,.145,.179,.012,.033)
 box(upper,'socket',0,-.037,-1.348,.356,.762,.227,.024,.056)
 for(const a of [-1,1]){
  box(upper,'lacquer',a*.357,-.081,-1.107,.205,.721,.391,.023,.085)
  box(upper,'steel',a*.442,-.097,-1.207,.049,.609,.118,.007,.023)
  box(upper,'iron',0,a*.373-.063,-1.159,.508,.073,.242,.014)
 }
 const flex=group(arm,id+' elbow',0,0,-1.547)
 const hinge=group(flex,id+' rear leg hinge',0,-.095,-.695)
 // The upper crossbar and saddle form a guide for the sliding cover.
 // A vertical pin beneath this cover carries the whole rear assembly.
 drum(arm,'socket',0,-.038,-1.547,.15,.781,'y')
 for(const a of [-1,1])box(flex,'lacquer',a*.592,.501,-.044,.146,.069,.182,.011,.028)
 // The rear corners clear the heel when the foot turns into the cuff.
 const apron=group(flex,id+' elbow saddle',0,.552,0)
 apron.rotation.x=H
 const lip=[[-.661,-.097],[-.527,-.133],[.527,-.133],[.661,-.097],[.661,.029],[.326,.26],[-.326,.26],[-.661,.029]]
 shell(apron,'lacquer',0,0,0,lip,.053,.009)
 const shutter=group(flex,id+' elbow return',0,.5115,0)
 shutter.rotation.x=H
 const slide=[[-.512,-.168],[.512,-.168],[.512,-.036],[.199,.172],[-.199,.172],[-.512,-.036]]
 shell(shutter,'lacquer',0,0,0,slide,.028,.004)
 for(const a of [-1,1]){
  const y=a<0?-.565:.439
  drum(flex,'socket',0,a<0 ? -.5325 : .426,0,a<0 ? .148 : .094,a<0 ? .207 : .142,'y')
  box(flex,'socket',0,y,a<0?.096:-.045,1.519,.117,.137,.019,.036)
  box(flex,'lacquer',a*.768,-.056,-.026,.108,1.068,.256,.013,.036)
  const trim=face(flex,a,id+' elbow skirt',a*.75)
  shell(trim,'lacquer',0,0,0,[[-.085,-.318],[-.069,.381],[-.039,.483],[.15,.405],[.394,.208],[.426,-.115],[.115,-.281]].map(([z,y])=>[a*z,y]),.096,.011)
  // This tapered cheek of the fork continues below the shoulder.
  // Its raised outer face follows the diagonal break of the rear cover.
  const fork=face(flex,a,id+' rear casting',a*.763)
  const wall=path=>path.map(([z,y])=>[a*z,y])
  shell(fork,'inset',0,0,0,wall([[.033,-.227],[.046,.156],[.256,.269],[.838,.225],[1.02,.016],[1.023,-.232],[.811,-.307],[.233,-.31]]),.0815,.011)
  shell(fork,'lacquer',0,0,.04,wall([[.057,-.21],[.082,.153],[.278,.24],[.808,.197],[.983,.003],[.989,-.211],[.79,-.283],[.219,-.29]]),.026,.008)
  drum(hinge,'iron',a*.70375,0,0,.107,.0369,'x')
  drum(flex,'socket',a*.794,-.095,-.695,.151,.057,'x',20)
  // The little rectangular catch is the cap of the hinge bearing.
  const catchPlate=face(flex,a,id+' rear catch',a*(a===s?.811:.772),-.095,-.695)
  box(catchPlate,'socket',0,-.04,.004,.55,.36,.05,.008,.047)
  box(catchPlate,'lacquer',0,-.024,.018,.493,.285,.045,.007,.029)
  box(catchPlate,'abyss',0,-.028,.035,.425,.221,.024,.003,.019)
  box(catchPlate,'steel',0,-.081,.05,.342,.059,.015,.002,.005)
  for(const i of [-1,1])box(catchPlate,'crown',i*.106,.031,.047,.153,.085,.022,.003,.012)
 }
 // The return behind the transverse crossbar follows the elbow.
 for(const a of [-1,1])box(flex,'socket',a*.302,-.031,-.125,.279,.926,.033,.004,.012)
 // Lower return under the black elbow casting.
 box(flex,'socket',0,-.766,.016,.914,.325,.143,.016,.039)
 for(const a of [-1,1])box(flex,'lacquer',a*.456,-.768,.034,.119,.325,.169,.012,.021)
 const lower=group(hinge,id+' forearm',0,-.255,-.016)
 // Each cheek turns with the rear foot. The pitched top is a real
 // bridge over the pocket, raised clear of the folded heel and thumb.
 const roof=face(lower,1,id+' cuff roof')
 shell(roof,'lacquer',0,0,0,[[-.261,.734],[-.199,.759],[.581,.754],[.659,.736],[.658,.713],[-.261,.713]],1.218,.006)
 const deck=group(lower,id+' rear deck',0,.754,-.169)
 deck.rotation.x=-.006
 box(deck,'socket',0,.012,0,1.123,.033,.636,.005,.03)
 for(let i=-2;i<=2;i++)box(deck,'lacquer',0,.028,.113*i,1.044,.017,.097,.002,.008)
 // Short tongues on the louvers slide in flush side rails. The last
 // pair of tongues remains captured above the returned heel.
 const blinds=[]
 for(const a of [-1,1]){
  const rail=face(lower,1,id+' shutter rail',a*.569)
  shell(rail,'lacquer',0,0,0,[[.617,-.933],[.617,.746],[.75,.752],[.819,.754],[.895,.749],[.901,-.933]],.064,.006)
  box(lower,'inset',a*.566,-.079,-.896,.058,1.592,.029,.008,.014)
 }
 box(lower,'socket',0,.731,-.701,1.109,.072,.099,.009,.029)
 for(let i=0;i<10;i++){
  const vane=group(lower,id+' back shutter '+(i+1),0,0,-.763-i*.015)
  box(vane,'lacquer',0,0,0,1.074,.175,.011,.0016,.006)
  box(vane,'inset',0,-.057,-.006,.987,.02,.003,.0004,.003)
  box(vane,'crown',0,.056,-.006,.97,.012,.003,.0004,.003)
  for(const a of [-1,1])box(vane,'inset',a*.522,-.128,0,.03,.112,.011,.001,.005)
  blinds.push(vane)
 }
 const profile=[[-.603,-.894],[-.648,-.635],[-.652,.355],[-.516,.623],[-.306,.724],[.455,.722],[.601,.65],[.798,.398],[.81,-.709],[.755,-.912],[.654,-.974],[-.508,-.989]]
 for(const side of [-1,1]){
  const cheek=face(lower,side,id+' cuff wall',side*.601)
  const flank=path=>path.map(([z,y])=>[z*side,y])
  shell(cheek,'inset',0,0,0,flank(profile),.128,.019)
  shell(cheek,'lacquer',0,0,.058,flank(scalePath(profile,.942)),.043,.012)
  shell(cheek,'crown',0,0,.075,flank([[-.539,.008],[-.538,.358],[-.364,.639],[.49,.613],[.702,.356],[.702,.008]]),.0186,.005)
  // The belt turns around each chamfer, with a cut-out for the hub.
  // Short returns terminate at the clear opening of the heel pocket.
  for(const [key,top,bottom,out] of [['red',-.167,-.571,.158],['brass',-.202,-.534,.17]]){
   const height=top-bottom,y=(top+bottom)/2
   const cut=bottom+.148
   const field=[[-.465,top],[.465,top],[.465,bottom],[.248,bottom],[.222,cut],[-.222,cut],[-.248,bottom],[-.465,bottom]]
   shell(cheek,key,0,0,(out+.055)*.5,field,out-.055,.005)
   for(const a of [-1,1]){
    const rear=a===side
    const end=(rear?.816:.669)+(key==='brass'?.003:0)
    const corner=group(cheek,id+' belt return',0,y,0)
    corner.rotation.x=H
    const outer=(rear?.091:.043)+(key==='brass'?.017:0)
    shell(corner,key,0,0,0,[[a*.46,out],[a*end,outer],[a*end,.008],[a*.46,.052]],height,.003)
   }
  }
  for(const a of [-1,1]){
   drum(cheek,'socket',a*.338,-.315,.172,.017,.008,'z',10)
   for(let j=0;j<3;j++)box(cheek,'inset',a*.415,-.126+j*.041,.095,.132,.021,.031,.003,.005)
  }
  box(cheek,'lacquer',0,-.145,.105,.968,.049,.092,.006,.014)
  // A split black heel surrounds the brass pivot. Keep the gilded
  // ring proud of the outer pad, with the parting line down the belt.
  box(cheek,'inset',0,-.304,.174,.011,.206,.009,.001,.001)
  for(const a of [-1,1]){
   shell(cheek,'lacquer',0,0,.092,[[.259,-.544],[.564,-.544],[.558,-.865],[.501,-.94],[.302,-.951],[.262,-.914]].map(([z,y])=>[z*a,y]),.078,.012)
  }
  shell(cheek,'inset',0,0,.123,[[-.224,-.596],[.224,-.596],[.223,-.958],[.171,-1.04],[-.171,-1.04],[-.223,-.958]],.114,.014)
  box(cheek,'socket',0,-.921,.18,.082,.172,.02,.003,.009)
  drum(cheek,'abyss',0,-.672,.133,.267,.085,'z',24)
  drum(cheek,'lacquer',0,-.672,.18,.215,.028,'z',24)
  drum(cheek,'nickel',0,-.672,.193,.16,.013,'z',24)
  drum(cheek,'brass',0,-.672,.204,.136,.017,'z',24)
  drum(cheek,'gold',0,-.672,.214,.114,.008,'z',24)
  drum(cheek,'brass',0,-.672,.22,.034,.008,'z',16)
 }
 // The two side pivots are coaxial. There is deliberately no solid
 // rod through the center of the cavity occupied by the returned leg.
 const drumAxis=group(lower,id+' cuff exchange',0,-.672,0)
 for(const a of [-1,1]){
  drum(drumAxis,'iron',a*.4925,0,0,.158,.0894,'x')
  box(drumAxis,'socket',a*.428,-.069,0,.166,.241,.201,.014)
 }
 const wristAxis=group(drumAxis,id+' hand axle')
 wristAxis.rotation.x=H
 box(wristAxis,'iron',0,0,-.044,.69,.216,.118,.014)
 const fingers=hand(s,material)
 const wrist=group(wristAxis,id+' wrist slide',-s*.031,.07,-.103-fingers.mountFace)
 fingers.root.userData.insert=true
 wrist.add(fingers.root)
 const pad=group(drumAxis,id+' silver foot return',0,-.172,0)
 const rear=buildLeg(pad,s,false,tools,0,0,0)
 // The broad heel of the silver leg is also the hand socket. Draw its
 // sections in the deployed cuff frame. In the walking position this
 // whole casting sits above the shin, with the fist folded up inside.
 const heel=group(drumAxis,id+' heel casting',0,-.672,0)
 heel.rotation.x=Math.PI
 // The web bears on the hand axle and joins both cheeks of the pivot.
 // Leave the top flat for the end of the telescoping rear shin.
 box(heel,'steel',0,-.5625,0,.69,.189,.216,.008,.014)
 for(const a of [-1,1]){
  box(heel,'steel',0,-.6215,a*.137,.888,.307,.058,.007,.013)
  // Across the bottom, two jaws surround the existing wrist bearing.
  // The cutout follows the handed offset of the original insert.
  const inside=a*.093-s*.031,outside=a*.444
  box(heel,'steel',(inside+outside)/2,-.8535,0,Math.abs(outside-inside),.157,.332,.01,.02)
  // The two cast faces wrap under the piston sleeve. Their shoulders
  // clear the side trunnions while the plunger travels between them.
  const out=a<0?.532:.472
  const depth=out-.166
  box(heel,'silver',0,-.6215,a*(.166+depth/2),1.014,.307,depth,.015,.033)
  const land=a<0?.411:.388
  box(heel,'steel',0,-.429,a*(land+out)/2,.976,.078,out-land,.009,.02)
  // A recessed break separates the bottom lip from the broad shin.
  const section=[
   [.176,-.785],[out-.011,-.785],[out-.011,-.864],
   [out-.078,-.922],[.176,-.922]
  ]
  const lip=shell(heel,'steel',0,0,0,section.map(([z,y])=>[-a*z,y]),.978,.01)
  lip.position.set(lip.position.z,0,0)
  lip.rotation.y=H
  // Below the heel a split collar surrounds the knuckle of the hand.
  // Its bore is offset to follow the bearing on the mirrored inserts.
  box(heel,'iron',-s*.031,-.981,a*.252-.038,.788,.098,.212,.01,.026)
  box(heel,'iron',a*.323-s*.031,-.972,-.038,.142,.08,.292,.009,.019)
 }
 function set(t,tank,opts,gait,stride,squat){
  const open=ease(t,.32,.55),toTank=ease(t,.55,.78)
  const toArms=tank?0:ease(t,.781,.993)
  const settle=tank?0:ease(t,.875,1)
  wing.rotation.z=-s*H*open
  turn.rotation.y=s*H*(toTank+toArms)
  swivel.rotation.set(-(opts.lift??.08)*settle,0,s*(opts.bend??.194)*settle,'ZXY')
  cap.rotation.x=H*ease(t,.44,.706)-.17*settle
  // Lift the rear edge off the deck before withdrawing the cover.
  const rake=.228*(1-ease(t,.115,.145))
  shutter.rotation.x=H-rake
  shutter.position.y=.5115-.172*Math.sin(rake)
  shutter.position.z=-.095-.172*Math.cos(rake)+.324*ease(t,.145,.24)
  hinge.rotation.x=H*ease(t,.16,.32)
  flex.rotation.y=tank?0:s*(-.61*Math.sin(toArms*Math.PI)*(1-settle)+(opts.elbow??-.246)*settle)
  // Pivot both halves together. The silver heel rotates up into the
  // open pocket as the hand comes out, about one fixed axis and with
  // no change in the distance between their two mounts.
  const exchange=tank?0:ease(t,.817,.985)
  const retract=tank?0:ease(t,.748,.817)
  for(const [i,vane] of blinds.entries())vane.position.y=.667+.247*retract-i*.159*(1-retract)
  drumAxis.rotation.x=Math.PI*exchange
  // In the forward configuration the palm remains inside the cuff.
  // Only release the fingers once the wrist has actually swung out.
  if(!tank&&s>0&&opts.holdShield){
   // The bar enters along the thumb side of a loose fist. Only tighten
   // after it spans the palm, then fold the thumb over the knuckles.
   const ready=1-.34*ease(t,.944,.965)
   fingers.set(ready,ease(t,.994,.999),ease(t,.996,1))
  }else{
   const curl=s>0?(opts.leftCurl??opts.curl):opts.curl
   fingers.set(tank?1:1+((curl??1)-1)*ease(t,.971,1))
  }
  rear.set(gait,stride,squat+(tank?0:.445*ease(t,.751,.814)))
 }
 return {set,wing,socket,arm,lower,wrist,grip:fingers.grip,sole:rear.sole,hood:cap}
}

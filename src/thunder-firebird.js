import {Group,MathUtils} from 'three'
import {foundry,xy,yz} from './thunder-metal.js'

// Flight, waist, Mega Tiger and the special combinations all drive the
// same fourteen pivots. Keep the two folding axes on each wing intact.
// Positive chord points to the beak, positive relief to the dorsal side.
export function refineFirebird(root,edition){
 const get=k=>root.getObjectByName('Firebird_•_'+k)
 const {plate,pin,loft,build}=foundry(edition)
 const neck=get('unfold_prow'),bill=get('beak'),tail=get('tail_fork')
 const old=[]
 root.traverse(o=>{if(o.isMesh)old.push(o)})
 for(const o of old){o.removeFromParent();o.geometry.dispose()}
 const dorsal=(x,y,d)=>[x,y,-d], axial=(x,z,y)=>[x,y,z]
 const signs=[-1,1],drives=[]
 const yoke=Math.abs(get('wing_•_starboard').position.x)
 const span=get('primaries_•_starboard').position.z
 // The hull rises around a narrow channel for the retracted tail and neck.
 loft(root,'cherry',axial,[[-.936,0,.02,.155,.085],[-.701,0,.02,.316,.135],[-.215,0,.019,.426,.15],[.329,0,.02,.435,.166],[.61,0,.009,.294,.142],[.697,0,0,.193,.107]])
 plate(root,'dark',xy,[[-.36,.289],[-.171,.485],[.171,.485],[.36,.289],[.24,-.635],[0,-.823],[-.24,-.635]],.137,.195,.092)
 plate(root,'gold',xy,[[-.145,.267],[0,.39],[.145,.267],[.091,-.387],[0,-.702],[-.091,-.387]],.196,.214,.09)
 for(const s of signs){
  const f=(x,y,d)=>[s*x,y,-d]
  // Two permanently attached struts fold backwards into runners.
  // Counter-rotation keeps each sole parallel to the belly turret.
  const strut=new Group(),sole=new Group()
  strut.name='Firebird_•_strut_'+s
  sole.name='Firebird_•_skid_'+s
  root.add(strut)
  strut.add(sole)
  strut.position.set(s*.391,.189,.221)
  sole.position.set(0,.034,.678)
  pin(root,'iron',yz,.189,.221,.112,.246*s,.539*s)
  pin(root,'black',yz,.189,.221,.081,.538*s,.56*s)
  pin(root,'gold',yz,.189,.221,.052,.56*s,.572*s)
  plate(strut,'iron',yz,[[-.067,.039],[.066,.039],[.106,.555],[.059,.692],[-.043,.679],[-.087,.495]],-.092,.092,.098)
  plate(strut,'steel',yz,[[-.064,.188],[.035,.171],[.084,.522],[-.012,.572]],-.103*s,.103*s,.121)
  pin(sole,'dark',yz,0,0,.102,-.146,.146)
  pin(sole,'silver',yz,0,0,.081,s*.146,s*.157)
  loft(sole,'steel',axial,[[-.137,0,.127,.138,.057],[.038,0,.111,.157,.076],[.33,0,.122,.154,.063],[.542,0,.163,.128,.025]])
  plate(sole,'black',xy,[[-.133,-.127],[.133,-.127],[.141,.343],[.12,.54],[-.12,.54],[-.141,.343]],.178,.207,.061)
  plate(sole,'silver',xy,[[-.126,.101],[.126,.101],[.114,.393],[0,.52],[-.114,.393]],.131,.057,.126)
  drives.push(()=>{
   const landing=root.userData.perched?1:0
   strut.rotation.x=Math.PI*.5*(1-landing)
   sole.rotation.x=-strut.rotation.x
  })
  const shoulder=get('wing_•_'+(s<0?'port':'starboard'))
  const wrist=get('primaries_•_'+(s<0?'port':'starboard'))
  const wing=new Group()
  wing.name='Firebird_•_inner_foil_'+s
  shoulder.add(wing)
  wing.add(wrist)
  const tip=new Group()
  tip.name='Firebird_•_outer_foil_'+s
  wrist.add(tip)
  // A secondary hinge raises the tips into the flight V. It sits
  // concentric with the wrist and returns to neutral during the fold.
  drives.push(()=>{
   const air=MathUtils.smoothstep(Math.abs(shoulder.quaternion.y),.41,.752)
   const perched=root.userData.perched
   wing.rotation.y=air*s*(perched?-.178:.174)
   tip.rotation.y=air*s*(perched?.228:1.362)
  })
  const g=(x,y,d)=>[s*d,y,x],h=(x,y,d)=>[-s*x,y,d]
  // Cambered leading edges separated from the quills. The crown of
  // the spar projects beyond both skins. Its width falls off at the tip.
  const beam=(node,fn,stations)=>loft(node,'red',(y,z,x)=>fn(x,y,z),stations)
  beam(root,f,[[.245,.013,.046,.512,.134],[.488,.122,.057,.559,.182],[.862,.27,.028,.475,.192],[1.454,.431,0,.411,.146],[yoke-.064,.417,0,.382,.099]])
  beam(wing,g,[[.063,.187,0,.353,.106],[.416,.225,.018,.37,.149],[.797,.24,.023,.35,.155],[span-.32,.207,.013,.339,.14],[span-.064,.154,0,.337,.101]])
  beam(tip,h,[[.064,.142,0,.328,.104],[.392,.169,.004,.295,.109],[.862,.182,.007,.194,.092],[1.159,.155,.015,.119,.063],[1.24,.153,.033,.081,.038]])
  // Piano hinge sleeves and titanium pin. Per-wing hinges are parallel
  // with the hip in the docked pose, nested at opposite edges of the spars.
  for(const [node,fn] of [[wing,g],[tip,h]]){
   for(const [a,b] of [[node===tip?-.207:-.748,-.102],[-.086,.195],[.219,.441]])
    pin(node,'cherry',(u,v,d)=>fn(u,d,v),0,0,.104,a,b)
   pin(node,'iron',(u,v,d)=>fn(u,d,v),0,0,.071,node===tip?-.232:-.776,.467)
   pin(node,'gold',(u,v,d)=>fn(u,d,v),0,0,.056,.465,.49)
  }
  // Four interrupted skins share a swept back-spar. Narrow V-grooves
  // resolve the separate flight panels without breaking the silhouette.
  const foil=(node,fn,start,end,front,back,count)=>{
   const section=(u,t,d)=>fn(start+(end-start)*u,front(u)*(1-t)+back(u)*t,d)
   for(let i=0;i<count;i++){
    const a=i/count,b=(i+1)/count
    const cell=(u,t,d)=>section(a+u*(b-a),t,d)
    plate(node,'black',cell,[[0,.19],[1,.19],[1,1],[0,1]],-.068,.047)
    plate(node,'cherry',cell,[[0,.063],[1,.063],[1,.882],[.862,.933],[.134,.933],[0,.879]],-.086,.092,.042)
    plate(node,'red',cell,[[.021,0],[.979,0],[.979,.846],[.891,.899],[.085,.899],[.021,.83]],.079,.114,.083)
    // Form a raised return, both for stiffness and a thin line of light.
    plate(node,'red',cell,[[.001,.152],[.082,.148],[.089,.842],[.073,.898],[.004,.891]],.093,.143,.076)
    plate(node,'wine',cell,[[.021,.196],[.97,.196],[.901,.807],[.069,.846]],-.086,-.094)
   }
  }
  foil(root,f,.311,yoke-.064,u=>.36+.221*u,u=>-1.027+.531*u,4)
  foil(wing,g,.064,span-.064,u=>.186+.076*Math.sin(u*Math.PI),u=>-.757+.519*u,5)
  foil(tip,h,.064,1.24,u=>.221-.179*u,u=>-.241+.412*u-.095*u*u,4)
  // The body insignia is a cut brass bird over black enamel. Each
  // negative slot lies along the same raked axis as the panel rib.
  const insignia=(x,y,d)=>f(.413+x*1.157,.544+x*.181-y*(.881-.356*x),d)
  const badge=[[0,.01],[.931,.022],[1,.173],[.946,.447],[.374,.953],[.084,.999]]
  plate(root,'red',f,[[.198,.546],[.569,.728],[1.481,.802],[1.676,.472],[1.566,.067],[.826,-.358],[.429,-.489],[.231,-.139]],.081,.241,.101)
  plate(root,'gold',insignia,badge,.219,.258,.028)
  plate(root,'void',insignia,badge.map(([x,y])=>[x*.935+.029,y*.919+.029]),.258,.265)
  const mark=points=>plate(root,'gold',insignia,points,.265,.274)
  mark([[.096,.112],[.398,.117],[.308,.804],[.177,.846]])
  plate(root,'void',insignia,[[.149,.187],[.327,.187],[.241,.747]],.274,.28)
  mark([[.452,.121],[.886,.12],[.926,.201],[.885,.371],[.724,.403],[.725,.217],[.503,.212],[.428,.491],[.648,.397],[.463,.587],[.352,.668]])
  mark([[.519,.256],[.686,.258],[.68,.319],[.488,.32]])
  mark([[.475,.35],[.656,.351],[.45,.429]])
  mark([[.585,.551],[.788,.454],[.42,.809],[.352,.816]])
  // The inspector can see the access covers even when this wing is
  // wrapped around the waist and only the lower skin is exposed.
  plate(wing,'dark',g,[[.164,.17],[.327,.352],[1.245,.34],[1.442,.216],[1.199,-.029],[.396,-.053]],-.055,-.145,.088)
  for(let i=0;i<3;i++){
   const u=.403+.251*i
   plate(wing,'iron',g,[[u,.233],[u+.149,.24],[u+.278,.065],[u+.124,.046]],-.145,-.161)
  }
  // Narrow, stepped striping over the leading spar. The final rail
  // tapers to a point, leaving an uninterrupted red wingtip cap.
  const line=(node,fn,x0,x1,y0,y1,w0,w1)=>{
   const stripe=(u,v,d)=>fn(x0+u*(x1-x0),y0+(y1-y0)*u+(w0+(w1-w0)*u)*v,d)
   plate(node,'gold',stripe,[[0,1],[1,1],[1,-1],[0,-1]],.068,.191,.029)
   plate(node,'void',stripe,[[.021,.88],[.981,.88],[.981,-.88],[.021,-.88]],.191,.197)
   for(let i=0;i<4;i++){
    const a=.078+.223*i
    plate(node,0xff5c92,stripe,[[a,.55],[a+.173,.55],[a+.173,.37],[a,.37]],.197,.201)
   }
  }
  line(wing,g,.145,span-.156,.371,.344,.14,.111)
  line(tip,h,.131,1.061,.323,.193,.12,.019)
  for(const u of [.13,span-.124])pin(wing,'steel',g,u,.186,.027,.11,.163,6)
  for(let i=0;i<3;i++)plate(tip,'wine',h,[[1.021+i*.061,.177],[1.043+i*.061,.174],[1.045+i*.061,.046],[1.025+i*.061,.03]],.085,.131)
  plate(root,'iron',f,[[.31,.305],[.347,.316],[.399,.168],[.319,-.179],[.279,-.144]],.203,.273,.076)
  plate(root,'black',f,[[.293,.304],[.354,.124],[.275,-.276],[.198,-.17],[.218,.23]],.199,.265,.087)
  // Raked outer pod. The foremost boss is on the same center line as
  // the neck spindle and makes the pivot visible in profile.
  loft(root,'red',(u,v,y)=>f(u,y,-v),[[-.696,.327,-.019,.067,.064],[.134,.367,-.029,.121,.212],[.557,.342,-.065,.166,.211],[.753,.314,-.077,.097,.127]])
  pin(root,'iron',yz,.572,-.199,.118,s*.118,s*.454)
  pin(root,'gold',yz,.572,-.199,.083,s*.452,s*.469)
 }
 // Armored central slider. The rearward tip rides under the open tail
 // fork and the folded prow conceals it in waist mode.
 plate(root,'dark',dorsal,[[-.19,.43],[.19,.43],[.149,-.416],[0,-.551],[-.149,-.416]],.114,.16,.092)
 for(let j=0;j<4;j++){
  const y=.28-.17*j,w=.16-.014*j
  plate(root,j===0?'brass':'iron',dorsal,[[-w,y+.044],[0,y-.003],[w,y+.044],[w,y-.046],[0,y-.099],[-w,y-.046]],.161,.199,.059)
 }
 // Neck cross sections, swept neck armor, beak with hooked tip and an
 // inset amber eye under a swept split crest. Local +Z faces up in flight.
 loft(neck,'cherry',axial,[[.084,0,0,.173,.084],[-.193,0,-.026,.201,.115],[-.62,0,-.073,.162,.133],[-.898,0,-.103,.17,.145],[-1.207,0,-.103,.111,.096]])
 loft(bill,'red',axial,[[.067,0,-.04,.111,.086],[-.113,0,-.001,.224,.155],[-.356,0,.005,.203,.132],[-.459,0,-.022,.108,.085]])
 for(const s of signs){
  const cheek=(y,z,x)=>[x*s,y,z]
  for(let k=0;k<3;k++){
   const y=-.154-.131*k
   plate(neck,'iron',cheek,[[y,.017],[y-.075,.002],[y-.128,-.087],[y-.085,-.077]],.194,.211)
  }
  plate(neck,'red',cheek,[[.02,.039],[-.301,.094],[-.735,.051],[-.977,-.077],[-.807,-.237],[-.21,-.216],[.049,-.095]],.111,.195,.095)
  plate(neck,'gold',cheek,[[-.101,-.098],[-.537,-.089],[-.943,-.156],[-.698,-.171],[-.237,-.145]],.195,.208)
  plate(neck,'black',cheek,[[-.665,-.143],[-.916,.001],[-1.123,.005],[-1.285,-.102],[-1.156,-.211],[-.834,-.214]],.099,.227,.14)
  pin(neck,'brass',cheek,-1.078,-.106,.094,.227,.242)
  plate(bill,'cherry',cheek,[[-.438,.049],[-.303,.106],[-.081,.125],[.128,.067],[.065,-.084],[-.17,-.135],[-.368,-.094]],.127,.23,.124)
  plate(bill,'black',cheek,[[-.393,.038],[-.07,.123],[-.114,-.022],[-.234,-.089],[-.332,-.067]],.232,.244)
  plate(bill,'palegold',cheek,[[-.351,.026],[-.097,.086],[-.186,-.026],[-.257,-.042]],.244,.254,.14)
  plate(bill,'gold',cheek,[[-.371,.069],[-.216,.149],[.045,.187],[.401,.196],[.077,.091],[-.201,.083]],.159,.25,.153)
  // Broad swept cheek fins meet the three gold ridges on the crest.
  const crown=(x,y,z)=>[x*s,y,z+.355*y]
  plate(bill,'red',crown,[[0,-.318],[.106,-.295],[.513,.873],[.094,.949],[0,.944]],.069,.172,.086)
  plate(bill,'gold',crown,[[.072,-.297],[.148,-.19],[.54,.889],[.45,.878],[.314,.654]],.157,.204,.123)
  plate(bill,'gold',crown,[[0,-.158],[.066,.041],[.045,.917],[0,.992]],.154,.23,.111)
  pin(bill,'iron',cheek,-.007,-.024,.073,.226,.256)
  pin(bill,'gold',cheek,-.007,-.024,.042,.257,.27)
 }
 loft(bill,'gold',axial,[[-.326,0,.022,.184,.098],[-.532,0,.016,.143,.089],[-.738,0,-.055,.058,.054],[-.823,0,-.145,.008,.023]])
 loft(bill,'black',axial,[[-.365,0,-.073,.158,.024],[-.641,0,-.092,.077,.027],[-.753,0,-.097,.041,.015]])
 loft(bill,'brass',axial,[[-.331,0,-.121,.154,.051],[-.534,0,-.134,.127,.042],[-.747,0,-.111,.025,.013]])
 plate(bill,'gold',xy,[[-.086,-.356],[-.067,-.087],[0,.182],[.067,-.087],[.086,-.356],[0,-.503]],.08,.182,.29)
 // Three-stage tail, its scissoring outer feathers rise over the
 // telescoping member. At full retraction all three slides nest.
 plate(tail,'gold',dorsal,[[0,.156],[.19,.014],[.176,-.151],[.249,-.331],[.18,-.533],[0,-.756],[-.18,-.533],[-.249,-.331],[-.176,-.151],[-.19,.014]],-.051,.052,.099)
 plate(tail,'brass',dorsal,[[0,.076],[.145,-.152],[.111,-.456],[0,-.647],[-.111,-.456],[-.145,-.152]],.052,.073)
 plate(tail,'palegold',dorsal,[[0,.03],[.098,-.154],[0,-.588],[-.098,-.154]],.073,.092,.13)
 for(const s of signs){
  const quill=get('swan_quill_'+s),frame=(x,y,d)=>[s*x,y,-d]
  plate(quill,'gold',frame,[[-.139,.064],[.143,.112],[.242,-.119],[.209,-.417],[.122,-.644],[-.092,-.895],[-.055,-.62],[-.129,-.333]],-.053,.067,.112)
  plate(quill,'palegold',frame,[[.019,.082],[.168,-.144],[.179,-.381],[.044,-.586],[.08,-.378]],.067,.094,.098)
  for(let j=0;j<3;j++){
   const y=-.157-.089*j
   plate(quill,'brass',frame,[[-.107,y],[.033,y+.084],[.036,y+.042],[-.101,y-.038]],.068,.083)
  }
  pin(quill,'brass',frame,0,0,.084,-.052,.122)
 }
 for(let i=0;i<3;i++){
  const slide=get('telescoping_vane_'+i)
  const w=.225-i*.022,d=.045-.042*i
  plate(slide,'gold',dorsal,[[-w,.081],[w,.081],[w*.86,-.539],[0,i===2?-1.152:-.689],[-w*.86,-.539]],d-.021,d+.017,.074)
  plate(slide,'palegold',dorsal,[[-.029,-.166],[0,-.244],[.029,-.166],[0,-.624]],d+.018,d+.021)
 }
 build()
 const update=()=>drives.forEach(f=>f())
 update()
 return update
}

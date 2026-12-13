import {foundry,xy,yz,zx} from './thunder-metal.js'

const signs=[-1,1],jade=0x046050,spinel=0x039174
const mirror=s=>(x,y,z)=>[s*x,y,z]
function strip(node,filter=()=>true){
 for(const m of node.children.slice())if(m.isMesh&&filter(m))m.removeFromParent()
}

// This is a single articulated mask. The oblique plates turn away from
// the muzzle so a side view has the same eye line as a front view.
function mask(node,{plate,loft,pin}){
 strip(node)
 loft(node,'black',xy,[[-.168,0,.044,.56,.28],[-.138,0,.052,.71,.368],[.12,0,.034,.765,.391],[.325,0,.02,.574,.312]])
 loft(node,jade,xy,[[.18,0,.219,.52,.207],[.375,0,.228,.439,.197],[.492,0,.237,.203,.094]])
 loft(node,'void',xy,[[.1,0,-.193,.41,.183],[.34,0,-.182,.37,.189],[.456,0,-.163,.316,.122]])
 loft(node,'brass',zx,[[-.846,.224,0,.049,.034],[-.504,.245,0,.166,.191],[-.269,.224,0,.164,.246]])
 loft(node,jade,xy,[[.299,0,-.312,.397,.107],[.44,0,-.323,.353,.123],[.547,0,-.307,.297,.072]])
 plate(node,'gold',xy,[[-.147,-.433],[0,-.485],[.147,-.433],[0,-.803]],.28,.411,.16)
 plate(node,'dark',xy,[[-.301,-.246],[.301,-.246],[.248,-.292],[-.248,-.292]],.436,.554,.092)
 for(const s of signs){
  const temple=(x,y,z)=>[s*x,y,z-.43*x]
  const face=(x,y,z)=>[s*x,y,z-.25*x]
  // Three separate blade courses over a dark stepped mane.
  plate(node,'brass',temple,[[.346,.297],[.852,.453],[.97,.07],[.89,-.215],[.304,-.287]],.253,.496,.05)
  plate(node,'black',temple,[[.385,.276],[.827,.378],[.926,.062],[.845,-.192],[.326,-.244]],.445,.534,.04)
  for(let i=0;i<3;i++){
   const h=.288-.173*i,r=[.878,.958,.906][i]
   plate(node,'gold',temple,[[.398,h-.061],[r-.082,h+.121],[r,h-.01],[.446,h-.167]],.519,.604-.013*i,.106)
  }
  plate(node,'dark',face,[[.042,.22],[.614,.355],[.443,.022],[.185,-.034],[.036,.012]],.28,.558,.075)
  plate(node,'void',face,[[.039,.222],[.578,.329],[.405,.035],[.171,.019],[.076,.077]],.532,.572)
  plate(node,'ruby',face,[[.087,.146],[.483,.261],[.367,.113],[.204,.079],[.121,.091]],.57,.591,.095)
  plate(node,'gold',face,[[0,.217],[.49,.373],[.715,.399],[.545,.272],[.054,.144],[0,.158]],.424,.628,.086)
  plate(node,'palegold',face,[[.01,.212],[.485,.36],[.633,.379],[.496,.327],[.026,.189]],.625,.634)
  plate(node,jade,face,[[.074,.07],[.21,.053],[.435,.099],[.492,-.012],[.263,-.102],[.109,-.04]],.353,.586,.106)
  plate(node,'brass',face,[[.277,-.024],[.462,.075],[.554,.012],[.503,-.144],[.354,-.161]],.339,.592,.185)
  pin(node,'black',face,.43,-.043,.061,.578,.606,8)
  pin(node,'gold',face,.43,-.043,.038,.604,.621,6)
  // An overhanging muzzle, a dark throat and a pair of swept metal canines.
  loft(node,'silver',zx,[[-.525,.569,s*.287,.012,.006],[-.308,.521,s*.343,.048,.039],[-.094,.457,s*.352,.085,.067],[-.056,.44,s*.355,.066,.05]])
  plate(node,'gold',face,[[0,-.018],[.178,.041],[.358,-.003],[.416,-.101],[.214,-.142],[.043,-.109]],.418,.653,.189)
  plate(node,'silver',face,[[.122,-.096],[.261,-.097],[.227,-.195],[.147,-.188]],.491,.571,.21)
 }
 loft(node,'black',xy,[[.469,0,.017,.152,.107],[.621,0,.023,.164,.095],[.692,0,.009,.106,.063]])
 plate(node,'gold',xy,[[-.104,.065],[.104,.065],[.038,-.042],[-.038,-.042]],.682,.707,.164)
 plate(node,'gold',xy,[[-.108,.305],[0,.396],[.108,.305],[0,.112]],.442,.637,.21)
}

function helm(node,{plate,loft,pin,shell}){
 strip(node)
 // Annular sectors leave a real cavity around the Warrior head and
 // a long opening at eye level. The crest travels with the shell.
 function course(key,offset,count,levels){
  const arc=(h,rx,rz,center,d=0)=>Array.from({length:count+1},(_,i)=>{
   const a=(i+offset)*Math.PI/12
   return [Math.sin(a)*(rx-d),h,center+Math.cos(a)*(rz-d)]
  })
  const rings=levels.map(([h,x,z,c,b])=>[...arc(h,x,z,c),...arc(h,x,z,c,b).reverse()])
  const profile=rings[0].map(([x,,z])=>[x,z])
  shell(node,key,rings,profile)
 }
 course('black',3,18,[[-.391,.863,.866,-.145,.163],[-.38,.864,.86,-.141,.164],[-.176,.793,.843,-.136,.13],[.069,.812,.878,-.133,.144]])
 course('void',3,18,[[-.404,.868,.875,-.146,.131],[-.387,.886,.879,-.145,.154]])
 course('dark',3,18,[[-.125,.806,.855,-.136,.091],[-.075,.824,.854,-.134,.065]])
 for(const s of signs){
  const cheek=(x,y,z)=>[s*x,y,z-.615*(x-.3)]
  const side=(y,z,x)=>[s*x,y,z]
  // The lower edge clears both the Dragon's ruby visor and jaw.
  plate(node,'dark',cheek,[[.274,-.545],[.683,-.438],[.834,.248],[.517,.245],[.32,-.049]],.674,.794,.072)
  plate(node,'gold',cheek,[[.291,-.526],[.694,-.419],[.826,.299],[.458,-.006],[.296,-.119]],.673,.851,.061)
  plate(node,'void',cheek,[[.347,-.457],[.648,-.381],[.762,.18],[.359,-.141]],.828,.857,.054)
  for(let i=0;i<3;i++){
   const a=i*.093-.415,b=i*.153-.345
   plate(node,'red',cheek,[[.389,a],[.609+.036*i,b],[.626+.036*i,b+.119],[.393,a+.073]],.85,.878,.105)
  }
  plate(node,'black',side,[[-.442,-.235],[-.443,.162],[-.23,.366],[.156,.267],[.077,-.31],[-.148,-.411]],.593,.837,.086)
  pin(node,'iron',side,-.183,.067,.169,.789,.854,12)
  pin(node,'brass',side,-.183,.067,.129,.851,.858,12)
  pin(node,'black',side,-.183,.067,.095,.854,.874,10)
  pin(node,'gold',side,-.183,.067,.034,.865,.887,6)
  for(let i=0;i<3;i++){
   let z=-.242-.078*i
   plate(node,'void',side,[[-.405,z],[-.312,z+.042],[-.312,z+.087],[-.405,z+.046]],.727,.872+.25*(z+.225))
  }
 }
 // Two sides meet at the center, but neither side fills the inside
 // of the helmet. The high return clears the top of the inner crown.
 for(let k=0;k<2;k++)course('black',12*k,12,[[.007,.851,.903,-.118,.115],[.049,.876,.917,-.12,.112],[.252,.823,.866,-.12,.075],[.446,.672,.738,-.103,.098],[.577,.438,.482,-.08,.11],[.642,.246,.256,-.05,.202]])
 loft(node,'black',zx,[[.605,-.05,0,.312,.296],[.646,-.05,0,.219,.217]])
 for(const s of signs){
  const brow=(x,y,z)=>[s*x,y,z-.29*x-.286*x*x]
  plate(node,'brass',brow,[[0,-.044],[.37,-.013],[.676,.283],[.512,.199],[.125,.134],[0,.235]],.755,.902,.048)
  plate(node,'gold',brow,[[0,.013],[.372,.149],[.576,.384],[.567,.187],[.384,.03],[0,-.016]],.784,.925,.048)
  plate(node,'gold',brow,[[.002,.013],[.304,.098],[.104,.319],[.002,.461]],.754,.907,.114)
  // Faceted ridge running from the brow, around the crown and down
  // to the rear armor. Each ring follows the eight measured meridians.
  const bridge=(a,w)=>[[.054,.875,.914,-.119],[.252,.823,.866,-.12],[.446,.672,.738,-.103],[.577,.438,.482,-.08],[.64,.241,.256,-.05]].map(([h,x,z,c])=>{
   return [[a-w,-.044],[a+w,-.044],[a+w,.012],[a+w*.8,.028],[a-w*.8,.028],[a-w,.012]].map(([b,d])=>[s*(x+d)*Math.sin(b),h,c+(z+d)*Math.cos(b)])
  })
  shell(node,0x333c4e,bridge(.747,.067))
  shell(node,0x343e4f,bridge(2.384,.084))
 }
 pin(node,'brass',xy,0,.139,.159,.706,.936,14)
 pin(node,'gold',xy,0,.139,.135,.923,.968,14)
 pin(node,'void',xy,0,.139,.089,.949,.975,12)
 pin(node,spinel,xy,0,.139,.057,.971,.982,12)
 pin(node,'brass',zx,0,0,.183,.618,.739,12)
 pin(node,'gold',zx,0,0,.211,.679,.704,14)
 plate(node,'gold',yz,[[.725,-.148],[.782,.159],[1.139,.194],[1.299,.132],[1.317,-.232],[1.095,-.731],[.807,-.978],[.263,-1.121],[-.068,-1.256],[.087,-1.054],[.46,-.889],[.74,-.636]],-.08,.08,.026)
 for(const s of signs){
  const frame=(y,z,x)=>[s*x,y,z]
  for(let j=0;j<2;j++){
   const d=.097*j
   plate(node,'brass',frame,[[1.063+d,-.218],[.872+d,-.605],[.696+d,-.817],[.35+d,-1.024],[.72+d,-.853],[.91+d,-.622],[1.109+d,-.219]],.079,.086)
  }
  pin(node,'brass',frame,.987,0,.205,.044,.117,16)
  pin(node,'gold',frame,.987,0,.176,.11,.136,16)
  pin(node,jade,frame,.987,0,.143,.123,.191,16)
  pin(node,spinel,frame,.987,0,.093,.189,.206,12)
 }
}

// The paw turns one quarter turn. Its top becomes the outside of the
// upper arm. A folding livery panel has its own position track between
// the paw skids, so its two flexible supports keep their stock drivers.
function shoulder(paw,side,{plate,loft,pin}){
 const panel=paw.getObjectByName('Lion_•_Gilt_panel_'+side)
 const flank=paw.getObjectByName('Lion_•_Flank_'+side)
 if(!panel||!flank)return
 strip(paw,m=>!m.userData.companion)
 strip(panel,m=>!m.name.includes('panel backing'))
 strip(flank)
 const h=mirror(side),rise=(z,x,y)=>[x*side,y,z],back=(x,y,z)=>[side*x,y,-z]
 const deck=(y,z,x)=>[side*x,y,z]
 const hull=[[.04,0,.051,.49,.404],[.283,0,.069,.604,.519],[.861,0,.006,.602,.531],[1.395,0,.018,.621,.512],[1.85,0,-.004,.603,.483],[2.056,0,-.118,.548,.361],[2.206,0,-.18,.512,.306]]
 loft(paw,'black',rise,hull)
 loft(paw,'void',rise,[[.724,0,.011,.601,.543],[.816,0,.004,.608,.542]])
 // Load-bearing track along the bottom of the animal paw.
 plate(paw,'void',deck,[[.247,-.482],[1.875,-.461],[2.133,-.349],[2.133,.349],[1.875,.461],[.247,.482]],-.289,-.5,.039)
 plate(paw,'dark',deck,[[.27,-.427],[.843,-.449],[.946,-.311],[.946,.311],[.843,.449],[.27,.427]],-.534,-.62,.076)
 for(let i=0;i<3;i++){
  const z=(i-1)*.366,tip=i===1?2.574:2.494
  loft(paw,'brass',rise,[[1.883,z,-.292,.164,.197],[2.307,z,-.312,.177,.239]])
  loft(paw,'gold',rise,[[2.199,z,-.305,.163,.236],[2.326,z,-.331,.174,.237],[tip-.053,z,-.46,.144,.148],[tip,z,-.48,.123,.091]])
 }
 // Outer deck. Slats sit inside a recessed trapezoidal intake.
 loft(paw,'dark',rise,[[-.111,0,.732,.411,.112],[.085,0,.621,.489,.207],[.488,0,.417,.526,.334],[.668,0,.345,.493,.327]])
 const grill=(y,z,x)=>deck(y,z,x-.149*y)
 plate(paw,'silver',grill,[[-.038,-.379],[.083,-.499],[.523,-.446],[.604,-.361],[.604,.361],[.523,.446],[.083,.499],[-.038,.379]],.713,.883,.063)
 for(const s of signs){
  plate(paw,'void',grill,[[.06,.081*s],[.144,.375*s],[.53,.33*s],[.53,.056*s]],.874,.909)
  for(let i=0;i<4;i++){
   const a=.148+i*.092
   plate(paw,'dark',grill,[[a,.098*s],[a+.021,.352*s],[a+.065,.342*s],[a+.046,.096*s]],.904,.926)
  }
 }
 plate(paw,'red',grill,[[-.118,-.347],[-.02,-.342],[.036,.342],[-.118,.342]],.73,.891,.079)
 plate(paw,'void',deck,[[.796,-.327],[1.323,-.336],[1.441,-.254],[1.441,.254],[1.323,.336],[.796,.327]],.49,.551)
 for(let i=0;i<4;i++){
  const h=.892+.133*i,z=.305-.016*i
  plate(paw,'dark',deck,[[h-.055,-z],[h+.017,-z],[h+.055,z],[h-.016,z]],.539,.603,.112)
 }
 const badge=(y,z,x)=>deck(y,z,x-.376*(y-1.613))
 plate(paw,'steel',badge,[[1.523,-.399],[1.904,-.352],[1.993,-.249],[1.993,.249],[1.904,.352],[1.523,.399]],.421,.591,.073)
 plate(paw,'void',badge,[[1.563,-.339],[1.874,-.299],[1.944,-.221],[1.944,.221],[1.874,.299],[1.563,.339]],.58,.601)
 plate(paw,'red',badge,[[1.607,-.291],[1.905,-.224],[1.905,.224],[1.607,.291]],.59,.621,.074)
 for(const f of [h,back]){
  pin(paw,'black',f,0,-.026,.392,.666,.704,14)
  pin(paw,'brass',f,0,-.026,.342,.687,.736,14)
  pin(paw,'void',f,0,-.026,.299,.724,.745,14)
  pin(paw,'cherry',f,0,-.026,.244,.74,.796,12)
  plate(paw,'red',f,[[-.187,.03],[-.065,.167],[.161,.097],[.195,-.11],[.028,-.207],[-.14,-.163]],.782,.824,.101)
  plate(paw,'gold',f,[[-.11,.059],[.132,.012],[.079,-.146]],.817,.835,.071)
 }
 // Rear beveled seam and dovetail. One broad return supports the heel.
 plate(paw,'black',back,[[-.541,.297],[-.351,1.842],[.019,2.225],[.49,1.642],[.71,.442],[.357,.117],[-.018,.508]],.414,.686,.095)
 plate(paw,'brass',back,[[-.406,.5],[-.27,1.8],[.017,2.089],[.409,1.536],[.586,.481],[.321,.223],[.062,.541]],.664,.704,.037)
 plate(paw,'black',back,[[-.352,.614],[-.24,1.694],[.036,1.955],[.367,1.488],[.529,.544],[.327,.304],[.082,.594]],.693,.738)
 plate(paw,'gold',back,[[-.132,.572],[-.168,.913],[.032,1.915],[.227,1.531],[.095,1.615]],.73,.768)
 for(let j=0;j<3;j++){
  const y=.738+j*.219
  plate(paw,'brass',back,[[.034,y],[.401,y+.092],[.384,y+.179],[.051,y+.068]],.73,.76)
 }
 pin(paw,'dark',back,.042,1.586,.067,.754,.78,6)
 pin(paw,'steel',back,.042,1.586,.039,.765,.79,6)
 plate(flank,'dark',h,[[-.536,-.563],[-.479,.657],[-.159,1.176],[.375,.856],[.546,-.516],[.267,-.647]],-.24,.068,.067)
 plate(flank,'silver',h,[[.278,-.62],[.473,-.345],[.743,-.544],[.684,-.89],[.503,-.969],[.296,-.841]],-.02,.119,.079)
 plate(flank,'dark',h,[[.448,-.617],[.508,-.527],[.674,-.603],[.618,-.832],[.515,-.882],[.399,-.811]],.113,.133)
 for(let i=0;i<3;i++){
  let x=.465+i*.054
  plate(flank,'iron',h,[[x,-.781],[x+.025,-.789],[x+.062,-.636],[x+.031,-.622]],.129,.152)
 }
 // A swept central ridge and nested chevrons replace flat gold decals.
 plate(panel,'black',h,[[-.526,-.507],[-.472,.437],[-.269,1.013],[.065,1.296],[.45,.992],[.537,-.408],[.198,-.631]],-.028,.147,.06)
 plate(panel,'gold',h,[[-.476,.045],[-.418,.502],[-.26,.978],[.068,1.232],[.415,.916],[.472,.031],[.302,-.084]],.119,.203,.054)
 plate(panel,'black',h,[[-.424,.11],[-.213,.923],[.068,1.142],[.369,.886],[.414,.082],[.263,-.003]],.19,.222,.047)
 plate(panel,'brass',h,[[-.007,.14],[-.188,.287],[.05,1.173],[.292,.766],[.136,.734]],.204,.286,.083)
 plate(panel,'gold',h,[[-.016,.205],[-.133,.327],[.054,1.117],[.209,.811],[.114,.814]],.277,.311,.123)
 for(let i=0;i<3;i++){
  const y=.218+.201*i,x=.414-.014*i
  plate(panel,'brass',h,[[.036,y-.055],[x,y+.146],[x-.007,y+.232],[.047,y+.042]],.204,.249)
 }
 plate(panel,'gold',h,[[-.503,-.273],[-.41,-.037],[.075,.172],[.554,-.136],[.44,-.418],[-.084,-.592],[-.426,-.459]],.075,.26,.094)
 plate(panel,'void',h,[[-.406,-.231],[-.317,-.083],[.056,.072],[.448,-.155],[.369,-.35],[-.075,-.494],[-.361,-.393]],.251,.276)
 for(let i=0;i<3;i++){
  const a=-.397+i*.118
  plate(panel,'brass',h,[[-.292,a],[.205+.023*i,a+.109],[.322,a+.188],[-.301,a+.079]],.268,.312,.071)
 }
 pin(panel,'dark',h,.057,.799,.079,.261,.326,8)
 pin(panel,'silver',h,.057,.799,.044,.318,.337,6)
}

function reshape(mesh,callback){
 const g=mesh.geometry,p=g.attributes.position
 for(let i=0;i<p.count;i++)p.setXYZ(i,...callback(p.getX(i),p.getY(i),p.getZ(i)))
 p.needsUpdate=true
 g.computeVertexNormals()
 g.computeBoundingBox()
 g.computeBoundingSphere()
}
function remill(mesh,x,y,z){
 // Bake the dimensions once into this casting. The finger rigs and
 // shutters keep rigid, unscaled transforms in every pose.
 mesh.geometry=mesh.geometry.clone()
 mesh.geometry.scale(x,y,z)
}
function glove(node,s,edition,{plate,pin}){
 strip(node,m=>m.name.includes('• cuff '))
 const wrist=node.getObjectByName(s===1?'Wrist_L':'Wrist_R')
 if(edition==='Classic')for(const m of node.getObjectByName('Lion shutter hinge '+s)?.children||[]){
  if(m.name.includes('shutter carrier'))remill(m,.818,1,1)
 }
 if(wrist&&edition!=='Classic'&&wrist.getObjectByName(s===1?'Lion_•_Radial001':'Lion_•_Radial')){
  const span=1.154
  wrist.traverse(o=>{
   if(o!==wrist)o.position.multiplyScalar(span)
   if(o.isMesh){
    remill(o,span,span,span)
    if(o.material.name==='dark'){
     const metal=o.material.clone()
     metal.color.setHex(0x7d8b98)
     metal.roughness=.41
     metal.metalness=.91
     o.material=metal
    }
   }
  })
  // The stowed glove now occupies more space. Widen both cheek runners,
  // deepen the carrier and give the lid a matching lip. Rotation centers,
  // folding angles and timing remain on the original joints.
  const hinge=node.getObjectByName('Lion shutter hinge '+s)
  if(hinge)for(const o of hinge.children){
   if(o.name.includes('leaf')){
    o.position.y*=1.105
    for(const m of o.children){
     m.position.x*=1.044
     remill(m,1.044,1,1.166)
    }
   }else if(o.name.includes('cheek tie')){
    o.position.y*=1.105
    o.position.z*=1.166
    remill(o,1,1,1.166)
   }else if(o.name.includes('cheek')){
    o.position.z*=1.166
    for(const m of o.children)remill(m,1.055,1.105,1)
   }else if(o.isMesh)remill(o,.915,1.105,1.166)
  }
 }
 for(const m of node.children){
  if(!m.isMesh||m.userData.companion)continue
  reshape(m,(x,y,z)=>{
   const t=Math.max(0,1-Math.abs(y+1.245)*1.412)
   const f=1-.149*t
   return [x*f,y-.048*Math.max(0,(y+.38)/.424),z*(.34+.66*f)]
  })
 }
 const h=mirror(s)
 const panel=(x,y,z)=>h(x,y+.129,z+.053*y)
 plate(node,'dark',panel,[[-.402,-.783],[.389,-.782],[.416,-1.111],[.302,-1.498],[.147,-1.588],[-.242,-1.511],[-.388,-1.28]],.41,.659,.103)
 plate(node,'black',panel,[[-.342,-.846],[.335,-.846],[.374,-1.17],[.245,-1.469],[-.217,-1.474],[-.344,-1.274]],.631,.683,.064)
 plate(node,'iron',panel,[[-.262,-1.08],[.278,-1.046],[.251,-1.236],[.141,-1.391],[-.164,-1.413],[-.249,-1.304]],.667,.714,.082)
 plate(node,'void',panel,[[-.21,-1.109],[.226,-1.08],[.21,-1.219],[.127,-1.36],[-.124,-1.375],[-.212,-1.274]],.697,.726)
 for(let j=0;j<3;j++){
  const y=-1.187-.078*j,x=.171-j*.024
  plate(node,j===0?'brass':'dark',panel,[[-x,y],[x,y+.034],[x,y+.07],[-x,y+.039]],.721,.766,.06)
 }
 for(let i of signs){
  pin(node,'iron',panel,.254*i,-.956,.034,.674,.692,6)
  pin(node,'void',panel,.254*i,-.956,.018,.69,.696,6)
 }
 plate(node,'cherry',panel,[[-.286,-.66],[.072,-.475],[.329,-.492],[.316,-.689],[-.357,-.756]],.511,.65,.076)
 plate(node,'red',panel,[[-.245,-.666],[.089,-.521],[.311,-.538],[.317,-.617],[-.246,-.721]],.64,.669,.042)
 plate(node,'gold',panel,[[-.286,-1.387],[-.241,-1.456],[.147,-1.511],[.253,-1.466],[.108,-1.464]],.581,.684)
 for(const i of signs){
  const flank=(y,z,x)=>[x*i,y,z]
  plate(node,'black',flank,[[-.613,-.171],[-.441,.217],[-.876,.387],[-1.467,.225],[-1.502,-.069],[-1.176,-.338]],.298,.544,.081)
  plate(node,'dark',flank,[[-.667,-.112],[-.55,.164],[-.928,.316],[-1.342,.218],[-1.366,-.047],[-1.147,-.251]],.515,.558,.061)
  pin(node,'void',flank,-1.119,.071,.161,.519,.574,10)
  pin(node,'iron',flank,-1.119,.071,.118,.567,.583,10)
  pin(node,'black',flank,-1.119,.071,.056,.576,.59,6)
 }
}
function breast(node,{plate,pin}){
 // Keep the jewel, socket, folded underside and hinge bores intact.
 // The change in section begins outside its retaining ring.
 for(const m of node.children)if(m.isMesh&&!m.userData.companion){
  if(m.material.name.startsWith('emerald')){
   m.material=m.material.clone()
   m.material.color.setHex(0x0c684a)
   m.material.metalness=.676
   m.material.roughness=.206
   m.material.emissive.setHex(0x01261b)
   m.material.emissiveIntensity=.23
  }
  reshape(m,(x,y,z)=>{
   const a=Math.min(1,Math.max(0,(-y+.24)/1.19))
   const w=Math.min(1,Math.max(0,(Math.abs(x)-.734)*1.45))
   const cheek=Math.max(0,Math.min(1,(z-.005)*2.26))
   const lip=Math.max(0,Math.min(1,(1.39-Math.abs(x))*2.35))
   const relief=Math.max(0,Math.min(1,(1.604-z)*3.46))*lip
   const cap=Math.max(0,(y-.402)*.286)*relief
   return [x-Math.sign(x)*w*a*cheek*.21,y-cap,z+.058*w*cheek*(1-a)]
  })
 }
 for(const s of signs){
  const upper=(x,y,z)=>[s*x,y,z-.169*(x-1)-.481*(y-.575)**2]
  const returnEdge=(x,y,z)=>[s*x,y,z+.211*(y+.469)-.087*(x-.912)]
  const flank=(x,y,z)=>[s*x,y,z-.022*(x-.65)]
  plate(node,'dark',upper,[[.667,.678],[.853,.897],[1.185,.906],[1.317,.548],[1.231,.157],[1.037,.122]],1.437,1.721,.043)
  plate(node,'black',upper,[[.716,.664],[.857,.858],[1.146,.851],[1.286,.533],[1.201,.185],[1.064,.164]],1.697,1.748,.062)
  plate(node,'void',upper,[[.863,.593],[.932,.746],[1.135,.733],[1.211,.563],[1.159,.339],[1.029,.341]],1.728,1.767,.052)
  for(let i=0;i<3;i++){
   let x=.952+.084*i,y=.682-.019*i
   plate(node,'iron',upper,[[x-.026,y],[x+.024,y],[x+.105,y-.187],[x+.062,y-.21]],1.688,1.788,.105)
  }
  pin(node,'steel',upper,1.119,.819,.029,1.71,1.762,6)
  plate(node,'dark',returnEdge,[[.423,-.623],[.713,-.285],[1.246,-.302],[.953,-.677],[.813,-.902],[.594,-.888]],1.41,1.706,.068)
  for(let i=0;i<2;i++){
   const x=.46+.187*i
   plate(node,'gold',returnEdge,[[x,-.731],[x+.296,-.327],[x+.485,-.347],[x+.268,-.647],[x+.116,-.882],[x-.01,-.882]],1.667,1.739,.062)
  }
  plate(node,'black',flank,[[.027,-.721],[.296,-.622],[.47,-.75],[.425,-.955],[.026,-.95]],1.417,1.635,.064)
  plate(node,'brass',flank,[[.033,-.817],[.283,-.708],[.372,-.748],[.041,-.92]],1.623,1.658,.053)
  const side=(y,z,x)=>[s*(x+.668*y+.186-.103*z),y,z]
  plate(node,'black',side,[[-.397,.286],[-.416,.877],[-.654,1.317],[-.921,.818],[-.921,.337]],1.544,1.632,.083)
  plate(node,'brass',side,[[-.44,.354],[-.487,.879],[-.64,1.139],[-.863,.763],[-.841,.388]],1.586,1.663,.046)
  plate(node,'void',side,[[-.492,.378],[-.533,.855],[-.65,1.039],[-.812,.759],[-.783,.388]],1.65,1.685,.073)
  for(let i=0;i<4;i++){
   const z=.378+.116*i
   plate(node,'iron',side,[[-.546,z+.043],[-.583,z+.108],[-.758,z+.07],[-.741,z]],1.683,1.708,.067)
  }
 }
}
export function refineLion(root,edition,unit){
 const lion=root.getObjectByName('Lion')
 const crown=root.getObjectByName('Lion_•_Crown')
 if(!lion&&!crown)return
 const forge=foundry(edition)
 if(crown)helm(crown,forge)
 if(lion){
  const chin=lion.getObjectByName('Lion_•_Chin')
  if(chin)mask(chin,forge)
  breast(lion,forge)
  for(const s of signs){
   const paw=root.getObjectByName('Lion_•_Paw_'+s)
   if(paw)shoulder(paw,s,forge)
   const gauntlet=root.getObjectByName("Lion_•_Gauntlet_"+s)
   if(gauntlet)glove(gauntlet,s,edition,forge)
  }
 }
 forge.build()
}

import {foundry,xy,yz} from './thunder-metal.js'
import {MathUtils} from 'three'

// The chassis tips through 90° to form a boot. Preserve the inner bearing,
// rear keel, trunnion and swept socket. Shape the outer castings around
// these fixed parts in their actual local coordinates, including pinstripes.
function shape(parent,profile){
 for(const child of parent.children){
  if(!child.isMesh)continue
  const g=child.geometry,p=g.attributes.position
  for(let i=0;i<p.count;i++)p.setXYZ(i,...profile(p.getX(i),p.getY(i),p.getZ(i)))
  p.needsUpdate=true
  g.computeVertexNormals()
  g.computeBoundingBox()
  g.computeBoundingSphere()
 }
}
const smooth=MathUtils.smoothstep
function sideWidth(y){
 return .09*smooth(y,.227,1.164)+.018*smooth(y,2.427,3.052)
}
const shank=(x,y,z)=>[x-Math.sign(x)*smooth(Math.abs(x),.659,.786)*sideWidth(y),y,z]
const toe=(x,y,z)=>{
 const r=Math.max(0,z-.184)/2.051
 return [x*(1-.134*r),y,z+.163*r]
}

export function refineBoot(base,edition,scene){
 const name=base.name,griff=name==='Griffin'
 const node=id=>scene.getObjectByName(name+'_•_'+id)
 const neck=node('lift_neck'),head=node('level_head'),shin=node('raise_chassis')
 const paint=griff?'yellow':'blue',shadow=griff?'amber':'navy',edge=griff?'gold':'azure',trim=griff?'silver':'gold'
 const {loft,pin,plate,build}=foundry(edition)
 const axial=(x,z,y)=>[x,y,z]
 shape(base,toe)
 shape(shin,shank)
 // Connect the original movable throat grille back to the neck.
 const throat=node('throat')
 if(throat)loft(throat,shadow,axial,[[-.375,0,-.039,.314,.026],[-.136,0,-.03,.331,.071],[.354,0,-.017,.277,.139],[.633,0,.032,.192,.129]])
 // Heads are complete articulated modules, with the original jaw and
 // neck hinge envelope. Local -Y is forward, +Z is the top of the skull.
 for(const o of [...head.children])if(o.isMesh&&!o.name.endsWith('_•_throat')){
  o.removeFromParent()
  o.geometry.dispose()
 }
 const width=griff?.293:.23
 const length=griff?.872:.966
 loft(head,paint,axial,[[.488,0,.002,.265,.219],[.241,0,.021,.408,.332],[-.046,0,.018,.387,.341],[-.331,0,.022,.309,.219],[-.679,0,.004,width,.175],[-length+.05,0,-.029,width*.879,.129]])
 loft(head,'black',axial,[[-.224,0,-.185,.234,.114],[-.56,0,-.214,width-.017,.067],[-length+.038,0,-.153,width*.743,.051]])
 loft(head,shadow,axial,[[-.044,0,-.175,.34,.117],[-.39,0,-.273,.29,.112],[-.694,0,-.284,width,.068],[-length+.064,0,-.216,width*.716,.041]])
 // Shaped muzzle and nostril inlets. Each muzzle follows the geometry
 // of its own animal when it becomes the knee guard.
 loft(head,griff?'amber':'dark',axial,[[-length+.29,0,-.017,width-.031,.142],[-length+.113,0,-.011,width+.034,.168],[-length,0,-.031,width*.82,.104]])
 loft(head,paint,axial,[[-.113,0,.268,.256,.093],[-.398,0,.187,.191,.101],[-length+.267,0,.135,.085,.066],[-length+.04,0,.072,.077,.044]])
 plate(head,trim,yz,[[-.628,.169],[-.198,.329],[.155,.397],[.348,.304],[.123,.241],[-.176,.184]],-.083,.083,.113)
 // Unicorn's tapering lance is continuous with the forehead plate.
 // Griffin has a backward swept, silver, banded horn and two sabres.
 if(!griff){
  loft(head,'gold',xy,[[.268,0,-.096,.108,.117],[.394,0,-.097,.115,.099],[.491,0,-.114,.094,.09],[.873,0,-.244,.014,.015]])
  pin(head,'brass',xy,0,-.092,.128,.33,.392)
  plate(head,'red',yz,[[.048,.388],[.236,.514],[.576,.562],[.411,.472],[.258,.307],[.132,.328]],-.053,.053,.114)
 }else{
  loft(head,'silver',axial,[[-.097,0,.301,.136,.13],[.173,0,.443,.147,.141],[.536,0,.496,.091,.091],[1.038,0,.369,.012,.024]])
  for(let i=0;i<3;i++)pin(head,'iron',axial,0,.462+.017*i,.155-.014*i,.179+.116*i,.206+.116*i)
 }
 for(const s of [-1,1]){
  const f=(y,z,x)=>[x*s,y,z]
  // Heel carrier under the original return roller, visible when
  // the skids have rotated through 90 degrees.
  plate(shin,'dark',f,[[.03,-.244],[.213,-.264],[.185,-.745],[.13,-.795],[.049,-.761]],.551,.643,.079)
  // Sloping cheek breaks and inward-facing lenses remain visible from
  // in front. The visor roof overshoots the lens on all three edges.
  const cheek=(y,z,x)=>f(y,z,x+.226*Math.min(0,y+.026))
  plate(head,shadow,cheek,[[-.49,.044],[-.205,.262],[.151,.288],[.339,.199],[.273,-.163],[-.086,-.27],[-.323,-.183]],.268,.43,.097)
  plate(head,'void',cheek,[[-.426,.056],[-.225,.221],[.139,.267],[.075,.049],[-.113,-.047],[-.311,-.024]],.398,.456)
  plate(head,'ruby',cheek,[[-.355,.074],[-.206,.151],[.043,.203],[-.066,.063],[-.175,.035]],.456,.462,.162)
  plate(head,trim,cheek,[[-.47,.099],[-.188,.325],[.123,.364],[.267,.264],[-.168,.196]],.334,.488,.107)
  plate(head,paint,cheek,[[-.472,.017],[-.255,-.055],[-.056,-.077],[.136,.03],[.07,-.159],[-.16,-.249],[-.371,-.133]],.391,.459,.132)
  // A real stepped axle replaces the floating washers at the temple.
  plate(head,paint,f,[[.053,-.144],[.079,.191],[.28,.269],[.568,.122],[.475,-.181],[.227,-.23]],.311,.461,.143)
  pin(head,'black',f,.258,-.023,.149,.459,.489,10)
  pin(head,trim,f,.258,-.023,.111,.489,.516,10)
  pin(head,'iron',f,.258,-.023,.066,.516,.528,6)
  plate(head,paint,f,[[.139,.132],[.326,.064],[.475,.17],[.621,griff?.307:.598],[.348,.38]],.246,.421,.096)
  plate(head,shadow,f,[[.267,.183],[.391,.136],[.557,griff?.262:.493],[.397,.287]],.421,.438)
  plate(head,'dark',f,[[-length+.016,.024],[-length+.093,.121],[-length+.26,.096],[-length+.168,-.092],[-length+.069,-.079]],width-.076,width+.039,.104)
  plate(head,'void',f,[[-length+.031,.029],[-length+.119,.076],[-length+.204,.06],[-length+.137,-.027],[-length+.062,-.029]],width+.039,width+.048)
  if(griff){
   plate(head,'brass',f,[[-.822,-.047],[-.69,.027],[-.475,-.042],[-.539,-.171],[-.748,-.242],[-.843,-.184]],.225,.367,.115)
   loft(head,'white',xy,[[-.093,s*.328,-.722,.072,.091],[-.266,s*.357,-.73,.068,.084],[-.505,s*.411,-.801,.044,.054],[-.748,s*.506,-.91,.009,.009]])
  }else{
   plate(head,'silver',f,[[-.84,-.071],[-.558,-.02],[-.396,-.071],[-.542,-.143],[-.779,-.135]],.169,.279,.134)
   plate(head,'azure',f,[[.349,.049],[.639,.168],[.526,-.031],[.371,-.102]],.31,.404,.096)
  }
  // The paired nostril sockets follow the sloped front of each nose.
  const nose=(x,z,d)=>[s*x,d,z]
  plate(head,'void',nose,[[width*.16,-.036],[width*.39,.015],[width*.706,.007],[width*.622,-.076],[width*.24,-.088]],-length+.018,-length-.018,.121)
  plate(head,'iron',nose,[[width*.186,-.033],[width*.356,.019],[width*.698,.017],[width*.468,-.011]],-length-.018,-length-.027)
  // A lateral brace joins the cheek bearing to the damper. Stay clear
  // of the hinge circle and of the boot socket when the neck retracts.
  plate(neck,'dark',f,[[.353,.114],[.677,.039],[1.202,.115],[1.378,.292],[.986,.333],[.628,.273]],.412,.484,.086)
  plate(neck,edge,f,[[.466,.13],[.696,.087],[1.228,.208],[1.112,.239],[.713,.179]],.484,.508)
  for(let i=0;i<3;i++)plate(neck,'iron',f,[[.849+i*.111,.133+i*.017],[.897+i*.111,.146+i*.019],[.854+i*.111,.27+i*.02],[.804+i*.111,.253+i*.018]],.484,.534)
  // Cut-back front return and vented ankle. The old inside jamb and
  // external stripe share their vertex coordinates with these rails.
  const trimPlane=(x,y,z)=>shank(s*x,y,z)
  plate(shin,'dark',trimPlane,[[.50,1.55],[.692,1.338],[.854,1.479],[.847,2.867],[.722,3.025],[.555,2.868]],.628,.883,.061)
  plate(shin,paint,trimPlane,[[.612,1.694],[.785,1.596],[.79,2.812],[.699,2.935],[.609,2.815]],.883,.941,.094)
  plate(shin,'black',trimPlane,[[.648,1.804],[.736,1.739],[.744,2.546],[.682,2.667]],.942,.963)
  // Stepped steel toe cap. The landing plane and axle stay fixed.
  const hood=(x,z,d)=>toe(s*x,-.086-.383*(z-1.198)+d,z)
  plate(base,'dark',hood,[[.348,1.145],[.543,1.081],[.835,1.121],[.823,1.766],[.643,2.051],[.39,1.969]],-.121,.107,.092)
  plate(base,paint,hood,[[.43,1.203],[.729,1.205],[.748,1.669],[.612,1.921],[.467,1.835]],.107,.141,.084)
  for(let i=0;i<3;i++)plate(base,'black',hood,[[.481,1.30+.123*i],[.681,1.342+.123*i],[.685,1.398+.123*i],[.482,1.355+.123*i]],.141,.157)
 }
 build()
}

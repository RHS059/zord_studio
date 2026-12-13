import * as T from 'three'
import {group,scalePath,ease,H} from './mastodon-tools.js'
import {hand} from './mastodon-hand-assembly.js'
import {buildLeg} from './mastodon-leg.js'

// Each M is fixed to a complete side shield. The two cheeks pivot on
// a cross shaft while the sloped roof stays with the silver socket.
// The radiused inner corners clear both the hinge and the wing louvers.
function hood(arm,id,tools){
 const {box,shell,drum,face}=tools
 const cap=group(arm,id+' shoulder hood')
 for(const side of [-1,1]){
  const flank=face(cap,side,id+' escutcheon',side*.607)
  const mirror=path=>path.map(([x,y])=>[(x*.92+.086)*side,y+.017])
  const outline=mirror([[-.779,.188],[-.443,.604],[.737,.61],[.862,.46],[.862,-.22],[-.313,-.551],[-.569,-.463],[-.716,-.284],[-.771,-.105]])
  shell(flank,'inset',0,0,-.046,outline,.184,.019)
  shell(flank,'lacquer',0,0,.019,scalePath(outline,.99),.109,.03)
  const emblem=group(flank,id+' enamel',0,0,.0505)
  const badge=mirror([[-.723,.17],[-.401,.546],[.791,.541],[.797,-.177],[-.451,-.455]])
  shell(emblem,'abyss',0,0,.047,badge,.048,.016)
  shell(emblem,'brass',0,0,.079,scalePath(badge,.945),.036,.009)
  const letter=mirror([[-.59,.137],[-.394,.331],[.511,.326],[.673,-.137],[.372,-.214],[.24,.141],[.198,.135],[.317,-.226],[.038,-.295],[-.131,.108],[-.175,.112],[-.016,-.31],[-.352,-.391]])
  for(const [i,key] of ['inset','border','red'].entries()){
   shell(emblem,key,0,0,.104+i*.021,scalePath(letter,[1.112,1.056,.963][i]),.028,.005)
  }
 }
 box(arm,'lacquer',0,.491,.13,.925,.262,1.202,.031,.095)
 for(const a of [-1,1]){
  box(arm,'crown',a*.232,.624,.092,.434,.046,.682,.008)
  box(arm,'lacquer',0,.355,a*.623,.924,.204,.449,.023,.043).rotation.x=a*.514
 }
 for(let i=0;i<4;i++)box(arm,'inset',0,.651,-.091+.111*i,.741,.024,.039,.002,.004)
 return cap
}
export function buildArm(cradle,s,tools,material){
 const {box,drum,face,pin,shell}=tools
 const id=s>0?'Left':'Right'
 // This is the longitudinal hinge visible on the outer lower edge of
 // each striped half. Its distance from the centerline never changes.
 const wing=group(cradle,id+' wing',s*1.408,0,0)
 // A continuous web passes over the two front piston heads. The raised
 // sill and louvers lie outside the sweep of the eccentric rotor above.
 box(wing,'lacquer',-s*.754,.122,0,1.25,.035,1.844,.005,.029)
 box(wing,'iron',-s*1.28,.008001,.81,.135,.224,.194,.006,.013)
 // Low latch for the arm cut. It touches the Bear's fixed haunch
 // at the forward stop and stays there through the final swivel.
 box(wing,'iron',-s*.570,.008001,-.208,.112,.224,.06,.006,.007)
 box(wing,'crown',-s*.722,.203,.587,1.125,.133,.572,.014,.053)
 box(wing,'iron',-s*.286,.228,-.668,.262,.178,.417,.012)
 box(wing,'socket',-s*.726,.271,.586,.919,.053,.481,.008,.046)
 for(let i=-2;i<=2;i++)box(wing,'iron',-s*.726,.302,.591+i*.085,.684,.035,.049,.005)
 box(wing,'lacquer',-s*.091,.207,.009,.183,.154,1.814,.012,.024)
 const trim=face(wing,s,id+' wing trim',0,.158,0)
 box(trim,'red',0,.051,.013,1.714,.142,.028,.004)
 box(trim,'brass',0,.052,.032,1.71,.104,.024,.004)
 for(const z of [-.729,0,.729]){
  box(wing,'lacquer',-s*.098,.099,z,.173,.123,.268,.011)
  drum(wing,'socket',0,0,z,.124,.316)
  drum(wing,'iron',0,0,z,.129,.092)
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
 const cap=hood(arm,id,tools)
 box(arm,'socket',0,0,0,.927,.997,1.251,.039,.181)
 drum(arm,'iron',0,0,0,.367,.9384,'x')
 drum(arm,'socket',0,-.45,0,.389,.193,'y')
 drum(arm,'steel',0,-.559,0,.262,.0826,'y')
 // Paired front sockets seen immediately after the mask is removed.
 box(arm,'iron',0,-.051,.699,.897,1.066,.417,.04,.126)
 box(arm,'nickel',0,-.066,.907,.819,.873,.143,.029,.098)
 box(arm,'inset',0,-.057,.987,.366,.325,.044,.007,.035)
 for(const a of [-1,1])box(arm,'red',a*.083,-.062,1.016,.127,.241,.092,.01,.013)
 const upper=group(arm,id+' biceps')
 box(upper,'steel',0,-.037,-.978,.841,.784,1.111,.038,.128)
 box(upper,'iron',0,-.048,-1.082,.875,.829,.116,.018,.111)
 for(const a of [-1,1]){
  box(upper,'silver',a*.347,-.112,-1.177,.186,.681,.456,.019,.077)
  box(upper,'nickel',0,a*.381-.063,-1.202,.508,.073,.311,.014)
 }
 // The arm bends at the silver block before the shared gold-disc
 // rotary cuff exchanges the folded hand and the rear stamping foot.
 const flex=group(arm,id+' elbow',0,0,-1.547)
 const hinge=group(flex,id+' rear leg hinge',0,-.095,-.695)
 // A silver fork wraps around the cuff's open pocket. Bend on the
 // vertical pin, and swing the entire pocket on the transverse pins.
 drum(arm,'steel',0,-.038,-1.547,.15,.781,'y')
 for(const a of [-1,1]){
  const y=a<0?-.565:.439
  drum(flex,'iron',0,a<0 ? -.5325 : .4305,0,.148,a<0 ? .207 : .151,'y')
  box(flex,'nickel',0,y,a<0?.096:-.045,1.519,.117,.137,.019,.036)
  box(flex,'steel',a*.768,-.056,-.026,.108,1.068,.256,.013,.036)
  box(flex,'inset',a*.768,-.093,-.394,.092,.258,.76,.013,.036)
  drum(hinge,'iron',a*.70375,0,0,.107,.0369,'x')
  drum(hinge,'steel',a*.8215,0,0,.087,.0153,'x')
 }
 const lower=group(hinge,id+' forearm',0,-.255,-.016)
 const profile=[[-.673,-.733],[-.668,.312],[-.43,.476],[.392,.491],[.707,.306],[.706,-.737],[.23,-.815],[-.317,-.816]]
 for(const side of [-1,1]){
  const cheek=face(lower,side,id+' cuff wall',side*.601)
  shell(cheek,'lacquer',0,0,0,profile,.128,.019)
  shell(cheek,'crown',0,0,.061,scalePath(profile,.938),.046,.011)
  box(cheek,'inset',0,.051,.079,.584,.167,.029,.013)
  box(cheek,'nickel',-.046,.066,.099,.383,.062,.012,.006)
  for(let i=-1;i<=1;i++)box(cheek,'inset',i*.157,-.088,.087,.104,.043,.022,.005)
  box(cheek,'red',.012,-.432,.107,1.323,.332,.047,.007)
  box(cheek,'brass',.011,-.433,.136,1.321,.239,.036,.006)
  drum(cheek,'inset',0,-.672,.122,.244,.113)
  drum(cheek,'nickel',0,-.672,.18,.193,.043)
  drum(cheek,'brass',0,-.672,.214,.144,.029)
  pin(cheek,-.448,.322,.093)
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
 const wrist=group(wristAxis,id+' wrist slide',-s*.031,.07,-.31873)
 const fingers=hand(s,material)
 // The source study faces its palm along +Y and the terminal cuff
 // converts that direction to outboard. Mirror the palm plane once at
 // assembly, preserving thumb-forward +Z and finger length on both sides.
 fingers.root.scale.y=-1
 fingers.root.scale.multiplyScalar(.783)
 fingers.root.userData.insert=true
 wrist.add(fingers.root)
 const pad=group(drumAxis,id+' silver foot return',0,-.172,0)
 const rear=buildLeg(pad,s,false,tools,0,0,0)
 function set(t,tank,opts,gait,stride,squat){
  const open=ease(t,.32,.55),toTank=ease(t,.55,.78)
  const toArms=tank?0:ease(t,.781,.993)
  const settle=tank?0:ease(t,.875,1)
  wing.rotation.z=-s*H*open
  turn.rotation.y=s*H*(toTank+toArms)
  swivel.rotation.set(-(opts.lift??.08)*settle,0,s*(opts.bend??.194)*settle,'ZXY')
  cap.rotation.x=H*ease(t,.44,.706)-.17*settle
  hinge.rotation.x=H*ease(t,.16,.32)
  flex.rotation.y=tank?0:s*(-.61*Math.sin(toArms*Math.PI)*(1-settle)+(opts.elbow??-.246)*settle)
  // Pivot both halves together. The silver heel rotates up into the
  // open pocket as the hand comes out, about one fixed axis and with
  // no change in the distance between their two mounts.
  const exchange=tank?0:ease(t,.817,.985)
  drumAxis.rotation.x=Math.PI*exchange
  // In the forward configuration the palm remains inside the cuff.
  // Only release the fingers once the wrist has actually swung out.
  fingers.set(tank?1:1+((opts.curl??1)-1)*ease(t,.971,1))
  rear.set(gait,stride,squat+(tank?0:.445*ease(t,.751,.814)))
 }
 return {set,wing,socket,arm,lower,wrist,sole:rear.sole,hood:cap}
}

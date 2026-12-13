import * as T from 'three'
import {group,H} from './mastodon-tools.js'

// Sections are drawn in the side elevation of the standing animal.
// The first coordinate runs towards the trunk, the second is height
// above the sole. A stamping stroke translates this entire casting.
export function buildLeg(parent,s,front,tools,x,y,z){
 const {box,drum,shell,mesh}=tools
 const name=front?'Front':'Rear'
 const hip=group(parent,name+(s===1?' left':' right')+' thigh',x,y,z)
 const bore=group(parent,name+' piston sleeve',x,y,z)
 const knee=group(hip,'fixed shin',0,-.634,0)
 const sole=group(knee,'sole',0,-.607,0)
 const level=p=>p===sole?.335:p===knee?.942:1.576
 function section(p,key,center,width,path,r=.008){
  const outline=path.map(([depth,h])=>[-depth,h])
  // shell extrudes along Z. Turn the section to run across the leg.
  const part=shell(p,key,0,-level(p),0,outline,width,r)
  part.position.set(center+part.position.z,-level(p),0)
  part.rotation.y=H
 }
 function block(p,key,cx,w,back,forward,base,top,r=.007,c=.009){
  box(p,key,cx,(base+top)/2-level(p),(back+forward)/2,w,top-base,forward-back,r,c)
 }
 const slider=front?.364:.418
 const ankle=front?.408:.48
 const tail=front?-.375:-.421
 const jaw=front?.437:.487
 // The static cheeks straddle the moving plunger. Their flat inside
 // surfaces are also the lateral bearing faces throughout retraction.
 for(const a of [-1,1]){
  const cx=a*(slider+jaw)/2
  if(front){
   section(bore,'silver',cx,jaw-slider,[
    [-.37,1.466],[.389,1.466],[.435,1.419],[.435,1.17],
    [.357,1.13],[.193,1.086],[.12,1.037],[.053,1.013],
    [-.058,1.013],[-.14,1.045],[-.229,1.098],[-.359,1.153],[-.401,1.27],[-.401,1.431]
   ])
   // The die halves meet at the vertical seam through the axle.
   // A dark core is visible between the two halves of the raised rim.
   const cap=(key,x0,x1,r,n)=>drum(bore,key,a*(x0+x1)/2,-.357,0,r,x1-x0,'x',n)
   cap('iron',jaw,.447,.208,24)
   const rim=[
    [.111,.447],[.191,.447],[.191,.465],[.178,.477],
    [.128,.477],[.111,.467],[.111,.447]
   ].map(([r,h])=>new T.Vector2(r,h))
   for(const i of [-1,1]){
    const segments=16,last=segments*rim.length
    const edge=new T.LatheGeometry(rim,segments,i*H+.044,Math.PI-.088)
    // Close both cut faces of each semicircular collar.
    const faces=[...edge.index.array]
    for(let k=1;k<rim.length-2;k++)faces.push(0,k,k+1,last,last+k+1,last+k)
    edge.setIndex(faces)
    mesh(bore,'silver',edge,0,-.357,0).rotation.z=-a*H
   }
   cap('nickel',.447,.46,.11,28)
   cap('steel',.46,.47,.092,20)
   cap('iron',.47,.473,.051,6)
   for(const j of [-1,1]){
    section(bore,'steel',a*.442,.021,[
     [.046,1.418],[.297,1.418],[.34,1.38],[.34,1.228],[.268,1.186],[.217,1.186],[.156,1.343],[.046,1.392]
    ].map(([d,h])=>[j*d,h]),.005)
   }
  }else{
   block(bore,'socket',cx,jaw-slider,-.087,.087,1.414,1.5585)
   // The aft socket narrows into the piston along the shin seam.
   for(const j of [-1,1]){
    const d=j===1?.405:.359
    section(bore,'silver',cx,jaw-slider,[
     [.017,1.016],[d-.069,1.016],[d,1.082],[d,1.347],[d-.033,1.404],[.017,1.404]
    ].map(([p,h])=>[p*j,h]),.01)
   }
   block(bore,'nickel',cx-a*.008,.053,-.063,.063,1.013,1.415,.005)
  }
 }
 block(bore,'steel',0,front?2*slider:.925,-.423,-.369,1.105,1.46)
 if(front){
  // A recessed steel channel crosses the front of the bearing.
  section(bore,'silver',0,2*slider,[
   [.408,1.458],[.455,1.458],[.495,1.412],[.495,1.286],[.408,1.286]
  ])
  block(bore,'nickel',0,.679,.403,.486,1.204,1.278,.006,.014)
  section(bore,'steel',0,2*slider,[
   [.408,1.196],[.495,1.196],[.486,1.142],[.453,1.089],[.419,1.067],[.408,1.067]
  ])
 }else{
  section(bore,'silver',0,.913,[
   [.418,1.209],[.466,1.209],[.494,1.238],[.494,1.399],[.469,1.428],[.418,1.428]
  ],.009)
  section(bore,'steel',0,.742,[
   [.415,1.086],[.462,1.086],[.484,1.113],[.484,1.181],[.415,1.195]
  ],.008)
  block(bore,'nickel',0,.681,.41,.466,1.188,1.212,.003)
 }
 // The upper arc of the shin nests between the fixed cheeks. The rear
 // block has a longer stroke when it returns into the striped cuff.
 const crown=front?1.158:1.093
 const core=slider-.07
 block(knee,'nickel',0,2*core,-.345,.298,.338,1.045,.008,.026)
 block(knee,'steel',0,2*slider,-.345,.298,1.045,crown,.004,.008)
 const round=front?[
  [.015,.532],[.015,.983],[.11,.983],[.186,.959],[.26,.911],
  [.319,.842],[.344,.781],[.353,.689],[.353,.602],
  [.188,.602],[.145,.532]
 ]:[
  [.013,.565],[.013,1.033],[.294,1.033],[.351,.985],[.367,.885],[.38,.607],[.35,.565]
 ]
 const back=front?[
  [-.015,.532],[-.015,.983],[-.138,.983],[-.24,.967],[-.316,.914],[-.352,.802],[-.36,.532]
 ]:[
  [-.013,.565],[-.013,1.033],[-.318,1.033],[-.355,.961],[-.355,.565]
 ]
 // On both sides a fine vertical parting line continues to the floor.
 for(const a of [-1,1]){
  for(const plate of [round,back])section(knee,'silver',a*(slider-.035),.07,plate,.009)
  const lip=ankle-.021
  const bridge=front?[
   [.015,.355],[.015,.501],[.155,.501],[.198,.571],[.352,.571],[.389,.543],[.389,.355]
  ]:[
   [.015,.352],[.015,.54],[.303,.543],[.39,.503],[.39,.352]
  ]
  section(knee,'silver',a*(lip+core)/2,lip-core,bridge,.007)
  const h=front?.501:.54
  section(knee,'steel',a*(lip+core-.008)/2,lip-core-.008,[
   [-.015,.355],[-.015,h],[tail+.028,h],[tail+.018,.355]
  ],.006)
 }
 if(front){
  // The inset centre and two narrow jambs follow different radii at
  // the shoulder, leaving a hairline reveal around the raised panel.
  section(knee,'steel',0,.47,[
   [.31,.616],[.31,1.011],[.323,1.011],[.375,.929],[.382,.876],[.386,.633],[.369,.616]
  ],.012)
  for(const a of [-1,1]){
   section(knee,'silver',a*.27,.048,[
    [.304,.37],[.304,.971],[.316,.971],[.361,.895],[.385,.801],
    [.385,.611],[.402,.57],[.402,.37]
   ],.006)
  }
  section(knee,'silver',0,.47,[
   [.307,.414],[.307,.57],[.383,.57],[.399,.548],[.399,.435],[.382,.414]
  ],.009)
  block(knee,'nickel',0,.464,.298,.381,.584,.603,.003)
  block(knee,'steel',0,.486,.298,.419,.344,.39,.006,.013)
 }else{
  section(knee,'steel',0,.641,[
   [.305,.748],[.371,.748],[.387,.765],[.378,1.032],[.352,1.054],[.305,1.054]
  ],.009)
  block(knee,'nickel',0,.644,.298,.373,.706,.744,.003)
  section(knee,'silver',0,.696,[
   [.307,.581],[.381,.581],[.397,.607],[.39,.673],[.368,.699],[.307,.699]
  ],.009)
  section(knee,'steel',0,.696,[
   [.308,.348],[.425,.348],[.425,.494],[.398,.532],[.308,.532]
  ],.01)
  for(const a of [-1,1]){
   section(knee,'silver',a*.37,.044,[
    [.304,.35],[.402,.35],[.402,.543],[.377,.564],[.369,.678],[.353,.698],[.304,.698]
   ],.006)
  }
 }
 // One continuous heel with two halves of the cast side wall. Leave
 // the sole faces flat for both the travelling shield and the foot hinge.
 const wallWidth=.096
 block(sole,'steel',0,2*(ankle-wallWidth),tail+.008,.434,.013,.338,.007,.009)
 // Paired treads leave a deep cross-shaped seam under the casting.
 for(const i of [-1,1])for(const j of [-1,1]){
  const tread=ankle-.048
  block(sole,'nickel',i*(tread*.5+.009),tread,j===1?.009:tail+.03,j===1?.403:-.009,0,.013,.002,.008)
 }
 for(const a of [-1,1]){
  const wall=a*(ankle-wallWidth/2)
  if(!front)block(sole,'silver',a*.4915,.023,-.088,.088,.087,.235,.005)
  section(sole,'silver',wall,wallWidth,[
   [tail+.006,.019],[tail+.006,.299],[tail+.024,.332],[-.014,.332],[-.014,.019]
  ],.006)
  section(sole,'silver',wall,wallWidth,[
   [.014,.019],[.014,.332],[.367,.332],[.397,.309],[.408,.271],[.459,.253],[.481,.227],[.481,.019]
  ],.008)
  const corner=front?.29:.388
  section(sole,'steel',a*corner,.048,[
   [.398,.009],[.398,.239],[.465,.239],[.503,.215],[.527,.179],[.53,.009]
  ],.008)
 }
 if(front){
  // The front casting rolls over its three short, nearly flush toes.
  // Only the lower lip is divided, leaving a continuous curved instep.
  section(sole,'steel',0,.538,[
   [.44,.183],[.44,.287],[.475,.287],[.518,.278],[.559,.251],[.59,.214],[.6,.183]
  ],.006)
  for(const a of [-1,0,1])section(sole,'silver',a*.182,.162,[
   [.442,.008],[.442,.169],[.598,.169],[.611,.008]
  ],.008)
 }else{
  // The rear toe has one broad, flat front. Its surface at .6325 is
  // also the mount against which the articulated guard pivot seats.
  section(sole,'steel',0,.711,[
   [.441,.007],[.441,.28],[.528,.28],[.59,.269],[.612,.247],[.6255,.214],[.6255,.007]
  ],.007)
  for(const a of [-1,1])section(sole,'silver',a*.361,.022,[
   [.439,.008],[.439,.269],[.521,.269],[.575,.258],[.599,.222],[.601,.008]
  ],.006)
 }
 function set(gait,stride,squat){
  const stroke=T.MathUtils.euclideanModulo(stride-(front?(s>0?0:.5):(s>0?.75:.25)),1)
  const phase=(stroke-.27)/.73
  const stomp=phase<=0?0:Math.sin(phase*Math.PI)**2
  hip.position.y=y+squat+(front?.248:.313)*gait*stomp
 }
 return {set,sole,hip}
}

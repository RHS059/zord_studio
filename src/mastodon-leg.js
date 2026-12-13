import * as T from 'three'
import {group} from './mastodon-tools.js'

// The shin and sole are a single rigid stamping, shared by both animal and combined
// forms. Rear legs are parented to the striped cuffs. Front feet stay
// bolted to the small transverse bracket under the head sockets.
export function buildLeg(parent,s,front,tools,x,y,z){
 const {box,drum,shell,face,pin}=tools
 const a=.634,b=.607
 const hip=group(parent,(front?'Front':'Rear')+(s===1?' left':' right')+' thigh',x,y,z)
 const bore=group(parent,(front?'Front':'Rear')+' piston sleeve',x,y,z)
 const knee=group(hip,'fixed shin',0,-a,0)
 const sole=group(knee,'sole',0,-b,0)
 // The polished plunger slides in open guides. Retraction never moves
 // the stamped shin through a solid receiver or compresses its length.
 for(const sign of [-1,1]){
  box(bore,'iron',sign*.452,-.126,.034,.04,.048,.947,.006,.008)
  if(!front)box(bore,'socket',sign*.4705,-.083,0,.077,.131,.19,.009,.022)
 }
 box(bore,'nickel',0,-.306,-.42,.936,.407,.036,.007,.033)
 box(bore,'steel',0,-.31,.492,.936,.416,.042,.007,.036)
 box(bore,'socket',0,-.396,.518,.844,.058,.018,.002,.006)
 box(hip,'iron',0,-.546,0,.672,.168,.621,.023,.078)
 box(knee,'steel',0,-.149,0,.864,.756,.804,.038,.131)
 box(knee,'nickel',0,-.51,0,.808,.139,.76,.021,.057)
 box(knee,'iron',0,.113,0,.833,.056,.799,.008,.102)
 box(sole,'nickel',0,-.124,.042,.956,.371,1.043,.027,.098)
 box(sole,'socket',0,-.283,.047,.928,.096,1.004,.012,.041)
 for(const side of [-1,1]){
  const guard=face(knee,side,'ankle cover',side*.424,-.326,0)
  shell(guard,'silver',0,0,.03,[[-.382,-.162],[-.379,.241],[-.304,.344],[-.246,.302],[-.207,.138],[-.143,.088],[.151,.088],[.216,.159],[.256,.31],[.341,.318],[.373,.237],[.373,-.183],[.284,-.241],[-.302,-.237]],.064,.009)
  for(let j=-1;j<=1;j++)box(guard,'iron',j*.189,-.067,.066,.073,.176,.027,.006)
  pin(guard,-.311,.014,.069,.043)
  pin(guard,.313,.014,.069,.043)
 }
 for(const sign of [-1,1]){
  box(bore,'silver',sign*.219,-.252,.52,.37,.176,.033,.006,.021)
  box(bore,'iron',sign*.218,-.25,.543,.214,.052,.018,.003,.005)
  box(knee,'silver',sign*.213,-.277,.402,.353,.346,.107,.02,.061)
 }
 box(knee,'nickel',0,-.111,.334,.322,.361,.193,.022,.049)
 box(knee,'silver',0,-.11,.427,.22,.239,.063,.01,.031)
 for(let i=0;i<3;i++)box(knee,'iron',0,-.048-.047*i,.462,.134,.016,.018,.003,.004)
 for(let i=-1;i<=1;i++){
  box(sole,'silver',i*.288,-.151,.461,.273,.359,.314,.022,.05)
  box(sole,'steel',i*.288,-.199,.616,.245,.156,.033,.006,.026)
 }
 for(const wing of [-1,1]){
  box(sole,'steel',wing*.45,-.135,.042,.106,.279,.747,.016,.037)
  box(sole,'nickel',wing*.5,-.154,.039,.016,.047,.625,.004,.005)
 }
 // The soles show actual toe divisions, tread pads and rectangular
 // accessory recesses, including on the backs of the retained front feet.
 box(sole,'steel',0,-.326,.019,.862,.015,.918,.002,.082)
 box(sole,'iron',0,-.332,.003,.214,.004,.269,.001,.023)
 for(const i of [-1,1]){
  box(sole,'nickel',i*.278,-.332,0,.093,.006,.701,.001,.027)
  box(sole,'iron',0,-.332,i*.29,.203,.006,.15,.001,.024)
 }
 function set(gait,stride,squat){
  const stroke=T.MathUtils.euclideanModulo(stride-(front?(s>0?0:.5):(s>0?.75:.25)),1)
  const phase=(stroke-.27)/.73
  const stomp=phase<=0?0:Math.sin(phase*Math.PI)**2
  hip.position.y=y+squat+(front?.248:.313)*gait*stomp
 }
 return {set,sole,hip}
}

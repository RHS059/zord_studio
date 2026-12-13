import {group,H,ease} from './mastodon-tools.js'

// In the toy’s two illustrated stages the silver accessories are separate
// and fit under the hind soles. Here a permanently pinned stirrup on each
// sole carries its accessory through the entire loaded variant.
export function accessory(arm,s,tools){
 const {drum,box,shell}=tools
 const id=s>0?'Left':'Right'
 // Offset the hub to the outside edge of the foot. The swan neck
 // turns around the heel and clears the tread before seating below it.
 const yoke=group(arm.sole,id+' heel yoke',s*.573,-.206,0)
 drum(yoke,'iron',0,0,0,.0702,.372,'z',32)
 drum(yoke,'nickel',0,0,0,.051,.421)
 const turn=group(yoke,id+' sole hinge')
 const neck=[[0,.0788],[.024,.0788],[.122,.165],[.122,.223],[.096,.223],[0,.143]]
 shell(turn,'socket',0,0,0,neck.map(([x,y])=>[s*x,y]),.311,.009)
 box(turn,'socket',s*.183,.191,0,.1584,.094,.311,.01,.015)
 box(turn,'brass',s*.189,.191,.157,.102,.057,.017,.003)
 const kit=group(turn,id+' power accessory',s*.573,.1475,0)
 kit.rotation.x=-H
 box(kit,'nickel',0,0,.167,.622,.622,.371,.034,.134)
 box(kit,'steel',0,0,.298,.68,.685,.169,.03,.133)
 drum(kit,'iron',0,0,.425,.32,.146)
 drum(kit,'steel',0,0,.766,.291,.692,'z',24,.234)
 for(let i=0;i<5;i++){
  drum(kit,'silver',0,0,.542+.123*i,.329-i*.013,.066,'z',24)
 }
 drum(kit,'iron',0,0,1.115,.213,.059,'z',24)
 drum(kit,'socket',0,0,1.144,.191,.018,'z',24)
 function set(t,tank,opts){
  yoke.visible=tank
  const fold=ease(t,.525,.788)
  const lock=opts.lock?.[s===1?0:1]??ease(t,.793,.994)
  // The final few degrees supply the two separate latch beats.
  turn.rotation.z=tank?-s*Math.PI*fold*(.896+.104*lock):0
 }
 return {set}
}

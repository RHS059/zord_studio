import {updateCompanions} from '../../../src/companion.js'
import {installTigerFeet} from '../../../src/tiger-feet.js'
import {installDragonBay} from '../../../src/dragon-bay.js'
import {poseDragon,restoreDragon} from '../../../src/dragon-pose.js'
import {installFalconCollars,updateFalconCollars} from './falcon-collars.js'
import shoulder from './shoulder.js'
import thunder from './thunder.js'
import hybrid from './hybrid.js'
import grave from './grave.js'
/** Thirteen reversible combinations. glTF Y up. The pilot's right is world −X. */
import * as THREE from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

export const modes = [
 ['Tiger + Dino team', 'Tiger Warrior forms the center. Mastodon blocks cover the upper body while the yellow and blue blocks receive the legs.', 'White Tiger|Raise torso|Tuck legs|Seat boots|Lock armor'],
 ['Dino + shoulder Tiger', 'Tiger swings its rear legs forward over the Dino team’s right shoulder, folds its front paws back and locks the gold tail along the top.', 'Five colors|Turn haunches|Fold paws|Seat pods|Dock Tiger'],
 ['Battle Mode + Tiger', 'Dragonzord enters Battle Mode. White Tiger turns its red shoulder pods lengthwise, extends its split heel armor and locks its gold tail over the right shoulder.', 'Dragonzord|Turn haunches|Fold paws|Seat pods|Dock Tiger'],
 ['Dragon Thunderzord', 'Lion’s helmet and shoulder armor lock onto Dragonzord. Unicorn and Griffin become the boots. Firebird folds against Lion’s back to receive Falcon.', 'Dragonzord|Stow arms|Form boots|Seat Lion|Spread Firebird'],
 ['White Tiger + Dragonzord', 'Tiger rolls its towers outward. Dragonzord’s shell locks over the shoulders, its jaw forms the visor and its tail seats on the left bracer. Falcon can dock at the center of the back.', 'Two cores|Raise Tiger|Split armor|Fit mantles|Lock tail'],
 ['Red Dragon + Dino team', 'Red Dragon Warrior connects to the black arm blocks, yellow and blue boots and pink chest block.', 'Red Dragon|Raise Warrior|Align limbs|Seat boots|Lock chest'],
 ['Tyrannosaurus + Thunder', 'The T. rex head splits into soles for Lion’s legs. Unicorn and Griffin turn over to receive Lion’s gloves. Firebird spreads across the red chest.', 'Red core|Split Lion|Form arms|Clasp wings|Lock crown'],
 ['Tiger Warrior + Falcon', 'White Tiger rises into Warrior mode. Falcon turns upright and docks behind the shoulders.', 'White Tiger|Raise torso|Form Warrior|Align Falcon|Dock Falcon',1],
 ['Thunder Megazord + Falcon', 'Red Dragon assembles with all four Thunder companions. Falcon docks on the Lion frame.', 'Red Dragon|Raise Warrior|Form boots|Seat Lion|Dock Falcon',1],
 ['Red Dragon + Dragonzord', 'Red Dragon Warrior takes the open Dragonzord shoulder mantle in place of the Lion.', 'Two dragons|Raise Warrior|Open mantle|Seat mantle|Lock frame'],
 ['Mega Tigerzord + Falcon', 'The armored Tiger receives Falcon over its Lion backplate.', 'Mega Tiger|Take flight|Raise wings|Align Falcon|Dock Falcon',1],
 ['Dino Megazord + Falcon', 'The complete five-color rectangular test host provides the rear mount for Falcon.', 'Five colors|Form torso|Align arms|Seat armor|Dock Falcon',1],
 ['Grave Zord', 'White Tiger carries Firebird’s swept wings. Blue Unicorn supports the Red Dragon forearm on the right. Yellow Griffin carries Lion’s claw on the left.', 'Gather Zords|Raise Tiger|Split armor|Dock arms|Sweep wings'],
].map(([title,detail,labels,enabled],i)=>({id:i+1,title,detail,stages:labels.split('|'),falcon:!!enabled,duration:12}))

const {Vector3:V,Quaternion:Q,Group,Matrix4,Mesh,BoxGeometry,MeshStandardMaterial,MathUtils}=THREE
const rad=Math.PI/180, ease=(x,a=0,b=1)=>MathUtils.smoothstep(x,a,b), mix=MathUtils.lerp
const sides=[[-1,'R',''],[1,'L','001']]

// Keep one instance of every donor. Evaluating the original GLB keys directly
// makes reverse playback, jumping between hosts and arbitrary scrubbing exact.
function donor(gltf){
 const nodes=new Map(), rest=new Map(),parents=new Map()
 const remember=o=>{if(!rest.has(o))rest.set(o,[o.position.clone(),o.quaternion.clone(),o.scale.clone()])}
 gltf.scene.traverse(o=>{
   if(o.name)nodes.set(o.name,o)
   if(o.parent)parents.set(o,o.parent)
   remember(o)
 })
 const clips=gltf.animations.map(c=>c.tracks.map(k=>{
   let {nodeName,propertyName}=THREE.PropertyBinding.parseTrackName(k.name)
   let node=nodes.get(nodeName)
   if(!node)throw Error('Missing pivot '+nodeName)
   remember(node)
   return [node[propertyName], k.createInterpolant()]
 }))
 function get(k){return nodes.get(k)}
 get.restore=()=>{
   for(const [o,p]of parents)if(o.parent!==p)p.add(o)
   for(const [o,[p,q,s]] of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s);o.visible=true;delete o.userData.parked;delete o.userData.offstage}
 }
 get.updateCompanions=()=>updateCompanions(gltf.scene)
 get.clips=gltf.animations
 get.pose=(time=0,clip=0)=>{
   for(const [o,[p,q,s]] of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}
   for(const [prop,curve] of clips[clip]||[])prop.fromArray(curve.evaluate(time))
 }
 return get
}

export async function createAssembly(load){
 const [tiger,red,green,bird,mega]=await Promise.all(['Tiger','Thunder','Dragon','Falcon','MegaTiger'].map(async k=>donor(await load(k))))
 // Read the Warrior's own sole height once. Later Thunder releases can
 // adjust its approach altitude without shifting either independent host.
 const tigerFeet=installTigerFeet(tiger('Tiger'))
 const dragonBody=red('Dragon')
 const updateWell=installDragonBay(dragonBody,'Enamel')
 function redPose(time){
  red.pose(time)
  poseDragon(dragonBody,0,1-MathUtils.smoothstep(time,.73,1.41))
  updateWell?.()
 }
 redPose(4.5)
 const soleHeight=new THREE.Box3().setFromObject(red('Dragon'),true).min.y
 const root=new Group(),hardware=new Map()
 root.name='Special'
 const finishes=new Map()
 function piece(label,dim,color,pos,round=.04){
  const key=[label,...dim,round,color].join('/')
  if(!hardware.has(key)){
   if(!finishes.has(color))finishes.set(color,new MeshStandardMaterial({name:'Hardware '+color.toString(16),color,metalness:.54,roughness:.32}))
   const shape=round?new RoundedBoxGeometry(...dim,1,Math.min(round,...dim.map(v=>v*.45))):new BoxGeometry(...dim)
   const o=new Mesh(shape,finishes.get(color));o.name=label;o.castShadow=true;o.receiveShadow=true;hardware.set(key,o)
  }
  const o=hardware.get(key);o.position.set(...pos);o.rotation.set(0,0,0);root.add(o);return o
 }
 const dark=0x202635, silver=0x8997a5, gold=0xe4a73c
 const rail=(n,d,p,c=dark)=>piece(n,d,c,p)
 const box=(n,d,p)=>piece('Tyrannosaurus • '+n,d,0xd6222f,p,0)
 function block(name,x,y,z){
  let o=green('Dino_'+name);o.position.set(x,y,z);o.quaternion.identity();root.add(o);return o
 }
 function dino(progress,kind){
  const dragon=kind==='battle',full=kind==='host',white=kind==='white'
  let settle=ease(progress,.48,.81), join=ease(progress,.56,.94),lock=ease(progress,.71,1)
  if(full){
   block('Red',0,5.465+1.8*(1-ease(progress,.06,.57)),0)
   block('Red_Head',0,8.762+3*(1-ease(progress,.2,.65)),.124)
  }
  if(full||kind==='red')block('Pink',0,full?6.27:7.3,(full?1.326:1.964)+4*(1-lock))
  const by=full?6.54:dragon?7.01:white?7.72:7.5
  const bz=full?-1.645:dragon?-1.81:white?-3.33:-3.30
  block('Black_Back',0,by,bz-3*(1-join))
  if(white||kind==='red'){
   const from=white?1.622:1.535,to=-(bz+.607)
   rail('Mastodon • back socket',[1.38,.88,to-from],[0,by,-(to+from)/2-3*(1-join)])
   rail('Mastodon • dorsal inset',[1.16,.12,to-from-.12],[0,by+.50,-(to+from)/2-3*(1-join)],silver)
  }
  for(const [s,k] of sides){
   block(s<0?'Yellow':'Blue',s*(1.185+(full?3.1:5.7)*(1-settle)),1.68,.28+(full?0:dragon?-2.9:2.3)*(1-settle))
   if(white||kind==='red'){
    const xb=s*((white?.978:.713)+5.7*(1-settle))
    const zz=2.3*(1-settle)
    rail('Socket • '+k+' shoe',[white?1.25:.91,white?.253:.135,1.07],[xb,white?3.4865:3.4275,zz-.29],silver)
    rail('Socket • '+k+' knee',[white?1.06:.755,white?.48:.17,.54],[xb,white?3.77:3.583,zz+(white?.519:.51)])
   }
   const x=full?2.446:dragon?2.815:white?2.60:2.11
   const y=full?5.23:dragon?5.985:white?6.67:6.17
   const z=full?-.058:dragon?-.211:white?-1.744:-1.714
   const pass=dragon&&s>0?.42*(ease(progress,.16,.295)-ease(progress,.353,.51)):0
   block('Black_'+k,s*(x+pass+(full?3.4:dragon?2.3:6.42)*(1-join)),y,z-(full?0:dragon?6.3:0)*(1-join))
  }
 }
 function warrior(white,time,x=0,y=0,z=0){
  let donor=white?tiger:red
  if(white)tiger.pose(8*MathUtils.clamp(time,0,1))
  else redPose(4.5*MathUtils.clamp(time,0,1))
  let o=donor(white?'Tiger':'Dragon')
  o.position.add(new V(x,y-(white?0:soleHeight),z))
  root.add(o);return o
 }
 function backedWarrior(white,t){
  let f=ease(t,.49,.67),rise=ease(t,.31,.47),dock=ease(t,.68,.86)
  // Lift before the ankle sweeps below the body. The final sole height
  // is unchanged, including when this track is scrubbed in reverse.
  const arch=white?0:1.46*(ease(t,.191,.29)-ease(t,.298,.426))
  warrior(white,t/.45,0,(white?.74:1.466)*rise+1.45*(rise-dock)+arch)
  // Leave room for the Dino boot shells when the legs are tucked.
  if(white)tigerFeet.update(8*Math.min(t/.45,1),1-ease(t,.28,.35))
  if(!white){
   const blade=red('Dragon_•_tail_blade')
   blade.translateY(-.825*(1-ease(t,.077,.175)))
  }
  for(let [s,k,suffix] of sides){
   let shin=white?tiger('Shin_'+k):red('Dragon_•_knee'+suffix)
   // A guided secondary slide lets the broad greave clear the thigh
   // before it turns. The separate knee shoes land on the boot tops.
   const slide=ease(t,.355,.51)
   shin.position.z-=(white?.714:.385)*slide
   shin.position.y-=(white?.246*ease(t,.345,.437):.154*slide)
   shin.rotateX((white?103:105)*rad*f)
   if(!white){
    // A turned bearing clears the two 0.102-radius stems throughout
    // flexion. Material removed from the race goes into wider cheeks.
    // Both this rigid drum and the original ball enclose 0.21037 cubic units.
    const ball=red('Dragon_•_knee'+suffix+'_2')
    const key='Socket • '+k+' bearing drum'
    if(!hardware.has(key)){
     const half=[[.252,.104],[.33,.112],[.372612,.123],[.372612,.205],[.320612,.289],[.267612,.328],[.214,.331],[0,.331]]
     const profile=half.slice().reverse().map(([r,x])=>[r,-x]).concat(half)
     const geo=new THREE.LatheGeometry(profile.map(([r,x])=>new THREE.Vector2(r,x)),32)
     geo.rotateZ(-Math.PI/2)
     const drum=new Mesh(geo,ball.material)
     drum.name=key;drum.castShadow=drum.receiveShadow=true
     hardware.set(key,drum)
    }
    const drum=hardware.get(key)
    ball.visible=false
    ball.getWorldPosition(drum.position)
    ball.getWorldQuaternion(drum.quaternion)
    root.add(drum)
   }
  }
  dino(t,white?'white':'red')
  if(!white){
   // Keep the five original rectangular Dino gauges. Dedicated socket
   // plates follow the moving blocks, including during reverse playback.
   // Stage the Mastodon blocks behind the extended Dragon. They do
   // not enter the shoulder lane until the muzzle and horns have passed.
   for(const [,k] of sides)green('Dino_Black_'+k).position.z-=3.76*(1-ease(t,.156,.361))
   const face=green('Dino_Pink')
   const fit=(host,n,outline,z,h,c)=>{
    const name='Dino socket • '+n
    if(!hardware.has(name)){
     const profile=new THREE.Shape(outline.map(([x,y])=>new THREE.Vector2(x,y)))
     const geo=new THREE.ExtrudeGeometry(profile,{depth:h,bevelSize:.013,bevelThickness:.01,bevelSegments:1})
     if(!finishes.has(c))finishes.set(c,new MeshStandardMaterial({color:c,metalness:.57,roughness:.294}))
     const m=new Mesh(geo,finishes.get(c))
     m.name=name;m.castShadow=m.receiveShadow=true
     hardware.set(name,m)
    }
    const m=hardware.get(name)
    m.position.copy(host.position);m.position.z+=z
    root.add(m)
    return m
   }
   const pink=0xe5367b,ruby=0xa51137,ink=0x131825,ivory=0xe3e7ed
   for(const [s,k] of sides){
    const boot=green(s<0?'Dino_Yellow':'Dino_Blue')
    const shoe=root.getObjectByName('Socket • '+k+' shoe')
    rail('Socket • '+k+' knee step',[.83,.135,.544],[shoe.position.x,3.4275,shoe.position.z+.808],silver)
    // The cradle follows the circular return of the bearing. Its heel
    // closes the space between the silver shoe and the front knee stop.
    const sole=[[.112,.084],[.512,.084],[.512,.238],[.362,.354],[.327,.358],[.271,.265],[.18,.167]]
    const seat=fit(shoe,k+' cradle',sole.map(([z,y])=>[-z,y]),0,.668,dark)
    seat.position.x-=.334
    seat.rotation.y=Math.PI/2
    const side=(host,n,p,z,h,c)=>fit(host,k+' '+n,p.map(([u,v])=>[s*u,v]),z,h,c)
    // Chamfered Pterodactyl clamps span the unmodified front gauge.
    const wing=(n,p,z,h,c)=>side(face,n,p,z,h,c)
    wing('chest shoe',[[.019,-.738],[.019,.262],[.64,.549],[1.994,.729],[1.86,-.408],[.798,-.569]],.30,.094,ink)
    wing('breast feather',[[.18,.072],[.788,.408],[1.843,.612],[1.718,-.23],[.873,-.336],[.23,-.586]],.417,.063,pink)
    wing('feather inset',[[.573,.041],[.966,.261],[1.685,.444],[1.589,-.117],[.985,-.216],[.813,-.14]],.502,.034,ruby)
    wing('wing edge',[[.141,.169],[.765,.468],[1.798,.622],[1.65,.387],[.792,.299],[.146,-.024]],.558,.047,ivory)
    wing('flight vane',[[.717,.032],[1.503,.266],[1.379,.098],[.905,-.085]],.558,.04,gold)
    const lip=(n,p,z,h,c)=>side(boot,n,p,z,h,c)
    lip('greave seat',[[-.951,1.663],[-.96,.977],[-.553,.833],[.779,.935],[.978,1.318],[.973,1.663]],1.113,.139,dark)
    lip('greave trim',[[-.837,1.546],[-.816,1.315],[-.344,1.066],[.71,1.129],[.851,1.475],[.579,1.543]],1.275,.047,silver)
    lip('greave return',[[-.796,1.491],[-.722,1.352],[-.256,1.181],[.569,1.245],[.623,1.318],[-.21,1.308]],1.345,.024,ink)
   }
   fit(face,'beak seat',[[-.557,.106],[0,.366],[.557,.106],[.406,-.349],[0,-.947],[-.406,-.349]],.63,.075,dark)
   fit(face,'beak rail',[[-.413,.052],[0,.238],[.413,.052],[.236,-.276],[0,-.783],[-.236,-.276]],.728,.084,gold)
   fit(face,'beak return',[[-.266,.014],[0,.109],[.266,.014],[.097,-.197],[0,-.328],[-.097,-.197]],.835,.041,ruby)
  }
 }

 // Pelvis is the animated root; the old Dino test pieces remain independent.
 // Keep the detached chest and tail together on a nearby stand in both clips.
 let seat
 function dragon(t,open,offset,stand=6.4){
  const breast=green('Breast')
  // The parked tail ball rests in a concave, chamfered saddle on the slope
  // of the breastplate. Its keyed seat follows this same casting during flight.
  if(!seat){
   const shape=new THREE.Shape()
   const profile=[[-.12,3.755],[-.12,3.807],[-.035,3.786],[.06,3.786],[.12,3.806],[.17,3.823],[.22,3.857],[.27,3.899],[.315,3.976],[.348,4.049],[.415,4.049],[.448,4.016],[.448,3.307],[.385,3.323],[.29,3.387],[.117,3.451]]
   for(let [i,[z,y]] of profile.entries())shape[i?'lineTo':'moveTo'](z,y-2.35)
   shape.closePath()
   const key='Tail saddle',m=new MeshStandardMaterial({name:'Saddle • graphite',color:0x39424c,metalness:.68,roughness:.29})
   const cradle=new Mesh(new THREE.ExtrudeGeometry(shape,{depth:.578,bevelSize:.005,bevelThickness:.011,bevelSegments:1}),m)
   cradle.name=key;cradle.rotation.y=-Math.PI/2;cradle.position.x=.289
   cradle.castShadow=true;cradle.receiveShadow=true
   seat=cradle
  }
  breast.add(seat)
  const seconds=10*MathUtils.clamp(t,0,1)
  green.pose(seconds,open?1:0)
  let main=green('Pelvis')
  root.add(main)
  main.position.add(offset)
  for(const [name,h] of [['Breast',2.334],['Tail_01',4.073]]){
   const p=green(name),anchor=p.parent.getWorldPosition(new V())
   const u=ease(seconds,name==='Breast'?1.87:1.03,4.92)
   const endY=h-anchor.y
   p.position.x=stand*u
   if(open){
    if(name==='Breast'){
     p.position.z+=u*(2.82-3.14)
     p.position.y=mix(p.position.y,endY,u)
    }else{
     p.position.y=mix(p.position.y,endY,u)
     p.position.z=mix(p.position.z,2.82,ease(seconds,3.19,4.92))
    }
   } else {
    p.position.y=mix(p.position.y,endY,ease(seconds,4.35,5.4))
    p.position.z=mix(p.position.z,2.82,ease(seconds,4.45,5.42))
   }
   p.position.x-=offset.x*u
   p.position.z-=offset.z*u
   if(open&&name==='Tail_01'){
    // Pass around the outside of the closed mantle, then approach its
    // detached breastplate from above. The released tail keeps its length.
    p.position.x+=5.24*(ease(seconds,1.12,2.85)-ease(seconds,4.26,5.75))
    p.position.z-=2.2*(ease(seconds,1.06,2.27)-ease(seconds,2.91,4.26))
    p.position.y+=2.23*(ease(seconds,2.11,4.05)-ease(seconds,5.42,6.45))
   }
   p.userData.parked=seconds>(open?6.45:4.93)
  }
 }

 function mantle(white,t){
  const together=ease(t,.38,.74),settle=ease(t,.72,.92)
  warrior(white,t/.47,-5*(1-together),0,1.5*(1-together))
  const y=white?.75:-1.58
  const raise=ease(t,.32,.52)
  dragon(t/.66,true,new V(5.7*(1-together),y*settle+4.7*(raise-settle),-4*(1-ease(t,.52,.77))-.16*settle),7.47)
  const lock=ease(t,.39,.61)
  const bottom=white?7.35:6.51,top=white?10.91:8.59
  const z=(white?-1.59:-1.82)-4.31*(1-lock),dy=2.35*(1-lock),cx=-5*(1-together)
  rail('Mantle • rear spine',[1.08,top-bottom,.44],[cx,(top+bottom)*.5+dy,z])
  rail('Mantle • dorsal seat',[1.36,.41,white?.15:.09],[cx,bottom+.215+dy,z+(white?.295:.265)],silver)
  rail('Mantle • yoke',[1.08,.59,white?.45:.57],[cx,top-.285+dy,z+(white?.445:.505)],silver)
  for(const [s,k]of sides){
   if(white)tiger('Pauldron_'+k).rotateZ(s*8*rad*ease(t,.42,.69))
   const y0=white?10.073:6.95,y1=white?10.246:7.89
   const x=cx+s*(white?2.01:1.69)
   rail('Mantle • '+k+' pad',[.86,y1-y0,1.04],[x,(y0+y1)/2+dy,-.01+4.7*(1-lock)])
  }
 }
 // One keyed circular socket travels with the chest disc. Its front seat
 // is tangent to the medallion. Its opposite rim meets the center back.
 installFalconCollars(bird('Falcon'))
 const contactPoint=new V(0,-.734,.387)
 const collarLength=.34
 const shape=[
  [0,-collarLength],[.223,-collarLength],[.249,-collarLength+.021],
  [.249,-collarLength+.063],[.219,-collarLength+.085],[.177,-.238],
  [.177,-.142],[.235,-.118],[.235,-.078],[.15,-.042],[.15,-.003],[0,-.003]
 ].map(([r,z])=>new THREE.Vector2(r,z))
 const coupler=new Mesh(new THREE.LatheGeometry(shape,24),new MeshStandardMaterial({name:'Falcon • medallion bezel',color:0xb7893b,roughness:.28,metalness:.73}))
 coupler.name='Falcon • medallion socket'
 coupler.userData.mount='Center back'
 coupler.castShadow=coupler.receiveShadow=true
 const vertical=new Q().setFromAxisAngle(new V(1,0,0),-Math.PI/2)
 const docks=[
   [7.72,-3.94],[6.54,-2.256],[7.01,-2.421],[9.644,-4.401],[7.702,-1.0755],[7.5,-3.91],
   [7.844,-.86],[6.484,-1.0755],[7.15,-1.509],[7.54,-2.045],[8.79,-3.273],[6.54,-2.256],[8.46,-1.8945]
 ]
 function flight(t,id,progress){
  const [height,rear]=docks[id-1]
  // The receiver lands directly on the folded Firebird crest for #4.
  // The Tiger and Tyrannosaurus back plates sit between parallel rails.
  const reach=id===4?.124:id===5?.488:id===8?.269:id===7?.238:0
  const start=id===11?0:[2,3,4,5,7,13].includes(id)?.62:.41
  const f=progress??ease(t,start,1)
  const approach=ease(f,.14,.79),pitch=ease(f,.33,.79),lock=ease(f,.80,1)
  // The dock clip begins in launch's final posture, with the root reset.
  // Ease only its residual root tilt out before switching clips.
  if(f>.53)bird.pose(ease(f,.53,.79),6)
  else bird.pose(4.2*ease(f,0,.53))
  const o=bird('Falcon')
  if(f<=.53)o.quaternion.slerp(new Q(),ease(f,.48,.53))
  // The shoulder pods above these three sockets need a lower fan angle.
  if(f>.53&&[2,3,5].includes(id)){
    for(const [s,k]of sides){
     const wing=bird('Shoulder_'+k)
     const q=new Q().setFromAxisAngle(new V(0,1,0),s*rad*12)
     wing.quaternion.slerp(q,ease(f,.53,.79))
    }
  }
  o.quaternion.slerp(vertical,pitch)
  // Compute the world location of the contact disc first. Inverse offset
  // fixes the latch to that center through both approach and withdrawal.
  const m=new V(0,height+5.2*(1-approach)+(id===4?1.68:.65)*(1-lock),rear-reach-collarLength-8.36*(1-approach)-1.88*(1-lock))
  o.position.copy(m).sub(contactPoint.clone().applyQuaternion(o.quaternion))
  coupler.userData.standoff=reach+collarLength
  coupler.position.copy(m)
  coupler.quaternion.copy(o.quaternion)
  root.add(o,coupler)
  updateFalconCollars(o)
  if(reach){
   const base=rail('Falcon • rear receiver',[id===4?1.092:.716,reach,.622],[0,0,0])
   base.position.set(0,-collarLength-reach/2,0).applyQuaternion(o.quaternion).add(m)
   base.quaternion.copy(o.quaternion)
  }
 }
 const ctx={THREE,root,tiger,tigerFeet,red,green,mega,bird,rail,box,block,dino,warrior,dragon,mantle,rad,ease,mix,sides,dark,silver,gold,V,Q,Matrix4,piece}
 function set(id,t=1,falcon=modes[id-1].falcon,falconProgress){
  tigerFeet.restore()
  restoreDragon(dragonBody)
  ctx.undoThunder?.()
  root.clear()
  ctx.undoGrave?.()
  seat?.removeFromParent()
  for(const src of [tiger,red,green,bird,mega])src.restore()
  switch(+id){
   case 1: backedWarrior(true,t);break
   case 2: shoulder(ctx,t,id);break
   case 3: shoulder(ctx,t,id);break
   case 4: thunder(ctx,t,id);break
   case 5: hybrid(ctx,t,id);break
   case 6: backedWarrior(false,t);break
   case 7: thunder(ctx,t,id);break
   case 8: warrior(true,t/.69);tigerFeet.update(8*Math.min(1,t/.69));break
   case 9: redPose(12*Math.min(t/.82,1));for(let name of ['Dragon','Unicorn','Griffin','Firebird','Lion'])root.add(red(name));break
   case 10: mantle(false,t);break
   case 11: mega.pose();root.add(mega('Tiger'));break
   case 12: dino(t/.8,'host');break
   case 13: grave(ctx,t,id);break
   default: throw Error('Unknown assembly '+id)
  }
  red.updateCompanions()
  mega.updateCompanions()
  if(falcon)flight(t,id,falconProgress)
  root.updateMatrixWorld(true)
 }
 return {root,set}
}

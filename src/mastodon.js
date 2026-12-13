import * as T from 'three'
import {H,group,metals,kit,ease,mix,consolidate} from './mastodon-tools.js'
import {buildArm} from './mastodon-arm.js'
import {accessory} from './mastodon-adapter.js'
import {buildMask} from './mastodon-mask.js'
import {buildLeg} from './mastodon-leg.js'

/** The two lower-front cylindrical rails are the shoulder hinges. Every
 * black shell, silver upper block, stripe, piston and hand is a child
 * of either the short front bracket or one of those two rails. */
export function createMastodon(edition='Modern',renderer,{batch=true}={}){
 const material=metals(edition,renderer),tools=kit(material)
 const {box,drum}=tools
 const root=group(null,'Mastodon')
 const carrier=group(root,'travel carriage')
 const body=group(carrier,'transformation')
 const cradle=group(body,'front cradle')
 const mask=buildMask(body,tools),head=mask.head
 const forelegs=[]
 const left=buildArm(cradle,1,tools,material),right=buildArm(cradle,-1,tools,material)
 const gear=[accessory(left,1,tools),accessory(right,-1,tools)]
 // Relieved shoulders on the cradle accept the two folded landing tabs.
 box(cradle,'socket',0,-.073,.271,2.457,.142,.821,.019,.041)
 box(cradle,'lacquer',0,-.006,.242,1.552,.117,.817,.019,.084)
 box(cradle,'inset',0,.052,.352,1.425,.048,.588,.005,.089)
 for(let i=-1;i<=1;i++)box(cradle,'crown',0,.08,.399+i*.113,1.224,.025,.046,.004)
 for(const s of [-1,1]){
  box(cradle,'lacquer',s*.775,-.047,.742,1.015,.165,.883,.018,.053)
  box(cradle,'inset',s*.86,.029,.604,.188,.092,.683,.011)
  box(cradle,'socket',s*1.159,.001,.042,.178,.136,1.176,.015)
  // The stationary knuckles share end faces with the three wing bearings.
  for(const z of [-.3645,.3645]){
   drum(cradle,'socket',s*1.408,0,z,.075,.4134,'z',12)
   box(cradle,'socket',s*1.238,-.01,z,.289,.137,.28,.012)
   drum(cradle,'lacquer',s*1.408,0,z,.133,.363)
  }
  drum(cradle,'iron',s*1.408,0,.99,.074,.0404)
  forelegs.push(buildLeg(cradle,s,true,tools,s*.747,-.042,.338))
 }
 const tempBox=new T.Box3(),up=new T.Vector3()
 function pose(t=0,mode='arms',opts={}){
  const tank=mode==='cannons'
  const gait=(opts.gait||0)*(1-ease(t,.001,.156))
  const step=opts.stride||0
  const squat=gait*(.024+.023*Math.cos(8*Math.PI*step))
  carrier.position.y=0
  body.position.y=2.77*(1-ease(t,.22,.72))-squat
  const pitch=ease(t,.55,.78)
  // The forward stop is already bolted to the Bear. Rotation into
  // upright arm mode takes place on these pins, with no carriage drift.
  cradle.position.set(0,mix(-1.152,tank?1.022:0,pitch),mix(.92,tank?-2.404:-1.832,pitch))
  cradle.rotation.x=H*pitch
  for(const leg of forelegs)leg.set(gait,step,squat)
  left.set(t,tank,opts,gait,step,squat)
  right.set(t,tank,opts,gait,step,squat)
  for(const part of gear)part.set(t,tank,opts)
  mask.set(t,tank,opts,left,gait,step)
  if(!tank&&!opts.holdShield&&opts.parkShield&&t>.89){
   // The parked head leaves the robot as it rises. Its street target
   // is expressed in rig coordinates by the film and joined viewer.
   const {shieldFloor}=groundLevels(head,opts.parkRotation)
   up.set(0,1,0)
   if(opts.parkRotation)up.applyQuaternion(opts.parkRotation)
   const delta=opts.parkShield.dot(up)-shieldFloor
   head.position.addScaledVector(up,delta*ease(t,.89,1))
  }
  return root
 }
 function groundLevels(start,streetToRig){
  // Work in rig space, so orbit controls may transform the outer root.
  carrier.updateMatrix()
  carrier.matrixWorld.copy(carrier.matrix)
  if(streetToRig)carrier.matrixWorld.makeRotationFromQuaternion(streetToRig).invert()
  if(start===head){
   body.updateMatrix()
   body.matrixWorld.multiplyMatrices(carrier.matrixWorld,body.matrix)
  }
  start.updateMatrixWorld(true)
  let floor=Infinity,shieldFloor=Infinity
  start.traverseVisible(mesh=>{
   if(mesh.isMesh){
    if(!mesh.geometry.boundingBox)mesh.geometry.computeBoundingBox()
    tempBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld)
    // Only test vertices on links whose box could touch the street.
    // Rotating an axis-aligned proxy alone would leave a visible gap.
    const shield=maskLinks.has(mesh)
    if(tempBox.min.y>=(shield?shieldFloor:floor))return
    const a=mesh.geometry.attributes.position.array,m=mesh.matrixWorld.elements
    for(let i=0;i<a.length;i+=3){
     const y=m[1]*a[i]+m[5]*a[i+1]+m[9]*a[i+2]+m[13]
     if(shield)shieldFloor=Math.min(shieldFloor,y)
     else floor=Math.min(floor,y)
    }
   }
  })
  return {floor,shieldFloor}
 }
 function solo(t=0,mode='arms',opts={}){
  pose(t,mode,opts)
  const {floor,shieldFloor}=groundLevels(body)
  // In the workbench's detached arms view, give each of the two
  // displayed objects its own ground contact, including a curled fist.
  const park=mode==='arms'&&!opts.holdShield?ease(t,.78,1):0
  const adjust=park*(floor-shieldFloor)
  head.position.y+=adjust
  carrier.position.y=-Math.min(floor,shieldFloor+adjust)
  return root
 }
 if(batch)consolidate(root,renderer)
 const maskLinks=new Set()
 head.traverse(o=>{if(o.isMesh)maskLinks.add(o)})
 pose()
 return {root,head,left:left.socket,right:right.socket,pose,solo}
}

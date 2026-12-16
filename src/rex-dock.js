import * as T from 'three'
import {createMastodon} from './mastodon.js'
import {kit,metals,ease,mix,consolidate} from './mastodon-tools.js'
import {makeHead} from './rex-head.js'
import {makeLimbs} from './rex-limbs.js'
import {makeFold} from './rex-fold.js'

// The two upper studs terminate on the flat strip of the folded front cradle.
// Keep both mounting planes fixed while the arms turn down from the forward stop.
const scale=.814, axle=5.54, stop=.41
const receiver=-.6495, face=stop+scale*(-1.832+.0525)
export function makeDock(model,renderer){
 const head=makeHead(model),limbs=makeLimbs(model),fold=makeFold(model)
 const mast=createMastodon('Classic',renderer,{batch:false})
 const root=new T.Group()
 root.name='Tyrannosaurus and Mastodon coupling'
 root.add(mast.root)
 mast.root.scale.setScalar(scale)
 const {box,drum}=kit(metals('Classic',renderer))
 // The stationary knuckles ride with each longitudinal hinge as the
 // opened carriage widens. Each steel tongue slides out of its socket.
 const cradle=mast.root.getObjectByName('Mastodon • front cradle')
 const slides=[-1,1].map(s=>{
  const wing=cradle.getObjectByName('Mastodon • '+(s>0?'Left':'Right')+' wing')
  const shoe=new T.Group()
  shoe.name='Mastodon • shoulder slide '+s
  for(const part of [...cradle.children]){
   if(part.isMesh&&s*part.position.x>1.15)shoe.add(part)
  }
  cradle.add(shoe)
  for(const z of [-.36,.36]){
   box(shoe,'iron',s*.978,.001,z,.413,.087,.17,.008,.016)
  }
  return {s,shoe,wing}
 })
 consolidate(mast.root,renderer)
 const mount=new T.Group()
 mount.name='Twin back locks'
 root.add(mount)
 for(const s of [-1,1]){
  const x=.339*s
  box(mount,'socket',x,axle+.039,receiver-.035,.389,.135,.07,.007,.02)
  drum(mount,'iron',x,axle+.039,receiver-.101,.066,.062)
  drum(mount,'socket',x,axle+.039,(receiver-.132+face+.055)/2,.066,receiver-.132-face-.055)
  box(mount,'nickel',x,axle+.039,face+.0275,.283,.113,.055,.006,.018)
 }
 function pose(t){
  t=T.MathUtils.clamp(t,0,1)
  // Keep the two-model display at the height of the eventual leg mounts.
  // Prepare the dinosaur, seat the forward-facing assembly, then tuck the
  // snout. The breastplate stays shut until both arms swing down.
  const ramp=(a,b)=>T.MathUtils.clamp((t-a)/(b-a),0,1)
  const approach=ramp(.18,.50)
  const down=ramp(.50,.64)
  fold(ramp(0,.22))
  limbs(.50*ramp(0,.20)+.24*ramp(.20,.50)+.26*ramp(.81,.99))
  head(.305*ramp(.64,.72)+.385*ramp(.72,.86)+.185*ramp(.86,.96)+.125*ramp(.96,1))
  const phase=.78*Math.min(1,.731*approach/.69)+.22*down
  const lift=ease(.731*approach,.04,.495),run=ease(.731*approach,.44,.731)
  mast.root.position.set(0,axle*lift+.21*Math.sin(Math.PI*run),mix(-8.91,stop,run))
  const spread=.265*ease(phase,.55,.68)
  for(const {s,shoe,wing} of slides){
   shoe.position.x=s*spread
   wing.position.x=s*(1.408+spread)
  }
  mast.pose(phase,'arms',{holdShield:true,bend:.187,elbow:-.48,lift:.09})
  root.updateMatrixWorld(true)
  model.updateMatrixWorld(true)
  return root
 }
 pose(0)
 return {root,mast,mount,pose}
}

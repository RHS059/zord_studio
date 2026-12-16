import {makeHorn} from './rex-horn.js'
// One continuous mechanism, sampled absolutely so it reverses on scrub.
export function makeHead(model) {
 const joint=name=>model.getObjectByName(name)
 const neck=joint('Neck'),skull=joint('Skull'),jaw=joint('Mandible')
 const slide=joint('Breast_slide'),door=joint('Chest_hinge'),roof=joint('Crown')
 const pusher=slide.position.clone(),keel=joint("Keel")
 const horns=makeHorn(model)
 const pivot=neck.position.clone(),seat=skull.position.clone(),rest=jaw.rotation.x
 return function pose(t) {
  const step=(a,b)=>{const x=Math.min(1,Math.max(0,(t-a)/(b-a)));return x*x*(3-2*x)}
  jaw.rotation.x=rest+(-.185-rest)*step(0,.19)
  slide.position.y=pusher.y+.185*step(.57,.82)
  slide.position.z=.35*step(.06,.34)
  keel.position.z=.31*step(.55,.73)
  door.rotation.x=111*Math.PI/180*(step(.03,.305)-step(.69,.875))
  const guide=step(.52,.67)
  neck.position.z=pivot.z-.1903*guide
  neck.position.y=pivot.y+.05525*guide
  neck.rotation.x=Math.PI*.5*step(.305,.68)
  skull.position.z=seat.z*(1-step(.40,.63))
  roof.position.z=.95*step(.06,.29)-.035*step(.60,.71)
  horns(t)
 }
}

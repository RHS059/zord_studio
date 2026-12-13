// Dragon form uses the original upside-down Warrior. Its legs carry the
// snout and tail. The two halves of each arm are the four small legs.
const rad = Math.PI / 180
const previous = new WeakMap()

// The mixer skips unchanged tracks. Always undo the last adjustment first,
// even on a paused seek, a camera bounds pass or a reverse through frame 0.
export function restoreDragon(dragon){
 const saved = previous.get(dragon)
 if(!saved)return
 for(const [o,p,q] of saved){
  o.position.copy(p)
  o.quaternion.copy(q)
 }
 previous.delete(dragon)
}

// Clear the torso bevel as the circular hip housings roll down each side.
// Offsets are in original model units, measured at tenths of the rotation.
const leftRail  = [0,.029,.035,.051,.072,.095,.120,.153,.204,.295,.424]
const rightRail = [0,0,0,0,.002,.048,.090,.133,.177,.239,.360]
function clearance(rail,weight){
 const t = weight*10, i = Math.min(9,Math.floor(t))
 return rail[i]+(rail[i+1]-rail[i])*(t-i)
}

// The two end pieces are keyed directly under Dragon so they can separate
// later. Apply only the rigid change of their original ankle frames. This
// preserves the authored release path in each shoe's coordinates.
function shoeFrame(foot,dragon){
 const frame=foot.matrix.clone().identity()
 for(let o=foot;o!==dragon;o=o.parent){
  o.updateMatrix()
  frame.premultiply(o.matrix)
 }
 return frame
}

export function poseDragon(dragon,phase=0,weight=1){
 if(!dragon)return
 restoreDragon(dragon)
 const saved=[]
 function joint(name){
  const o=dragon.getObjectByName('Dragon_•_'+name)
  saved.push([o,o.position.clone(),o.quaternion.clone()])
  return o
 }
 for(const [suffix,sign] of [['001',1],['',-1]]){
  const front=sign===1
  if(weight>0){
   const hip=joint('hip'+suffix),knee=joint('knee'+suffix)
   const foot=joint('ankle'+suffix),cap=joint(front?'snout':'tail_blade')
   const before=shoeFrame(foot,dragon).invert()
   hip.position.x+=sign*clearance(front?leftRail:rightRail,weight)
   hip.position.y+=(front?.328:.485)*weight**3
   // Profile from the hips outwards is +8, -11 degrees at the head and
   // +14, -21 at the tail. Only flight adds a passing wave at the knees.
   const wave=front?7*Math.sin(phase):9*(Math.sin(phase-2.78)-Math.sin(-2.78))
   hip.rotateX((front?79:26)*weight*rad)
   knee.rotateX(((front?-49.2:-2)-wave)*weight*rad)
   foot.rotateX((front?-33:-1)*weight*rad)
   cap.updateMatrix()
   shoeFrame(foot,dragon).multiply(before).multiply(cap.matrix)
    .decompose(cap.position,cap.quaternion,cap.scale.clone())
  }
  // Use the original hand split to drive the leg pose. Once the knuckles
  // meet, every joint is once again entirely controlled by the source clip.
  const elbow=dragon.getObjectByName('Dragon_•_elbow'+suffix)
  const split=Math.min(1,-sign*elbow.rotation.z/(48*rad))
  if(split<1e-5)continue
  const bend=sign*split*rad
  joint('shoulder'+suffix).rotateZ(39*bend)
  joint('elbow'+suffix).rotateZ(39*bend)
  joint('paired_elbow'+suffix).rotateZ(11*bend)
  for(const name of ['wrist','paired_wrist']){
   joint(name+suffix).rotateZ(10*bend).rotateY(171*sign*rad*weight)
  }
 }
 if(saved.length)previous.set(dragon,saved)
}

// The Master link has a pin at each end. Both turn around local +Z and
// the length between them is fixed by the model, including during a fold.
export const maxElbowBend=140*Math.PI/180

export function setElbowBend(master,forearm,radians){
 const total=Math.max(0,Math.min(maxElbowBend,radians))
 master.rotation.z=total/2
 forearm.rotation.z=total/2
}

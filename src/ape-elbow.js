// The Master link splits flexion between its two offset pins. The knee
// follows the same linkage with the hinge axes facing the other way.
export const maxElbowBend=140*Math.PI/180
export const maxKneeBend=Math.PI/2

function flex(upper,lower,angle){
 upper.rotation.z=angle/2
 lower.rotation.z=angle/2
}

export function setElbowBend(master,forearm,radians){
 flex(master,forearm,Math.max(0,Math.min(maxElbowBend,radians)))
}

export function setKneeBend(upper,lower,radians){
 flex(upper,lower,-Math.max(0,Math.min(maxKneeBend,radians)))
}

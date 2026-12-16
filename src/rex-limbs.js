// The display holds the torso level while the knee carriages retract.
// Bend around each native hinge. Every value is absolute for backward scrubbing.
export function makeLimbs(model) {
  const joint = name => {
    const node = model.getObjectByName(name)
    if (!node) throw new Error('Missing T-Rex joint ' + name)
    return node
  }
  const arms = ['L','R'].map(side => ['Upper_arm','MasterElbow','Elbow','Wrist'].map(name=>joint(name+side)))
  const preload = [0,0,0,0,9,14,20,16]
  const tail = [1,15,40,32,15,-6,-5,3].map((angle,i)=>[joint('Tail0'+(i+1)),angle])
  const rad = Math.PI / 180
  const ease = (t,a,b) => {
    const u = Math.max(0,Math.min(1,(t-a)/(b-a)))
    return u*u*(3-2*u)
  }
  return function pose(t) {
    const tuck = ease(t,0,.29)
    const lift = ease(t,.045,.445)
    const lock = ease(t,.11,.50)
    for(const [upper,bridge,fore,hand] of arms) {
      upper.rotation.x = -54*rad*lift
      bridge.rotation.x = fore.rotation.x = -9.5*rad*lock
      hand.rotation.x = -33*rad*tuck
    }
    // Keep the tip clear of the moving cradle, then sweep behind its locked back.
    const seat = ease(t,.74,.99)
    const gather = ease(t,.04,.41)*(1-seat)
    tail.forEach(([part,angle],i) => {
      part.rotation.x = rad*(angle*seat+preload[i]*gather)
    })
  }
}

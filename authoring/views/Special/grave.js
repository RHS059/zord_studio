// Grave is an assembly of the original donor parts. Additional groups are
// pivot frames only. Restore the donor tree, including sibling order, after
// any scrub or mode switch.
const rigs = new WeakMap()

export default function grave(ctx, t) {
 const {THREE, root, tiger, tigerFeet, red, rad, ease, mix, sides, V, Q} = ctx
 let rig = rigs.get(root)
 if (!rig) {
  // The Firebird stays in flight trim. The claw and lower arm use their
  // fully folded trim while Unicorn and Griffin play the animal clip.
  const poses = []
  function remember(name) {
   red(name).traverse(o => {
    if (!o.isMesh) poses.push([o, o.position.clone(), o.quaternion.clone()])
   })
  }
  red.pose(0)
  remember('Firebird')
  red.pose(12)
  for (const name of ['Dragon_•_knee', 'Dragon_•_snout', 'Dragon_•_tail_blade', 'Lion_•_Paw_1']) remember(name)
  rig = {poses, pivots: new Map()}
  rigs.set(root, rig)
 }

 const restore = []
 ctx.undoGrave = () => { while (restore.length) restore.pop()() }
 function place(o, parent, x, y, z) {
  const p = o.parent
  if (p) {
   const i = p.children.indexOf(o)
   restore.push(() => {
    p.add(o)
    p.children.splice(i, 0, p.children.pop())
   })
  }
  parent.add(o)
  o.position.set(x, y, z)
  o.quaternion.identity()
  return o
 }
 function axis(name, parent, x, y, z) {
  if (!rig.pivots.has(name)) {
   const o = new THREE.Group()
   o.name = 'Grave • ' + name
   rig.pivots.set(name, o)
  }
  const o = rig.pivots.get(name)
  parent.add(o)
  o.position.set(x, y, z)
  o.quaternion.identity()
  return o
 }

 // Tiger raises its original mask. The hollow Lion crown then comes down
 // over it while both complete front legs, paws and tail disengage.
 const rise = 8 * ease(t, .025, .414)
 tiger.pose(rise)
 root.add(tiger('Tiger'))
 tigerFeet.update(rise)
 red.pose(12 * ease(t, .064, .525))
 for (const [o, p, q] of rig.poses) {
  o.position.copy(p)
  o.quaternion.copy(q)
 }
 const outbound = ease(t, .39, .601)
 const drop = ease(t, .482, .737)
 place(red('Lion_•_Crown'), root, 0, 9.332 + (1-drop)*6, .21)
 const guard = ease(t, .8, .958) + .034*ease(t, .86, .954)*(1-ease(t, .954, 1))
 const lift = ease(t, .151, .49)
 const lock = ease(t, .48, .699)
 const release = ease(t, .33, .569)
 const roll = ease(t, .347, .602)
 const zAxis = new V(0, 0, 1)
 for (const [s, k] of sides) {
  const old = tiger('Shoulder_' + k)
  old.position.x += s * (1.22*ease(t, .39, .469) + 27*outbound)
  old.position.z += 9 * outbound
  old.position.y += 28 * outbound
  old.userData.offstage = ease(t, .39, .513)

  // Blue and yellow chassis rotate upright on their running gear. Send
  // the detached soles out on diagonals so they clear front and side views.
  const right = s < 0
  const upper = axis(k + ' shoulder', root,
   s * mix(7, 2.633, lock),
   mix(2.91, 7.63, lift) + 1.12*Math.sin(Math.PI*lock),
   mix(-4.25, -.1, ease(t, .408, .619)))
  upper.rotateZ(s * rad * (right ? 11 : 9) * roll)
  const base = right ? 'Unicorn' : 'Griffin'
  const shoe = place(red(base), upper, 0, -1.96, 0)
  const chassis = place(red(base + '_•_raise_chassis'), upper, 0, -1.894 - .066*ease(t, .17, .302), 0)
  chassis.rotateX(-Math.PI/2 * (1-ease(t, .15, .336)))
  shoe.position.z -= 26 * release
  shoe.position.x += s * 26 * release
  shoe.position.y += 25*ease(t, .403, .59) - 1.52*ease(t, .302, .35)
  shoe.userData.offstage = ease(t, .33, .471)

  // Approach from below the sockets before rolling the two elbows into
  // guard. The round knee and the flatter paw have different seat depths.
  const meet = right ? ease(t, .547, .781) : ease(t, .515, .749)
  const down = right ? 2.243 - .009*guard : 2.186 + .028*guard
  const arm = axis(k + ' elbow', upper,
   s * (1-meet) * 1.2,
   (1-meet)*3.1 - down - 1.45*Math.sin(meet*Math.PI),
   (1-meet)*8.6 + (right ? 0 : .44))
  arm.rotateX(-rad * (right ? 32 + 15*guard : 25 - 6*guard))
  if (right) {
   // Keep the Dragon leg's own knee pivot, shin, ankle and heel together
   // behind its head. The original tail point seats against the muzzle.
   place(red('Dragon_•_knee'), arm, 0, 0, 0)
   const muzzle = place(red('Dragon_•_snout'), arm, 0, -.87, 1.229)
   for (const [side,,suffix] of sides) {
    const horn = red('Dragon_•_horn' + suffix)
    horn.rotateX(1.31)
    horn.quaternion.premultiply(new Q().setFromAxisAngle(zAxis, -side*.425))
   }
   const fit = ease(t, .51, .722)
   place(red('Dragon_•_tail_blade'), muzzle, 0, -1.773 - .75*(1-fit), 0).rotateY(-.52)
  } else {
   // Invert the entire Lion paw so all three native gold claws point down.
   place(red('Lion_•_Paw_1'), arm, 0, -.227, 0).rotateX(Math.PI)
  }
 }

 // Turn the Firebird's decorated face forward, retract the beak and open
 // the two layers. The new hinge barrels already land on the pin axes.
 const seat = ease(t, .493, .802)
 const fan = ease(t, .738, .955)
 const pack = place(red('Firebird'), root, 0, mix(11.2, 8.46, seat), mix(-8.83, -1.704, seat))
 pack.rotateY(Math.PI)
 pack.rotateX(rad * 87 * (1-ease(t, .177, .523)))
 red('Firebird_•_unfold_prow').rotateX(3.49 * ease(t, .355, .663))
 for (const [s] of sides) {
  const side = s < 0 ? 'port' : 'starboard'
  const wing = red('Firebird_•_wing_•_' + side)
  wing.quaternion.premultiply(new Q().setFromAxisAngle(zAxis, s*rad*45*fan))
  const tip = red('Firebird_•_primaries_•_' + side)
  tip.rotateX(rad * 32 * fan)
 }
}

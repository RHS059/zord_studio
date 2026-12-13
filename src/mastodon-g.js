import * as T from 'three'
import {H, group, createMaterialsG, createSculptor, ease, mix, batchByMaterial} from './mastodon-g-sculpt.js'
import {buildArmG} from './mastodon-g-arm.js'
import {accessoryG} from './mastodon-g-adapter.js'
import {buildMaskG} from './mastodon-g-mask.js'
import {buildLegG} from './mastodon-g-leg.js'

/**
 * Mastodon-G: 100% original multi-story battle-worn war-machine model.
 * - Hunched, muscular heavy-tank beast silhouette with towering lofted
 *   hexagonal shoulder pauldrons and sloped armored carapace
 * - 3D curved multi-plate battle-shield ears, wide-sweeping blade-fluted
 *   tusks, stealth cranium with compound glowing emerald optics, and
 *   5-segment overlapping-scale armored siege trunk
 * - Real 3-segment articulated mechanical rear tail
 * - Flared heavy-tank walker legs with cantilevered knee cowls, hydraulic
 *   conduits, rotary ankle hubs, 3-claw excavator toes & rear heel spurs
 * - Exposed dual-pivot Master Elbow cartridges (master_elbow.py) &
 *   articulated Master Hands (mastodon-hand.js)
 */
export function createMastodonG(edition = 'Modern', renderer, { batch = true } = {}) {
 const material = createMaterialsG(edition, renderer)
 const tools = createSculptor(material)
 const { armorBlockY, armorBlockZ, box, drum, ring, bolt, boltRow, shackle, vent } = tools

 const root = group(null, 'Mastodon')
 const carrier = group(root, 'travel carriage')
 const body = group(carrier, 'transformation')
 const cradle = group(body, 'front cradle')

 const mask = buildMaskG(body, tools), head = mask.head
 const forelegs = []
 const left = buildArmG(cradle, 1, tools, material)
 const right = buildArmG(cradle, -1, tools, material)
 const gear = [accessoryG(left, 1, tools), accessoryG(right, -1, tools)]

 // === HUNCHED ARMORED DORSAL CARAPACE & TURBINE BACKPLATE YOKE ===
 armorBlockY(cradle, 'chassis', 0, 0.28, -0.15, 0.04, 2.74, 0.94, 2.58, 0.88, 0.09, 0.08, 0.022)
 armorBlockY(cradle, 'obsidian', 0, 0.24, -0.04, 0.14, 1.72, 0.92, 1.56, 0.84, 0.10, 0.09, 0.022)
 // Central dorsal armored spine radiator with glowing ember heat-core slats.
 box(cradle, 'armorDark', 0, 0.14, 0.34, 1.48, 0.06, 0.62, 0.008, 0.06)
 box(cradle, 'ember', 0, 0.145, 0.34, 1.16, 0.02, 0.40, 0.003, 0.01)
 for (let i = -2; i <= 2; i++) {
  const rib = box(cradle, 'slate', 0, 0.175, 0.34 + i * 0.092, 1.32, 0.028, 0.046, 0.004, 0.008)
  rib.rotation.x = 0.26
 }
 shackle(cradle, 0, 0.17, 0.72, 1.15, 'y')
 boltRow(cradle, -0.62, 0.15, 0.06, 0.62, 0.15, 0.06, 5, 0.020, 'y', 'steel')

 for (const s of [-1, 1]) {
  // Heavy flared lateral yoke bulkheads & armored hinge cradles.
  armorBlockY(cradle, 'obsidian', s * 0.86, 0.76, -0.14, 0.10, 1.08, 0.94, 0.98, 0.86, 0.09, 0.08, 0.020)
  box(cradle, 'slate', s * 0.92, 0.10, 0.64, 0.24, 0.10, 0.72, 0.012, 0.028)
  boltRow(cradle, s * 0.92, 0.155, 0.36, s * 0.92, 0.155, 0.92, 3, 0.020, 'y', 'chrome')
  box(cradle, 'chassis', s * 1.24, 0.01, 0.06, 0.22, 0.16, 1.24, 0.016, 0.028)
  // Stationary piano-hinge turret knuckles sharing end faces with the wing bearings.
  for (const z of [-0.37, 0.37]) {
   drum(cradle, 'chassis', s * 1.54, 0, z, 0.082, 0.42, 'z', 16)
   box(cradle, 'gunmetal', s * 1.34, -0.01, z, 0.32, 0.15, 0.29, 0.012, 0.022)
   drum(cradle, 'obsidian', s * 1.54, 0, z, 0.142, 0.37, 'z', 18)
   ring(cradle, 'steel', s * 1.54, 0, z, 0.11, 0.146, 0.032, 'z', 16)
  }
  drum(cradle, 'gunmetal', s * 1.54, 0, 1.02, 0.082, 0.048, 'z', 14)
  // Wide-planted flared heavy-tank front walker legs (x = ±0.90, y = -0.04 -> exact y=0 street contact!).
  forelegs.push(buildLegG(cradle, s, true, tools, s * 0.90, -0.04, 0.42))
 }

 // === REAL 3-SEGMENT ARTICULATED MECHANICAL REAR TAIL (Reference Image 6!) ===
 // Rigid-hinged dorsal spine boom extends between the rear haunches in animal mode,
 // carrying 3 tapered armored tail segments + twin stabilizer fin, and folds flat
 // into the backplate recess during transformation (zero sliding or floating!).
 const tailBoom = group(cradle, 'tail boom', 0, 0.08, -0.22)
 drum(tailBoom, 'gunmetal', 0, 0, 0, 0.13, 0.40, 'x', 16)
 armorBlockZ(tailBoom, 'chassis', 0, 0.02, -1.62, 0, 0.34, 0.16, 0.42, 0.20, 0.05, 0.06, 0.016)
 armorBlockZ(tailBoom, 'obsidian', 0, 0.10, -1.58, -0.06, 0.28, 0.10, 0.36, 0.12, 0.04, 0.05, 0.012)
 const tailMount = group(tailBoom, 'tail mount', 0, -0.02, -1.62)
 drum(tailMount, 'steel', 0, 0, 0, 0.12, 0.32, 'x', 16)
 const tailLinks = []
 let tailParent = tailMount
 for (let i = 0; i < 3; i++) {
  const segLen = [0.46, 0.42, 0.40][i]
  const w0 = [0.28, 0.22, 0.16][i]
  const w1 = [0.22, 0.16, 0.10][i]
  const tSeg = group(tailParent, 'tail ' + (i + 1), 0, 0, i === 0 ? -0.06 : -tailLinks[i - 1].len)
  tailLinks.push({ node: tSeg, len: segLen })
  drum(tSeg, 'steel', 0, 0, 0, 0.080 - i * 0.014, w0 + 0.08, 'x', 14)
  armorBlockZ(tSeg, i === 2 ? 'steel' : 'gunmetal', 0, 0, -segLen, 0, w1, w1 * 0.85, w0, w0 * 0.85, 0.03, 0.04, 0.012)
  box(tSeg, 'obsidian', 0, w0 * 0.36, -segLen * 0.5, w1 * 0.78, 0.04, segLen * 0.74, 0.006, 0.01)
  if (i === 2) {
   for (const s of [-1, 1]) {
    const fin = armorBlockZ(tSeg, 'slate', s * 0.10, -0.02, -segLen - 0.26, -segLen + 0.06, 0.05, 0.14, 0.08, 0.18, 0.01, 0.02, 0.008)
    fin.rotation.y = -s * 0.24
   }
  }
  tailParent = tSeg
 }

 const tempBox = new T.Box3()
 function pose(t = 0, mode = 'arms', opts = {}) {
  const tank = mode === 'cannons'
  const gait = (opts.gait || 0) * (1 - ease(t, 0.001, 0.156))
  const step = opts.stride || 0
  const squat = gait * (0.024 + 0.023 * Math.cos(8 * Math.PI * step))
  carrier.position.y = 0
  // Animal mode: body.y(2.94) + cradle.y(-1.24) + foreleg(-0.04) - legDrop(1.66) = 0.000 exact!
  body.position.y = 2.94 * (1 - ease(t, 0.22, 0.72)) - squat
  const pitch = ease(t, 0.55, 0.78)
  cradle.position.set(0, mix(-1.24, tank ? 1.04 : 0, pitch), mix(0.92, tank ? -2.42 : -1.84, pitch))
  cradle.rotation.x = H * pitch

  // Rigid-hinged tail boom folds cleanly flush inside the backplate during transformation!
  const stow = ease(t, 0.14, 0.50)
  const wag = Math.sin(2 * Math.PI * step) * 0.12 * gait
  tailBoom.rotation.x = mix(0.18, 3.06, stow)
  tailMount.rotation.set(mix(-0.92, -3.06, stow), wag, 0)
  tailLinks.forEach(({ node }, i) => {
   node.rotation.x = mix([-0.24, -0.22, -0.16][i], [-0.12, -0.08, 0.0][i], stow)
   node.rotation.y = wag * (i + 1) * 0.55
  })

  for (const leg of forelegs) leg.set(gait, step, squat)
  left.set(t, tank, opts, gait, step, squat)
  right.set(t, tank, opts, gait, step, squat)
  for (const part of gear) part.set(t, tank, opts)
  mask.set(t, tank, opts, left, gait, step)
  return root
 }

 function solo(t = 0, mode = 'arms', opts = {}) {
  pose(t, mode, { ...opts, displayShield: true })
  carrier.updateMatrix()
  carrier.matrixWorld.copy(carrier.matrix)
  body.updateMatrixWorld(true)
  let floor = Infinity, shieldFloor = Infinity
  body.traverseVisible(mesh => {
   if (mesh.isMesh) {
    if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
    tempBox.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld)
    const shield = maskLinks.has(mesh)
    if (tempBox.min.y >= (shield ? shieldFloor : floor)) return
    const a = mesh.geometry.attributes.position.array, m = mesh.matrixWorld.elements
    for (let i = 0; i < a.length; i += 3) {
     const y = m[1] * a[i] + m[5] * a[i + 1] + m[9] * a[i + 2] + m[13]
     if (shield) shieldFloor = Math.min(shieldFloor, y)
     else floor = Math.min(floor, y)
    }
   }
  })
  const park = mode === 'arms' ? ease(t, 0.78, 1) : 0
  const adjust = park * (floor - shieldFloor)
  head.position.y += adjust
  carrier.position.y = -Math.min(floor, shieldFloor + adjust)
  return root
 }

 if (batch) batchByMaterial(root)
 const maskLinks = new Set()
 head.traverse(o => { if (o.isMesh) maskLinks.add(o) })
 pose()
 return { root, head, left: left.socket, right: right.socket, pose, solo }
}

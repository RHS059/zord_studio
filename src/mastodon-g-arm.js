import * as T from 'three'
import {group, scalePoly, ease, H} from './mastodon-g-sculpt.js'
import {hand} from './mastodon-hand-assembly.js'
import {buildMasterElbow} from './mastodon-g-elbow.js'
import {buildLegG} from './mastodon-g-leg.js'

/**
 * Original 3D Sculpted Towering Hexagonal Shoulder Pauldron (hoodG).
 * Built as a true 3D multi-station lofted sloped war-machine armor dome
 * with twin dorsal turbine nacelles, crane-lift shackles, sloped armor skirts,
 * and deeply recessed battle-worn gold/ivory/crimson "M" emblems.
 */
function buildPauldronG(arm, id, tools) {
 const { loft, armorBlockY, armorBlockZ, box, shell, face, bolt, boltRow, shackle, vent } = tools
 const cap = group(arm, id + ' shoulder hood')

 // True 3D lofted sloped hexagonal pauldron dome (rises sharply toward the top crown!).
 const domeStations = [
  // Lower pauldron flare (y = 0.05)
  [[-0.64, 0.05, -0.78], [0.64, 0.05, -0.78], [0.70, 0.05, 0.86], [-0.70, 0.05, 0.86]],
  // Mid pauldron shoulder belt (y = 0.48)
  [[-0.62, 0.48, -0.74], [0.62, 0.48, -0.74], [0.66, 0.48, 0.84], [-0.66, 0.48, 0.84]],
  // Sloped upper chamfer (y = 0.82) — towering hunched predator ridge!
  [[-0.48, 0.82, -0.52], [0.48, 0.82, -0.52], [0.52, 0.82, 0.66], [-0.52, 0.82, 0.66]],
  // Crown armor cap (y = 0.92)
  [[-0.36, 0.92, -0.38], [0.36, 0.92, -0.38], [0.40, 0.92, 0.50], [-0.40, 0.92, 0.50]]
 ]
 loft(cap, 'obsidian', domeStations, { capStart: true, capEnd: true, smooth: false })

 // Heavy angled front & rear armored pauldron brow skirts.
 const frontApron = armorBlockZ(cap, 'slate', 0, 0.56, 0.60, 0.98, 1.12, 0.42, 0.94, 0.24, 0.08, 0.06, 0.020)
 frontApron.rotation.x = 0.46
 const rearApron = armorBlockZ(cap, 'slate', 0, 0.52, -0.92, -0.54, 0.94, 0.24, 1.10, 0.40, 0.06, 0.08, 0.020)
 rearApron.rotation.x = -0.44

 // Twin dorsal cooling turbine nacelles on top of the peaked shoulder ridge + crane shackles!
 for (const a of [-1, 1]) {
  armorBlockY(cap, 'slate', a * 0.24, 0.08, 0.86, 0.98, 0.38, 0.80, 0.30, 0.68, 0.05, 0.04, 0.014)
  shackle(cap, a * 0.34, 0.95, 0.52, 1.10, 'y')
  boltRow(cap, a * 0.40, 0.92, -0.30, a * 0.40, 0.92, 0.34, 3, 0.022, 'y', 'steel')
 }
 // Deep recessed dorsal turbine exhaust louver bay with subtle ember heat core!
 box(cap, 'abyss', 0, 0.93, 0.08, 0.72, 0.06, 0.56, 0.008, 0.02)
 box(cap, 'ember', 0, 0.92, 0.08, 0.56, 0.02, 0.42, 0.003, 0.01)
 for (let i = 0; i < 5; i++) {
  const slat = box(cap, 'gunmetal', 0, 0.96, -0.12 + i * 0.10, 0.68, 0.028, 0.046, 0.004, 0.006)
  slat.rotation.x = 0.32
 }

 // Sculpted heavy battle-pauldron flank shields + bold recessed "M" crests (like Reference Image 10!).
 const crestOutline = [
  [-0.84, 0.22], [-0.46, 0.68], [0.78, 0.70], [0.92, 0.50],
  [0.92, -0.26], [-0.34, -0.60], [-0.62, -0.50], [-0.78, -0.30], [-0.84, -0.10]
 ]
 const badgePoly = [[-0.76, 0.19], [-0.42, 0.59], [0.83, 0.59], [0.84, -0.20], [-0.48, -0.49]]
 const mLetter = [
  [-0.62, 0.15], [-0.41, 0.36], [0.54, 0.36], [0.71, -0.15], [0.39, -0.23],
  [0.25, 0.16], [0.20, 0.15], [0.33, -0.24], [0.04, -0.32], [-0.14, 0.12],
  [-0.19, 0.12], [-0.02, -0.33], [-0.37, -0.42]
 ]
 for (const side of [-1, 1]) {
  const flank = face(cap, side, id + ' pauldron crest', side * 0.65, 0.14, 0.04)
  const mir = pts => pts.map(([x, y]) => [x * side, y])
  // Thick chamfered cast-steel armor backing + layered obsidian surround.
  shell(flank, 'armorDark', 0, 0, -0.05, mir(crestOutline), 0.19, 0.024)
  shell(flank, 'obsidian', 0, 0, 0.03, mir(scalePoly(crestOutline, 0.96)), 0.11, 0.028)
  // Corner armor bolts around the pauldron bevel.
  bolt(flank, 0.74 * side, 0.55, 0.088, 0.026, 'z', 'steel')
  bolt(flank, -0.44 * side, 0.54, 0.088, 0.026, 'z', 'steel')
  bolt(flank, 0.78 * side, -0.18, 0.088, 0.026, 'z', 'steel')
  bolt(flank, -0.56 * side, -0.40, 0.088, 0.026, 'z', 'steel')

  // Deeply recessed battle-worn gold frame + dark enamel bed + ivory rim + crimson "M".
  shell(flank, 'abyss', 0, 0, 0.088, mir(badgePoly), 0.052, 0.016)
  shell(flank, 'gold', 0, 0, 0.118, mir(scalePoly(badgePoly, 0.95)), 0.042, 0.012)
  shell(flank, 'armorDark', 0, 0, 0.138, mir(scalePoly(badgePoly, 0.84)), 0.020, 0.006)
  shell(flank, 'chassis', 0, 0, 0.148, mir(scalePoly(mLetter, 1.11)), 0.026, 0.005)
  shell(flank, 'ivory', 0, 0, 0.166, mir(scalePoly(mLetter, 1.05)), 0.026, 0.005)
  shell(flank, 'crimson', 0, 0, 0.184, mir(scalePoly(mLetter, 0.96)), 0.026, 0.005)
 }
 return cap
}

/**
 * Mastodon-G Original Heavy Armored Arm Assembly:
 * - Sloped armored wing deck + dorsal exhaust vents + crimson/gold war stripe
 * - Heavy eccentric turret rotor & seated Megazord shoulder joint
 * - Towering 3D lofted hexagonal shoulder pauldron (hoodG)
 * - Armored biceps with exposed hydraulic triceps & braided power conduits
 * - Heroic exposed dual-pivot MASTER ELBOW cartridge (from master_elbow.py)
 * - Flared octagonal pile-driver forearm gauntlets with stepped rotary hubs
 * - Articulated MASTER HAND (from mastodon-hand-assembly.js) + rear flared tank leg
 */
export function buildArmG(cradle, s, tools, material) {
 const { armorBlockY, armorBlockZ, box, drum, ring, conduit, face, bolt, boltRow, shell, vent, piston } = tools
 const id = s > 0 ? 'Left' : 'Right'

 // === SLOPED ARMORED WING DECK & HEAVY TURRET PIANO HINGE ===
 const wing = group(cradle, id + ' wing', s * 1.54, 0, 0)
 // Heavy structural wing plate + Bear shoulder latch lugs.
 box(wing, 'obsidian', -s * 0.78, 0.14, 0, 1.32, 0.048, 1.94, 0.008, 0.036)
 box(wing, 'gunmetal', -s * 1.34, 0.01, 0.82, 0.16, 0.24, 0.22, 0.008, 0.016)
 box(wing, 'gunmetal', -s * 0.62, 0.01, -0.22, 0.14, 0.24, 0.10, 0.008, 0.012)

 // Sloped dorsal armor deck with recessed cooling turbine bay.
 armorBlockY(wing, 'slate', -s * 0.76, 0.56, 0.16, 0.34, 1.18, 0.72, 1.02, 0.60, 0.08, 0.06, 0.018)
 box(wing, 'abyss', -s * 0.76, 0.34, 0.56, 0.84, 0.03, 0.44, 0.004, 0.018)
 for (let i = -2; i <= 2; i++) {
  const slat = box(wing, 'steel', -s * 0.76, 0.355, 0.56 + i * 0.088, 0.78, 0.028, 0.048, 0.004, 0.006)
  slat.rotation.x = 0.28
 }
 // Heavy outer armored flank bumper rail with crimson/gold battle stripes + bolts.
 armorBlockZ(wing, 'obsidian', -s * 0.10, 0.24, -0.96, 0.96, 0.24, 0.22, 0.24, 0.22, 0.04, 0.04, 0.016)
 const trim = face(wing, s, id + ' wing stripe', 0.02 * s, 0.22, 0)
 box(trim, 'crimson', 0, 0.02, 0.016, 1.82, 0.16, 0.032, 0.005, 0.01)
 box(trim, 'gold', 0, 0.02, 0.036, 1.80, 0.11, 0.026, 0.004, 0.008)
 boltRow(trim, -0.80, 0.02, 0.050, 0.80, 0.02, 0.050, 5, 0.020, 'z', 'steel')

 // Three massive piano-hinge turret bearings along the wing edge.
 for (const z of [-0.74, 0, 0.74]) {
  box(wing, 'obsidian', -s * 0.10, 0.11, z, 0.20, 0.14, 0.28, 0.012, 0.022)
  drum(wing, 'chassis', 0, 0, z, 0.135, 0.33, 'z', 20)
  drum(wing, 'gunmetal', 0, 0, z, 0.142, 0.10, 'z', 20)
  ring(wing, 'steel', 0, 0, z, 0.11, 0.146, 0.034, 'z', 18)
 }
 drum(wing, 'titanium', 0, 0, 0.94, 0.095, 0.12, 'z', 16)

 // === ECCENTRIC SHOULDER ROTOR & SEATED MEGAZORD SHOULDER PIVOT ===
 // Exact geometry: wing(1.54) + turn(-1.26) + axis(+0.64, +0.18) ->
 // Animal mode rear-leg X = ±0.92; Arms mode shoulder pivot = (±1.72, 0.00, +0.06)!
 const turn = group(wing, id + ' shoulder rotor', -s * 1.26, 0, 0)
 drum(turn, 'chassis', 0, 0.28, 0, 0.21, 0.28, 'y', 20)
 box(turn, 'gunmetal', s * 0.24, 0.32, 0, 0.76, 0.34, 0.38, 0.026, 0.06)
 const crown = [new T.Vector2(0, 0.12), new T.Vector2(0.26, 0.12)]
 for (const a of [0.66, 0.49, 0.35, 0.28, 0.21, 0.14, 0.07, 0]) {
  crown.push(new T.Vector2(0.42 * Math.sin(a), 0.42 * Math.cos(a)))
 }
 tools.mesh(turn, 'titanium', new T.LatheGeometry(crown, 20), s * 0.64, 0.18, 0)

 const axis = group(turn, id + ' seated pivot', s * 0.64, 0.18, 0)
 const standing = new T.Quaternion().setFromEuler(new T.Euler(-H, 0, -s * H))
 axis.quaternion.copy(standing).invert()
 const swivel = group(axis, id + ' shoulder swivel')
 const socket = group(swivel, id + ' shoulder', s * 1.04, 0, 0)
 const arm = group(socket, id + ' upper arm')
 arm.quaternion.copy(standing)

 // === TOWERING HEXAGONAL PAULDRON & HEAVY SHOULDER CHASSIS ===
 const cap = buildPauldronG(arm, id, tools)
 box(arm, 'chassis', 0, 0, 0, 0.98, 1.04, 1.32, 0.036, 0.16)
 drum(arm, 'gunmetal', 0, 0, 0, 0.40, 1.02, 'x', 20)
 drum(arm, 'chassis', 0, -0.46, 0, 0.42, 0.22, 'y', 20)
 drum(arm, 'steel', 0, -0.58, 0, 0.28, 0.10, 'y', 20)

 // Armored front docking bay (exposed when the Warhead detaches).
 armorBlockZ(arm, 'gunmetal', 0, -0.04, 0.56, 0.96, 0.94, 1.08, 0.86, 0.96, 0.10, 0.09, 0.028)
 box(arm, 'titanium', 0, -0.04, 0.98, 0.82, 0.88, 0.12, 0.024, 0.08)
 box(arm, 'abyss', 0, -0.04, 1.05, 0.42, 0.38, 0.044, 0.008, 0.03)
 for (const a of [-1, 1]) {
  box(arm, 'crimson', a * 0.095, -0.04, 1.08, 0.14, 0.26, 0.08, 0.01, 0.014)
  bolt(arm, a * 0.32, 0.30, 1.045, 0.024, 'z', 'chrome')
  bolt(arm, a * 0.32, -0.38, 1.045, 0.024, 'z', 'chrome')
 }

 // === SCULPTED HYDRAULIC BICEPS & ARMORED GREAVES ===
 // Terminates around z = -1.28 so the twin-pin Master Elbow is prominently exposed!
 const upper = group(arm, id + ' biceps')
 upper.userData.staticSub = true
 armorBlockZ(upper, 'titanium', 0, -0.04, -1.24, -0.58, 0.82, 0.78, 0.94, 0.88, 0.10, 0.11, 0.026)
 box(upper, 'obsidian', 0, -0.04, -0.94, 0.96, 0.86, 0.24, 0.022, 0.09)
 for (const a of [-1, 1]) {
  // Bolted outer bicep armor plates + exposed hydraulic actuators + curved conduits!
  armorBlockZ(upper, 'slate', a * 0.44, -0.04, -1.22, -0.68, 0.18, 0.62, 0.16, 0.68, 0.03, 0.03, 0.014)
  bolt(upper, a * 0.53, 0.14, -0.95, 0.022, a > 0 ? 'x' : '-x', 'chrome')
  bolt(upper, a * 0.53, -0.22, -0.95, 0.022, a > 0 ? 'x' : '-x', 'chrome')
  piston(upper, a * 0.36, 0.34, -0.60, a * 0.36, 0.30, -1.26, 0.056, 0.032, 'gunmetal', 'chrome')
  conduit(upper, 'chassis', [
   [a * 0.42, -0.28, -0.66],
   [a * 0.48, -0.38, -0.96],
   [a * 0.34, -0.26, -1.24]
  ], 0.028, 10)
 }

 // === HEROIC EXPOSED DUAL-PIVOT MASTER ELBOW CARTRIDGE (master_elbow.py) ===
 const masterElbow = buildMasterElbow(arm, s, id, tools, -1.55, -0.04, 2.55, 1.18)

 // Heavy armored forearm clevis fork mounted on Master Elbow's lower keyed insert,
 // reaching the transverse rear-leg hinge at z = -1.55 - 0.74 = -2.29!
 const fork = masterElbow.lowerMount
 const zHingeRel = -2.29 - (-1.55 - masterElbow.halfSpan)
 const hinge = group(fork, id + ' rear leg hinge', 0, -0.06, zHingeRel)

 // Sculpted dark-gunmetal armored yoke framing the Master Elbow and forearm pocket!
 for (const a of [-1, 1]) {
  const yRail = a < 0 ? -0.54 : 0.50
  armorBlockZ(fork, 'gunmetal', 0, yRail, -0.10, 0.14, 1.62, 0.14, 1.56, 0.14, 0.04, 0.04, 0.016)
  boltRow(fork, -0.56, yRail + a * 0.072, 0.02, 0.56, yRail + a * 0.072, 0.02, 4, 0.020, a > 0 ? 'y' : '-y', 'chrome')
  // Heavy outer armored clevis side rails leading to the forearm hinge pins.
  box(fork, 'slate', a * 0.81, -0.02, -0.02, 0.13, 1.12, 0.28, 0.016, 0.036)
  box(fork, 'gunmetal', a * 0.81, -0.06, zHingeRel * 0.52, 0.11, 0.30, Math.abs(zHingeRel) + 0.12, 0.015, 0.036)
  bolt(fork, a * 0.87, -0.06, zHingeRel * 0.45, 0.028, a > 0 ? 'x' : '-x', 'chrome')
  // Transverse heavy forearm pivot drums + brass lock bolts.
  drum(hinge, 'gunmetal', a * 0.74, 0, 0, 0.125, 0.052, 'x', 18)
  drum(hinge, 'steel', a * 0.87, 0, 0, 0.102, 0.024, 'x', 18)
  bolt(hinge, a * 0.885, 0, 0, 0.038, a > 0 ? 'x' : '-x', 'brass')
 }

 // === BRUTAL FLARED OCTAGONAL PILE-DRIVER FOREARM GAUNTLET ===
 const lower = group(hinge, id + ' forearm', 0, -0.26, -0.016)
 // Flared faceted octagonal gauntlet cheeks (wider & heavier toward the fist — Pacific Rim style!).
 const gauntletPoly = [
  [-0.76, -0.78], [-0.70, 0.34], [-0.46, 0.52], [0.42, 0.54],
  [0.74, 0.34], [0.78, -0.78], [0.30, -0.88], [-0.36, -0.88]
 ]
 for (const side of [-1, 1]) {
  const cheek = face(lower, side, id + ' gauntlet wall', side * 0.65)
  // Thick flared obsidian armor shell + beveled slate outer bracer plate.
  shell(cheek, 'obsidian', 0, 0, 0, gauntletPoly, 0.15, 0.024)
  shell(cheek, 'slate', 0, 0, 0.072, scalePoly(gauntletPoly, 0.92), 0.056, 0.014)

  // Heavy recessed upper gauntlet turbine vent + brushed steel sensor hatch.
  box(cheek, 'armorDark', 0, 0.08, 0.095, 0.68, 0.22, 0.036, 0.012, 0.03)
  box(cheek, 'steel', -0.05, 0.12, 0.118, 0.46, 0.072, 0.018, 0.006, 0.014)
  vent(cheek, 0, -0.06, 0.106, 0.54, 0.13, 0.034, 3, 'chassis', 'gunmetal', false)

  // Heavy battle-worn crimson & aged ochre-gold lower gauntlet cuff bands + armor rivets!
  box(cheek, 'crimson', 0.01, -0.45, 0.122, 1.46, 0.36, 0.054, 0.009, 0.016)
  box(cheek, 'gold', 0.01, -0.45, 0.154, 1.44, 0.25, 0.040, 0.007, 0.014)
  boltRow(cheek, -0.62, -0.45, 0.176, 0.64, -0.45, 0.176, 4, 0.020, 'z', 'steel')

  // Colossal stepped turret rotary cuff hub disc!
  drum(cheek, 'chassis', 0, -0.72, 0.138, 0.275, 0.128, 'z', 24)
  ring(cheek, 'gunmetal', 0, -0.72, 0.190, 0.195, 0.265, 0.048, 'z', 24)
  drum(cheek, 'steel', 0, -0.72, 0.208, 0.212, 0.048, 'z', 24)
  drum(cheek, 'gold', 0, -0.72, 0.242, 0.158, 0.034, 'z', 24)
  drum(cheek, 'brass', 0, -0.72, 0.260, 0.080, 0.016, 'z', 16)
  for (let b = 0; b < 6; b++) {
   const ba = (b * Math.PI) / 3
   bolt(cheek, Math.cos(ba) * 0.184, -0.72 + Math.sin(ba) * 0.184, 0.232, 0.016, 'z', 'chrome')
  }
  bolt(cheek, -0.48, 0.35, 0.106, 0.044, 'z', 'steel')
  bolt(cheek, 0.48, 0.35, 0.106, 0.044, 'z', 'steel')
 }
 // Heavy front & rear armored gauntlet bumper ribs bridging the lower cuff.
 for (const fz of [-1, 1]) {
  box(lower, 'gunmetal', 0, -0.02, fz * 0.72, 1.24, 0.18, 0.10, 0.016, 0.03)
 }

 // === COAXIAL CUFF EXCHANGE: MASTER HAND + FLARED REAR TANK LEG ===
 const drumAxis = group(lower, id + ' cuff exchange', 0, -0.72, 0)
 for (const a of [-1, 1]) {
  drum(drumAxis, 'gunmetal', a * 0.54, 0, 0, 0.17, 0.10, 'x', 18)
  box(drumAxis, 'chassis', a * 0.47, -0.075, 0, 0.18, 0.26, 0.22, 0.015, 0.028)
 }

 // Reinforced armored wrist collar + articulated MASTER HAND (src/mastodon-hand-assembly.js)!
 const wristAxis = group(drumAxis, id + ' hand axle')
 wristAxis.rotation.x = H
 box(wristAxis, 'gunmetal', 0, 0, -0.05, 0.76, 0.24, 0.13, 0.016, 0.03)
 drum(wristAxis, 'chassis', -s * 0.03, 0.05, -0.15, 0.26, 0.14, 'z', 18)
 ring(wristAxis, 'steel', -s * 0.03, 0.05, -0.22, 0.18, 0.27, 0.05, 'z', 18)

 const wrist = group(wristAxis, id + ' wrist slide', -s * 0.032, 0.075, -0.345)
 const fingers = hand(s, material)
 fingers.root.scale.y = -1
 fingers.root.scale.multiplyScalar(0.84)
 fingers.root.userData.insert = true
 wrist.add(fingers.root)

 const pad = group(drumAxis, id + ' silver foot return', 0, -0.18, 0)
 const rear = buildLegG(pad, s, false, tools, 0, 0, 0)

 function set(t, tank, opts, gait, stride, squat) {
  const open = ease(t, 0.32, 0.55), toTank = ease(t, 0.55, 0.78)
  const toArms = tank ? 0 : ease(t, 0.781, 0.993)
  const settle = tank ? 0 : ease(t, 0.875, 1)
  wing.rotation.z = -s * H * open
  turn.rotation.y = s * H * (toTank + toArms)
  swivel.rotation.set(-(opts.lift ?? 0.08) * settle, 0, s * (opts.bend ?? 0.194) * settle, 'ZXY')
  cap.rotation.x = H * ease(t, 0.44, 0.706) - 0.16 * settle
  hinge.rotation.x = H * ease(t, 0.16, 0.32)

  // Synchronized 50/50 flexion across BOTH pins of the Master Elbow cartridge!
  const elbowAngle = tank ? 0 : s * (-0.61 * Math.sin(toArms * Math.PI) * (1 - settle) + (opts.elbow ?? -0.246) * settle)
  masterElbow.setBend(elbowAngle)

  const exchange = tank ? 0 : ease(t, 0.817, 0.985)
  drumAxis.rotation.x = Math.PI * exchange
  fingers.set(tank ? 1 : 1 + ((opts.curl ?? 1) - 1) * ease(t, 0.971, 1))
  rear.set(gait, stride, squat + (tank ? 0 : 0.46 * ease(t, 0.751, 0.814)))
 }

 return { set, wing, socket, arm, lower, wrist, sole: rear.sole, hood: cap, masterElbow }
}

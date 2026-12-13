import * as T from 'three'
import {group} from './mastodon-g-sculpt.js'

/**
 * Mastodon-G Original Flared Heavy-Tank Walker Legs.
 * Sculpted with true 3D tapered armor frustums, overhanging obsidian thigh
 * skirts, dual hydraulic rams, cantilevered V-brow knee cowls, flared
 * trapezoidal shin greaves, rotary turret ankle hubs, 3 splayed excavator
 * toe-claws, and articulated rear stabilizer heel spurs.
 *
 * Total rigid vertical drop below hip: a(0.66) + b(0.64) + soleBottom(0.36) = 1.660.
 */
export function buildLegG(parent, s, front, tools, x, y, z) {
 const { armorBlockY, armorBlockZ, box, drum, ring, conduit, bolt, boltRow, vent, piston, face } = tools
 const a = 0.66, b = 0.64
 const hip = group(parent, (front ? 'Front' : 'Rear') + (s === 1 ? ' left' : ' right') + ' thigh', x, y, z)
 const bore = group(parent, (front ? 'Front' : 'Rear') + ' piston sleeve', x, y, z)
 const knee = group(hip, 'fixed shin', 0, -a, 0)
 const sole = group(knee, 'sole', 0, -b, 0)

 // === OVERHANGING ARMORED THIGH SKIRT & PISTON HOUSING (bore) ===
 // Heavy flared dark obsidian armored thigh cowl overhanging the upper shin.
 armorBlockY(bore, 'obsidian', 0, 0.02, -0.44, -0.04, 1.06, 0.98, 0.94, 0.88, 0.10, 0.08, 0.024)
 // Recessed dark mechanical belly frame inside the skirt.
 box(bore, 'chassis', 0, -0.14, 0.02, 0.88, 0.16, 0.82, 0.014, 0.05)
 // Front sloped armored thigh apron with twin recessed turbine louver vents.
 armorBlockZ(bore, 'slate', 0, -0.25, 0.44, 0.56, 0.92, 0.36, 0.80, 0.28, 0.08, 0.06, 0.018)
 for (const sign of [-1, 1]) {
  vent(bore, sign * 0.22, -0.25, 0.562, 0.28, 0.15, 0.036, 3, 'chassis', 'steel', false)
  bolt(bore, sign * 0.40, -0.15, 0.556, 0.022, 'z', 'chrome')
  bolt(bore, sign * 0.40, -0.35, 0.556, 0.022, 'z', 'chrome')
  // Heavy outer guide rails along the flanks of the thigh skirt.
  box(bore, 'gunmetal', sign * 0.50, -0.22, 0.02, 0.08, 0.32, 0.72, 0.012, 0.03)
  boltRow(bore, sign * 0.542, -0.22, -0.22, sign * 0.542, -0.22, 0.26, 3, 0.020, sign > 0 ? 'x' : '-x', 'steel')
 }
 // Rear heavy armored thigh bulkhead.
 armorBlockZ(bore, 'gunmetal', 0, -0.26, -0.49, -0.40, 0.86, 0.34, 0.92, 0.38, 0.06, 0.06, 0.016)

 // === DUAL TELESCOPING HYDRAULIC THIGH RAMS (hip) ===
 armorBlockY(hip, 'gunmetal', 0, 0, -0.64, -0.44, 0.76, 0.70, 0.68, 0.64, 0.08, 0.06, 0.02)
 for (const sign of [-1, 1]) {
  piston(hip, sign * 0.25, -0.14, 0.19, sign * 0.25, -0.60, 0.19, 0.060, 0.036, 'chassis', 'chrome')
  piston(hip, sign * 0.25, -0.14, -0.19, sign * 0.25, -0.60, -0.19, 0.060, 0.036, 'chassis', 'chrome')
 }

 // === FLARED TRAPEZOIDAL ARMORED SHIN & KNEE COWL (knee) ===
 // Dramatic wide-flared dark-titanium & gunmetal lower leg hull (widens toward the ankle!).
 armorBlockY(knee, 'titanium', 0, 0.01, -0.62, 0.14, 1.04, 0.96, 0.84, 0.78, 0.12, 0.09, 0.026)
 // Dark recessed collar band at top of shin + mid-shin armor seam groove.
 box(knee, 'chassis', 0, 0.13, 0.01, 0.82, 0.07, 0.76, 0.01, 0.07)
 box(knee, 'abyss', 0, -0.16, 0.01, 0.96, 0.030, 0.88, 0.004, 0.08)

 // Cantilevered angular V-brow knee-cap armor shield overhanging front of shin!
 armorBlockZ(knee, 'obsidian', 0, -0.04, 0.34, 0.58, 0.56, 0.44, 0.38, 0.30, 0.07, 0.05, 0.022)
 armorBlockZ(knee, 'plate', 0, -0.02, 0.55, 0.62, 0.36, 0.26, 0.28, 0.20, 0.05, 0.04, 0.014)
 vent(knee, 0, -0.04, 0.618, 0.20, 0.13, 0.032, 3, 'chassis', 'chrome', true)
 // Twin flared lower-shin greave plates flanking the knee cowl.
 for (const sign of [-1, 1]) {
  const greave = armorBlockZ(knee, 'steel', sign * 0.26, -0.36, 0.40, 0.54, 0.40, 0.38, 0.32, 0.30, 0.06, 0.04, 0.016)
  greave.rotation.y = sign * 0.10
  bolt(knee, sign * 0.34, -0.24, 0.535, 0.022, 'z', 'chrome')
  bolt(knee, sign * 0.34, -0.48, 0.535, 0.022, 'z', 'chrome')
  // Rear exposed calf hydraulic damper + braided hydraulic power conduit!
  piston(knee, sign * 0.24, 0.06, -0.44, sign * 0.28, -0.56, -0.50, 0.054, 0.032, 'gunmetal', 'chrome')
  conduit(knee, 'chassis', [
   [sign * 0.38, 0.02, -0.26],
   [sign * 0.46, -0.22, -0.36],
   [sign * 0.42, -0.50, -0.24]
  ], 0.026, 10)
 }
 // Rear armored calf spine plate.
 armorBlockZ(knee, 'slate', 0, -0.26, -0.54, -0.42, 0.30, 0.48, 0.38, 0.54, 0.05, 0.06, 0.016)

 // Heavy lateral ankle armor shields + massive turret-style rotary ankle hubs.
 for (const side of [-1, 1]) {
  const flank = face(knee, side, 'ankle guard', side * 0.49, -0.34, 0.01)
  // Angled beveled dark-obsidian outer ankle armor skirt.
  armorBlockZ(flank, 'obsidian', 0, -0.02, -0.02, 0.10, 0.78, 0.52, 0.66, 0.40, 0.09, 0.07, 0.018)
  // Massive circular rotary ankle joint hub (gunmetal drum -> steel ring -> 6 bolts -> brass core).
  drum(flank, 'gunmetal', 0, 0.16, 0.08, 0.20, 0.09, 'z', 20)
  ring(flank, 'steel', 0, 0.16, 0.12, 0.12, 0.18, 0.036, 'z', 20)
  drum(flank, 'brass', 0, 0.16, 0.135, 0.092, 0.024, 'z', 16)
  drum(flank, 'chassis', 0, 0.16, 0.148, 0.044, 0.014, 'z', 12)
  for (let i = 0; i < 6; i++) {
   const ang = (i * Math.PI) / 3
   bolt(flank, Math.cos(ang) * 0.15, 0.16 + Math.sin(ang) * 0.15, 0.134, 0.015, 'z', 'chrome')
  }
  // Recessed lower vent slots on ankle shield.
  vent(flank, 0, -0.14, 0.102, 0.44, 0.14, 0.028, 3, 'chassis', 'gunmetal', false)
 }

 // === COLOSSAL SPLAYED 3-CLAW BULLDOZER FOOT & HEEL SPUR (sole) ===
 // Wide flared trapezoidal foot chassis (bottom at y = -0.360 exact!).
 armorBlockY(sole, 'gunmetal', 0, 0.04, -0.340, -0.02, 1.12, 1.10, 1.00, 0.98, 0.14, 0.10, 0.024)
 armorBlockY(sole, 'obsidian', 0, 0.04, -0.12, 0.04, 1.04, 1.02, 0.96, 0.94, 0.10, 0.08, 0.018)

 // Three massive sloped heavy-excavator armored toe-claws!
 // Outer front face of each toe sits at z = 0.720 for solid shield-clamp contact!
 for (let i = -1; i <= 1; i++) {
  const tx = i * 0.34
  // Sloped tapered armored toe prow resting flush above the y=-0.360 sole tread plane.
  const toe = armorBlockZ(sole, 'titanium', tx, -0.14, 0.36, 0.70, 0.30, 0.29, 0.27, 0.19, 0.045, 0.035, 0.018)
  toe.rotation.x = 0.09
  // Dark armored upper toe knuckle guard.
  const cap = armorBlockZ(sole, 'obsidian', tx, -0.05, 0.38, 0.62, 0.25, 0.11, 0.20, 0.07, 0.03, 0.02, 0.010)
  cap.rotation.x = 0.22
  // Heavy forged-steel front impact bumper plate (exact front face z = 0.720!).
  box(sole, 'steel', tx, -0.22, 0.704, 0.255, 0.156, 0.032, 0.006, 0.022)
  bolt(sole, tx, -0.06, 0.63, 0.020, 'z', 'chrome')
 }

 // Lateral armored stabilizer foot wings with bolted trim.
 for (const side of [-1, 1]) {
  armorBlockY(sole, 'slate', side * 0.56, 0.02, -0.32, -0.08, 0.16, 0.82, 0.10, 0.72, 0.04, 0.03, 0.014)
  boltRow(sole, side * 0.62, -0.20, -0.24, side * 0.62, -0.20, 0.28, 4, 0.018, side > 0 ? 'x' : '-x', 'chrome')
 }

 // Heavy tapered rear stabilizer heel spur (excavator-style anchor!).
 armorBlockZ(sole, 'gunmetal', 0, -0.21, -0.74, -0.46, 0.52, 0.16, 0.74, 0.26, 0.06, 0.08, 0.018)
 box(sole, 'steel', 0, -0.25, -0.74, 0.44, 0.10, 0.04, 0.006, 0.018)

 // Heavy industrial underside traction treads (exact lowest plane y = -0.360!).
 box(sole, 'chassis', 0, -0.346, 0.02, 0.98, 0.020, 0.98, 0.003, 0.09)
 for (const ix of [-0.32, 0, 0.32]) {
  box(sole, 'steel', ix, -0.355, 0.04, 0.16, 0.010, 0.82, 0.002, 0.02)
 }
 for (const iz of [-0.32, 0.34]) {
  box(sole, 'gunmetal', 0, -0.355, iz, 0.84, 0.010, 0.14, 0.002, 0.02)
 }

 function set(gait, stride, squat) {
  const stroke = T.MathUtils.euclideanModulo(stride - (front ? (s > 0 ? 0 : 0.5) : (s > 0 ? 0.75 : 0.25)), 1)
  const phase = (stroke - 0.27) / 0.73
  const stomp = phase <= 0 ? 0 : Math.sin(phase * Math.PI) ** 2
  hip.position.y = y + squat + (front ? 0.26 : 0.32) * gait * stomp
 }
 return { set, sole, hip }
}

import * as T from 'three'
import {H, group, ease, mix, buildLoftGeometry} from './mastodon-g-sculpt.js'

/**
 * Original 16-station wide-sweeping blade-beveled war-mammoth battle tusks.
 * Arches dramatically outward, downward, and slashes skyward with recessed
 * dark fuller grooves and two seamless tangent-aligned machined root collars.
 */
function buildBattleTuskG(s) {
 const ctrl = [
  [0.000,  0.000, 0.000, 0.36],
  [0.110, -0.180, 0.280, 0.33],
  [0.340, -0.335, 0.690, 0.275],
  [0.580, -0.280, 1.120, 0.215],
  [0.745,  0.020, 1.490, 0.155],
  [0.775,  0.440, 1.685, 0.100],
  [0.655,  0.840, 1.615, 0.048],
  [0.505,  1.095, 1.465, 0.009]
 ]
 const posCurve = new T.CatmullRomCurve3(ctrl.map(c => new T.Vector3(s * c[0], c[1], c[2])))
 const radAt = t => {
  const f = t * (ctrl.length - 1)
  const i = Math.min(ctrl.length - 2, Math.floor(f))
  return mix(ctrl[i][3], ctrl[i + 1][3], f - i)
 }
 const N = 12
 // Smooth parallel-transport frame along the tusk curve (zero Frenet flip near vertical tip!).
 const steps = 20
 const frames = []
 let prevRight = new T.Vector3(s, 0, 0)
 for (let i = 0; i <= steps; i++) {
  const t = i / steps
  const pt = posCurve.getPoint(t)
  const tang = posCurve.getTangent(t).normalize()
  const right = prevRight.clone().addScaledVector(tang, -prevRight.dot(tang)).normalize()
  const up = new T.Vector3().crossVectors(tang, right).normalize()
  prevRight = right
  frames.push({ t, pt, tang, right, up, d: radAt(t) })
 }
 function ringFromFrame(f, rMul, fluteAmt) {
  const ring = []
  for (let j = 0; j < N; j++) {
   const a = (j / N) * Math.PI * 2
   const isFlute = (j === 0 || j === 6) && f.t > 0.14 && f.t < 0.84
   const fl = isFlute ? (1 - fluteAmt) : 1
   const rx = f.d * 0.48 * rMul * fl * Math.cos(a)
   const ry = f.d * 0.60 * rMul * Math.sin(a)
   const p = f.pt.clone().addScaledVector(f.right, rx).addScaledVector(f.up, ry)
   ring.push([p.x, p.y, p.z])
  }
  return ring
 }
 function sampleRing(t, rMul, fluteAmt) {
  const f = t * steps
  const i = Math.min(steps - 1, Math.floor(f))
  const u = f - i
  const a = frames[i], b = frames[i + 1]
  const pt = posCurve.getPoint(t)
  const right = a.right.clone().lerp(b.right, u).normalize()
  const up = a.up.clone().lerp(b.up, u).normalize()
  return ringFromFrame({ t, pt, right, up, d: radAt(t) }, rMul, fluteAmt)
 }
 const bladeRings = frames.map(f => ringFromFrame(f, 1.0, 0.15))

 // Closed beveled collar rings whose inner edges tuck inside the tusk core (r=0.95).
 const makeSleeve = (t0, t1, rOut) => buildLoftGeometry([
  sampleRing(t0, 0.95, 0),
  sampleRing(t0 + 0.008, rOut, 0),
  sampleRing(t1 - 0.008, rOut, 0),
  sampleRing(t1, 0.95, 0)
 ], { capStart: true, capEnd: true, smooth: false })

 return {
  blade: buildLoftGeometry(bladeRings, { capStart: true, capEnd: true, smooth: false }),
  collarA: makeSleeve(0.025, 0.095, 1.15),
  collarB: makeSleeve(0.115, 0.175, 1.11)
 }
}

/**
 * 3D Curved, Swept Multi-Plate Battle-Shield Ear Wing.
 * Built with true 3D curvature wrapping outward and slightly forward around
 * the warhead, NOT a flat 2D extrusion!
 */
function buildCurvedEarWing(parent, s, tools) {
 const { loft, box, drum, bolt, boltRow, piston } = tools
 // Build a swept curved 3D faceted battle-shield wing from 4 radial spanwise stations
 // (root u=0 -> inner mid u=0.35 -> outer crest u=0.78 -> beveled tip u=1.0).
 // Each station curves forward in Z and angles in Y to form an aggressive swept shield!
 function curvedPanel(key, stations, zFrontOff, zBackOff) {
  const rings = stations.map(([x, yTop, yMidT, yMidB, yBot, zCurve]) => [
   [s * x, yTop, zCurve + zFrontOff],
   [s * x, yMidT, zCurve + zFrontOff + 0.03],
   [s * x, yMidB, zCurve + zFrontOff + 0.03],
   [s * x, yBot, zCurve + zFrontOff],
   [s * x, yBot + 0.04, zCurve + zBackOff],
   [s * x, yMidB, zCurve + zBackOff - 0.02],
   [s * x, yMidT, zCurve + zBackOff - 0.02],
   [s * x, yTop - 0.04, zCurve + zBackOff]
  ])
  return loft(parent, key, rings, { capStart: true, capEnd: true, smooth: false })
 }

 // Main dark armor backing shield (dramatic swept-high aggressive mammoth ear silhouette!).
 const outerStations = [
  [0.02,  0.34,  0.14, -0.10, -0.26,  0.00],
  [0.34,  0.66,  0.26, -0.20, -0.52,  0.06],
  [0.86,  0.92,  0.38, -0.26, -0.84,  0.20],
  [1.12,  0.54,  0.24, -0.18, -0.60,  0.34]
 ]
 curvedPanel('armorDark', outerStations, 0.05, -0.10)

 // Stepped weathered gold outer battle-frame following the exact 3D curve!
 const goldStations = outerStations.map(([x, yt, ymt, ymb, yb, zc]) => [
  x * 0.985 + 0.01, yt * 0.96, ymt * 0.96, ymb * 0.96, yb * 0.96, zc + 0.048
 ])
 curvedPanel('gold', goldStations, 0.034, -0.010)

 // Recessed battle-scarred crimson outer strike band!
 const crimsonStations = outerStations.map(([x, yt, ymt, ymb, yb, zc]) => [
  x * 0.93 + 0.03, yt * 0.87, ymt * 0.87, ymb * 0.87, yb * 0.87, zc + 0.072
 ])
 curvedPanel('crimson', crimsonStations, 0.024, -0.008)

 // Thick sculpted obsidian inner battle-armor face plates (split into upper, mid, lower).
 const faceStations = [
  [0.08,  0.27,  0.11, -0.08, -0.20,  0.085],
  [0.36,  0.54,  0.22, -0.16, -0.42,  0.145],
  [0.78,  0.72,  0.30, -0.20, -0.66,  0.275],
  [0.98,  0.40,  0.18, -0.14, -0.46,  0.385]
 ]
 curvedPanel('obsidian', faceStations, 0.028, -0.012)

 // Swept raised weathered gold horizontal battle ribs across the 3D ear curve!
 for (const [yStart, yMid, yEnd] of [[0.14, 0.24, 0.44], [-0.12, -0.18, -0.32]]) {
  const ribSt = [
   [0.06, yStart + 0.045, yStart + 0.02, yStart - 0.02, yStart - 0.045, 0.118],
   [0.40, yMid + 0.050,   yMid + 0.02,   yMid - 0.02,   yMid - 0.050,   0.182],
   [0.94, yEnd + 0.052,   yEnd + 0.02,   yEnd - 0.02,   yEnd - 0.052,   0.375]
  ]
  curvedPanel('gold', ribSt, 0.024, -0.006)
 }

 // Raised faceted slate central armor boss + perimeter armor bolts.
 const bossSt = [
  [0.24, 0.14, 0.06, -0.06, -0.12, 0.165],
  [0.58, 0.22, 0.09, -0.09, -0.18, 0.255],
  [0.84, 0.16, 0.07, -0.07, -0.14, 0.355]
 ]
 curvedPanel('slate', bossSt, 0.022, -0.008)
 bolt(parent, s * 0.62, 0.44, 0.25, 0.026, 'z', 'steel')
 bolt(parent, s * 0.60, -0.44, 0.25, 0.026, 'z', 'steel')
 bolt(parent, s * 0.72, 0.02, 0.33, 0.026, 'z', 'chrome')

 // Rear heavy cast-steel structural truss ribs & hydraulic deployment damper.
 box(parent, 'gunmetal', s * 0.46, 0.04, -0.06, 0.78, 0.16, 0.07, 0.012, 0.024).rotation.y = -s * 0.26
 piston(parent, s * 0.12, 0.22, -0.14, s * 0.74, 0.48, 0.06, 0.044, 0.024, 'chassis', 'chrome')
 piston(parent, s * 0.12, -0.18, -0.14, s * 0.72, -0.44, 0.06, 0.044, 0.024, 'chassis', 'chrome')
 drum(parent, 'steel', s * 0.04, 0.04, -0.04, 0.16, 0.22, 'y', 16)
}

/**
 * Mastodon-G Original 3D Sculpted Warhead & Forearm Battle Shield.
 */
export function buildMaskG(body, tools) {
 const { loft, armorBlockY, armorBlockZ, box, drum, ring, conduit, bolt, boltRow, shackle, vent, piston, mesh } = tools
 const head = group(body, 'shield clevis')
 const mask = group(head, 'mask')
 const base = group(head, 'linkage')
 const ears = [], tusks = [], links = []

 // === REAR SHIELD LOCKING TURRET & FOREARM CLAMP (linkage) ===
 drum(base, 'gunmetal', 0, -0.02, 0.02, 0.56, 0.20, 'z', 24)
 ring(base, 'slate', 0, -0.02, -0.05, 0.36, 0.53, 0.07, 'z', 24)
 drum(base, 'chassis', 0, -0.02, -0.10, 0.46, 0.10, 'z', 24)
 for (let i = 0; i < 8; i++) {
  const a = (i * Math.PI) / 4 + Math.PI / 8
  bolt(base, Math.cos(a) * 0.41, -0.02 + Math.sin(a) * 0.41, -0.098, 0.024, '-z', 'steel')
 }
 // Articulated forged-steel forearm shield clamp stud.
 const stud = group(base, 'guard pivot', 0, -0.02, -0.12)
 const post = 0.50
 drum(stud, 'steel', 0, 0, -post * 0.5, 0.074, post, 'z', 18, 0.112)
 ring(stud, 'gunmetal', 0, 0, -0.15, 0.092, 0.152, 0.070, 'z', 16)
 ring(stud, 'brass', 0, 0, -0.35, 0.076, 0.114, 0.044, 'z', 16)

 // === 3D LOFTED FACETED STEALTH-ARMOR MAMMOTH CRANIUM (mask) ===
 // True 3D sculpted war-helmet tapering from wide heavy temples up to a proud
 // swept dorsal battle-crown crest and forward into an aggressive snout prow!
 const skullStations = [
  // Back of skull (z = 0.06)
  [[-0.36, 0.72, 0.06], [0.36, 0.72, 0.06], [0.68, 0.34, 0.06], [0.64, -0.38, 0.06], [0.36, -0.66, 0.06], [-0.36, -0.66, 0.06], [-0.64, -0.38, 0.06], [-0.68, 0.34, 0.06]],
  // Mid cranium peak (z = 0.42) — towering domed armored ridge!
  [[-0.32, 0.88, 0.42], [0.32, 0.88, 0.42], [0.76, 0.44, 0.42], [0.72, -0.36, 0.42], [0.44, -0.70, 0.42], [-0.44, -0.70, 0.42], [-0.72, -0.36, 0.42], [-0.76, 0.44, 0.42]],
  // Brow overhang station (z = 0.86)
  [[-0.28, 0.78, 0.86], [0.28, 0.78, 0.86], [0.72, 0.30, 0.86], [0.66, -0.36, 0.86], [0.42, -0.66, 0.86], [-0.42, -0.66, 0.86], [-0.66, -0.36, 0.86], [-0.72, 0.30, 0.86]],
  // Forward armored snout prow (z = 1.18)
  [[-0.22, 0.56, 1.18], [0.22, 0.56, 1.18], [0.54, 0.14, 1.18], [0.48, -0.32, 1.18], [0.32, -0.58, 1.18], [-0.32, -0.58, 1.18], [-0.48, -0.32, 1.18], [-0.54, 0.14, 1.18]]
 ]
 loft(mask, 'obsidian', skullStations, { capStart: true, capEnd: true, smooth: false })

 // Towering sculpted dorsal crown armor hood + twin swept-back armored exhaust crests!
 armorBlockZ(mask, 'slate', 0, 0.76, 0.18, 0.94, 0.56, 0.24, 0.44, 0.20, 0.08, 0.06, 0.022)
 shackle(mask, 0, 0.89, 0.42, 1.25, 'y')
 for (const s of [-1, 1]) {
  // Twin aggressive swept-back dorsal armor fins crowning the warhead.
  const fin = armorBlockZ(mask, 'obsidian', s * 0.40, 0.74, 0.08, 0.64, 0.14, 0.26, 0.10, 0.16, 0.03, 0.02, 0.014)
  fin.rotation.z = -s * 0.22
  fin.rotation.x = -0.18
  // Recessed temple radiator vents with warm ember heat core!
  const tVent = group(mask, 'temple vent', s * 0.72, 0.42, 0.54)
  tVent.userData.staticSub = true
  tVent.rotation.y = s * H
  vent(tVent, 0, 0, 0, 0.34, 0.14, 0.06, 3, 'chassis', 'gunmetal', true)

  // === PREDATORY CANTILEVERED V-BROW & COMPOUND GLOWING EMERALD EYES ===
  const visor = group(mask, s > 0 ? 'left visor' : 'right visor', 0, 0.02, 1.04)
  visor.userData.staticSub = true
  visor.rotation.y = s * 0.32

  // Thick cantilevered angular dark brow hood angling fiercely downward over the eye.
  const brow = armorBlockZ(visor, 'obsidian', s * 0.34, 0.26, -0.06, 0.16, 0.52, 0.24, 0.48, 0.14, 0.06, 0.04, 0.016)
  brow.rotation.z = s * 0.26
  const browTrim = box(visor, 'steel', s * 0.35, 0.14, 0.15, 0.46, 0.036, 0.05, 0.005, 0.008)
  browTrim.rotation.z = s * 0.26
  bolt(visor, s * 0.46, 0.32, 0.14, 0.022, 'z', 'chrome')

  // Deep recessed optical pocket + multi-element glowing emerald optical eye!
  const eyePod = group(visor, 'eye pod', s * 0.34, 0.02, 0.05)
  eyePod.userData.staticSub = true
  eyePod.rotation.z = s * 0.22
  box(eyePod, 'abyss', 0, 0, 0, 0.44, 0.16, 0.12, 0.01, 0.02)
  box(eyePod, 'jade', 0, 0, 0.048, 0.36, 0.090, 0.04, 0.006, 0.015)
  box(eyePod, 'eye', -s * 0.03, 0, 0.066, 0.28, 0.046, 0.018, 0.003, 0.008)
  drum(eyePod, 'eye', s * 0.14, 0, 0.066, 0.024, 0.018, 'z', 10)

  // Heavy faceted armored cheek-plate below the eye + recessed vent.
  const cheek = armorBlockZ(visor, 'slate', s * 0.36, -0.22, -0.06, 0.14, 0.48, 0.26, 0.42, 0.20, 0.06, 0.04, 0.016)
  cheek.rotation.z = s * 0.16
  vent(visor, s * 0.36, -0.20, 0.142, 0.24, 0.08, 0.032, 2, 'chassis', 'gunmetal', false)

  // Massive turret-like armored ear hinge housing!
  drum(mask, 'chassis', s * 0.72, 0.10, 0.46, 0.36, 0.22, 'x', 20)
  drum(mask, 'gunmetal', s * 0.80, 0.10, 0.46, 0.27, 0.22, 'x', 20)
  ring(mask, 'steel', s * 0.89, 0.10, 0.46, 0.15, 0.24, 0.05, 'x', 18)
  bolt(mask, s * 0.91, 0.10, 0.46, 0.054, s > 0 ? 'x' : '-x', 'brass')

  // === 3D CURVED MULTI-PLATE BATTLE-SHIELD EAR ===
  const ear = group(head, s > 0 ? 'left ear' : 'right ear', s * 0.68, 0.06, 0.64)
  ears.push({ ear, s })
  buildCurvedEarWing(ear, s, tools)

  // === HEAVY TURRET TUSK COLLARS & WIDE-SWEEPING BATTLE TUSKS ===
  const collar = group(mask, 'cheek guard', s * 0.56, -0.34, 0.82)
  collar.rotation.x = 0.52
  collar.rotation.y = s * 0.18
  drum(collar, 'chassis', 0, 0, 0.08, 0.30, 0.38, 'z', 18)
  drum(collar, 'obsidian', 0, 0, 0.26, 0.28, 0.18, 'z', 18, 0.24)
  ring(collar, 'brass', 0, 0, 0.31, 0.21, 0.27, 0.048, 'z', 18)
  drum(collar, 'gunmetal', 0, 0, 0.36, 0.23, 0.05, 'z', 18)
  for (let b = 0; b < 6; b++) {
   const ba = (b * Math.PI) / 3
   bolt(collar, Math.cos(ba) * 0.235, Math.sin(ba) * 0.235, 0.32, 0.020, 'z', 'chrome')
  }
  const tooth = group(collar, 'tusk', 0, 0, 0.35)
  tusks.push({ tooth, s })
  const tParts = buildBattleTuskG(s)
  mesh(tooth, 'chrome', tParts.blade, 0, 0, 0)
  mesh(tooth, 'gunmetal', tParts.collarA, 0, 0, 0)
  mesh(tooth, 'brass', tParts.collarB, 0, 0, 0)
 }

 // === SCULPTED CURVED TITANIUM FOREHEAD CREST & REACTOR BAY ===
 const crest = group(mask, 'forehead crest', 0, 0.14, 1.18)
 crest.userData.staticSub = true
 crest.rotation.x = -0.10
 armorBlockZ(crest, 'titanium', 0, 0.02, -0.10, 0.12, 0.46, 1.12, 0.36, 1.00, 0.07, 0.05, 0.022)
 box(crest, 'armorDark', 0, 0.02, 0.11, 0.31, 0.90, 0.06, 0.012, 0.024)
 // Upper glowing emerald "M" reactor core behind protective bars.
 box(crest, 'abyss', 0, 0.18, 0.14, 0.27, 0.27, 0.024, 0.004, 0.006)
 box(crest, 'jade', 0, 0.18, 0.15, 0.25, 0.24, 0.022, 0.005, 0.006)
 for (const x of [-0.078, 0.000, 0.078]) box(crest, 'eye', x, 0.182, 0.164, 0.036, 0.186, 0.016, 0.003, 0.004)
 box(crest, 'eye', 0, 0.256, 0.164, 0.196, 0.036, 0.016, 0.003, 0.004)
 for (const x of [-0.039, 0.039]) box(crest, 'chassis', x, 0.164, 0.168, 0.024, 0.156, 0.024, 0.003, 0.003)
 // Lower gold-framed crimson nasal intake grille with glowing inner heat-core!
 box(crest, 'gold', 0, -0.22, 0.145, 0.29, 0.38, 0.052, 0.009, 0.028)
 box(crest, 'crimson', 0, -0.22, 0.175, 0.20, 0.32, 0.028, 0.005, 0.014)
 vent(crest, 0, -0.22, 0.194, 0.15, 0.28, 0.030, 5, 'chassis', 'slate', true)

 // Dorsal crown spine crest & cooling fins.
 const spineRidge = armorBlockZ(mask, 'titanium', 0, 0.80, 0.42, 1.10, 0.42, 0.12, 0.32, 0.10, 0.05, 0.04, 0.016)
 spineRidge.rotation.x = 0.14
 for (let i = 0; i < 4; i++) {
  box(mask, 'steel', 0, 0.86 - i * 0.02, 0.56 + i * 0.12, 0.24, 0.034, 0.032, 0.004, 0.006)
 }

 // === 5-SEGMENT OVERLAPPING-SCALE ARMORED SIEGE TRUNK ===
 const top = group(mask, 'trunk flange', 0, -0.58, 0.72)
 armorBlockY(top, 'chassis', 0, 0.04, -0.14, 0.18, 0.68, 0.54, 0.62, 0.50, 0.09, 0.08, 0.02)
 let pivot = top
 for (let i = 0; i < 5; i++) {
  const len = [0.38, 0.42, 0.46, 0.42, 0.48][i]
  const wTop = [0.54, 0.48, 0.46, 0.48, 0.54][i]
  const wBot = [0.46, 0.44, 0.46, 0.50, 0.58][i]
  const link = group(pivot, 'trunk ' + (i + 1), 0, i === 0 ? 0 : -links[i - 1].len, 0)
  links.push({ link, len })

  // Heavy rotary joint drum + machined brass/steel end-caps.
  drum(link, 'chassis', 0, 0, 0, 0.16, wTop + 0.02, 'x', 18)
  drum(link, 'steel', 0, 0, 0, 0.12, wTop + 0.06, 'x', 16)
  drum(link, 'brass', 0, 0, 0, 0.075, wTop + 0.08, 'x', 14)

  // Tapered overlapping octagonal armor collar (cybernetic elephant scale!).
  armorBlockY(link, 'gunmetal', 0, 0, -len * 0.94, -len * 0.04, wBot, 0.38, wTop, 0.42, 0.07, 0.08, 0.018)
  // Raised overlapping dorsal titanium armor cowl + dark central ridge!
  const scaleCowl = armorBlockY(link, 'titanium', 0, 0.17, -len * 0.96, -len * 0.08, wBot * 0.88, 0.14, wTop * 0.94, 0.18, 0.06, 0.06, 0.014)
  scaleCowl.rotation.x = 0.08
  box(link, 'obsidian', 0, -len * 0.50, 0.24, wTop * 0.34, len * 0.58, 0.04, 0.006, 0.012)
  for (const a of [-1, 1]) {
   bolt(link, a * wTop * 0.30, -len * 0.45, 0.24, 0.018, 'z', 'chrome')
   if (i < 3) {
    piston(link, a * (wTop * 0.50), -len * 0.14, 0.04, a * (wBot * 0.50), -len * 0.86, 0.04, 0.030, 0.017, 'chassis', 'chrome')
   }
  }
  // Ribbed dark ventral bellows.
  for (let r = 0; r < 3; r++) {
   box(link, 'slate', 0, -len * (0.24 + r * 0.25), -0.20, wTop * 0.72, len * 0.15, 0.05, 0.006, 0.012)
  }

  // Massive angular twin-barrel cryo-cannon muzzle shroud on tip!
  if (i === 4) {
   const end = group(link, 'trunk tip', 0, -len, 0)
   end.userData.staticSub = true
   end.rotation.x = H
   armorBlockZ(end, 'obsidian', 0, 0, -0.06, 0.14, 0.62, 0.44, 0.56, 0.38, 0.07, 0.06, 0.018)
   box(end, 'chassis', 0, 0, 0.13, 0.48, 0.30, 0.05, 0.01, 0.02)
   // Central green targeting laser lens between twin cryo barrels.
   drum(end, 'eye', 0, 0.10, 0.16, 0.022, 0.016, 'z', 10)
   for (const s of [-1, 1]) {
    drum(end, 'steel', s * 0.125, -0.01, 0.17, 0.10, 0.09, 'z', 18)
    ring(end, 'chrome', s * 0.125, -0.01, 0.21, 0.065, 0.098, 0.026, 'z', 16)
    drum(end, 'abyss', s * 0.125, -0.01, 0.20, 0.062, 0.04, 'z', 14)
   }
  }
  pivot = link
 }

 // === SHIELD TRANSFORMATION & FOREARM CLAMP KINEMATICS ===
 const v = new T.Vector3(), normal = new T.Vector3(), back = new T.Vector3()
 const turn = new T.Quaternion(), inverse = new T.Quaternion()
 const faceSeat = 2.18, backPlate = 1.88

 function set(t, tank, opts, left, gait, stride) {
  const release = ease(t, 0, 0.16)
  const pack = ease(t, 0.507, 0.617), swingOut = ease(t, 0.804, 0.889)
  const display = !tank && opts.displayShield
  const q = display ? ease(t, 0.882, 0.998) : ease(t, 0.925, 1)
  const angle = display ? -0.103 : H - (opts.shield ?? 0.52) * 0.707
  const yaw = Math.PI * ease(t, 0.18, 0.605)
  head.rotation.y = tank ? yaw : mix(yaw, angle, ease(t, 0.831, 0.969))
  stud.quaternion.identity()

  const cradle = left.wing.parent
  const free = mix(faceSeat, 3.05, release)
  const arc = ease(t, 0.111, 0.531)
  const land = ease(t, 0.618, 0.712)
  head.rotation.x = (cradle.rotation.x - H) * ease(t, 0.636, 0.702)
  head.rotation.z = Math.PI * (ease(t, 0.388, 0.572) - ease(t, 0.711, 0.78))
  back.set(0, -backPlate, 0.30).applyQuaternion(cradle.quaternion).add(cradle.position)
  head.position.set(
   5.45 * arc * (1 - pack),
   mix(0.28 + 1.65 * arc, back.y, land),
   mix(mix(free, -4.95, ease(t, 0.321, 0.564)), back.z, ease(t, 0.643, 0.712))
  )

  if (!tank && t > 0.78) {
   head.position.x += 5.60 * swingOut
   head.position.z -= 0.75 * ease(t, 0.78, 0.804)
   head.position.z += 5.05 * ease(t, 0.866, 0.944)
   if (display) v.set(6.15, -1.65, -0.15)
   else {
    // Lock solidly onto the Rear Left outer armored toe-claw face (0.34, -0.22, 0.720 + post).
    v.set(0.34, -0.22, 0.720 + post)
    turn.identity()
    for (let p = left.sole; p !== body; p = p.parent) {
     v.applyQuaternion(p.quaternion).add(p.position)
     turn.premultiply(p.quaternion)
    }
    normal.set(0, 0.02, 0.12).applyQuaternion(head.quaternion)
    v.add(normal)
    turn.premultiply(inverse.copy(head.quaternion).invert())
    stud.quaternion.slerp(turn, ease(t, 0.961, 1))
   }
   head.position.lerp(v, q)
  }

  const swing = Math.sin(2 * Math.PI * stride)
  mask.rotation.x = 0.048 * gait * swing
  for (const { ear, s } of ears) ear.rotation.y = s * (0.32 - 0.24 * pack + 0.04 * swing * gait)
  for (const { tooth, s } of tusks) {
   tooth.rotation.x = -0.52 - 0.22 * (opts.trunk || 0) + 0.22 * pack
   tooth.rotation.y = s * (0.04 + 0.14 * pack)
  }
  const lift = (opts.trunk || 0) * (1 - pack)
  const rest = [-0.26, -0.40, -0.32, -0.44, -0.10]
  const fold = [-0.16, -0.20, -0.15, -0.28, -0.18]
  links.forEach(({ link }, i) => {
   link.rotation.x = mix(rest[i], fold[i], pack) - [0.68, 0.36, 0.18, 0.08, 0.20][i] * lift
   link.rotation.z = 0.056 * gait * Math.sin(2 * Math.PI * stride - 0.40 * i)
  })
 }

 return { head, set }
}

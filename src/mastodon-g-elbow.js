import * as T from 'three'
import {group} from './mastodon-g-sculpt.js'

/**
 * Three.js port of the dual-pivot Master Elbow cartridge
 * (authoring/models/Ninja/Source/master_elbow.py), scaled for Mastodon-G.
 *
 * Twin captive transverse pins link two keyed inserts through a rigid
 * sculpted two-cheek armor bridge with turned chamfered steel bezels and
 * physical diagonal-slotted chrome caps. Flexion splits 50/50 across both pins.
 */
const BASE_HALF_SPAN = 0.080
const BASE_SETBACK = 0.027

function loftRings(rings, closeLoop = true) {
 const n = rings[0].length
 const k = rings.length
 const pos = [], idx = []
 for (const ring of rings) for (const [x, y, z] of ring) pos.push(x, y, z)
 const limit = closeLoop ? k : k - 1
 for (let i = 0; i < limit; i++) {
  const a = i * n, b = ((i + 1) % k) * n
  for (let j = 0; j < n; j++) {
   const q = (j + 1) % n
   idx.push(a + j, a + q, b + q, a + j, b + q, b + j)
  }
 }
 const g = new T.BufferGeometry()
 g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
 g.setIndex(idx)
 const out = g.toNonIndexed()
 out.computeVertexNormals()
 return out
}

function turnedRing(section, sign, steps = 24) {
 const rings = section.map(([r, d]) => {
  const ring = []
  for (let i = 0; i < steps; i++) {
   const a = (Math.PI * 2 * i) / steps
   ring.push([r * Math.cos(a), sign * d, r * Math.sin(a)])
  }
  return ring
 })
 return loftRings(rings, true)
}

function stampY(parent, key, tools, pts, yMin, yMax, bevel) {
 const depth = yMax - yMin
 const bev = Math.min(bevel, depth * 0.35)
 const shape = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)))
 const g = new T.ExtrudeGeometry(shape, {
  depth: Math.max(0.001, depth - 2 * bev),
  bevelEnabled: bev > 0.0002,
  bevelThickness: bev,
  bevelSize: bev,
  bevelSegments: 1,
  curveSegments: 2
 })
 g.rotateX(-Math.PI * 0.5)
 g.translate(0, yMin + bev, 0)
 return tools.mesh(parent, key, g, 0, 0, 0)
}

function buildKeyedInsert(mount, s, scale, k, zAnchor, signZ, length, tools) {
 const halfOutline = [
  [-0.055, -0.073], [-0.067, -0.061], [-0.067, -0.020], [-0.052, -0.010],
  [-0.052, 0.010], [-0.067, 0.020], [-0.067, 0.061], [-0.055, 0.073]
 ]
 const outline = [
  ...halfOutline, [0, 0.073],
  ...halfOutline.slice().reverse().map(([u, v]) => [-u, v]), [0, -0.073]
 ]
 const insertRings = [
  [0.91, 0.063], [1.0, 0.067], [1.0, length - 0.006],
  [0.90, length - 0.006], [0.90, length], [0, length], [0, 0.063]
 ].map(([width, h]) => outline.map(([u, v]) => {
  const f = k * (width || 0.039 / Math.hypot(u, v))
  return [s * v * f * scale, u * f * scale, zAnchor + signZ * h * scale]
 }))
 tools.mesh(mount, 'white', loftRings(insertRings, true), 0, 0, 0)

 const loop = [
  [-0.033, 0.063], [-0.033, 0.020], [-0.033, 0], [-0.031, -0.013], [-0.023, -0.024],
  [-0.013, -0.031], [0, -0.033], [0.013, -0.031], [0.023, -0.024],
  [0.031, -0.013], [0.033, 0], [0.080, 0.046], [0.080, 0.063], [0.035, 0.063], [0, 0.063]
 ]
 const eyeRings = [[-1, false], [1, false], [1, true], [-1, true]].map(([face, inner]) =>
  loop.map(([vx, h]) => {
   const f = inner ? 0.015 / Math.hypot(vx, h) : 1
   return [s * (BASE_SETBACK + vx * f) * scale, face * k * 0.028 * scale, zAnchor + signZ * h * f * scale]
  })
 )
 tools.mesh(mount, 'black', loftRings(eyeRings, true), 0, 0, 0)
}

export function buildMasterElbow(arm, s, id, tools, zCenter = -1.55, yCenter = -0.04, scale = 2.55, k = 1.18) {
 const halfSpan = BASE_HALF_SPAN * scale
 const setback = s * BASE_SETBACK * scale
 const zTop = zCenter + halfSpan

 const upperMount = group(arm, id + ' Master upper insert', 0, yCenter, 0)
 upperMount.userData.staticSub = true
 buildKeyedInsert(upperMount, s, scale, k, zTop, 1, 0.145, tools)

 const flexA = group(arm, id + ' Master elbow A', setback, yCenter, zTop)
 const bridge = group(flexA, id + ' Master bridge', -setback, 0, -halfSpan)
 bridge.userData.staticSub = true
 const pinX = setback

 for (const end of [-1, 1]) {
  tools.drum(bridge, 'steel', pinX, 0, end * halfSpan, 0.0165 * scale, 0.146 * k * scale, 'y', 16)
  for (const side of [-1, 1]) {
   tools.ring(bridge, 'brass', pinX, side * 0.095 * k * scale, end * halfSpan, 0.015 * scale, 0.027 * scale, 0.008 * scale, 'y', 14)
  }
 }

 const crossPts = [
  [-0.050, 0.041], [0.014, 0.041], [0.084, 0.031],
  [0.084, -0.031], [0.014, -0.041], [-0.050, -0.041]
 ].map(([vx, h]) => [pinX + s * vx * scale, h * scale])
 stampY(bridge, 'black', tools, crossPts, -0.042 * k * scale, 0.042 * k * scale, 0.004 * scale)

 const halfSide = [
  [-0.054, 0.054], [-0.044, 0.080], [-0.041, 0.097], [-0.031, 0.111], [-0.017, 0.121],
  [0.012, 0.122], [0.031, 0.111], [0.044, 0.087], [0.051, 0.068],
  [0.084, 0.054], [0.092, 0.040]
 ]
 const sidePts = [
  ...halfSide, ...halfSide.slice().reverse().map(([vx, h]) => [vx, -h])
 ].map(([vx, h]) => [pinX + s * vx * scale, h * scale])

 for (const side of [-1, 1]) {
  const y0 = side * 0.032 * k * scale
  const y1 = side * 0.090 * k * scale
  stampY(bridge, 'black', tools, sidePts, Math.min(y0, y1), Math.max(y0, y1), 0.0045 * scale)

  const carrierSec = [
   [0.035, 0.068], [0.049, 0.068], [0.051, 0.092],
   [0.050, 0.102], [0.046, 0.108], [0.035, 0.108]
  ].map(([r, d]) => [r * scale, k * d * scale])
  tools.mesh(bridge, 'black', turnedRing(carrierSec, side, 24), 0, 0, 0)

  const bezelSec = [
   [0.033, 0.099], [0.044, 0.099], [0.044, 0.108],
   [0.041, 0.112], [0.035, 0.112], [0.033, 0.110]
  ].map(([r, d]) => [r * scale, k * d * scale])
  tools.mesh(bridge, 'steel', turnedRing(bezelSec, side, 24), 0, 0, 0)

  tools.drum(bridge, 'void', 0, side * k * 0.101 * scale, 0, 0.035 * scale, 0.022 * k * scale, 'y', 18)

  const diag = (39 * Math.PI) / 180
  for (const hand of [-1, 1]) {
   const arc = []
   for (let i = 0; i <= 12; i++) {
    const theta = 0.143 + ((Math.PI - 2 * 0.143) * i) / 12 + diag
    arc.push([s * hand * 0.031 * Math.cos(theta) * scale, hand * 0.031 * Math.sin(theta) * scale])
   }
   const c0 = side * k * 0.108 * scale
   const c1 = side * k * 0.121 * scale
   stampY(bridge, 'silver', tools, arc, Math.min(c0, c1), Math.max(c0, c1), 0.0018 * scale)
  }
 }

 const flexB = group(flexA, id + ' Master elbow B', 0, 0, -2 * halfSpan)
 const lowerMount = group(flexB, id + ' Master lower insert', -setback, 0, 0)
 buildKeyedInsert(lowerMount, s, scale, k, 0, -1, 0.125, tools)

 function setBend(angle) {
  flexA.rotation.y = angle * 0.5
  flexB.rotation.y = angle * 0.5
 }

 return { flexA, flexB, lowerMount, halfSpan, setback, setBend }
}

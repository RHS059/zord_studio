import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'

export const H = Math.PI * 0.5
export const mix = T.MathUtils.lerp
export const ease = (t, a, b) => T.MathUtils.smoothstep(t, a, b)

// Cinema-grade battle-worn war-machine PBR palette (inspired by dark rainy-city giant mechs):
// [hexColor, metalness, roughness, painted(1)/bareMetal(0), emissiveHex, emissiveIntensity]
const PALETTE = {
 obsidian:  [0x14171d, 0.42, 0.55, 1, 0, 0],
 armorDark: [0x0c0e13, 0.48, 0.60, 1, 0, 0],
 slate:     [0x222832, 0.54, 0.48, 1, 0, 0],
 chassis:   [0x171b22, 0.80, 0.48, 0, 0, 0],
 gunmetal:  [0x343a46, 0.88, 0.44, 0, 0, 0],
 titanium:  [0x5d6674, 0.90, 0.38, 0, 0, 0],
 steel:     [0x949eae, 0.92, 0.31, 0, 0, 0],
 chrome:    [0xd0d6df, 0.94, 0.23, 0, 0, 0],
 gold:      [0xc78920, 0.66, 0.41, 1, 0, 0],
 brass:     [0x9b6819, 0.82, 0.42, 0, 0, 0],
 crimson:   [0x8d141d, 0.28, 0.47, 1, 0, 0],
 ivory:     [0xcfc8b8, 0.22, 0.48, 1, 0, 0],
 abyss:     [0x040609, 0.10, 0.88, 0, 0, 0],
 eye:       [0x1eff8f, 0.18, 0.16, 0, 0x00f274, 2.05],
 jade:      [0x109457, 0.32, 0.22, 0, 0x088247, 0.95],
 ember:     [0xff8e24, 0.18, 0.22, 0, 0xff5a0c, 1.35]
}

// Seamless material mapping for Master Hand (mastodon-hand.js) and Master Elbow (master_elbow.py).
const ALIASES = {
 Carbon: 'obsidian', Core: 'chassis', Face: 'slate', Pin: 'steel',
 Steel: 'titanium', Bore: 'abyss', Onyx: 'armorDark', Silver: 'chrome',
 white: 'titanium', black: 'armorDark', steel: 'steel', silver: 'chrome', void: 'abyss'
}

// Deterministic tileable weathering + micro-bump DataTextures (no external images needed).
function generateMaps(renderer) {
 const N = 256
 const hash = (x, y, s) => {
  let h = Math.imul((x & 255) ^ Math.imul(y & 255, 374761393), 668265263) ^ Math.imul(s, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1274126177)
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296
 }
 const smooth = (x, y, period, seed) => {
  const gx = x * period, gy = y * period
  const ix = Math.floor(gx), iy = Math.floor(gy)
  const fx = gx - ix, fy = gy - iy
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy)
  const mod = v => ((v % period) + period) % period
  const a = hash(mod(ix), mod(iy), seed)
  const b = hash(mod(ix + 1), mod(iy), seed)
  const c = hash(mod(ix), mod(iy + 1), seed)
  const d = hash(mod(ix + 1), mod(iy + 1), seed)
  return (a + (b - a) * ux) * (1 - uy) + (c + (d - c) * ux) * uy
 }
 const fbm = (u, v, base, seed) =>
  smooth(u, v, base, seed) * 0.48 +
  smooth(u, v, base * 2, seed + 17) * 0.28 +
  smooth(u, v, base * 4, seed + 41) * 0.15 +
  smooth(u, v, base * 8, seed + 89) * 0.09

 const weather = new Uint8Array(N * N * 4)
 const bump = new Uint8Array(N * N * 4)
 let rng = 71843
 const rnd = () => ((rng = Math.imul(rng, 1664525) + 1013904223 | 0) >>> 0) / 4294967296

 // Battle scratches & armor gouges.
 const gouge = new Float32Array(N * N)
 for (let k = 0; k < 220; k++) {
  let sx = rnd() * N, sy = rnd() * N
  const ang = (rnd() - 0.5) * 1.55 + (k % 3 === 0 ? Math.PI * 0.5 : 0)
  const len = 8 + rnd() * 54
  const dx = Math.cos(ang), dy = Math.sin(ang)
  const depth = 0.45 + rnd() * 0.55
  for (let step = 0; step < len; step++) {
   const px = ((Math.round(sx) % N) + N) % N
   const py = ((Math.round(sy) % N) + N) % N
   const idx = py * N + px
   gouge[idx] = Math.max(gouge[idx], depth * Math.sin((step / len) * Math.PI))
   sx += dx; sy += dy
  }
 }

 for (let y = 0; y < N; y++) {
  const v = y / N
  const rolled = smooth(0.11, v, 48, 307) * 0.65 + smooth(0.73, v, 96, 619) * 0.35
  for (let x = 0; x < N; x++) {
   const u = x / N
   const idx = y * N + x
   const grime = fbm(u, v, 5, 103)
   const rain = smooth(u, v * 0.2, 28, 223) * 0.62 + smooth(u, v * 0.45, 56, 431) * 0.38
   const chipRaw = fbm(u, v, 12, 541)
   const chip = Math.min(1, Math.max(0, (chipRaw - 0.37) * 3.5 + gouge[idx] * 0.92))
   const scratch = Math.min(1, gouge[idx] * 0.9 + rain * 0.42)
   const mill = Math.min(1, Math.max(0, rolled * 0.72 + hash(x, y, 743) * 0.28))

   const o = idx * 4
   weather[o] = Math.round(grime * 255)
   weather[o + 1] = Math.round(scratch * 255)
   weather[o + 2] = Math.round(chip * 255)
   weather[o + 3] = Math.round(mill * 255)

   const pit = fbm(u, v, 18, 821) * 0.48 + mill * 0.32 + 0.22 - gouge[idx] * 0.80
   const b = Math.round(Math.min(1, Math.max(0, pit)) * 255)
   bump[o] = b; bump[o + 1] = b; bump[o + 2] = b; bump[o + 3] = 255
  }
 }

 const aniso = renderer?.capabilities?.getMaxAnisotropy?.() || 1
 const prep = (tex, name) => {
  tex.name = name
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.colorSpace = T.NoColorSpace
  tex.generateMipmaps = true
  tex.anisotropy = aniso
  tex.needsUpdate = true
  return tex
 }
 return {
  weather: prep(new T.DataTexture(weather, N, N, T.RGBAFormat), 'Mastodon-G • weather'),
  bump: prep(new T.DataTexture(bump, N, N, T.RGBAFormat), 'Mastodon-G • bump')
 }
}

const mapCache = new WeakMap()
let fallbackMaps = null
function getMaps(renderer) {
 if (renderer) {
  let m = mapCache.get(renderer)
  if (!m) { m = generateMaps(renderer); mapCache.set(renderer, m) }
  return m
 }
 return fallbackMaps ??= generateMaps(null)
}

function applyBattleWearShader(mat, weatherTex, painted, wear) {
 mat.customProgramCacheKey = () => `mg-wear-${painted ? 'p' : 'm'}-${wear}`
 mat.onBeforeCompile = (shader) => {
  shader.uniforms.uGW = { value: weatherTex }
  shader.uniforms.uGP = { value: painted ? 1.0 : 0.0 }
  shader.uniforms.uGS = { value: wear }
  shader.vertexShader = 'varying vec3 vMP;\nvarying vec3 vMN;\n' +
   shader.vertexShader.replace(
    '#include <begin_vertex>',
    '#include <begin_vertex>\nvMP = transformed;\nvMN = normalize(objectNormal);'
   )
  shader.fragmentShader =
   'uniform sampler2D uGW;\nuniform float uGP;\nuniform float uGS;\nvarying vec3 vMP;\nvarying vec3 vMN;\n' +
   'vec4 triG(vec3 p, vec3 n, float f){\n' +
   ' vec3 w = pow(abs(n), vec3(4.0)); w /= max(w.x + w.y + w.z, 0.0001);\n' +
   ' return texture2D(uGW, p.zy * f) * w.x + texture2D(uGW, p.xz * f) * w.y + texture2D(uGW, p.xy * f) * w.z;\n' +
   '}\n' +
   shader.fragmentShader
    .replace(
     '#include <color_fragment>',
     `#include <color_fragment>
     vec3 gN = normalize(vMN);
     vec4 gM = triG(vMP, gN, 0.56);
     vec4 gF = triG(vMP, gN, 2.75);
     float gCurv = smoothstep(0.05, 0.30, length(fwidth(gN)));
     float gPatch = smoothstep(0.22, 0.72, gF.b * 0.72 + gM.g * 0.58);
     float gChip = gCurv * gPatch * uGS;
     float gScr = smoothstep(0.65, 0.92, gF.g) * 0.54 * uGS;
     float gExpose = clamp(gChip * 1.40 + gScr * 0.65, 0.0, 0.92);
     float gGrime = (gM.r - 0.50) * 0.34 * uGS - (gM.g - 0.42) * 0.16 * uGS;
     diffuseColor.rgb *= clamp(1.0 + gGrime, 0.65, 1.18);
     vec3 bare = vec3(0.62, 0.66, 0.72);
     if (uGP > 0.5) {
      diffuseColor.rgb = mix(diffuseColor.rgb, bare, gExpose * 0.85);
     } else {
      float oil = mix(0.76, 1.24, gF.a * 0.60 + gM.r * 0.40);
      diffuseColor.rgb *= mix(1.0, oil, 0.78 * uGS);
      diffuseColor.rgb = mix(diffuseColor.rgb, bare * 1.22, gChip * 0.50);
     }`
    )
    .replace(
     '#include <roughnessmap_fragment>',
     `#include <roughnessmap_fragment>
     float gR = (gM.r - 0.46) * 0.28 * uGS + (gF.a - 0.50) * 0.16 * uGS;
     roughnessFactor = clamp(roughnessFactor + gR, 0.16, 0.94);
     if (uGP > 0.5) roughnessFactor = mix(roughnessFactor, 0.24, gExpose * 0.86);
     else roughnessFactor = mix(roughnessFactor, 0.20, gChip * 0.62);`
    )
    .replace(
     '#include <metalnessmap_fragment>',
     `#include <metalnessmap_fragment>
     if (uGP > 0.5) metalnessFactor = mix(metalnessFactor, 0.93, gExpose * 0.88);`
    )
 }
}

export function createMaterialsG(edition = 'Modern', renderer) {
 const lib = {}
 const modern = /modern|weather/i.test(edition)
 const classic = /classic/i.test(edition)
 const { weather, bump } = getMaps(renderer)

 return function material(key) {
  key = ALIASES[key] || key
  if (lib[key]) return lib[key]
  const [baseColor, mt, r, painted, em, emI] = PALETTE[key] || PALETTE.chassis
  let color = baseColor
  if (classic) {
   if (key === 'obsidian') color = 0x161922
   else if (key === 'crimson') color = 0xc61224
   else if (key === 'gold') color = 0xf0ae2b
   else if (key === 'titanium') color = 0xbac2ce
   else if (key === 'steel') color = 0xd6dce4
  } else if (!modern) {
   if (key === 'crimson') color = 0xb21523
   else if (key === 'gold') color = 0xe4a428
   else if (key === 'titanium') color = 0x828c9c
  }
  const isEm = em !== 0
  const mat = new T.MeshStandardMaterial({
   name: 'Mastodon-G • ' + key,
   color,
   metalness: modern ? mt : classic ? (mt >= 0.75 ? 0.80 : 0.26) : (mt >= 0.75 ? 0.86 : 0.34),
   roughness: modern ? r : classic ? r * 0.88 : r * 0.76,
   bumpMap: isEm || key === 'abyss' ? null : bump,
   bumpScale: modern ? (painted ? 0.018 : 0.022) : 0.007,
   emissive: em,
   emissiveIntensity: emI
  })
  if (!isEm && key !== 'abyss') {
   applyBattleWearShader(mat, weather, painted === 1, modern ? 1.0 : classic ? 0.16 : 0.34)
  }
  lib[key] = mat
  return mat
 }
}

export function group(parent, name, x = 0, y = 0, z = 0) {
 const g = new T.Group()
 g.name = 'Mastodon • ' + name
 g.position.set(x, y, z)
 parent?.add(g)
 return g
}

export function chamferRect(w, h, c = 0.04) {
 const a = w * 0.5, b = h * 0.5
 c = Math.min(c, a * 0.92, b * 0.92)
 return [[-a + c, b], [a - c, b], [a, b - c], [a, -b + c], [a - c, -b], [-a + c, -b], [-a, -b + c], [-a, b - c]]
}

export function scalePoly(pts, k, dx = 0, dy = 0) {
 return pts.map(([x, y]) => [x * k + dx, y * k + dy])
}

/**
 * True 3D multi-station hard-surface hull lofting.
 * stations: array of rings, each ring is array of [x, y, z] points (same length N).
 * Produces crisp faceted armor normals (or smooth normals if smooth=true).
 */
export function buildLoftGeometry(stations, { capStart = true, capEnd = true, smooth = false } = {}) {
 const K = stations.length
 const N = stations[0].length
 const pos = [], uv = [], idx = []
 for (let k = 0; k < K; k++) {
  for (let i = 0; i < N; i++) {
   const [x, y, z] = stations[k][i]
   pos.push(x, y, z)
   uv.push(i / N, k / Math.max(1, K - 1))
  }
 }
 for (let k = 0; k < K - 1; k++) {
  const a = k * N, b = (k + 1) * N
  for (let i = 0; i < N; i++) {
   const j = (i + 1) % N
   idx.push(a + i, b + i, b + j, a + i, b + j, a + j)
  }
 }
 // Fan-cap start & end via centroids so concave/convex polygons cap cleanly.
 if (capStart) {
  let cx = 0, cy = 0, cz = 0
  for (const [x, y, z] of stations[0]) { cx += x; cy += y; cz += z }
  const cIdx = pos.length / 3
  pos.push(cx / N, cy / N, cz / N)
  uv.push(0.5, 0)
  for (let i = 0; i < N; i++) idx.push(cIdx, (i + 1) % N, i)
 }
 if (capEnd) {
  const base = (K - 1) * N
  let cx = 0, cy = 0, cz = 0
  for (const [x, y, z] of stations[K - 1]) { cx += x; cy += y; cz += z }
  const cIdx = pos.length / 3
  pos.push(cx / N, cy / N, cz / N)
  uv.push(0.5, 1)
  for (let i = 0; i < N; i++) idx.push(cIdx, base + i, base + ((i + 1) % N))
 }
 // Verify outward winding via signed volume (positive = outward normals).
 // Flip triangle winding automatically whenever a mirrored station reverses orientation.
 let vol6 = 0
 for (let t = 0; t < idx.length; t += 3) {
  const i0 = idx[t] * 3, i1 = idx[t + 1] * 3, i2 = idx[t + 2] * 3
  const ax = pos[i0], ay = pos[i0 + 1], az = pos[i0 + 2]
  const bx = pos[i1], by = pos[i1 + 1], bz = pos[i1 + 2]
  const cx = pos[i2], cy = pos[i2 + 1], cz = pos[i2 + 2]
  vol6 += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx)
 }
 if (vol6 < 0) {
  for (let t = 0; t < idx.length; t += 3) {
   const tmp = idx[t + 1]
   idx[t + 1] = idx[t + 2]
   idx[t + 2] = tmp
  }
 }
 const geo = new T.BufferGeometry()
 geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
 geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
 geo.setIndex(idx)
 const out = smooth ? geo : geo.toNonIndexed()
 out.computeVertexNormals()
 return out
}

export function createSculptor(material) {
 function mesh(p, key, g, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(g, material(key))
  m.position.set(x, y, z)
  m.name = p.name + ' • ' + key
  m.castShadow = m.receiveShadow = true
  p.add(m)
  return m
 }

 function loft(p, key, stations, opts = {}) {
  return mesh(p, key, buildLoftGeometry(stations, opts), 0, 0, 0)
 }

 // Tapered, chamfered 3D armor frustum along Y (base at y0, top at y1).
 function armorBlockY(p, key, cx, cz, y0, y1, w0, d0, w1, d1, c0 = 0.06, c1 = 0.05, bevel = 0.025) {
  const mk = (w, d, c, y, inset = 0) => {
   const r = chamferRect(Math.max(0.01, w - 2 * inset), Math.max(0.01, d - 2 * inset), c)
   return r.map(([x, z]) => [cx + x, y, cz + z])
  }
  const dy = y1 - y0
  const b = Math.min(bevel, Math.abs(dy) * 0.22)
  const sgn = Math.sign(dy) || 1
  return loft(p, key, [
   mk(w0, d0, c0, y0, b),
   mk(w0, d0, c0, y0 + sgn * b, 0),
   mk(w1, d1, c1, y1 - sgn * b, 0),
   mk(w1, d1, c1, y1, b)
  ])
 }

 // Tapered, chamfered 3D armor frustum along Z (back at z0, front at z1).
 function armorBlockZ(p, key, cx, cy, z0, z1, w0, h0, w1, h1, c0 = 0.06, c1 = 0.05, bevel = 0.025) {
  const mk = (w, h, c, z, inset = 0) => {
   const r = chamferRect(Math.max(0.01, w - 2 * inset), Math.max(0.01, h - 2 * inset), c)
   return r.map(([x, y]) => [cx + x, cy + y, z])
  }
  const dz = z1 - z0
  const b = Math.min(bevel, Math.abs(dz) * 0.22)
  const sgn = Math.sign(dz) || 1
  return loft(p, key, [
   mk(w0, h0, c0, z0, b),
   mk(w0, h0, c0, z0 + sgn * b, 0),
   mk(w1, h1, c1, z1 - sgn * b, 0),
   mk(w1, h1, c1, z1, b)
  ])
 }

 function shell(p, key, x, y, z, path, depth, r = 0.018, segs = 2) {
  r = Math.min(r, depth * 0.39)
  const shape = new T.Shape(path.map(v => new T.Vector2(...v)))
  const geom = new T.ExtrudeGeometry(shape, {
   depth: Math.max(0.0005, depth - 2 * r),
   bevelEnabled: r > 0,
   bevelThickness: r,
   bevelSize: r,
   bevelSegments: segs,
   curveSegments: 2
  })
  return mesh(p, key, geom, x, y, z - depth * 0.5 + r)
 }

 function box(p, key, x, y, z, w, h, d, r = 0.02, c = 0.028) {
  r = Math.min(r, w * 0.16, h * 0.16, d * 0.16)
  return shell(p, key, x, y, z, chamferRect(Math.max(0.002, w - 2 * r), Math.max(0.002, h - 2 * r), c), d, r, 2)
 }

 function drum(p, key, x, y, z, r, d, axis = 'z', n = 20, end = r) {
  const m = mesh(p, key, new T.CylinderGeometry(end, r, d, n), x, y, z)
  if (axis === 'x') m.rotation.z = -H
  if (axis === 'z') m.rotation.x = H
  return m
 }

 function ring(p, key, x, y, z, rIn, rOut, d, axis = 'z', n = 20) {
  const outer = new T.Shape()
  outer.absarc(0, 0, rOut, 0, Math.PI * 2, false)
  const hole = new T.Path()
  hole.absarc(0, 0, Math.max(0.002, rIn), 0, Math.PI * 2, true)
  outer.holes.push(hole)
  const bev = Math.min(d * 0.18, (rOut - rIn) * 0.25)
  const g = new T.ExtrudeGeometry(outer, {
   depth: Math.max(0.001, d - 2 * bev),
   bevelEnabled: bev > 0.0005,
   bevelThickness: bev,
   bevelSize: bev,
   bevelSegments: 1,
   curveSegments: n
  })
  g.translate(0, 0, -(d - 2 * bev) * 0.5)
  const m = mesh(p, key, g, x, y, z)
  if (axis === 'x') m.rotation.y = H
  else if (axis === 'y') m.rotation.x = H
  return m
 }

 // Curved heavy armored hydraulic conduit / braided power line.
 function conduit(p, key, pts, radius = 0.028, segs = 14) {
  const curve = new T.CatmullRomCurve3(pts.map(v => new T.Vector3(...v)))
  const g = new T.TubeGeometry(curve, segs, radius, 8, false)
  const m = mesh(p, key, g, 0, 0, 0)
  // Add brass end collars at both ends.
  const start = curve.getPoint(0), end = curve.getPoint(1)
  drum(p, 'brass', start.x, start.y, start.z, radius * 1.4, radius * 1.2, 'z', 10)
  drum(p, 'brass', end.x, end.y, end.z, radius * 1.4, radius * 1.2, 'z', 10)
  return m
 }

 // Countersunk industrial hex bolt fastener.
 function bolt(p, x, y, z, r = 0.030, axis = 'z', headKey = 'steel') {
  const sign = axis.startsWith('-') ? -1 : 1
  const ax = axis.replace('-', '')
  const off = d => ax === 'x' ? [x + sign * d, y, z] : ax === 'y' ? [x, y + sign * d, z] : [x, y, z + sign * d]
  drum(p, 'abyss', ...off(0), r * 1.15, r * 0.34, ax, 10)
  drum(p, headKey, ...off(r * 0.16), r * 0.80, r * 0.28, ax, 6)
  drum(p, 'chassis', ...off(r * 0.31), r * 0.38, r * 0.12, ax, 6)
 }

 function boltRow(p, x0, y0, z0, x1, y1, z1, count, r = 0.024, axis = 'z', headKey = 'steel') {
  for (let i = 0; i < count; i++) {
   const k = count === 1 ? 0.5 : i / (count - 1)
   bolt(p, mix(x0, x1, k), mix(y0, y1, k), mix(z0, z1, k), r, axis, headKey)
  }
 }

 // Heavy multi-story crane-lift lug / tow shackle.
 function shackle(p, x, y, z, scale = 1, axis = 'y') {
  const g = group(p, 'shackle', x, y, z)
  g.userData.staticSub = true
  if (axis === 'x') g.rotation.z = -H
  else if (axis === 'z') g.rotation.x = H
  box(g, 'gunmetal', 0, 0.015 * scale, 0, 0.11 * scale, 0.03 * scale, 0.07 * scale, 0.004 * scale, 0.008 * scale)
  for (const s of [-1, 1]) {
   box(g, 'steel', s * 0.035 * scale, 0.050 * scale, 0, 0.022 * scale, 0.072 * scale, 0.050 * scale, 0.004 * scale, 0.006 * scale)
  }
  drum(g, 'chrome', 0, 0.070 * scale, 0, 0.015 * scale, 0.108 * scale, 'x', 10)
  return g
 }

 // Deep recessed mechanical radiator/turbine grille with angled slats & optional ember core.
 function vent(p, x, y, z, w, h, d, count = 4, frameKey = 'gunmetal', bladeKey = 'slate', glow = false) {
  box(p, frameKey, x, y, z, w, h, d, Math.min(0.008, d * 0.22), Math.min(0.018, w * 0.12, h * 0.12))
  box(p, glow ? 'ember' : 'abyss', x, y, z + d * 0.12, w * 0.86, h * 0.82, d * 0.72, 0.002, 0.008)
  const pitch = (h * 0.74) / Math.max(1, count)
  for (let i = 0; i < count; i++) {
   const ly = y - h * 0.37 + (i + 0.5) * pitch
   const slat = box(p, bladeKey, x, ly, z + d * 0.36, w * 0.82, Math.max(0.008, pitch * 0.36), d * 0.44, 0.002, 0.004)
   slat.rotation.x = 0.44
  }
 }

 // Two-point 3D hydraulic ram (barrel + brass wiper seal + chrome rod + end clevises).
 function piston(p, x0, y0, z0, x1, y1, z1, rBarrel = 0.048, rRod = 0.026, barrelKey = 'gunmetal', rodKey = 'chrome') {
  const a = new T.Vector3(x0, y0, z0), b = new T.Vector3(x1, y1, z1)
  const dir = b.clone().sub(a)
  const len = dir.length()
  if (len < 1e-4) return null
  const g = group(p, 'hydraulic', a.x, a.y, a.z)
  g.userData.staticSub = true
  g.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize())
  const bLen = len * 0.56
  drum(g, barrelKey, 0, bLen * 0.5, 0, rBarrel, bLen, 'y', 12)
  drum(g, 'brass', 0, bLen, 0, rBarrel * 1.16, rBarrel * 0.68, 'y', 12)
  drum(g, rodKey, 0, bLen + (len - bLen) * 0.5, 0, rRod, len - bLen, 'y', 10)
  drum(g, 'chassis', 0, 0, 0, rBarrel * 0.95, rBarrel * 1.35, 'x', 10)
  drum(g, 'chassis', 0, len, 0, rRod * 1.45, rBarrel * 1.15, 'x', 10)
  return g
 }

 function face(p, s, name, x = 0, y = 0, z = 0) {
  const g = group(p, name, x, y, z)
  g.userData.staticSub = true
  g.rotation.y = s * H
  return g
 }

 return { mesh, loft, armorBlockY, armorBlockZ, shell, box, drum, ring, conduit, bolt, boltRow, shackle, vent, piston, face }
}

// Merge sibling static meshes & decorative sub-groups per rigid link by material.
export function batchByMaterial(parent) {
 const identity = new T.Matrix4()
 function collect(node, rel, buckets, remove) {
  for (const child of [...node.children]) {
   if (child.isMesh) {
    child.updateMatrix()
    const m = rel.clone().multiply(child.matrix)
    const list = buckets.get(child.material) || []
    list.push({ mesh: child, matrix: m })
    buckets.set(child.material, list)
    remove.push(child)
   } else if (child.userData?.staticSub) {
    child.updateMatrix()
    const m = rel.clone().multiply(child.matrix)
    collect(child, m, buckets, remove)
    remove.push(child)
   } else {
    join(child)
   }
  }
 }
 function join(link) {
  const buckets = new Map()
  const remove = []
  collect(link, identity, buckets, remove)
  for (const [material, entries] of buckets) {
   if (entries.length <= 1 && entries[0].mesh.parent === link) continue
   const allIndexed = entries.every(e => !!e.mesh.geometry.index)
   const geos = entries.map(({ mesh: m, matrix }) => {
    const g = m.geometry.index
     ? (allIndexed ? m.geometry.clone() : m.geometry.toNonIndexed())
     : m.geometry.clone()
    g.applyMatrix4(matrix)
    const p = g.getAttribute('position')
    if (!g.getAttribute('normal')) g.computeVertexNormals()
    if (!g.getAttribute('uv')) {
     const uv = new Float32Array(p.count * 2)
     for (let i = 0; i < p.count; i++) {
      uv[i * 2] = p.getX(i) + p.getY(i) * 0.3
      uv[i * 2 + 1] = p.getZ(i) + p.getY(i) * 0.7
     }
     g.setAttribute('uv', new T.BufferAttribute(uv, 2))
    }
    for (const k of Object.keys(g.attributes)) {
     if (k !== 'position' && k !== 'normal' && k !== 'uv') g.deleteAttribute(k)
    }
    return g
   })
   const merged = geos.length === 1 ? geos[0] : mergeGeometries(geos, false)
   if (!merged) continue
   merged.computeBoundingBox()
   const joined = new T.Mesh(merged, material)
   joined.name = link.name + ' • ' + material.name.split(' • ').pop()
   joined.castShadow = joined.receiveShadow = true
   link.add(joined)
   for (const { mesh } of entries) mesh.removeFromParent()
  }
  for (const node of remove) {
   if (!node.isMesh && node.children.length === 0) node.removeFromParent()
  }
 }
 join(parent)
}

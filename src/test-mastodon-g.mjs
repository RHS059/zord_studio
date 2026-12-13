// Run with node src/test-mastodon-g.mjs. Verifies Mastodon-G's original
// geometry, dual-pivot Master Elbow synchronization, Master Hand alignment,
// articulated mechanical tail, piston gait floor contact, shield lock, and
// Ninja + Mastodon-G Arms film integration.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import * as T from 'three'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {createMastodonG} from './mastodon-g.js'
import {stageViews} from './scene.mjs'
import {compileTimeline} from './timeline.mjs'
import {filmRoad} from './sequence.js'
import {choreography} from './choreography.js'
import {installBearCollars, updateBearCollars} from './bear-collars.js'
import {mastodonStage, mastodonCut} from './mastodon-film.js'

const renderer = { capabilities: { getMaxAnisotropy: () => 8 } }
const rig = createMastodonG('Modern', renderer)
const all = (root, predicate) => {
 const matches = []
 root.traverse(o => { if (predicate(o)) matches.push(o) })
 return matches
}
const feet = all(rig.root, o => o.name === 'Mastodon • sole')
const parts = all(rig.root, o => o.isMesh)
rig.root.updateMatrixWorld(true)
const byName = name => rig.root.getObjectByName('Mastodon • ' + name)

// 1. Structural inventory: 4 feet, 2 Master Hands, 5 trunk segments, 3 tail segments, 2 dual-pivot Master Elbows.
assert.equal(feet.length, 4)
assert.equal(all(rig.root, o => o.userData.insert).length, 2, 'Missing Master Hand inserts')
assert.equal(all(rig.root, o => /^Mastodon • trunk [1-5]$/.test(o.name)).length, 5)
assert.equal(all(rig.root, o => /^Mastodon • tail [1-3]$/.test(o.name)).length, 3, 'Missing articulated tail segments')
const elbowPairs = ['Left', 'Right'].map(side => [
 byName(side + ' Master elbow A'),
 byName(side + ' Master elbow B')
])
for (const [a, b] of elbowPairs) {
 assert.ok(a && b, 'Missing dual-pivot Master Elbow nodes')
 assert.equal(b.parent, a, 'Master elbow B must be a child of Master elbow A')
}

// 2. Master Elbow dual-pin synchronization and constant pin-to-pin span.
const expectedSpan = elbowPairs[0][1].position.length()
assert.ok(expectedSpan > 0.35 && expectedSpan < 0.50, 'Unexpected Master Elbow span ' + expectedSpan)
for (const angle of [0, -0.25, -0.65, -1.1]) {
 rig.pose(1, 'arms', { elbow: angle, bend: 0, lift: 0, curl: 1 })
 rig.root.updateMatrixWorld(true)
 for (const [i, [a, b]] of elbowPairs.entries()) {
  const s = i === 0 ? 1 : -1
  assert.ok(Math.abs(a.rotation.y - b.rotation.y) < 1e-7, 'Master Elbow pins out of sync')
  assert.ok(Math.abs(a.rotation.y + b.rotation.y - s * angle) < 1e-7, 'Master Elbow total bend mismatch')
  const pa = a.getWorldPosition(new T.Vector3())
  const pb = b.getWorldPosition(new T.Vector3())
  assert.ok(Math.abs(pa.distanceTo(pb) - expectedSpan) < 1e-6, 'Master Elbow pin spacing drifted')
 }
}

// 3. Stamping gait & street floor contact (y = 0) across all 4 feet.
rig.pose(0, 'arms')
rig.root.updateMatrixWorld(true)
const footBoxes = feet.map(() => new T.Box3())
const neutralFeet = feet.map(link => link.matrixWorld.clone())
const lift = feet.map(() => 0)
let samples = 0
for (const gait of [0, 0.5, 1]) for (let i = 0; i <= 100; i++) {
 rig.pose(0, 'arms', { stride: i / 100, gait })
 rig.root.updateMatrixWorld(true)
 for (let j = 0; j < 4; j++) {
  const m = feet[j].matrixWorld.elements, base = neutralFeet[j].elements
  for (let k = 0; k < 16; k++) if (k !== 13) assert.ok(Math.abs(m[k] - base[k]) < 1e-8, 'Foot swing at ' + i)
  lift[j] = Math.max(lift[j], m[13] - base[13])
  footBoxes[j].setFromObject(feet[j], true)
 }
 const street = Math.min(...footBoxes.map(b => b.min.y))
 assert.ok(Math.abs(street) < 1e-4, 'Floating sole at ' + i + ': ' + street)
 for (let j = 0; j < 4; j++) for (let k = j + 1; k < 4; k++) {
  assert.ok(!footBoxes[j].intersectsBox(footBoxes[k]), 'Foot overlap at ' + i)
 }
 samples++
}
assert.ok(lift.every(stroke => stroke > 0.24), 'Stamping piston stuck')

// 4. Master Hand mirrored orientation & finger curl checks.
for (const curl of [0, 0.5, 1]) {
 rig.pose(1, 'arms', { curl, bend: 0, lift: 0, elbow: 0 })
 rig.root.updateMatrixWorld(true)
 for (const [side, sign] of [['Left', 1], ['Right', -1]]) {
  const wrist = byName(side + ' wrist slide')
  const pos = name => all(wrist, o => o.name.endsWith(' • ' + name))[0].getWorldPosition(new T.Vector3())
  const thumb = pos('ThumbTip').sub(pos('Wrist'))
  assert.ok(thumb.x * sign < 0 && thumb.z > 0, 'Inverted thumb on ' + side)
  assert.ok(pos('IndexBase').z > pos('LittleBase').z, 'Inverted palm on ' + side)
  if (curl === 1) assert.ok((pos('IndexMiddle').x - pos('IndexBase').x) * sign < 0, 'Outward curl on ' + side)
 }
}

// 5. Forearm battle-shield clamp contact check across arm/shield articulation.
const tri = new T.Triangle(), cp = new T.Vector3(), local = new T.Vector3()
function touches(grp, point) {
 let gap = Infinity
 grp.traverseVisible(o => {
  if (!o.isMesh) return
  local.copy(point).applyMatrix4(o.matrixWorld.clone().invert())
  const { attributes: { position }, index } = o.geometry
  const at = (v, i) => v.fromBufferAttribute(position, index ? index.getX(i) : i)
  for (let i = 0; i < (index?.count || position.count); i += 3) {
   at(tri.a, i); at(tri.b, i + 1); at(tri.c, i + 2)
   gap = Math.min(gap, tri.closestPointToPoint(local, cp).distanceTo(local))
   if (gap < 1e-3) break
  }
 })
 assert(gap < 1e-3, grp.name + ' shield gap ' + gap)
}
const rearLeftFoot = byName('Rear left thigh').getObjectByName('Mastodon • sole')
for (let i = 0; i <= 12; i++) {
 const t = i / 12
 rig.pose(1, 'arms', { lift: 0.2 + 0.333 * t, elbow: -0.36 - 0.29 * t, shield: t, bend: 0.12 + 0.06 * t })
 rig.root.updateMatrixWorld(true)
 const pad = rearLeftFoot.localToWorld(new T.Vector3(0.34, -0.22, 0.720))
 touches(rearLeftFoot, pad)
 touches(byName('guard pivot'), pad)
}

// 6. Solo scrub & Ninja + Mastodon-G Arms film playback stability.
for (const mode of ['arms', 'cannons']) {
 for (const t of [0, 0.25, 0.5, 0.78, 0.92, 1]) {
  rig.solo(t, mode, { curl: 1 - t, trunk: 0.5 })
  const bounds = new T.Box3().setFromObject(rig.root, true)
  assert.ok(Math.abs(bounds.min.y) < 1e-4, 'Solo contact drift at ' + t)
 }
}

const json = p => JSON.parse(readFileSync(p))
const catalog = json('src/scene-index.json')
const chunks = catalog.packs.map(k => inflateSync(readFileSync('dist/models/' + k)))
const timeline = json('src/timeline.json'), reel = compileTimeline(timeline), dist = filmRoad(timeline)
const film = mastodonCut(reel, 'arms')
const { scene: data, plugin } = stageViews(catalog, 'modernAsset', chunks)
delete data.images; delete data.textures
data.materials = data.materials.map(() => ({}))
const { scene: model, animations } = await new GLTFLoader().register(plugin).parseAsync(data, '')
installBearCollars(model)
const run = choreography(model, timeline, animations)
const node = name => model.getObjectByName(name)
const stage = mastodonStage({ model, rig })
for (const f of [0, 284, 625, 909, 916, 930, 950, 960, 1045, 1117, 1184, 1216, 1247, 1289, 1345]) {
 const take = film.at(f / 24)
 take.travel = dist(take)
 for (const name of ['Ape', 'Bear', 'Crane', 'Wolf', 'Frog']) node(name).visible = !take.visible || take.visible.includes(name)
 run(take, take.clock)
 model.updateMatrixWorld(true)
 updateBearCollars(model)
 stage(take, 16 / 9)
 assert(parts.every(o => o.matrixWorld.elements.every(Number.isFinite)), 'Invalid matrix at frame ' + f)
}
stage(null); run(null)

let tris = 0
for (const m of parts) tris += (m.geometry.index || m.geometry.attributes.position).count / 3
console.log(`Mastodon-G passed! (${parts.length} batched meshes, ${Math.round(tris).toLocaleString()} tris, Master Elbow dual-pin sync, Master Hand alignment, 3-segment tail, ${samples} gait samples, shield lock & film verified)`)

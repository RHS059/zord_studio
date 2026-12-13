import {group, H, ease} from './mastodon-g-sculpt.js'

/**
 * Mastodon-G Original Heavy Angular Siege Rail-Cannons (Cannons Mode).
 * Built with faceted armored barrel shrouds, twin electromagnetic side rails,
 * hydraulic recoil cylinders, glowing thermal vents, and slotted muzzle brakes.
 */
export function accessoryG(arm, s, tools) {
 const { armorBlockZ, drum, ring, box, shell, bolt, vent, piston } = tools
 const id = s > 0 ? 'Left' : 'Right'

 const yoke = group(arm.sole, id + ' heel yoke', s * 0.62, -0.20, 0)
 drum(yoke, 'gunmetal', 0, 0, 0, 0.082, 0.40, 'z', 20)
 drum(yoke, 'steel', 0, 0, 0, 0.056, 0.46, 'z', 16)
 bolt(yoke, 0, 0, 0.23, 0.034, 'z', 'brass')

 const turn = group(yoke, id + ' sole hinge')
 const neck = [[0, 0.08], [0.03, 0.08], [0.14, 0.18], [0.14, 0.24], [0.10, 0.24], [0, 0.15]]
 shell(turn, 'chassis', 0, 0, 0, neck.map(([x, y]) => [s * x, y]), 0.34, 0.01)
 box(turn, 'gunmetal', s * 0.20, 0.20, 0, 0.18, 0.10, 0.34, 0.012, 0.018)
 box(turn, 'gold', s * 0.20, 0.20, 0.172, 0.11, 0.06, 0.02, 0.004, 0.008)

 // Heavy angular siege rail-cannon breech & twin-rail barrel assembly.
 const kit = group(turn, id + ' power accessory', s * 0.62, 0.16, 0)
 kit.rotation.x = -H
 // Faceted armored breech housing.
 armorBlockZ(kit, 'obsidian', 0, 0, 0.00, 0.44, 0.72, 0.72, 0.64, 0.64, 0.10, 0.08, 0.024)
 armorBlockZ(kit, 'titanium', 0, 0, 0.42, 0.60, 0.66, 0.66, 0.54, 0.54, 0.08, 0.07, 0.020)
 for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
  bolt(kit, sx * 0.24, sy * 0.24, 0.59, 0.026, 'z', 'chrome')
 }
 // Central rifled gunmetal barrel + twin heavy recoil pistons + electromagnetic side rails!
 drum(kit, 'chassis', 0, 0, 0.88, 0.24, 0.70, 'z', 20, 0.19)
 for (const sx of [-1, 1]) {
  armorBlockZ(kit, 'slate', sx * 0.24, 0, 0.56, 1.24, 0.13, 0.30, 0.10, 0.22, 0.02, 0.02, 0.012)
  piston(kit, sx * 0.24, 0.22, 0.46, sx * 0.24, 0.20, 1.04, 0.044, 0.026, 'gunmetal', 'chrome')
 }
 // Heat-dissipation fin stack & glowing ember coil core.
 for (let i = 0; i < 4; i++) {
  box(kit, 'steel', 0, 0, 0.68 + i * 0.13, 0.54 - i * 0.02, 0.42 - i * 0.02, 0.042, 0.008, 0.04)
 }
 vent(kit, 0, 0.31, 0.24, 0.34, 0.14, 0.05, 3, 'chassis', 'gunmetal', true)
 // Heavy slotted armored muzzle brake.
 armorBlockZ(kit, 'gunmetal', 0, 0, 1.20, 1.36, 0.40, 0.36, 0.36, 0.32, 0.06, 0.05, 0.014)
 ring(kit, 'chrome', 0, 0, 1.35, 0.14, 0.19, 0.04, 'z', 18)
 drum(kit, 'abyss', 0, 0, 1.35, 0.14, 0.03, 'z', 16)

 function set(t, tank, opts) {
  yoke.visible = tank
  const fold = ease(t, 0.525, 0.788)
  const lock = opts.lock?.[s === 1 ? 0 : 1] ?? ease(t, 0.793, 0.994)
  turn.rotation.z = tank ? -s * Math.PI * fold * (0.896 + 0.104 * lock) : 0
 }
 return { set }
}

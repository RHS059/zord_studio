# Ninja: machine-weight run and viaduct descent

Source: the 24 fps Ninja cut. No playback-rate change. The same clock
drives pose, score, dust and contacts. The combine section still starts
at frame 995. Only this cut uses the shorter approach and viaduct.

| Action | Before (v40) | Current |
| --- | --- | --- |
| Ape sprint, 0–2.04s | 5 impacts | 3 at f0,16,33; longer planted boot, less airtime |
| Frog tracking pass, 5.88–8.96s | 3 short hops | 2 long bounds. Palms f155/190; heel transfer +7; lift +12 |
| Wolf first jump | Roof to bridge at f360 | Roof f319, deck f360, rear drive f367, final fore pair f379/381, hind pair f386/388 |
| Wolf second jump | f417 reset ~15.55 back, ~4.32 down; bridge vanished and street rose | Physical edge f395, airborne through the f417 edit, street fore pair f428/430 and rear f435/437. 33 frames (1.375s) of flight, 14-frame compression/release |
| Bear, 20.67–23.38s | 8 paired impacts | 5, f498/511/524/537/550; second pad arrives one frame later |
| Formation, 29–34.25s | 5 scene units/s | 3 units/s, same duration. Shorter route measured backwards from the original gallery |

## Mechanics

Each Wolf limb is a two-link actuator chain in the supplied rig, not an
additional set of independently rigged toes. Each hind hock is resolved
from the actual child of its haunch. Frame 120 supplies the neutral pivots.
The transverse axle is transformed into **each** joint's local basis.
Local +Z on this export points along world −X; using the old running
channels introduced up to 44° of unwanted off-axis travel. The new solve
does not use those running channels.

The loaded part of a rounded pad changes while rolling. For each finish
the solver samples real pad geometry, derives the supporting radius as
a function of angle and integrates that radius to map rolled distance
back to angle. Testing a pivot for zero velocity would incorrectly fail
a rolling contact. Test the longitudinal and lateral displacement of
the **same loaded material point** across adjacent samples instead.

The street, viaduct, sky and horizon stay in one coordinate system across
the Wolf action. Deck top y=4, end z=2.70, asphalt y=0. The root advances
0.14 units/frame through the old edit, with the body at z=5.88 on f417.
No actor, geometry or timing edits to Falcon, Mastodon, or Studio clips.

## Recheck

With dependencies installed and release model packs in place, run:

```
node src/test-ninja-gallop.mjs
node src/test-ninja-stride.mjs
node src/test-formation.mjs
node src/test-weight.mjs
node src/test-landing.mjs
```

The gallop test uses the three packed rigs and actual instanced deck.
It checks the physical lip, static street, landing and departure,
hinge basis, foot lanes, tangential slip, motion across the old cut,
and the separate legacy road mapping. The stride test independently
checks 31 impacts per finish and backward seeking.

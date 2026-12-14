# Ninja run cut: v40 motion notes

Historical measurements. For the current gait, timings, and viaduct descent, see the [machine-weight cut](ninja-heavy-cut.md).

Ninja only. The score, 24 fps / 1,345-frame edit, original Studio clip, rig, Falcon and Mastodon cuts are unchanged. The run track uses a different set of poses and support windows in film mode. Camera movement isn't included in the measurements.

## Review points

| Film time | Frames | Previous motion → new action | Classic joint mean Δ | Peak body shift |
|---|---:|---|---:|---:|
| 00:00.00 | 0–48 | Ape upright jog → high knees, crossed shoulder drive and toe release, feet at 0/9/20/30/41 | R shoulder 40.1° | 0.79 |
| 00:02.04 | 49–140 | Frog straight jumps → bank, forelimb extension and compressions on palms then heels | R forelimb 10.2° | 1.07 |
| 00:05.88 | 141–214 | Frog single floating leap → three catches and push-offs | R hip 67.8° | 5.09 |
| 00:08.96 | 215–266 | Crane shallow bank → crossing dive and counter-bank with paired wings | port sweep 7.4° | 1.64 |
| 00:13.29 | 319–359 | Wolf level launch → staggered tuck and reach over the bridge | R foreleg 11.8° | 1.16 |
| 00:15.00 | 360–416 | Wolf run-out → loaded gallop on alternating 7.125-frame beats | carpal hinge 26.8° | 0.44 |
| 00:17.38 | 417–452 | Wolf recycled run → nine-frame street contacts with head lead | R haunch 19.7° | 0.49 |
| 00:20.67 | 496–560 | Bear diagonal trot → wide planted rails, rear braking then front slam, weighted charge at 509 | R foreleg 12.0° | 0.68 |
| 00:29.00 | 696–821 | In-line stock formation → individual running actions, changing depth and a banking Crane | Ape R hip 14.4°, Frog L knee 4.0°, Wolf L foreleg 6.6°, Bear L haunch 9.6° | 0.56 / 0.86 / 0.27 / 0.33 |
| 00:37.88 | 909–994 | Bear loads, pitches and rolls off the road; Frog twists into the torso shot | Bear face slide 3.3° | 0.16 |

The six Frog tread cues at frames 159/163, 180/184 and 202/206 used to occur with the lowest geometry 2.63/3.79, 4.41/4.27 and 2.28/1.14 world units above the road. The new corresponding palms and heels are on the road to within 0.001 units. Separate takeoff and flight phases maintain the three bounds.

## Measurement

Compared against revision 84516b7, sampling the same integer frames and packed Classic asset. Mean Δ is quaternion angular distance at the named local joint, averaged over the full shot. Peak body shift is the largest world-space displacement of that actor's origin in model units. These are pose measurements, not visual approval. The preserved Falcon pre-roll route lets the regression test exercise the earlier gait without a second copy of the model.

Run `node src/test-ninja-stride.mjs`, `node src/test-formation.mjs`, `node src/test-ape-suit.mjs`, `node src/test-weight.mjs` and `node src/test-landing.mjs` from the repository root. Formation compares each film against its own first 64 source frames, since using the new Ninja gait to limit Falcon's unchanged rotary carpal motion is not valid. The continuation tolerance, frame coverage, no-cut limit and framing constraints remain the same.

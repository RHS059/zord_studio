# Viewer development guide

The static site lives in dist. It opens the assembled Ninja Megazord at street level. Open #ape to inspect the standing suit. The #ape-arm link frames the same plates on the assembled robot with the right arm pose controls selected. Use #wolf for the Wolf fit inspector. The #assembly, #falcon and #film fragments open the assembled robot, forward Falcon and movie. Use #classic for the original fixed covers, #neck to see the assembled neck or #socket to look inside the Crane. Use #classic-neck and #classic-socket for the toy edition. The live 3D renderer requires WebGL 2.

## Viewer changes

Edit src/template.html, src/main.js or the related modules in src. Use the package lock with npm ci when dependencies are missing. Run these commands from the project directory with Node 22 or newer and Python 3.

```sh
node src/test-timeline.mjs
node src/test-families.mjs
node src/test-hips.mjs
node src/test-soundtrack.mjs
node src/validate.mjs
node build.mjs
node src/test-films.mjs
node src/test-mastodon-rig.mjs
node src/test-mastodon-clearance.mjs
node src/test-mastodon-shield.mjs
node src/test-mastodon-camera.mjs
node src/test-mastodon-film.mjs
node src/test-mastodon-cues.mjs
node src/test-bear-face.mjs
node src/test-backdrop.mjs
python3 models.py
node src/test-assembly.mjs
node src/test-ape-suit.mjs
node src/test-ape-pose.mjs
node src/test-ape-arm.mjs
node src/test-landing.mjs
node src/test-formation.mjs
node src/test-weight.mjs
node src/test-wall-climb.mjs
node src/test-wall-cues.mjs
node src/test-mecha-materials.mjs
node src/test-collars.mjs
python3 authoring/views/rebuild.py
node check.mjs
```

Publish the matching source and dist together. Model packs, the JS bundle and audio use content-based filenames. The build records a revision in release.json. The open viewer checks every 45 seconds while visible and again on tab activation. Reload is optional because it resets unsaved poses.

## New models

Prepare the nine authoring inputs under a local root with Source and Falcon directories side by side. Run `python3 models.py import <root>` to rebuild shared render buffers and the private source index. Keep the inputs outside this project. The browser requests only the needed rendering views and never assembles a complete GLB file. Scene data required for display remains accessible in the browser.

Each compressed part is limited to 11 MiB. The native model loader inflates every bank independently. A buffer view stays in one bank and retains its view ID when its address changes. Run `python3 models.py repack` to resize existing native banks without the original model exports. Embedded viewers instead concatenate their numbered parts before decompressing the complete stage. A checkout is ready to serve without any repacking.

## Additional models and audio

The model buttons share the family navigation. Thunder, Tiger, Dragonzord and Special open on the city street. The skyline icon switches to a plain studio and the cube icon returns to the city. Hands keeps its neutral workbench. Use #special for all 13 combinations, each with an optional Falcon. The numbered cards have direct links from #special-1 to #special-13. The Dock Falcon button at #assembly seats the medallion on the Bear backplate. The #hands route opens the independent hands workbench. The #dragonzord route opens the original green Dragonzord in its own stage. It loads separately from the Red Dragon Thunderzord at #dragon. The #thunder and #tiger routes load 39 additional scenes on demand. Open #dragon-flight for the looping side view of Red Dragon in flight. Playback starts paused when reduced motion is enabled. Open #dragon for the six-second Red Dragon transformation or #mega-tiger for the assembled Mega Tigerzord. Inspect the upper snout at #dragon-eyes, the helmet at #warrior-face and the swept-arm reference stance at #warrior-profile. Use #warrior-neck to raise or lower the neck on its ball and guide, #warrior-stance for a wide stance, and #warrior-strike for a side strike. The #warrior-hinge alias still opens the neck lift. The Warrior profile pose applies only to the static inspection view. Use #tiger-profile for a side view of the White Tiger and #dragonzord-jaw to see the lower jaw rotate into its battle face. Click Pose to edit the current stance. Original toy has rigid fingers. Weathered and Classic skin have articulated fingers.

Open [Hips](https://ninja-viewer.chirpy-zebra-8146.chatgpt.site/#hips) to inspect the standalone Master bipedal hip. Select **Neutral** and move one slider at a time. The X pivot carries the entire side, the Y hinge moves the lower housing and the Z swivel turns the thigh peg beneath it. See the [authoring guide](../authoring/README.md#master-bipedal-hip) to regenerate the model.

The independent, on-demand stages live in `dist/studio-N-HASH.bin`, `dist/dragonzord-N-HASH.bin`, `dist/hands-N-HASH.bin`, `dist/hips-N-HASH.bin` and `dist/special-N-HASH.bin`. To update one stage, run `python3 stage-pack.py dragonzord /path/to/Dragonzord.html EXPECTED_SHA256`, `python3 stage-pack.py hands /path/to/Hands.html EXPECTED_SHA256`, `python3 stage-pack.py hips /path/to/Hips.html EXPECTED_SHA256`, `python3 stage-pack.py special /path/to/Special.html EXPECTED_SHA256` or `python3 stage-pack.py studio /path/to/Thunder-Tiger.html EXPECTED_SHA256` before the build. Use the SHA-256 from the tested HTML. Each stage is loaded only on demand. After editing src/city.js or src/sky.js, rebuild the studio, dragonzord and special stages using authoring/views/rebuild.py with --out before re-packing them. Each hash matches the first 16 hexadecimal characters of the SHA-256 digest for that part. Rebuilding the stage requires replacing all parts together.

The Mastodon tab opens the animal at #mastodon. Adjust Trunk, then use Animate or scrub the timeline to review the fold. Open Arms (#mastodon-arms) for the arm assembly and adjustable grip or Cannons (#mastodon-cannons) for the paired tank configuration. With Ninja shows the final pose from that film. At #ninja-arms the Mastodon takes both arm positions and carries its head as a shield. At #ninja-cannons it sits above the original Ape and Wolf. Solo returns to the detached configuration. Both versions use the same Mastodon rig across all three finishes.

The Films button starts the film for the current family. The selector in the film switches between Ninja Megazord (#watch), Ninja + Falcon (#watch-falcon), Ninja + Mastodon Arms (#watch-mastodon), Ninja + Mastodon Cannons (#watch-mastodon-cannons), Thunder Megazord (#watch-thunder), White Tigerzord (#watch-tiger) and Mega Tigerzord (#watch-mega-tiger). Standard links open paused. Append -classic or -enamel to open a rock mix with that finish. The default Modern finish plays the drum and bass mix. The finish button preserves playback time and mute state. Audio mix beside mute adjusts the music, both drum arrangements, all effects, shared effects and each actor in the current film. The active drum indicator follows the finish. Escape closes the mixer first. Use Space to pause or resume, M for mute, arrows to step a second, and Escape to return to the original viewer. Replace #watch with #film for frame capture.

Append `?public` after the film and optional finish (for example, `#watch-falcon-enamel?public`) to go directly from a dark loading screen into playback. The public player keeps playback, replay, audio adjustment and mute controls. The exit and film selection controls stay hidden.

All long cuts run 1,345 frames at 24 fps. The 768-frame White Tiger film uses the final 32 seconds of the same score. The Falcon edit shortens early running shots to preserve the landing and fit docking and flight. The shared Web Audio clock schedules three MP3 stems and the effects sprite in audio/. The base cue sheets live in src/cues.json and the two Mastodon cuts use src/mastodon-cues.mjs. The shared sample offsets and lengths live in src/effects.json. Thunder and White Tiger reuse the Studio geometry and motion data. All films use the same player and environment.

## Model and shot continuity

Open `#ape` and choose **Right** or **Left**. The elbow and knee both use the two pins of the Master Elbow. The sliders show their combined bend, up to 140° at the elbow and 90° at the knee. **Twist** turns the forearm and fist without changing the elbow angle. The Master bipedal hip sits beneath the red pelvis. Use **Hip swing** to move the leg forward or back, **Hip lift** to raise it sideways and **Thigh twist** to turn it around its long axis. When a boot approaches a fist, **Hip lift** eases back by up to 13°. It returns to your setting as the hand clears.

Switch finishes to compare the same pose. **Back swords** shows the optional pair on the hatch. **Reset all** restores the standing pose and removes the accessories.

**Animate** and the timeline return control to the assembly clip. At 24 fps, the suit stands at frame 120 after the run. The hatch opens before the shoulder slides retract and closes by frame 248. The display accessories stay off throughout the fold. The waist armor covers the central elbow in the standing suit. As the suit folds into the right arm, two sliding mounts expose the joint. Open `#ape-arm` to see it bent 65°. In **Pose**, drag **Elbow** between 0° and 95° to move both pins together. **Reset all** straightens the arm.

To see how the two fit together, scrub the Ninja assembly between **Launch** and **Head**. The back hatch opens as the helmet and shoulders fold in. The glove travels from Bear and seats before the shoulder locks.

After changing the suit, run `node src/test-ape-suit.mjs`. It compares the assembly and pose meshes in all three finishes, samples 421 positions per finish and checks hatch travel, rigid transforms, shoulder clearance and repeatable seeking. Run `node src/test-ape-pose.mjs` to sweep each elbow and knee in one-degree steps. The test checks the equal split between the pins, the fixed length of the center link, independent forearm roll, all three axes of each hip, accessory visibility and the return to the original clip. The bearing and mounting surfaces overlap at some joints. These samples verify the animation and selected clearances only.

The Modern Ninja assembly and poser use the same four 4096 × 4096 texture sources. Each render buffer stays in a single volume. Shared maps, geometry and animation views are stored once. Opening a Studio route defers the Ninja scene until someone returns to it.

The street spans 616 m. Its travel is integrated across the editable shots by filmRoad. The Bear lands on one knee, kicks up dust and slowly rises. The Arms chapter follows Ape and Wolf to opposite buildings, then cuts from each wall to the backflip, midair fold and shoulder connection. Bear and Frog stay grounded. The head shot follows Crane. The Wolf gallop has a 20-frame stride with alternating extended and collected suspensions. At 55 seconds, both arms flex around central hinges. Each pin carries half the elbow angle.

## Reviewing the Mastodon transformation

Use **Solo** to isolate the fold and **With Ninja** to check the mount against Bear. The two cuts share the same mechanical stops. Source frames below count from zero at 24 fps.

| Frame | What to check |
| --- | --- |
| 916–930 | The piston stride stops. Each shin and foot travels straight up and down as one rigid unit. The head releases as a shield and the rear feet fold toward their cuffs. |
| 938–946 | The two shoulder shells open on the front bracket. The front soles rotate to face the back. The folded arms point forward. |
| 950 | Bear and Mastodon face forward on the street. Both sides of the bracket latch to Bear before the pair launches. |
| 995–1045 | As Bear joins Frog, the replacement arms swivel down around the seated pins. In the shoulder cut the paired housings stay forward, the fists stay closed inside the cuffs, and Ape and Wolf keep their arm positions. |
| 1206–1253 | In the arms cut both hands curl toward the center and the head seats on the left forearm. In the shoulder cut the two accessories reach their final stops in sequence. |

The head is the only assembly that detaches. Preserve the rest of the chain from the front bracket through the shoulders, cuffs and pistons. Move each link with a rigid transform so its shape and volume remain constant. Start with [the rig](../src/mastodon.js), [shared timing](../src/mastodon-timing.mjs) and [film controller](../src/mastodon-film.js) when changing a stop.

### What the checks cover

`test-mastodon-rig.mjs` checks rigid geometry, foot orientation, the handedness of the palms and thumbs, and deterministic seeking. `test-mastodon-clearance.mjs` samples 1,071 poses of the unbatched mechanism. It checks separation between moving assemblies and checks contact at selected stops with a seating allowance of 0.00055 model units. The contact test treats the shield as detachable. Individual fingers within one hand are grouped together.

`test-mastodon-shield.mjs` probes the actual surfaces at the head sockets, the forward stops and the forearm guard. `test-mastodon-film.mjs` checks the film timelines, shoulder contacts, pavement height, impact effects and framing. `test-mastodon-camera.mjs` sweeps the inspection view across several screen sizes. The tests sample discrete poses. Inspect the motion between stops after changing the geometry or timing.

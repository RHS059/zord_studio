# Editable workshop sources

These inputs stay outside the public site. Only dist is published. Keep generated scenes and local environments out of the repository.

## Viewers

From the repository root, run `python3 authoring/views/rebuild.py` to compare all views byte for byte with their currently packaged versions. It reuses the scene data already present in dist and the root's pinned npm dependencies. Run with `--view special --out /tmp/view-test` for a private preview. After testing, pass the printed digest and preview path to `stage-pack.py`. Rebuild the main page and repeat the comparison before publishing.

## Master bipedal hip

Open [Hips](https://ninja-viewer.chirpy-zebra-8146.chatgpt.site/#hips) for the standalone joint. In the diagram, the red bridge stays fixed. Each blue carrier swings about X, the green hinge lifts the purple housing about local Y, and the thigh peg turns about local Z beneath the housing.

From the repository root, build the editable Eevee scene and a neutral GLB with Blender 4.3.2.

```sh
blender -b --factory-startup --python-exit-code 1 -P authoring/models/Ninja/Source/build_master_hip.py -- /tmp/Master-Bipedal-Hip.blend
```

Select **Hip** in Blender and open **Object Properties → Custom Properties**. Turn on **Diagram** for the color key. Use `X.L`, `Y.L` and `Z.L` for the left side and the matching `.R` controls for the right. Angles are in degrees. The left hinge travels from −95° to +15° and the right from −15° to +95°. Both X and Z allow a full turn.

For another rig, call `root, joints = master_hip.assembly(parent=None, scale=1.0)` from [master_hip.py](models/Ninja/Source/master_hip.py). Parent the thighs to `joints['Z.L']` and `joints['Z.R']` so they inherit all three movements. The left side is at positive X. The pivot centers are 28 units apart before scaling. The standalone scene uses 1 mm per unit.

After changing the geometry, update the Eevee previews in [thumbnails.json](views/Hips/thumbnails.json) for browsers without WebGL 2. Rebuild and inspect the interactive preview. Replace `EXPECTED_SHA256` with the digest printed by the first command.

```sh
python3 authoring/views/rebuild.py --view hips --hip-model /tmp/Master-Bipedal-Hip.glb --out /tmp/view-test
python3 stage-pack.py hips /tmp/view-test/Hips.html EXPECTED_SHA256
node build.mjs
node src/test-hips.mjs
python3 authoring/views/rebuild.py --view hips
node check.mjs
```

## Master elbow

The [Master elbow](models/Ninja/Source/master_elbow.py) is a reusable two-pin joint. Its white keyed inserts fit inside the host armor. The black link pivots about two parallel pins spaced 0.16 model units apart. Both rotate through 70° for 140° of total flexion.

To build the bare joint from the repository root, run

```sh
blender -b --python-exit-code 1 -P authoring/models/Ninja/Source/export_master.py -- /tmp/Master-Elbow.blend
```

Open the file in Blender and select **Master elbow**. In Object Properties, adjust **Custom Properties → Bend** from 0° to 140°. The two pins share the angle equally. The file includes an Eevee camera and studio lights.

To reuse the part in a model, call `master_elbow.cartridge(fork, u, v, z, k, master_name, forearm_name)` from a Ninja generator. The upper insert attaches to `fork`. Parent the lower shell to the returned forearm pivot. The `k` parameter fits the inserts to the sleeve diameter while keeping the two pin centers fixed.

For a side-by-side Blender scene of the bare joint and the assembled Red Ape arm, run

```sh
cd authoring/models/Ninja/Source
blender -b --python-exit-code 1 -P build_master_elbow.py -- /tmp/Red-Ape-Elbow.blend
```

The two assemblies share their joint meshes. On the **MASTER** control, adjust **Bend** and **Swivel** independently. Scrub to frame 36 for a right angle, frame 60 for full flexion, or frames 124 and 148 for opposite forearm rolls.

### Red Ape in arm mode

[The waist assembly](models/Ninja/Source/ape_hinge.py) carries the larger Master cartridge inside the suit. During transformation the mounts slide apart to expose both pins. A full 95° bend adds 0.19 model units of travel on each mount. The `elbowDraw` value on each sleeve specifies its share of this travel.

After rebuilding the packs, run `node src/test-ape-arm.mjs` to exercise the pose controls, mounting travel, linked motion and reset. Open `#ape` for the standing suit or `#ape-arm` for the assembled elbow at 65°.

### Blue Wolf

[Wolf’s adapter](models/Ninja/Source/wolf_hinge.py) fits the Master cartridge between two blue sockets. The link is twice as deep in side view. Its pin spacing stays fixed. The fork turns a quarter turn during the fold. The cuff turns back by the same amount so the paw and hand stay aligned. Each pin carries half the left elbow angle up to 95° total.

In wolf mode the front and rear halves of the torso meet over the elbow. Pockets in both halves house the full cartridge. During the fold, the halves slide apart along the spine before the cartridge turns. This keeps the original arm length and elbow travel.

After rebuilding the packs, run `node src/test-wolf-elbow.mjs` to check both pins on all three finishes. Open `#blue-wolf` for the animal or `#wolf-arm` for the elbow at 65°.

## Geometry

Copy models to a private working directory. Run Blender 4.3 or a compatible version from each component directory. The Python build modules use NumPy, SciPy, Pillow and manifold3d. For the Blender interpreter, supporting packages can also be installed in models/python. The source files preserve the construction, rig logic and motion channels. Generated model files are excluded.

* Ninja/Source contains `assemble.sh`. Classic takes no argument. Modern takes `modern` and includes the 4K bake. Use the enamel.py entry point both with and without `-- master` for the two Enamel scenes.
* Ninja/Falcon builds one finish at a time. Use `blender -b -P build.py -- Enamel`, `python3 FalconTangents.py Enamel/Falcon.glb` and `python3 poses.py Enamel/Falcon.glb Enamel/Falcon-Poses.glb`, substituting Classic or Modern as needed. Native docking uses the named Docked transforms. The Special viewer uses the seventh clip from the Enamel variant.
* Hands uses `blender -b -P build.py -- RedWarrior,ThunderLion proxy save` for the four compact hand inserts consumed by Mechanics/Thunder. Create Model and Source subdirectories before building full hands.
* Mechanics/Model contains the green Dragonzord generator. Mechanics/Thunder builds Classic and Modern, with Enamel included in the latter. Use the site argument for the viewer exports.
* Tiger/Tiger contains export.sh for all three finishes. Build Tiger/MegaTiger after the matching Thunder and White Tiger scenes.
* Special/build_assets.py prepares the five Enamel donors, including the paired Dragonzord animations. The formation logic lives in views/Special.

Run `python3 models.py import <working directory>/Ninja` from the repository root for native updates. The embedded app rebuild command preserves its current geometry. New geometry in the embedded views requires repacking the changed buffer views before publishing.

## Tyrannosaurus Dinozord

Run Blender 4.3 from an empty temporary directory with `blender -b -P /absolute/path/to/authoring/models/Tyrannosaurus/rex.py`. The script uses the master elbow source under Ninja for both the elbows and knees, then writes the model and Eevee previews to the working directory. Copy T-Rex.glb to `src/trex.glb` and run `node build.mjs` from the repository root. Check with `node src/test-families.mjs` and `node check.mjs`. Only the packed viewer ships to #trex.

The Dino tab groups Mastodon and T-Rex. In the same way as the original above, run each of `A/rex.py` and `B/rex.py` in its own temporary directory and copy the resulting `T-Rex-A.glb` and `T-Rex-B.glb` to `src/trex-a.glb` and `src/trex-b.glb` before building. The comparison routes are `#trex-a`, `#trex-b` and `#trex-original`. The legacy `#trex` link opens A. The comparison uses the union of all three models' projected rest bounds for both camera presets.

The left Dino menu shares the native Mastodon scene and the T-Rex viewer. T-Rex starts in the Ninja city using the shared avenue and sky generators. Studio and Profile switch to orthographic inspection. Use `node src/test-trex.mjs` to verify foot and tail clearance for all three variants after replacing geometry.

All three Tyrannosaurus knees use the standalone Ninja master cartridge with a uniform host scale. Run `blender -b --python-exit-code 1 -P authoring/models/Tyrannosaurus/check_knees.py` from the project root to compare the six exported joints against the master. The check also rejects extra geometry on the center link.

In Reference A the helmet stays fixed to the spine. The Tyrannosaurus skull folds down into the open chest. After the chest closes, the same two horns slide from behind the helmet around curved tracks to the temples. Run `node src/test-rex-fold.mjs` and `node src/test-rex-dock.mjs` to check the knee split, the horn path and reversible docking.

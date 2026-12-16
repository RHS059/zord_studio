# Dino Megazord

[Download the editable Blender scene](Dino-Megazord.blend) · [Reference photos and instruction sheets](references/) · [Tyrannosaurus study](../Tyrannosaurus/references/pivot/)

Open the scene in Blender 4.3.2. The file opens on the assembled Megazord. Press **Shift + Left Arrow** to return to the five Dinozords and **Space** to play. The timeline has 624 frames at 24 fps. All meshes, materials, lights and animation are local to the file. The rig uses keyed rigid objects, with a separate collection for each Zord, shield and sword. Enable viewport overlays to see the pivots.

| Attack Tank at frame 248 | Megazord at frame 624 |
| --- | --- |
| ![Tyrannosaurus carried by two folded tracks with Mastodon arms ahead and Pterodactyl on the back](preview/tank.jpg) | ![Complete robot holding the sword and Mastodon shield](preview/final.jpg) |

## Follow the locks

| Frames | Motion |
| --- | --- |
| 1–95 | The Mastodon releases its head and opens its shoulders. The Triceratops stows its tail. The tiger raises its fangs, tucks the tail and folds all four legs forward. The Pterodactyl lowers its head before folding its wings inward. |
| 96–168 | The Mastodon meets the back of the Tyrannosaurus. The silver legs retract and the two knee keys seat in the lower legs. The blue Triceratops forms the robot's left leg and the yellow tiger forms its right. |
| 169–263 | The Pterodactyl rides on the back. The shield catches between the tracks and both pods travel to the forearms. The complete Attack Tank holds from frame 236. |
| 264–420 | The accessories release. The tracks pivot upright on their front hinges and the T. rex tail folds behind the torso. |
| 420–500 | The chest opens. The red head tips into the cavity and reveals the seated helmet. The arms turn over, the chest closes and the horns spread. |
| 501–624 | The Pterodactyl meets the lower hook, then the upper catches. The pods sit above the shoulders. The hands receive the sword and shield. The final pose holds from 616. |

The two instruction sheets establish the order. The colored photos guide the shapes, surface treatment and detail. The helmet stays fixed relative to the upper body as the T. rex head moves. Hidden hinge axes, travel between drawings, mounting tabs and stops are modeled interpretations. Detached accessories follow separate paths and stay in the scene. The sword waits outside the initial camera view.

## Export the saved scene and build the viewer

Run `npm ci` at the repository root. Then run the following commands from `authoring/models/DinoMegazord`. The GLB export uses Blender's bundled NumPy and the local scene. The browser build uses the repository's Three.js, esbuild and fonts.

```sh
mkdir -p out
blender -b Dino-Megazord.blend --python-exit-code 1 -P src/pack.py -- out/Dino-Megazord.glb
node viewer/build.mjs out/Dino-Megazord.glb out/Zord-Studio.html
node tests/check_glb.mjs out/Dino-Megazord.glb
```

Open the generated HTML file in a browser with WebGL 2. It embeds the model and the viewer. Select a Zord to isolate it. Choose **Assembly** for the complete model. Use the timeline or stage buttons to jump. Drag to orbit, right-drag to pan and scroll to zoom. **R** restores framing. **Space** plays or pauses. The arrow keys step one frame, or one second with **Shift**.

To create the fitted Eevee review views, run the following command.

```sh
blender -b Dino-Megazord.blend --python-exit-code 1 -P src/review.py -- out 16 tri saber ptera tank final
```

For procedural regeneration of the donor geometry, the original study file belongs at `core/T-Rex-Pivot.blend` with SHA-256 `0b4e2fc10fe8bf1d776f00e87639b86ff9fd779ee04e1288aa9712d53e0d3ef0`. The source study is separate from this folder. Use `blender -b --factory-startup --python-exit-code 1 -P src/build.py -- out` to build from that input. Opening, editing, exporting and testing the checked-in scene work independently of the original study.

## Verification

| Check | Result |
| --- | --- |
| [Evaluated Blender meshes](verification/checks.json) | 1,285 mesh objects. Zero open edges, non-manifold edges or vertices, winding errors or degenerate faces. No animated scale channels. |
| [Isolated fold tests](verification/fold-checks.json) | 201 Triceratops poses, 301 tiger poses and 301 Pterodactyl poses. No detected crossings between separate moving groups. |
| [Assembled motion](verification/contacts.json) | 1,247 samples including half frames. 36,396 candidate mesh pairs. No detected surface crossings between Zords or independently moving accessories. Maximum knee registration error was 0.000192 scene units rounded up. The lowest interpolated vertex dipped about 0.00020 units below the floor. |
| [Three.js playback](verification/web-checks.json) | 394,060 triangles. Checked all 624 frames. Reverse and shuffled checks reproduced the same matrices. Helmet motion relative to the torso remained below 10⁻¹⁴ during the reveal. |

The assembly check skips bounding boxes with less than 0.0005 scene units of overlap on any axis. It tests sampled surface crossings. Complete containment, contact between fixed trim pieces, all internal pairs in the original two rigs and continuous clearance between samples are outside its coverage.

```sh
blender -b Dino-Megazord.blend --python-exit-code 1 -P src/contacts.py -- out/contacts.json 2
blender -b --factory-startup --python-exit-code 1 -P tests/check_triceratops.py
blender -b --factory-startup --python-exit-code 1 -P tests/check_saber.py
blender -b --factory-startup --python-exit-code 1 -P tests/check_ptera.py
```

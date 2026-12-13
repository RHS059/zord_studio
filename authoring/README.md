# Editable workshop sources

These inputs stay outside the public site. Only dist is published. Keep generated scenes and local environments out of the repository.

## Viewers

From the repository root, run `python3 authoring/views/rebuild.py` to compare all four views byte for byte with their currently packaged versions. It reuses the scene data already present in dist and the root's pinned npm dependencies. Run with `--view special --out /tmp/view-test` for a private preview. After testing, pass the printed digest and preview path to `stage-pack.py`. Rebuild the main page and repeat the comparison before publishing.

## Geometry

Copy models to a private working directory. Run Blender 4.3 or a compatible version from each component directory. The Python build modules use NumPy, SciPy, Pillow and manifold3d. For the Blender interpreter, supporting packages can also be installed in models/python. The source files preserve the construction, rig logic and motion channels. Generated model files are excluded.

* Ninja/Source contains `assemble.sh`. Classic takes no argument. Modern takes `modern` and includes the 4K bake. Use the enamel.py entry point both with and without `-- master` for the two Enamel scenes.
* Ninja/Falcon builds one finish at a time. Use `blender -b -P build.py -- Enamel`, `python3 FalconTangents.py Enamel/Falcon.glb` and `python3 poses.py Enamel/Falcon.glb Enamel/Falcon-Poses.glb`, substituting Classic or Modern as needed. Native docking uses the named Docked transforms. The Special viewer uses the seventh clip from the Enamel variant.
* Hands uses `blender -b -P build.py -- RedWarrior,ThunderLion proxy save` for the four compact hand inserts consumed by Mechanics/Thunder. Create Model and Source subdirectories before building full hands.
* Mechanics/Model contains the green Dragonzord generator. Mechanics/Thunder builds Classic and Modern, with Enamel included in the latter. Use the site argument for the viewer exports.
* Tiger/Tiger contains export.sh for all three finishes. Build Tiger/MegaTiger after the matching Thunder and White Tiger scenes.
* Special/build_assets.py prepares the five Enamel donors, including the paired Dragonzord animations. The formation logic lives in views/Special.

Run `python3 models.py import <working directory>/Ninja` from the repository root for native updates. The embedded app rebuild command preserves its current geometry. New geometry in the embedded views requires repacking the changed buffer views before publishing.

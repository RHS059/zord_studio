"""Export a neutral master hip GLB and a controlled, render-ready Blender source.

blender -b --factory-startup --python-exit-code 1 -P build_master_hip.py -- /tmp/Master-Bipedal-Hip.blend
"""

from math import degrees
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import hip_looks
import hip_studio
import master_hip


def variable(driver, controller, prop, name="value"):
    value = driver.variables.new()
    value.name = name
    value.type = "SINGLE_PROP"
    target = value.targets[0]
    target.id = controller
    target.data_path = '["' + prop + '"]'


def controls(control, joints):
    """Keep every control in one place. All drivers use simple expressions."""
    del control["description"]
    control["Diagram"] = False
    control.id_properties_ui("Diagram").update(
        description="Show the fixed beam in red, X bearing blue, Y spindle green and clevis purple"
    )
    labels = ["Roll around the beam", "Swing in the raised clevis", "Twist the keyed thigh peg"]
    for prop, joint in joints.items():
        axis, side = prop.split(".")
        i = "XYZ".index(axis)
        lo, hi = -180.0, 180.0
        if axis == "Y":
            stop = joint.constraints["Swing stop"]
            lo, hi = round(degrees(stop.min_y)), round(degrees(stop.max_y))
        control[prop] = 0.0
        control.id_properties_ui(prop).update(
            min=lo,
            max=hi,
            default=0.0,
            precision=1,
            description=("Left" if side == "L" else "Right") + " • " + labels[i] + " in degrees",
        )
        channel = joint.driver_add("rotation_euler", i).driver
        variable(channel, control, prop)
        channel.expression = "radians(value)"
    for mat in bpy.data.materials:
        if "hipColor" not in mat:
            continue
        graph = hip_looks.rgba(mat["hipGraphite"])
        color = hip_looks.rgba(mat["hipColor"])
        shader = mat.node_tree.nodes["Principled BSDF"].inputs["Base Color"]
        for node, attribute in [(shader, "default_value"), (mat, "diffuse_color")]:
            for i in range(3):
                channel = node.driver_add(attribute, i).driver
                variable(channel, control, "Diagram")
                channel.expression = f"{graph[i]:.9g} + value * {color[i]-graph[i]:.9g}"


def presentation(scene, root):
    hip_studio.setup()
    # Keep the entire joint framed for high leg lifts or a wide stance.
    lens = scene.camera.data.lens
    camera = scene.camera.data.driver_add("lens").driver
    for k in ("xl", "xr", "yl", "yr"):
        variable(camera, root, ".".join(k.upper()), k)
    camera.expression = (
        f"{lens:.5f}/(1+max(0,0.79*(sin(radians(max(abs(yl),abs(yr))))-.17365),"
        ".80*sin(radians(max(0,max(abs(xl),abs(xr))-79)))))"
    )
    bpy.ops.object.select_all(action="DESELECT")
    root.select_set(True)
    bpy.context.view_layer.objects.active = root
    for area in bpy.context.screen.areas:
        space = area.spaces.active
        if area.type == "VIEW_3D":
            space.shading.type = "SOLID"
            space.shading.color_type = "MATERIAL"
            space.shading.show_cavity = True
            space.shading.cavity_type = "BOTH"
            space.overlay.show_overlays = False
            space.show_region_ui = True
            view = space.region_3d
            view.view_distance = 43
            view.view_location = Vector((0, 0, -5.55))
            view.view_rotation = (-Vector((0.135, -1, 0.225))).to_track_quat("-Z", "Y")
            view.view_perspective = "ORTHO"
        elif area.type == "PROPERTIES":
            space.context = "OBJECT"
    bpy.data.texts.new("Start here").write("""MASTER BIPEDAL HIP
Zord Studio

Select Hip, then open Object Properties > Custom Properties.
Each side has independent local angles in degrees. L is on the
machine's left, positive X. The gray finish matches the photograph.
Switch on Diagram to follow the parts in the color sketch.

• The central beam is fixed. Blue X bearings roll around it.
• The green Y spindle turns the purple clevis with the lower leg.
• The Z bearing rotates the keyed thigh peg. Its white mark shows twist.

The initial Y values are −10° on L and +10° on R. Set both to 0° for
straight legs. Raise either leg outward through 95°, or 15° inward.
To fit legs, parent them to Thigh_Z.L and Thigh_Z.R. The pivot spacing
is 28 mm at the nominal model scale. This is a digital articulation study.
No physical part dimensions or manufacturing tolerances were supplied.

Press F12 for the Eevee product view. Lighting and the backplate live
in the Product studio collection. Use the rigid hierarchy below Hip
for an assembly without the studio.
""")
    bpy.context.view_layer.update()


def build(output):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 0.001
    scene.unit_settings.length_unit = "MILLIMETERS"
    root, joints = master_hip.assembly()
    hip_looks.set_look("graphite")
    hip_looks.pose((0, 0, 0), (0, 0, 0))
    bpy.ops.export_scene.gltf(
        filepath=str(output.with_suffix(".glb")),
        export_format="GLB",
        export_extras=True,
        export_apply=True,
        export_yup=True,
        export_animations=False,
    )
    scene.name = "Master Bipedal Hip"
    controls(root, joints)
    hip_looks.pose()
    presentation(scene, root)
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    if len(args) != 1 or Path(args[0]).suffix != ".blend":
        raise ValueError("Supply one .blend destination after --")
    build(Path(args[0]).resolve())

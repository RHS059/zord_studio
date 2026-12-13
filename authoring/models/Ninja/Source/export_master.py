"""Write a standalone, poseable Master elbow. See authoring/README.md."""
import sys
from math import radians
from pathlib import Path

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import kit
import studio
from master_elbow import MAX_FLEX, split, standalone


def export(output):
    kit.clean()
    scene = bpy.context.scene
    scene.name = 'Master elbow'
    root, upper, lower = standalone()
    root['Bend'] = 0.0
    root.id_properties_ui('Bend').update(
        description='Total elbow bend in degrees', default=0.0,
        min=0.0, max=float(MAX_FLEX), precision=1)
    # The root owns one editable value. Each pin retains its own local axis.
    for pin, ratio in zip((upper, lower), split(-1.0)):
        driver = pin.driver_add('rotation_euler', 1).driver
        variable = driver.variables.new()
        variable.name = 'bend'
        variable.type = 'SINGLE_PROP'
        variable.targets[0].id = root
        variable.targets[0].data_path = '["Bend"]'
        driver.expression = f'bend * {radians(ratio)}'
        pin.empty_display_size = .025
    root.empty_display_size = .06

    studio.setup(scene, 24)
    studio.aim(scene, (-.09, 0, 0), (.35, -1, .18), .72, 1200, 1200)
    for item in scene.camera.users_collection[0].objects:
        if item.type == 'LIGHT':
            item.rotation_euler = (-item.location).to_track_quat('-Z', 'Y').to_euler()
        item.hide_set(True)
    root.select_set(True)
    bpy.context.view_layer.objects.active = root
    for area in bpy.context.screen.areas:
        if area.type == 'VIEW_3D':
            space = area.spaces.active
            space.shading.color_type = 'MATERIAL'
            space.overlay.show_overlays = False
            space.show_region_ui = True
            space.region_3d.view_perspective = 'ORTHO'
            space.region_3d.view_rotation = scene.camera.rotation_euler.to_quaternion()
            space.region_3d.view_location = Vector((-.09, 0, 0))
            space.region_3d.view_distance = .66
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)


if __name__ == '__main__':
    if '--' not in sys.argv or sys.argv.index('--') != len(sys.argv) - 2:
        raise SystemExit('Pass one output path after --')
    export(Path(sys.argv[-1]).expanduser().resolve())

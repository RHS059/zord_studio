"""Build a reusable double hinge and its optional Red Ape installation.

From the Ninja Source directory, supply the destination after Blender's --:
    blender -b --python-exit-code 1 -P build_master_elbow.py -- /tmp/Master-Elbow.blend
"""
from math import pi, radians
from pathlib import Path
import sys

import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).resolve().parent))
import ape_limbs
import ape_modern
import kit
import studio
from ape import xyz
from master_elbow import MAX_FLEX


def deployed_arm():
    """Use the same fitted parts and deployed slide distances as the suit."""
    root = kit.joint(None, 'Ape', xyz(0, 0, 1.82))
    mount = kit.joint(root, 'Ape elbow', xyz(-.335, 0, 2.03))
    ape_limbs.arm(mount, 1)
    ape_modern.shape_armor(root)
    kit.pose(root, 1)

    def part(name):
        return bpy.data.objects['Ape / ' + name + ' R']

    shoulder = part('shoulder')
    pivots = [part(key) for key in ('fork', 'master', 'forearm', 'swivel')]
    assert all(child.parent == parent for parent, child in zip(pivots, pivots[1:]))
    shoulder.parent = None
    bpy.data.objects.remove(mount, do_unlink=True)
    bpy.data.objects.remove(root, do_unlink=True)
    shoulder.location = (0, 0, 0)
    shoulder.rotation_euler = (0, pi, 0)
    for pivot in pivots:
        pivot.rotation_euler = (0, 0, 0)
    bpy.context.view_layer.update()
    shoulder.location -= pivots[1].matrix_world.translation
    bpy.context.view_layer.update()
    return shoulder, pivots


def empty(name, collection, parent=None):
    obj = bpy.data.objects.new(name, None)
    collection.objects.link(obj)
    obj.parent = parent
    obj.empty_display_size = .017
    return obj


def copies(collection, control, arm, pivots):
    """Share mesh data, with an independent transform chain at the origin."""
    names = ('Base   |   Upper insert', 'Pivot A   |   Bridge',
             'Pivot B   |   Lower insert', 'Output   |   Swivel')
    linked = {}
    for i, (source, name) in enumerate(zip(pivots, names)):
        node = empty(name, collection, control if i == 0 else linked[source.parent])
        node.matrix_basis = source.matrix_basis if i else source.matrix_world
        linked[source] = node
    for obj in arm:
        if obj.type == 'MESH' and obj.name.startswith('Master • '):
            clone = obj.copy()
            collection.objects.link(clone)
            clone.parent = linked[obj.parent]
            clone.matrix_basis = obj.matrix_basis
            clone.name = 'Bare   |   ' + obj.name.removeprefix('Master • ')
    return linked


def drive(obj, axis, control, name, factor):
    """Simple expressions work with Python auto-execution disabled."""
    obj.rotation_mode = 'XYZ'
    driver = obj.driver_add('rotation_euler', axis).driver
    driver.type = 'SCRIPTED'
    var = driver.variables.new()
    var.name = 'angle'
    var.type = 'SINGLE_PROP'
    target = var.targets[0]
    target.id = control
    target.data_path = '["' + name + '"]'
    driver.expression = 'angle * ' + str(radians(factor))


def motion(scene, control, pivots, linked):
    for key, lo, hi, tip in [
            ('Bend', 0., float(MAX_FLEX), 'Bend both pins equally, in degrees.'),
            ('Swivel', -90., 90., 'Turn the bracer around the lower insert, in degrees.')]:
        control[key] = 0.
        control.id_properties_ui(key).update(description=tip, min=lo, max=hi, default=0., precision=1)
    _, master, lower, swivel = pivots
    for original in (master, lower):
        for obj in (original, linked[original]):
            drive(obj, 1, control, 'Bend', -.5)
    for obj in (swivel, linked[swivel]):
        drive(obj, 2, control, 'Swivel', 1.)
    scene.frame_start, scene.frame_end = 1, 192
    for frame, bend, roll, label in [
            (1, 0, 0, 'Straight'), (36, 90, 0, 'Right angle'),
            (60, MAX_FLEX, 0, 'Full bend'), (76, MAX_FLEX, 0, None),
            (103, 90, 0, 'Return'), (124, 90, 90, 'Roll +90'),
            (148, 90, -90, 'Roll -90'), (166, 90, 0, 'Home roll'),
            (192, 0, 0, 'Straight')]:
        for key, value in [('Bend', bend), ('Swivel', roll)]:
            control[key] = float(value)
            control.keyframe_insert(data_path='["' + key + '"]', frame=frame)
        if label:
            scene.timeline_markers.new(label, frame=frame)
    control.animation_data.action.name = 'Master elbow   |   Motion study'
    scene.frame_set(36)


def presentation(scene, control):
    studio.setup(scene, 24)
    scene.view_settings.exposure = -.37
    for node in scene.world.node_tree.nodes:
        if node.type == 'BACKGROUND' and node.name != 'Background':
            node.inputs[0].default_value = (.69, .76, .85, 1)
    scene.render.filepath = '//Master-Elbow-'
    scene.render.image_settings.color_mode = 'RGB'
    scene.render.fps = 24
    ray = Vector((.3, -1, .13))
    target = Vector((.743, -.037, -.116))
    studio.aim(scene, target, ray, 2.06, 1800, 1560)
    scene.camera.name = 'Fitted comparison'
    rig = scene.camera.users_collection[0]
    rig.name = '03   Studio'
    for name, offset in [('Key', (-4, -6, 5)), ('Strip', (5, -2, 1)),
                         ('Rim', (1, 6, 6)), ('Bounce', (-3, -5, -3))]:
        light = bpy.data.objects[name]
        light.location = target + Vector(offset)
        light.rotation_euler = (-Vector(offset)).to_track_quat('-Z', 'Y').to_euler()
    bpy.data.objects['Rim'].data.energy = 920
    close = scene.camera.copy()
    close.data = scene.camera.data.copy()
    close.name = 'Master close-up'
    rig.objects.link(close)
    close.data.ortho_scale = .548
    close.location += Vector((.078, .0127, -.068)) - target
    for obj in rig.objects:
        obj.hide_set(True)
    bpy.ops.object.select_all(action='DESELECT')
    control.select_set(True)
    bpy.context.view_layer.objects.active = control
    for area in bpy.context.screen.areas:
        space = area.spaces.active
        if area.type == 'VIEW_3D':
            space.overlay.show_overlays = False
            space.shading.type = 'SOLID'
            space.shading.color_type = 'MATERIAL'
            space.shading.show_cavity = True
            space.show_region_ui = True
            space.clip_start = .001
            view = space.region_3d
            view.view_distance = 1.93
            view.view_location = target + Vector((.14, 0, .05))
            view.view_rotation = (-ray).to_track_quat('-Z', 'Y')
            view.view_perspective = 'ORTHO'
        elif area.type == 'PROPERTIES':
            space.context = 'OBJECT'


def build(output):
    kit.clean()
    scene = bpy.context.scene
    scene.name = 'Master Elbow'
    shoulder, pivots = deployed_arm()
    arm = shoulder.users_collection[0]
    arm.name = '02   Fitted arm'
    core = bpy.data.collections.new('01   Master elbow')
    scene.collection.children.link(core)
    control = empty('MASTER   |   Bend and swivel', core)
    control.empty_display_type = 'CIRCLE'
    control.empty_display_size = .133
    objects = sorted(arm.objects, key=lambda o: o.name)
    for obj in objects:
        for prop in list(obj.keys()):
            del obj[prop]
        if obj.type == 'EMPTY':
            obj.empty_display_size = .017
    linked = copies(core, control, objects, pivots)
    labels = dict(zip(pivots, ('Upper insert', 'Pivot A', 'Pivot B', 'Swivel')))
    for obj in objects:
        title = labels.get(obj, obj.name.removeprefix('Ape / ').removesuffix(' R'))
        obj.name = 'Arm   |   ' + title
    shoulder.location.x += .682
    motion(scene, control, pivots, linked)
    presentation(scene, control)
    bpy.data.texts.new('Start here').write("""MASTER ELBOW
Red Ape   /   Zord Studio

Both assemblies share their hinge geometry. Adjust Bend and Swivel
in the selected MASTER object's custom properties. Values are in
degrees. Each pin takes half the bend. The white inserts sit inside
the sleeves. The black bridge moves between them. The forearm turns
on the separate lower shaft.

Press Space to play. Frame 1 is straight, 36 is a right angle and 60
is fully bent. Frames 124 and 148 show opposite rolls. Key your changes
to keep them or unlink the motion study action to pose freely.

To isolate the bare master, hide collection 02 in both the viewport
and renders and choose the Master close-up camera. Mount the upper
sleeve on Base and the lower on Pivot B. Parent rotating components
to Output. The upper pin is at the origin. Mesh edits in Edit Mode
are shared by both assemblies.
""")
    bpy.context.view_layer.update()
    bpy.ops.wm.save_as_mainfile(filepath=str(output), compress=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []
    if len(args) != 1 or Path(args[0]).suffix != '.blend':
        raise ValueError('Supply one .blend destination after --')
    build(Path(args[0]).resolve())

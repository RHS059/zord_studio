"""Compare exported knee links and both inserts with the standalone Ninja master."""
import sys
from math import radians
from pathlib import Path

import bpy
from mathutils import Matrix, Vector
from mathutils.kdtree import KDTree

here = Path(__file__).resolve().parent
sys.path.insert(0, str(here.parent / 'Ninja' / 'Source'))
import master_elbow


def check_points(label, source, target):
    tree = KDTree(len(target))
    for i, point in enumerate(target):
        tree.insert(point, i)
    tree.balance()
    deviation = max(tree.find(point)[2] for point in source)
    if deviation > 1e-5:
        raise ValueError(f'{label} differs from master by {deviation:.7f}')


for file, scale, host in [('trex-a', 1.75, 'Carriage'), ('trex-b', 2.43, 'Hip'), ('trex', 2.43, 'Hip')]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=str(here.parents[2] / 'src' / (file + '.glb')))
    fork, upper, lower = master_elbow.standalone()
    bpy.context.view_layer.update()
    deps = bpy.context.evaluated_depsgraph_get()
    for side in ['.L', '.R']:
        bridge = bpy.data.objects['Master.Knee' + side]
        shin = bpy.data.objects['Knee' + side]
        assert shin.parent == bridge and bridge.parent.name == host + side
        for node, part, pin, angle in [(bridge.parent, fork, upper, -23),
                                       (bridge, upper, upper, -18),
                                       (shin, lower, lower, 27)]:
            origin = (shin if pin == lower else bridge).matrix_world.translation
            rotation = Matrix.Rotation(radians(angle), 3, 'X')
            expected = []
            for child in part.children:
                if child.type != 'MESH':
                    continue
                for vertex in child.evaluated_get(deps).data.vertices:
                    x, y, z = child.matrix_world @ vertex.co - Vector(pin['pivot'])
                    expected.append(origin + rotation @ Vector((y, x, -z)) * scale)
            actual = [o.matrix_world @ v.co for o in node.children
                      if o.type == 'MESH' for v in o.data.vertices]
            check_points(file + ' ' + node.name, expected, actual)
            # Thigh and shin contain armor. The bridge must be stock only.
            if node == bridge:
                check_points(file + ' extra knee geometry', actual, expected)
        print(file, side, 'master knee verified')

"""Blender 4.3 isolated Triceratops checks.

Run from the project root with:
blender -b --factory-startup --python-exit-code 1 -P tests/check_triceratops.py

The two phases sweep the stowable tail, then the rocker, face and heel.
Mesh checks use evaluated triangles, including all applied bevels. Trim and
castings on the same rigid carrier may meet. Inter-carrier crossings are
tested discretely. This does not prove continuous clearance or detect
complete containment of one shell inside another without surface contact.
"""
from collections import defaultdict
from itertools import combinations
from math import pi, sin, cos
from pathlib import Path
import json
import sys

import bpy
import bmesh
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'src'))
import triceratops

STEPS_PER_PHASE = 100
FLOOR_TOLERANCE = 1.e-6
bpy.ops.wm.read_factory_settings(use_empty=True)
root = triceratops.build()
deps = bpy.context.evaluated_depsgraph_get()
groups = defaultdict(list)
triangle_count = 0
mesh_count = 0
for ob in root.children_recursive:
    if ob.type != 'MESH':
        continue
    ev = ob.evaluated_get(deps)
    bm = bmesh.new()
    bm.from_mesh(ev.data)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges), ob.name
    assert min(f.calc_area() for f in bm.faces) > 1.e-12, ob.name
    assert bm.calc_volume(signed=True) > 0, ob.name
    bm.free()
    verts = [ob.matrix_basis @ v.co for v in ev.data.vertices]
    tris = [tri.vertices[:] for tri in ev.data.loop_triangles]
    tree = BVHTree.FromPolygons(verts, tris, all_triangles=True)
    for i, j in tree.overlap(tree):
        assert i == j or (set(tris[i]) & set(tris[j])), (ob.name, i, j)
    groups[ob.parent].append((ob.name, verts, tris))
    mesh_count += 1
    triangle_count += len(tris)


def evaluated_group(group):
    vertices, triangles, names = [], [], []
    m = group.matrix_world.copy()
    for name, local, tris in groups[group]:
        start = len(vertices)
        vertices.extend(m @ v for v in local)
        triangles.extend((i+start, j+start, k+start) for i, j, k in tris)
        names.extend([name] * len(tris))
    tree = BVHTree.FromPolygons(vertices, triangles, all_triangles=True)
    return m, tree, names, np.asarray(vertices)[:, 1:]


pairs = list(combinations(groups, 2))
cache = {}
worst_floor_error = 0.
for step in range(2 * STEPS_PER_PHASE + 1):
    t = step / STEPS_PER_PHASE
    stand = max(0., t-1.)
    triceratops.pose(min(1., t), stand)
    bpy.context.view_layer.update()
    # Rotate around the front pivot as in combine.base_at(). Keep the
    # geometry in chassis space so rigid carriers can reuse their BVH.
    a = .5 * pi * stand
    dz = .85 * (1-cos(a)) + 1.8 * sin(a)
    lowest = float('inf')
    for group in groups:
        if group not in cache or group.matrix_world != cache[group][0]:
            cache[group] = evaluated_group(group)
        yz = cache[group][3]
        z = yz[:, 0] * sin(a) + yz[:, 1] * cos(a) + dz
        lowest = min(lowest, float(z.min()))
    worst_floor_error = max(worst_floor_error, abs(lowest))
    assert abs(lowest) < FLOOR_TOLERANCE, (step, lowest)
    for a, b in pairs:
        _, tree_a, names_a, _ = cache[a]
        _, tree_b, names_b, _ = cache[b]
        hits = tree_a.overlap(tree_b)
        if hits:
            i, j = hits[0]
            raise AssertionError((step, names_a[i], names_b[j]))

print(json.dumps(dict(meshes=mesh_count, evaluated_triangles=triangle_count,
                 rigid_groups=len(groups), sampled_positions=2*STEPS_PER_PHASE+1,
                 group_pairs=len(pairs), moving_surface_crossings=0,
                 mesh_self_crossings=0, invalid_edges=0, degenerate_faces=0,
                 max_floor_error=worst_floor_error)))

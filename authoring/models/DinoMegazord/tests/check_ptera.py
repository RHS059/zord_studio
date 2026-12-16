"""Run in Blender 4.3 with --background --factory-startup --python-exit-code 1.

Check the Pterodactyl in isolation. Components attached to the same rigid
body may meet or overlap, e.g. plated trim on a casting. The test rejects
surface crossings between *different* rigid bodies, and self-crossings
inside a single component, at the stated discrete sample density.
"""
from collections import defaultdict
from itertools import combinations
from pathlib import Path
import json
import sys

import bpy
import bmesh
from mathutils.bvhtree import BVHTree

here = Path(__file__).resolve().parent
sys.path[:0] = [str(here), str(here.parent / 'src')]
import ptera

STEPS = 300
bpy.ops.wm.read_factory_settings(use_empty=True)
root = ptera.build()
deps = bpy.context.evaluated_depsgraph_get()
groups = defaultdict(list)
triangle_count = 0
mesh_count = 0
for ob in root.children_recursive:
    if ob.type != 'MESH':
        continue
    mesh_count += 1
    ev = ob.evaluated_get(deps)
    bm = bmesh.new()
    bm.from_mesh(ev.data)
    assert all(e.is_manifold and e.is_contiguous for e in bm.edges), ob.name
    assert min(f.calc_area() for f in bm.faces) > 1.e-12, ob.name
    assert bm.calc_volume(signed=True) > 0, ob.name
    bm.free()
    vertices = [ob.matrix_basis @ v.co for v in ev.data.vertices]
    faces = [tri.vertices[:] for tri in ev.data.loop_triangles]
    tree = BVHTree.FromPolygons(vertices, faces, all_triangles=True)
    for i, j in tree.overlap(tree):
        assert i == j or (set(faces[i]) & set(faces[j])), (ob.name, i, j)
    groups[ob.parent].append((ob.name, vertices, faces))
    triangle_count += len(faces)


def build_tree(group):
    verts, faces, names = [], [], []
    m = group.matrix_world
    for name, local, tris in groups[group]:
        first = len(verts)
        verts.extend(m @ v for v in local)
        faces.extend((i + first, j + first, k + first) for i, j, k in tris)
        names.extend([name] * len(tris))
    return BVHTree.FromPolygons(verts, faces, all_triangles=True), names


pairs = list(combinations(groups, 2))
cache = {}
for step in range(STEPS + 1):
    t = step / STEPS
    ptera.pose(t)
    bpy.context.view_layer.update()
    for group in groups:
        m = group.matrix_world
        if group not in cache or m != cache[group][0]:
            cache[group] = (m.copy(), *build_tree(group))
    for a,b in pairs:
        _, tree_a, names_a = cache[a]
        _, tree_b, names_b = cache[b]
        hits = tree_a.overlap(tree_b)
        if hits:
            i,j = hits[0]
            raise AssertionError((round(t, 6), names_a[i], names_b[j]))

print(json.dumps(dict(meshes=mesh_count, evaluated_triangles=triangle_count,
                 rigid_groups=len(groups), sampled_positions=STEPS+1,
                 group_pairs=len(pairs), moving_surface_crossings=0,
                 mesh_self_crossings=0, invalid_edges=0, degenerate_faces=0)))

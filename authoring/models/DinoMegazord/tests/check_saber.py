"""Run in Blender 4.3 with --background --factory-startup --python-exit-code 1.

Check evaluated Sabertooth Tiger parts in isolation. Castings on the same
rigid body may meet, e.g. a raised badge on a shoulder. Reject surface
crossings between moving bodies, self-crossings on individual mesh parts,
and lost ground contact through both stages of the transformation.
"""
from collections import defaultdict
from itertools import combinations
from pathlib import Path
from math import pi, sin, cos
import json
import sys

import bpy
import bmesh
import numpy as np
from mathutils.bvhtree import BVHTree

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / 'src'))
import saber

STEPS = 150
TOL = 1e-5
bpy.ops.wm.read_factory_settings(use_empty=True)
root = saber.build()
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
    for i,j in tree.overlap(tree):
        assert i == j or (set(faces[i]) & set(faces[j])), (ob.name, i, j)
    groups[ob.parent].append((ob.name, vertices, faces))
    triangle_count += len(faces)


def geometry(group):
    verts, faces, names = [], [], []
    for name, local, tris in groups[group]:
        first = len(verts)
        verts.extend(local)
        faces.extend((i + first, j + first, k + first) for i, j, k in tris)
        names.extend([name] * len(tris))
    return np.array(verts), faces, names


# The root is kept fixed for the BVH check. Rotate the world floor
# normal into the same frame using the shared (0, -1.8, .85) pivot.
shapes={o:geometry(o) for o in groups}
pairs=list(combinations(groups, 2))
cache={}
floor_error=0.
for step in range(2*STEPS+1):
    t=min(1.,step/STEPS)
    u=max(0.,step/STEPS-1.)
    saber.pose(t,u)
    bpy.context.view_layer.update()
    angle=u*pi/2
    sn,cs=sin(angle),cos(angle)
    offset=.85+1.8*sn-.85*cs
    ground={}
    for group in groups:
        m=group.matrix_world
        if group not in cache or m != cache[group][0]:
            a=np.array(m)
            vertices,faces,names=shapes[group]
            points=vertices @ a[:3,:3].T + a[:3,3]
            cache[group]=(m.copy(),BVHTree.FromPolygons(points.tolist(),faces,all_triangles=True),points)
        points=cache[group][2]
        ground[group.name]=float(np.min(sn*points[:,1]+cs*points[:,2])+offset)
    floor_error=max(floor_error,abs(min(ground.values())))
    assert floor_error < TOL, (step, min(ground.values()))
    if step<=STEPS or step==2*STEPS:
        for name,z in ground.items():
            if name.startswith('Sab_Front paw') or (step<=STEPS and name.startswith('Sab_Back paw')):
                assert abs(z)<TOL, (step,name,z)
    if step==2*STEPS:
        for name in ['Sab_Heel sole','Sab_Head swivel','Sab_Ankle carriage']:
            assert abs(ground[name])<TOL, (step,name,ground[name])
    for a,b in pairs:
        hits=cache[a][1].overlap(cache[b][1])
        if hits:
            i,j=hits[0]
            raise AssertionError((step, shapes[a][2][i], shapes[b][2][j]))

print(json.dumps(dict(meshes=mesh_count, evaluated_triangles=triangle_count,
                 rigid_groups=len(groups), sampled_positions=2*STEPS+1,
                 group_pairs=len(pairs), moving_surface_crossings=0,
                 mesh_self_crossings=0, invalid_edges=0, degenerate_faces=0,
                 max_ground_error=floor_error)))

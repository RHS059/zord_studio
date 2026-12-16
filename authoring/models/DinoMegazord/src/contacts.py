"""Cross-donor surface and registration checks on the baked Blender animation.

    blender -b out/Dino-Megazord.blend -P src/contacts.py -- out/contacts.json

Pass a second argument of 2 for additional half-frame samples. The broad phase
ignores pairs whose overlap along *any* world axis is under 0.0005 scene units.
The narrow phase tests evaluated polygon surfaces, not full containment or
within-donor contacts. An empty list does not prove arbitrary sub-frame clearance.
"""
from collections import Counter
from itertools import combinations
from pathlib import Path
import json
import sys

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import numpy as np

TOL = .0005
KEY = Vector((0., 1.55, 1.15))


def run(divisions=1):
    scene = bpy.context.scene
    scene.frame_set(scene.frame_start)
    roots = {o['dino_id']:o for o in scene.objects if o.get('dino_id')}
    assert set(roots) == {'trex','mastodon','shield','saber','triceratops','ptera','sword'}
    # After leaving the plate, the two pods follow separate paths. Keep
    # them in independent test populations even while attached to the bird.
    groups = {key:[o for o in root.children_recursive if o.type=='MESH']
              for key,root in roots.items()}
    pods = [o for o in roots['ptera'].children_recursive
            if o.type == 'EMPTY' and any(c.name.startswith("Pte_Pod casting") for c in o.children)]
    assert len(pods)==2, [o.name for o in pods]
    for pod in pods:
        group = [o for o in pod.children_recursive if o.type=='MESH']
        groups[pod.name] = group
        groups["ptera"] = [o for o in groups["ptera"] if o not in group]

    graph = bpy.context.evaluated_depsgraph_get()
    shape, corners, owners, objects, spans = [], [], [], [], {}
    for k,collection in groups.items():
        spans[k] = slice(len(objects),len(objects)+len(collection))
        for obj in collection:
            ev = obj.evaluated_get(graph)
            shape.append(([v.co.copy() for v in ev.data.vertices],
                          [tuple(f.vertices) for f in ev.data.polygons]))
            corners.append([tuple(v) for v in ev.bound_box])
            objects.append(obj)
            owners.append(k)
    boxes = np.asarray(corners,dtype=np.float64)
    basis_scale = np.abs(np.array([tuple(o.matrix_world.to_scale()) for o in objects]))
    knee_keys = [bpy.data.objects['Rex_KeyL'],bpy.data.objects['Rex_KeyR']]
    legs = [roots['triceratops'],roots['saber']]
    total, count, peak, worst, ground, animated = 0, 0, 0., 0., 0., 0.
    contacts = Counter()
    samples = []
    overlap_frames = set()
    last = (scene.frame_end - scene.frame_start)*divisions
    for sf in range(last+1):
        progress = scene.frame_start + sf/divisions
        scene.frame_set(int(progress),subframe=progress%1)
        if sf%(120*divisions)==0:
            print("Checking",progress,"/",scene.frame_end,flush=True)
        total += 1
        mats = [o.matrix_world.copy() for o in objects]
        matrices = np.asarray(mats,dtype=np.float64)
        sc = np.linalg.norm(matrices[:,:3,:3],axis=1)
        animated = max(animated,float(abs(sc-basis_scale).max()))
        corners_world = boxes @ matrices[:,:3,:3].transpose(0,2,1)+matrices[:,None,:3,3]
        lo, hi = corners_world.min(1),corners_world.max(1)
        bounds = {k:(lo[a].min(0),hi[a].max(0)) for k,a in spans.items()}
        for i in np.flatnonzero(lo[:,2]<ground):
            row = mats[i][2]
            z = min(row.xyz.dot(v) for v in shape[i][0])+row[3]
            ground=min(ground,float(z))
        if progress>=168:
            for peg,leg in zip(knee_keys,legs):
                err = (peg.matrix_world.translation - leg.matrix_world@KEY).length
                peak=max(peak,err)
                if sf%divisions==0:
                    worst=max(worst,err)

        trees = {}
        def tree(i):
            if i not in trees:
                vs,fs = shape[i]
                trees[i] = BVHTree.FromPolygons([mats[i]@p for p in vs],fs)
            return trees[i]

        for ka,kb in combinations(groups,2):
            l1,h1 = bounds[ka]
            l2,h2 = bounds[kb]
            if (l1+TOL>=h2).any() or (l2+TOL>=h1).any():
                continue
            a,b = spans[ka],spans[kb]
            ia=np.flatnonzero(((lo[a]+TOL<h2)&(hi[a]>l2+TOL)).all(1))+a.start
            ib=np.flatnonzero(((lo[b]+TOL<h1)&(hi[b]>l1+TOL)).all(1))+b.start
            delta=np.minimum(hi[ia,None],hi[ib])-np.maximum(lo[ia,None],lo[ib])
            x,y = np.nonzero((delta>TOL).all(-1))
            count += len(x)
            for i,j in zip(ia[x],ib[y]):
                if tree(i).overlap(tree(j)):
                    pair = objects[i].name+" / "+objects[j].name
                    contacts[pair]+=1
                    if progress not in overlap_frames and len(samples)<25:
                        samples.append(dict(frame=progress,pair=pair))
                        print('Crossing',progress,pair,flush=True)
                    overlap_frames.add(progress)
    return dict(frames=[scene.frame_start,scene.frame_end],samples=total,subdivisions=divisions,
                group_meshes={key:len(v) for key,v in groups.items()},
                aabb_threshold=TOL,narrow_phase_pairs=int(count),
                cross_donor_surface_pairs=dict(contacts),frames_with_hits=len(overlap_frames),
                examples=samples,lowest_z=ground,max_scale_change=animated,
                max_knee_drift_on_integer_frames=worst,max_knee_drift_over_samples=peak)


if __name__ == "__main__":
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    result = run(int(args[1]) if len(args)>1 else 1)
    report = json.dumps(result,indent=2)
    print(report)
    if args:
        Path(args[0]).write_text(report+'\n')
    if result["max_scale_change"]>1.e-5 or result["frames_with_hits"] or result['lowest_z']< -TOL or result['max_knee_drift_on_integer_frames']>1.e-5:
        raise RuntimeError("Inspect clearance or docking results above")

"""Blender 4.3 • run from the DinoMegazord directory, optionally with -- out."""
import bpy, bmesh
import os, sys, json, math
from pathlib import Path
from collections import Counter
import numpy as np
sys.path.insert(0,str(Path(__file__).resolve().parent))
import combine, stage, pack, palette

base=Path(__file__).resolve().parent.parent
out=Path(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else base/'out').resolve()
out.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.context.preferences.filepaths.save_version=0
s=bpy.context.scene
roots=combine.build()
palette.expand()
print('Built',len(s.objects),'objects',flush=True)
names={'trex':'01  Tyrannosaurus','mastodon':'02  Mastodon','triceratops':'03  Triceratops','saber':'04  Sabertooth Tiger','ptera':'05  Pterodactyl','shield':'06  Mastodon shield','sword':'07  Power Sword'}
for key,root in roots.items():
    assert not root.parent
    c=bpy.data.collections.new(names[key])
    s.collection.children.link(c)
    root['dino_id']=key
    for o in [root,*root.children_recursive]:
        for old in list(o.users_collection): old.objects.unlink(o)
        c.objects.link(o)
        if o.type=='EMPTY':o.empty_display_size=min(o.empty_display_size,.055)
assert all(o.parent or o in roots.values() for o in s.objects)
parts=list(s.objects)
print('Baking',flush=True)
count=combine.bake()
print('Keyed',count,'motion curves',flush=True)
cam,floor=stage.studio()
stage.rig_camera(cam,roots)
s.frame_set(s.frame_end)
s.render.fps=combine.FPS
s.render.resolution_x=1600
s.render.resolution_y=1200
s.render.filepath='//frames/Dino-'
s.eevee.taa_render_samples=32
s.render.image_settings.file_format='PNG'
s['Guide']='Play from frame 1. Jump to Attack Tank at 236 and Megazord at 616. Use timeline markers to inspect the intermediate locks.'
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type=='VIEW_3D':
            space=area.spaces.active
            space.overlay.show_overlays=False
            space.shading.type='SOLID'
            space.shading.light='STUDIO'
            space.shading.color_type='MATERIAL'
            space.shading.show_cavity=True
            space.shading.cavity_type='WORLD'
            space.shading.show_specular_highlight=True
            space.region_3d.view_perspective='CAMERA'
            space.region_3d.view_camera_zoom=8
bpy.ops.outliner.orphans_purge(do_recursive=True)
for img in bpy.data.images:
    if img.packed_file: img.filepath='//'+Path(img.filepath).name
# All geometry is appended. Clear weak lookup records so opening the
# standalone scene never refers to the artist's local source path.
for item in list(bpy.data.user_map()):
    if item.library_weak_reference and isinstance(item,(bpy.types.Mesh,bpy.types.Material)):
        name=item.name
        new=item.copy()
        item.user_remap(new)
        item.name='Old • '+name
        new.name=name
bpy.ops.outliner.orphans_purge(do_recursive=True)
assert not any(x.library for x in bpy.data.user_map().keys())
for origin in list(bpy.data.libraries):
    if origin.users == 0:bpy.data.libraries.remove(origin)
assert all(not o.hide_render for o in parts)
bpy.ops.wm.save_as_mainfile(filepath=str(out/'Dino-Megazord.blend'),compress=True)
sys.stdout.flush()

def audit():
    counts={}
    issues=[]
    deps=bpy.context.evaluated_depsgraph_get()
    for key,root in roots.items():
        summary=counts[key]=Counter()
        for ob in [root,*root.children_recursive]:
            if ob.type!='MESH': continue
            ev=ob.evaluated_get(deps)
            me=ev.to_mesh()
            summary['meshes']+=1
            summary['triangles']+=sum(len(p.vertices)-2 for p in me.polygons)
            bm=bmesh.new()
            bm.from_mesh(me)
            boundaries=sum(e.is_boundary for e in bm.edges)
            nonmanifold=sum(not e.is_manifold for e in bm.edges)
            inconsistent=sum(e.is_manifold and not e.is_contiguous for e in bm.edges)
            if boundaries or nonmanifold or inconsistent:
                issues.append((ob.name,boundaries,nonmanifold,inconsistent))
            summary['open_edges']+=boundaries
            summary['nonmanifold_edges']+=nonmanifold
            summary['nonmanifold_vertices']+=sum(not v.is_manifold for v in bm.verts)
            summary['degenerate_faces']+=sum(f.calc_area()<1e-12 for f in bm.faces)
            summary['winding_errors']+=inconsistent
            bm.free()
            ev.to_mesh_clear()
    head=next(o for o in parts if 'Part137_Helmet' in o.name)
    keys=[k for k in parts if k.animation_data and k.animation_data.action]
    def row(frame):
        s.frame_set(frame)
        return np.array([np.array(ob.matrix_world,dtype=np.float32) for ob in keys])
    frames=[1,20,45,82,113,144,168,190,222,236,265,289,319,343,378,394,420,437,468,485,500,524,552,570,589,606,616,624]
    ref={f:row(f) for f in frames}
    reverse=max(np.max(abs(row(f)-ref[f])) for f in frames[::-1])
    rnd=np.random.default_rng(7).permutation(frames)
    random=max(np.max(abs(row(int(f))-ref[f])) for f in rnd)
    track_scales=[o.name for o in keys if any(fc.data_path=='scale' for fc in o.animation_data.action.fcurves)]
    helmets=[]
    for f in range(420,501):
        s.frame_set(f)
        helmets.append(np.array(roots['trex'].matrix_world.inverted() @ head.matrix_world))
    report=dict(fps=s.render.fps,frames=s.frame_end,units=counts,issues=issues,curves=count,animated_objects=len(keys),
                keys_checked=frames,reverse_error=float(reverse),random_seek_error=float(random),scales=track_scales,
                helmet_relative_motion=float(np.ptp(helmets,axis=0).max()))
    (out/'checks.json').write_text(json.dumps(report,indent=2))
    print('Audited',counts,'issues',len(issues),'reverse',reverse,'random',random,flush=True)
audit()
pack.export(roots,out/'Dino-Megazord.glb')

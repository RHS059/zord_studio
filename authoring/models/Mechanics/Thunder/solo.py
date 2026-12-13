"""Create a self-contained editable Dragon reel for each finish from the checked GLBs."""
import bpy, sys, math, json
from pathlib import Path
import numpy as np
from mathutils import Vector
basedir=Path(__file__).resolve().parent
for finish in ('Classic','Enamel','Modern'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s=bpy.context.scene
    s.name='Red Dragon  /  '+finish
    s.render.fps=30
    s.frame_start=0
    bpy.context.preferences.filepaths.save_version=0
    s.frame_end=180
    p=basedir/finish/'Individual'
    bpy.ops.import_scene.gltf(filepath=str(p/'Dragon-Warrior.glb'))
    parts=[o for o in s.objects if o.type=='MESH']
    with (p/'Dragon-Warrior.glb').open('rb') as source:
        source.seek(12)
        size=int.from_bytes(source.read(4),'little')
        assert source.read(4)==b'JSON'
        document=json.loads(source.read(size))
    assert len(parts)==sum('mesh' in node for node in document['nodes'])
    assert 'Dragon • hinge carriage' in s.objects
    assert 'Dragon • lift lower' in s.objects and 'Dragon • lift upper' in s.objects
    s.frame_start=0;s.frame_end=180
    for f,n in [(0,'DRAGON'),(45,'Fold'),(72,'Arm lock'),(114,'Upright'),(117,'Neck • stowed'),(126,'Neck • half stroke'),(135,'Neck • raised'),(171,'Shield'),(180,'WARRIOR')]:
        s.timeline_markers.new(n,frame=f)
    studio=bpy.data.collections.new('Lighting and camera')
    s.collection.children.link(studio)
    s.world=bpy.data.worlds.new('Cloud')
    s.world.use_nodes=True
    s.world.node_tree.nodes['Background'].inputs[0].default_value=(.65,.704,.773,1)
    s.world.node_tree.nodes['Background'].inputs[1].default_value=.59
    s.render.engine='BLENDER_EEVEE_NEXT';s.eevee.taa_render_samples=64
    s.render.resolution_x=1920;s.render.resolution_y=1440;s.render.resolution_percentage=100
    s.view_settings.view_transform='AgX'
    for i,(pt,power,sz,col) in enumerate([((-5,-10,14),2550,8,(1,.944,.86)),((8,-5,9),1540,5,(.88,.91,1)),((3,5,10),2420,5,(1,.96,.86)),((-5,4,3),480,4,(.77,.88,1))]):
        lamp=bpy.data.lights.new('Panel '+str(i+1),'AREA')
        lamp.energy=power;lamp.shape='DISK';lamp.size=sz;lamp.color=col
        o=bpy.data.objects.new(lamp.name,lamp);studio.objects.link(o);o.location=pt
        o.rotation_euler=(Vector((0,0,4))-o.location).to_track_quat('-Z','Y').to_euler()
    s.camera=c=bpy.data.objects.new('Showcase',bpy.data.cameras.new('Follow'))
    studio.objects.link(c);c.data.type='ORTHO'
    def ramp(v):
        v=max(0,min(1,v));return v*v*(3-2*v)
    cameras=[]
    for f in range(181):
        s.frame_set(f)
        az=math.radians(-19+47*ramp((f-22)/120))
        tilt=math.radians(6+32*ramp((f-10)/32)-33*ramp((f-62)/44))
        d=Vector((math.sin(az)*math.cos(tilt),-math.cos(az)*math.cos(tilt),math.sin(tilt)))
        q=(-d).to_track_quat('-Z','Y')
        rot=np.array(q.to_matrix())
        pts=np.array([o.matrix_world@Vector(t) for o in parts for t in o.bound_box])@rot
        lo=pts.min(0);hi=pts.max(0)
        center=rot@((lo+hi)/2)
        cameras.append([*center, max(hi[0]-lo[0],(hi[1]-lo[1])*4/3)*1.12,*d])
    for f in range(181):
        w=np.arange(max(0,f-12),min(181,f+13))
        avg=np.average(np.array(cameras)[w],axis=0,weights=np.exp(-((w-f)/6)**2))
        d=Vector(cameras[f][4:])
        c.location=Vector(avg[:3])+d*43
        c.rotation_euler=(-d).to_track_quat('-Z','Y').to_euler()
        c.data.ortho_scale=max(avg[3],cameras[f][3]*.96)
        c.keyframe_insert('location',frame=f);c.keyframe_insert('rotation_euler',frame=f)
        c.data.keyframe_insert('ortho_scale',frame=f)
    for o in studio.objects:o.hide_set(True)
    bpy.ops.object.select_all(action='DESELECT')
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type!='VIEW_3D':continue
            v=area.spaces.active
            v.overlay.show_overlays=False
            v.region_3d.view_perspective='CAMERA'
            v.region_3d.view_camera_zoom=9
            v.shading.type='MATERIAL'
    for f in (0,45,72,114,135,171,180):
        s.frame_set(f)
        assert all(np.isfinite(np.array(o.matrix_world)).all() for o in parts)
    s.frame_set(0)
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=str(p/'Dragon-Warrior.blend'),compress=True)
    bpy.ops.wm.open_mainfile(filepath=str(p/'Dragon-Warrior.blend'))
    s=bpy.context.scene
    assert s.frame_start==0 and s.frame_end==180
    for i in bpy.data.images:
        if i.source=='FILE':assert i.packed_file or len(i.packed_files),i.name
    for f in (0,180):
        s.frame_set(f)
        obj=bpy.data.objects['Dragon']
        print(finish,f,len(s.objects),list(obj.location),s.camera.data.ortho_scale)
        if finish=='Enamel':
            s.eevee.taa_render_samples=6;s.render.resolution_percentage=35
            s.render.filepath=str(basedir.parent/'QA'/('solo-%d.png'%f))
            bpy.ops.render.render(write_still=True)

"""Eevee review camera and light rig, independent from all animation pivots."""
import math
import os
import bpy
import numpy as np
from mathutils import Vector

def point(o, pos, target):
    o.location = pos
    o.rotation_euler = (Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()

def studio():
    sc=bpy.context.scene
    sc.render.engine='BLENDER_EEVEE_NEXT'
    sc.render.resolution_percentage=100
    sc.render.fps=24
    sc.render.fps_base=1
    sc.render.resolution_x,sc.render.resolution_y=1600,1200
    sc.render.image_settings.file_format='PNG'
    sc.render.film_transparent=False
    sc.eevee.taa_render_samples=12
    sc.view_settings.view_transform='AgX'
    sc.view_settings.look='AgX - Medium High Contrast'
    sc.view_settings.exposure=-.38
    world=sc.world=bpy.data.worlds.new('Graphite • studio')
    world.use_nodes=True
    nodes=world.node_tree.nodes
    nodes.clear()
    output=nodes.new('ShaderNodeOutputWorld')
    output.location=(600,0)
    bg=nodes.new('ShaderNodeBackground')
    bg.location=(280,0)
    bg.inputs[0].default_value=(.49,.54,.66,1)
    bg.inputs[1].default_value=.79
    p=bpy.utils.system_resource('DATAFILES',path='studiolights/world/studio.exr')
    if p and os.path.isfile(p):
        env=nodes.new('ShaderNodeTexEnvironment')
        env.location=(-700,-200)
        env.image=bpy.data.images.load(p)
        env.image.pack()
        world.node_tree.links.new(env.outputs[0],bg.inputs[0])
    world.node_tree.links.new(bg.outputs[0],output.inputs[0])
    col=bpy.data.collections.new('Studio • lighting and camera')
    sc.collection.children.link(col)
    def link(data):
        o=bpy.data.objects.new(data.name,data)
        col.objects.link(o)
        return o
    camera=sc.camera=link(bpy.data.cameras.new('Inspection camera'))
    camera.data.type='ORTHO'
    camera.data.lens=60
    camera.data.clip_start=.05
    camera.data.clip_end=400
    for name,pos,colr,power,w,h in [
            ('Key',(-7,-8,13),(1,.93,.83),2140,7,6),
            ('Window',(8,-5,8),(.78,.86,1),1560,3,8),
            ('Overhead',(0,1,16),(.94,.97,1),1550,7,3),
            ('Rear left',(-6,6,9),(.69,.8,1),2140,4,8),
            ('Edge',(4,7,12),(1,.91,.82),2200,5,4)]:
        lamp=link(bpy.data.lights.new(name,'AREA'))
        lamp.data.energy=power
        lamp.data.color=colr
        lamp.data.shape='RECTANGLE'
        lamp.data.size=w
        lamp.data.size_y=h
        point(lamp,pos,(0,0,4))
    # Level ground fading smoothly to a constant graphite horizon.
    mesh=bpy.data.meshes.new('Cove')
    mesh.from_pydata([(-150,-150,-.008),(150,-150,-.008),(150,150,-.008),(-150,150,-.008)],[],[(0,1,2,3)])
    floor=link(mesh)
    mat=bpy.data.materials.new('Satin slate')
    mat.use_nodes=True
    m=mat.node_tree.nodes.get('Principled BSDF')
    m.inputs['Base Color'].default_value=(.009,.014,.023,1)
    m.inputs['Metallic'].default_value=.24
    m.inputs['Roughness'].default_value=.39
    m.inputs['Emission Color'].default_value=(.012,.017,.027,1)
    m.inputs['Emission Strength'].default_value=.8
    floor.data.materials.append(mat)
    for o in col.objects: o.hide_set(True)
    return camera, floor

def corners(items):
    return np.array([tuple(o.matrix_world @ Vector(v)) for o in items if o.type in ('MESH','CURVE','FONT') and not o.hide_render for v in o.bound_box])

def fit(cam, pts, angle, elev, pad=1.17):
    sc=bpy.context.scene
    a,e=map(math.radians,(angle,elev))
    offset=Vector((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)))
    q=(-offset).to_track_quat('-Z','Y')
    rot=np.array(q.to_matrix())
    p=pts@rot
    b,c=p.min(0),p.max(0)
    ctr=Vector(rot@((b+c)*.5))
    point(cam,ctr+offset*48,ctr)
    asp=sc.render.resolution_x/sc.render.resolution_y
    cam.data.ortho_scale=max((c[0]-b[0])*max(1,1/asp),(c[1]-b[1])*max(1,asp))*pad

def render(path,w=1250,h=960,samples=8,transparent=False):
    sc=bpy.context.scene
    sc.render.film_transparent=transparent
    sc.eevee.taa_render_samples=samples
    sc.render.resolution_x,sc.render.resolution_y=w,h
    sc.render.filepath=os.path.abspath(str(path))
    bpy.ops.render.render(write_still=True)

def isolate(roots,keys):
    for k,r in roots.items():
        for o in (r,*r.children_recursive):
            if o.type in ('MESH','CURVE','FONT'):o.hide_render=k not in keys
    bpy.context.view_layer.update()

def rig_camera(cam,roots):
    sc=bpy.context.scene
    for f,angle,elev in [(1,17,21),(84,-16,19),(156,-30,18),(232,-33,19),(264,-33,19),
                         (322,-32,17),(366,-29,15),(420,-22,13),(468,-19,11),(510,-16,10),
                         (560,-14,10),(606,-15,10),(624,-15,10)]:
        sc.frame_set(f)
        objects=[o for k,r in roots.items() if k!='sword' or f>=606 for o in r.children_recursive]+[r for k,r in roots.items() if k!='sword' or f>=606]
        fit(cam,corners(objects),angle,elev,1.23)
        cam.keyframe_insert('location',frame=f,group='Review')
        cam.keyframe_insert('rotation_euler',frame=f,group='Review')
        cam.data.keyframe_insert('ortho_scale',frame=f)
    sc.frame_set(sc.frame_end)

from mathutils import Vector as V, Matrix
from pathlib import Path
import bpy
import numpy as np
from math import radians
root=Path(__file__).resolve().parent
def render(style,groups,table,apply,args):
    low='quick' in args
    original=list(bpy.context.scene.objects)
    meshes=[o for o in original if o.type=='MESH']
    prepared=[]
    for o in meshes:
        d=bpy.context.evaluated_depsgraph_get()
        me=bpy.data.meshes.new_from_object(o.evaluated_get(d),depsgraph=d)
        v=np.array([v.co[:]for v in me.vertices]);prepared.append((o,me,v))
    scene=bpy.context.scene
    scene.render.engine='BLENDER_EEVEE_NEXT'
    scene.eevee.taa_render_samples=2 if low else 12
    scene.eevee.use_raytracing=False
    scene.render.resolution_percentage=100
    scene.render.resolution_x=890 if low else 1680
    scene.render.resolution_y=508 if low else 960
    scene.render.image_settings.file_format='PNG'
    scene.view_settings.view_transform='AgX'
    scene.view_settings.look='AgX - Medium High Contrast'
    scene.world=bpy.data.worlds.new('Bright studio')
    scene.world.use_nodes=True
    scene.world.node_tree.nodes['Background'].inputs['Color'].default_value=(.71,.771,.84,1.)
    scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value=.65
    cam=bpy.data.objects.new('Reference',bpy.data.cameras.new('Lens'))
    cam.data.type='ORTHO';cam.data.ortho_scale=7
    scene.collection.objects.link(cam);scene.camera=cam
    cam.location=(0,-12,0);cam.rotation_euler=(radians(90),0,0)
    def panel(loc,pow,size,hue):
        light=bpy.data.lights.new('Softbox','AREA');light.energy=pow;light.shape='DISK';light.size=size;light.color=hue
        o=bpy.data.objects.new('Softbox',light);scene.collection.objects.link(o);o.location=loc
        o.rotation_euler=(-V(loc)).to_track_quat('-Z','Y').to_euler()
    panel((-3,-4,6),630,4,(1,.962,.88))
    panel((5,-2,3),410,2,(.84,.90,1))
    panel((1,-4,-4),310,3,(.90,.933,1))
    panel((-4,.25,-3),140,2,(.86,.93,1))
    bg=bpy.data.materials.new('Paper');bg.use_nodes=True
    bs=bg.node_tree.nodes.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(.432,.46,.488,1.)
    bpy.ops.mesh.primitive_plane_add(size=16,location=(0,1.45,0),rotation=(radians(90),0,0))
    bpy.context.object.data.materials.append(bg)
    for o in original:o.hide_render=True
    def take(pose,eye,angle,X,Z,w,h,ape=False):
        apply(table[pose])
        y=-V(eye).normalized();x=y.cross(V((0,1,0))).normalized();z=x.cross(y)
        rot=Matrix.Rotation(radians(angle),3,'Y')@Matrix([x,y,z])
        if ape:rot=rot@Matrix.Diagonal((-1.,1.,1.))
        co=[];objects=[]
        for ob,me,v in prepared:
            if ob.parent.name==('DorsalCover' if ape else 'ApeCover'):continue
            mat=rot.to_4x4()@ob.matrix_world
            co.append(v@np.array(mat)[:3,:3].T+np.array(mat)[:3,3])
            objects.append((mat,me))
        co=np.vstack(co);size=np.ptp(co,axis=0);sc=min(w/size[0],h/size[2])
        center=(co.min(axis=0)+co.max(axis=0))/2
        target=V((X,1.20-sc*size[1]*.5,Z))
        transform=Matrix.Translation(target)@Matrix.Scale(sc,4)@Matrix.Translation(-V(center))
        if pose=='Fist' and 'macro' in args:
            pt=transform@(rot@V((0,.352,-.274)))
            print('BADGE',pt)
            cam['focus_x']=pt.x;cam['focus_z']=pt.z
        for mat,me in objects:
            o=bpy.data.objects.new(pose,me);scene.collection.objects.link(o)
            o.matrix_world=transform@mat
    if style=='Ninja':
        take('Fist',(-.49,.51,-1),68,-1.69,.15,3.29,3.34,True)
        take('Claw',(.61,.43,-1),-57,1.56,.61,3.17,2.54)
        take('Open',(.17,.03,1),91,1.34,-1.321,2.47,1.1)
    elif style=='Dragonzord':
        take('Aligned',(.12,1,.63),-47,-1.65,.02,3.37,3.49)
        take('Fist',(.47,.32,1),104,1.65,.92,2.58,1.66)
        take('Open',(.74,1.,.53),79,1.7,-.92,2.8,1.78)
    elif style=='Mastodon':
        take('Claw',(-.48,.75,-1),59,-1.63,.02,3.38,3.54)
        take('Fist',(.61,.65,1),105,1.65,.96,2.6,1.73)
        take('Open',(.21,.06,1),111,1.71,-.88,2.72,1.72)
    elif style=='ThunderLion':
        take('Fist',(-.59,.58,-1),62,-1.61,.05,3.39,3.56)
        take('Open',(.28,.05,1),118,1.75,1.0,2.63,1.71)
        take('Claw',(-.78,.29,.56),51,1.74,-.928,2.78,1.75)
    elif style=='RedWarrior':
        take('Split',(.20,-.06,-1),-24,-1.55,0,3.52,3.57)
        take('Open',(.2,.04,1),117,1.70,.99,2.71,1.73)
        take('Fist',(.44,.57,1),113,1.75,-.964,2.67,1.64)
    else:
        take('Open',(.28,.05,1),121,-1.61,.05,3.47,3.58)
        take('Fist',(.49,.52,1),110,1.76,1.0,2.57,1.64)
        take('Claw',(-.78,.29,.56),51,1.74,-.928,2.78,1.75)
    if 'macro' in args:
        # Use the same position, lens and exposure for the earlier and revised mounts.
        scene.render.resolution_x=520 if low else 1140
        scene.render.resolution_y=448 if low else 960
        cam.data.ortho_scale=1.15
        cam.location.x=cam['focus_x']
        cam.location.z=cam['focus_z']
    directory=root/('tmp' if low else 'Proof')
    directory.mkdir(exist_ok=True)
    name=style+('-After' if 'macro' in args else '')+'.png'
    scene.render.filepath=str(directory/name)
    bpy.ops.render.render(write_still=True)

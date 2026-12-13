"""Rigid hand insert using the same local axes, geometry and joint hierarchy
as the hand study. Input bins are the compact GLB files of the open hands.
Only the wrist socket and split link belong to the host vehicle.
"""
from pathlib import Path
import json
import numpy as np
import kit
from kit import *
from mathutils import Quaternion
base=Path(__file__).resolve().parent/'Hands'
colors={'Steel':'steel','Gold':'gold','Silver':'silver','Red':'red',
        'Cherry':'wine','Core':'black','Pin':'pyrite','Carbon':'rubber',
        'White':'white','Onyx':'black','Face':'dark'}
def link(wrist,s,mount,size,branch=0):
    """s positive on the Warrior's left. branch -1 is the thumb half."""
    variant=('RedWarrior' if branch else 'ThunderLion')+('-R' if s>0 else '-L')
    recipe=json.loads((base/'controls.json').read_text())[variant]
    axes={row['node']:row for row in recipe['channels']}
    poses=recipe['poses']
    raw=(base.parents[2]/'Hands'/'Fit'/(variant+'-Open.glb')).read_bytes()
    off=20+int.from_bytes(raw[12:16],'little')
    doc=json.loads(raw[20:off])
    buf=memoryview(raw)[off+8:]
    def attr(i):
        a=doc['accessors'][i];view=doc['bufferViews'][a['bufferView']]
        n=a['count']*(3 if a['type']=='VEC3' else 1)
        return np.frombuffer(buf,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[a['componentType']],
                             count=n,offset=view.get('byteOffset',0)+a.get('byteOffset',0)).reshape((-1,3))
    def convert(xyz):return V((-s*xyz[1],s*xyz[0],xyz[2]))
    def cast(parent,node):
        for part in doc['meshes'][node['mesh']]['primitives']:
            mat=doc['materials'][part['material']]['name']
            key=colors[mat]
            label='Glove • '+node['name']+' '+mat
            me=bpy.data.meshes.new(label)
            at=part['attributes']
            me.from_pydata([size*convert(p) for p in attr(at['POSITION'])],[],attr(part['indices']).tolist())
            for poly in me.polygons:poly.use_smooth=True
            me.normals_split_custom_set_from_vertices([convert(n)for n in attr(at['NORMAL'])])
            if kit.surface_artist:kit.surface_artist.uv(me,key)
            me.materials.append(material(key))
            ob=bpy.data.objects.new(label,me)
            parent.users_collection[0].objects.link(ob)
            ob.parent=parent
    def spawn(k,parent):
        node=doc['nodes'][k];name=node['name']
        if name in ('Radial','Ulnar'):
            if branch and (name=='Radial')!=(branch<0):return
            label=('Dragon • '+('claws' if branch<0 else 'paired claws') if branch else 'Lion • '+name)
            ob=joint(parent,label,mount)
            ob['stage']='palm'
        else:
            point=V(parent['pivot'])+size*convert(node['translation'])
            label=('Dragon' if branch else 'Lion')+' • Fist '+name
            ob=joint(parent,label,point)
            ob['stage']='finger'
            entry=axes[name];key=entry['key']
            axis=convert(entry['axis'])
            ob['joint_axis']=list(axis)
            for tag in ('Fist','Claw','Open'):
                ob['angle_'+tag]=float(poses[tag][key])
            # Lion is stowed with fists curled. Dragon starts at Claw
            # and closes on approach to the Warrior's split latches.
            if not branch:
                ob.rotation_euler=Quaternion(axis,radians(ob['angle_Fist'])).to_euler()
                ob['bind_pose']=list(ob.rotation_euler)
        ob['side']=s;ob['branch']=branch
        if 'mesh' in node:cast(ob,node)
        for child in node.get('children',[]):spawn(child,ob)
    start=next(obj for obj in doc['nodes'] if obj['name']=='Wrist')
    for child in start['children']:spawn(child,wrist)

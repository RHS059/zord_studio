"""Shared authoring helpers for the five mechanical assemblies."""
import bpy,bmesh,os,sys
from math import *
from mathutils import Vector, Matrix, Euler
V=Vector
parts={}
active=None
surface_artist=None
pal={
'canary':('ffdf0e',.16,.18),'amber':('ffcb27',.49,.184),
'black':('161922',.35,.22),'rubber':('272934',.12,.42),'dark':('434956',.64,.29),
'silver':('d8dce3',.76,.235),'steel':('8b93a0',.74,.285),'white':('f7f6f2',.1,.24),
'gold':('ffc14b',.74,.218),'brass':('aa611a',.74,.285),'yellow':('ffac07',.19,.239),
'red':('e10b26',.20,.221),'blue':('1043ca',.28,.21),'ruby':('ff0021',.19,.135),
'navy':('102778',.26,.29),'wine':('820823',.26,.29),'void':('06060a',.1,.46),'ivory':('f9efe0',.18,.27)}
def lin(x): return (x/255/12.92 if x<=10 else ((x/255+.055)/1.055)**2.4)
def color(code):return tuple(lin(x) for x in bytes.fromhex(code))+(1.,)
def material(m):
    if not isinstance(m,str):return m
    if bpy.data.materials.get(m):return bpy.data.materials[m]
    hexcode,metal,rough=pal[m.partition(' • ')[0]]
    ma=bpy.data.materials.new(m);ma.use_nodes=True
    bs=ma.node_tree.nodes.get('Principled BSDF')
    ma.diffuse_color=bs.inputs['Base Color'].default_value=color(hexcode)
    ma.metallic=bs.inputs['Metallic'].default_value=metal
    ma.roughness=bs.inputs['Roughness'].default_value=rough
    if m in ('ruby','red','blue','white','yellow','black'):
        bs.inputs['Coat Weight'].default_value=.21
        bs.inputs['Coat Roughness'].default_value=.16
    if m=='ruby':
        bs.inputs['Emission Color'].default_value=color('ff0012')
        bs.inputs['Emission Strength'].default_value=.3
    if surface_artist:surface_artist.shader(ma,m)
    return ma
def joint(p,n,center,rot=(0,0,0),shift=(0,0,0),interval=(0,1)):
    global active
    if p is None:
        active=bpy.data.collections.new(n+'  /  '+dict(Dragon='Core',Lion='Armor',Unicorn='Right boot',Griffin='Left boot',Firebird='Waist').get(n,'Unit'))
        bpy.context.scene.collection.children.link(active)
    o=bpy.data.objects.new(n,None);active.objects.link(o)
    if p:
        o.parent=p;o.location=Vector(center)-Vector(p['pivot'])
    else:o.location=center
    o.empty_display_type='PLAIN_AXES';o.empty_display_size=.12 if p else .39
    o['pivot']=list(map(float,center))
    o['rest']=list(o.location);o['animal_rotation']=list(map(radians,rot))
    o['slide']=list(map(float,shift));o['range']=list(map(float,interval))
    if p is None:parts[n]=o
    return o
def matxyz(rot):return Euler(tuple(map(radians,rot)),'XYZ').to_matrix()
def make(p,n,m,verts,faces,b=0,seg=1,smooth=False,center=None,split=True):
    if center is None:center=sum((V(t) for t in verts),V())/len(verts)
    center=V(center)
    me=bpy.data.meshes.new(n)
    me.from_pydata([V(t)-center for t in verts],[],faces)
    bm=bmesh.new();bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if smooth or b:
        for f in bm.faces:f.smooth=True
        for e in bm.edges:
            e.smooth=not split or e.calc_face_angle(0)<radians(45.1)
    bm.to_mesh(me);bm.free()
    if surface_artist and isinstance(m,str):
        m=surface_artist.variant(n,m)
        surface_artist.uv(me,m)
    me.materials.append(material(m))
    o=bpy.data.objects.new(n,me)
    p.users_collection[0].objects.link(o);o.parent=p
    o.location=center-Vector(p['pivot'])
    if b>0:
        bv=o.modifiers.new('Edge radius','BEVEL');bv.width=b;bv.segments=seg;bv.limit_method='ANGLE';bv.angle_limit=radians(30.1)
        bv.harden_normals=True
        if not smooth:
            wn=o.modifiers.new('Face normals','WEIGHTED_NORMAL');wn.keep_sharp=True;wn.weight=65
    return o
def mesh(p,n,m,verts,faces,b=0,seg=1,smooth=False):
    return make(p,n,m,verts,faces,b,seg,smooth)
def loftfaces(v):
    return [tuple(range(v-1,-1,-1)),tuple(range(v,2*v))]+[(i,(i+1)%v,(i+1)%v+v,i+v) for i in range(v)]
def box(p,n,m,center,size,b=0,seg=1,rot=(0,0,0)):
    a,c,d=[s*.5 for s in size];R=matxyz(rot)
    return make(p,n,m,[V(center)+R@V((x,y,z)) for z in (-d,d) for x,y in [(-a,-c),(a,-c),(a,c),(-a,c)]],loftfaces(4),b,seg,False,center)
def tube(p,n,m,center,r,d,R,v,b,seg,r2):
    if r2==None:r2=r
    vs=[V(center)+R@V((a*cos(2*pi*i/v),a*sin(2*pi*i/v),z)) for z,a in [(-d/2,r),(d/2,r2)] for i in range(v)]
    return make(p,n,m,vs,loftfaces(v),b,seg,True,center)
def cyl(p,n,m,center,r,d,axis='Y',v=16,b=0,seg=1,r2=None,rot=(0,0,0)):
    return tube(p,n,m,center,r,d,matxyz(rot)@matxyz({'X':(0,90,0),'Y':(-90,0,0),'Z':(0,0,0)}[axis]),v,b,seg,r2)
def rod(p,n,m,start,end,r,v=12,b=0,r2=None):
    d=V(end)-V(start)
    return tube(p,n,m,(V(start)+V(end))*.5,r,d.length,d.to_track_quat('Z','Y').to_matrix(),v,b,1,r2)
def ball(p,n,m,center,size,v=16,rings=8,rot=(0,0,0)):
    R=matxyz(rot)@Matrix.Diagonal(V(size)*.5)
    vs=[V(center)+R@V((cos(2*pi*i/v)*sin(pi*j/rings),sin(2*pi*i/v)*sin(pi*j/rings),cos(pi*j/rings))) for j in range(1,rings) for i in range(v)]
    k=len(vs);vs.extend([V(center)+R@V((0,0,z)) for z in (1,-1)])
    fs=[(v*j+i,v*j+(i+1)%v,v*j+v+(i+1)%v,v*j+v+i) for j in range(rings-2) for i in range(v)]+[(k,i,(i+1)%v) for i in range(v)]+[(k+1,k-v+(i+1)%v,k-v+i) for i in range(v)]
    return make(p,n,m,vs,fs,0,1,True,center,False)
def prism(p,n,m,pts,a,h,axis='Y',b=0,seg=1):
    return make(p,n,m,[{'X':(w,u,t),'Y':(u,w,t),'Z':(u,t,w)}[axis] for w in (a,h) for u,t in pts],loftfaces(len(pts)),b,seg)
def clean():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    parts.clear()
def stats(root):
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    poly=tri=0
    for o in root.children_recursive:
        if o.type=='MESH':
            me=o.evaluated_get(dg).data
            poly+=len(me.polygons);tri+=len(me.loop_triangles)
    return poly,tri
def pose(root,fold):
    for o in [root]+list(root.children_recursive):
        if o.type!='EMPTY':continue
        o.location=V(o['rest'])+V(o['slide'])*fold+V(o.get('undocked',(0,0,0)))*fold
        o.rotation_euler=V(o['animal_rotation'])*fold+V(o.get('bind_pose',(0,0,0)))
        o.rotation_euler.z+=radians(o.get('undocked_spin',0))*fold
    bpy.context.view_layer.update()
def bounds(objects):
    ps=[o.matrix_world@V(v) for o in objects if o.type=='MESH' and not o.hide_render for v in o.bound_box]
    return V(tuple(map(min,zip(*ps)))),V(tuple(map(max,zip(*ps))))
modern='Modern' in sys.argv
pal.update({'green':('078763',.36,.19),'emerald':('004d39',.6,.13),'teal':('008cb8',.35,.19),'orange':('ff6804',.2,.24),'palegold':('ffeab1',.7,.25),'gold':('edbe56',.78,.19),'red':('df1220',.26,.19),'black':('161722',.33,.19),'pyrite':('ba9044',.74,.2)})
def loft(p,n,m,rows,b=0,seg=1,smooth=False):
    k=len(rows[0]);a=k*(len(rows)-1)
    vs=[v for row in rows for v in row]
    fs=[tuple(range(k-1,-1,-1)),tuple(range(a,a+k))]+[(i,i+1 if (i+1)%k else i+1-k,i+k+1 if (i+1)%k else i+1,i+k) for i in range(a)]
    return mesh(p,n,m,vs,fs,b,seg,smooth)
def octo(x,y,z,w,d,c):
    a=w/2;t=d/2
    return [(x+u,y+v,z) for u,v in [(-a+c,-t),(a-c,-t),(a,-t+c),(a,t-c),(a-c,t),(-a+c,t),(-a,t-c),(-a,-t+c)]]
def hull(p,n,m,rows,b=0,seg=1,smooth=False):
    return loft(p,n,m,[octo(*s) for s in rows],b,seg,smooth)

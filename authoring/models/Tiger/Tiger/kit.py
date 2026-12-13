"""Tiger. Blender 4.3.2 command line -- Classic / Modern / Enamel."""
import bpy,bmesh,math,sys,os,json
from math import sin,cos,pi,radians
from mathutils import Vector,Matrix,Quaternion
from pathlib import Path
import numpy as np
folder=Path(__file__).parent.resolve()
sys.path.insert(0,str(folder))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
modern='Modern' in args or 'Enamel' in args
enamel='Enamel' in args
edition='Enamel' if enamel else ('Modern' if modern else 'Classic')
dest=folder/('MotionTest' if 'draft' in args else edition)
dest.mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='BLENDER_EEVEE_NEXT'
mats={}
def mat(name,color,m,r):
    ma=bpy.data.materials.new(name.title()+' / '+edition)
    ma.use_nodes=True
    base=tuple((v/255)**2.2 for v in bytes.fromhex(color))+(1.,)
    ma.diffuse_color=base
    p=ma.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=base
    p.inputs['Metallic'].default_value=m
    p.inputs['Roughness'].default_value=r
    if name in ['red','jade']:
        p.inputs['Emission Color'].default_value=base
        p.inputs['Emission Strength'].default_value=.27
    mats[name]=ma
    return ma
white=mat('white','fbf9f6' if not modern or enamel else 'd8ddd9',.52 if modern and not enamel else .12,.31)
ivory=mat('ivory','ebe9e7' if not modern or enamel else 'a7acb1',.48,.38)
gold=mat('gold','ffbf21' if not modern or enamel else 'ecaf44',.86,.24)
brass=mat('brass','c17b0d',.73,.33)
dark=mat('dark','343640',.66,.37)
black=mat('black','111216',.24,.39)
silver=mat('silver','e9e6d9',.86,.28)
steel=mat('steel','797f87',.81,.32)
red=mat('red','ee1325' if not modern or enamel else 'b71928',.22,.24)
jade=mat('jade','0a3441',.63,.25)
inset=mat('inset','413f37',.7,.43)
nodes={}
def obj(n,d,p,par):
    o=bpy.data.objects.new(n,d)
    scene.collection.objects.link(o)
    if par:o.parent=par
    o.location=Vector(p)-(par.get('_home') and Vector(par['_home']) if par else Vector())
    return o
def pivot(n,p,par):
    o=obj(n.replace('.','_'),None,p,par)
    nodes[o.name]=o
    o['_home']=list(p)
    o.empty_display_type='CIRCLE';o.empty_display_size=.17
    o.rotation_mode='XYZ'
    return o
def mesh(par,m,v,f,b=0,name='Cover',smooth=False):
    d=bpy.data.meshes.new(name);d.from_pydata(v,[],f);d.update()
    bm=bmesh.new();bm.from_mesh(d)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if b:
        edges=[e for e in bm.edges if e.is_manifold and e.calc_face_angle()>.44]
        bmesh.ops.bevel(bm,geom=edges,offset=b,segments=1,affect='EDGES',clamp_overlap=True)
    if smooth:
        for face in bm.faces:face.smooth=True
        for e in bm.edges:e.smooth=e.is_manifold and e.calc_face_angle()<.72
    bm.to_mesh(d);bm.free()
    o=obj(name,d,(0,0,0),par)
    d.materials.append(m)
    return o
def sweep(par,m,rings,b=0,name='Fairing',smooth=False):
    N=len(rings[0]);L=N*len(rings)
    f=[list(range(N)),list(range(L-N,L))[::-1]]
    for i in range(0,L-N,N):
        for j in range(N):f.append((i+j,i+(j+1)%N,i+N+(j+1)%N,i+j+N))
    return mesh(par,m,sum(rings,[]),f,b,name,smooth)
def body(par,m,sect,n=16,pow=.77,name='Hull',smooth=True):
    def sp(x):return math.copysign(abs(x)**pow,x)
    return sweep(par,m,[[(w*sp(cos(i*2*pi/n)),y,z+h*sp(sin(i*2*pi/n))) for i in range(n)] for y,z,w,h in sect],0,name,smooth)
def rod(par,m,p,q,r,rr=None,n=12,b=0):
    if rr is None:rr=r
    v=Vector(q)-Vector(p);u=v.orthogonal().normalized();w=v.normalized().cross(u)
    def ring(c,d):return [Vector(c)+d*(cos(i*2*pi/n)*u+sin(i*2*pi/n)*w) for i in range(n)]
    return sweep(par,m,[ring(p,r),ring(q,rr)],b,'Coupler',True)
def extr(par,m,pts,a,b,axis=0,k=0):
    def add(t,d):
        v=list(t);v.insert(axis,d);return v
    return sweep(par,m,[[add(t,d) for t in pts] for d in [a,b]],k,'Panel')
def lat(par,m,coords,eps=.015):
    return sweep(par,m,[coords,[(x,y,z+eps) for x,y,z in coords]],name='Fillet')
def both():
    for s in [-1,1]:yield s,('_L' if s==1 else '_R')
def pin(par,s,y,z,x,r):
    rod(par,steel,(s*(x-.05),y,z),(s*x,y,z),r,b=.009)
    rod(par,silver,(s*x,y,z),(s*(x+.009),y,z),r*.79)
    rod(par,black,(s*(x+.009),y,z),(s*(x+.011),y,z),r*.35,n=6)
    rod(par,jade,(s*(x+.011),y,z),(s*(x+.014),y,z),r*.26,n=6)
ruby=mat('ruby','ff1337',.52,.18)
void=mat('void','0e0c12',.08,.58)
rubber=mat('rubber','181c21',.06,.6)
ruby.node_tree.nodes.get('Principled BSDF').inputs['Emission Color'].default_value=(1,.002,.01,1)
ruby.node_tree.nodes.get('Principled BSDF').inputs['Emission Strength'].default_value=.72
def box(p,m,c,d,b=.02):
    x,y,z=c;u,v,h=[a/2 for a in d]
    return extr(p,m,[(x-u,z-h),(x+u,z-h),(x+u,z+h),(x-u,z+h)],y-v,y+v,1,b)
def oc(x,y,w,d,z,c=.21):
    a,b=1-c,1-c
    return [(x+w*i,y+d*j,z) for i,j in [(-a,-1),(a,-1),(1,-b),(1,b),(a,1),(-a,1),(-1,b),(-1,-b)]]
def shell(p,m,x,rings,b=.018,c=.21):
    return sweep(p,m,[oc(x,y,w,d,z,c) for z,w,d,y in rings],b)
def octo(p,m,c,d,b=.015,cut=.2):
    x,y,z=c;u,v,h=[a/2 for a in d]
    return shell(p,m,x,[(z-h,u,v,y),(z+h,u,v,y)],b,cut)
def front(p,m,v,y,d=.03,b=.007):
    return extr(p,m,v,y,y+d,1,b)
def side(p,m,v,x,d=.05,b=.007):
    return extr(p,m,v,x,x-math.copysign(d,x),0,b)
def badge(p,s,m,v,y,d=.03,b=.007):
    return front(p,m,[(s*x,z) for x,z in v],y,d,b)
def tapered(p,m,v,t=.035,axis=1,b=.005):
    return sweep(p,m,[v,[tuple(a+t*(i==axis) for i,a in enumerate(q)) for q in v]],b)
def globe(p,m,c,d):
    x,y,z=c;u,v,w=d
    return sweep(p,m,[[(x+u*cos(l)*cos(i*pi/10),y+v*cos(l)*sin(i*pi/10),z+w*sin(l)) for i in range(20)] for l in [radians(t) for t in (-86,-70,-50,-30,-10,10,30,50,70,86)]],smooth=True)
def hub(p,s,x,y,z,r,m=red):
    for j,(a,b,d) in enumerate([(-.12,0,1),(0,.025,.88),(.025,.054,.72),(.054,.063,.61)]):
        rod(p,[steel,silver,dark,m][j],(s*(x+a),y,z),(s*(x+b),y,z),r*d,n=20,b=.006 if j<3 else 0)
    if modern and r>.22:
        for i in range(8):
            ang=(i+.5)*pi/4;cy=y+r*.814*cos(ang);cz=z+r*.814*sin(ang)
            rod(p,dark,(s*(x+.02),cy,cz),(s*(x+.03),cy,cz),.024,n=6)
def slats(p,x,y,z,w,h,n,layer=steel):
    box(p,void,(x,y,z),(w,.06,h),.009)
    for i in range(n):
        box(p,layer,(x,y-.047,z+((i+.5)/n-.5)*h),(w*.91,.045,h/n*.42),.005)
def fastener(p,x,y,z,r=.038):
    if not modern:return
    rod(p,steel,(x,y+.016,z),(x,y-.015,z),r,n=8)
    rod(p,black,(x,y-.016,z),(x,y-.019,z),r*.61,n=6)
def band(p,m,x,z,w,h,d,y=0):
    octo(p,m,(x,y,z),(2*w,2*d,h),min(h*.13,.018))

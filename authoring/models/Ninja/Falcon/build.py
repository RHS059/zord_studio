"""Falcon. Blender 4.3.2 command line -- Classic / Modern."""
import bpy,bmesh,math,sys,os,json
from math import sin,cos,pi,radians
from mathutils import Vector,Matrix,Quaternion
from pathlib import Path
import numpy as np
folder=Path(__file__).parent.resolve()
sys.path.insert(0,str(folder))
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
enamel='Enamel' in args
modern='Modern' in args or enamel
edition='Enamel' if enamel else ('Modern' if modern else 'Classic')
dest=Path(os.environ.get('FALCON_TEST',folder))/edition
dest.mkdir(exist_ok=True,parents=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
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
white=mat('white','fffefa' if not modern else 'd8ddd9',.52 if modern else .12,.31)
ivory=mat('ivory','ebe9e7' if not modern else 'a7acb1',.48,.38)
gold=mat('gold','ffbf21' if not modern else 'ecaf44',.86,.24)
brass=mat('brass','c17b0d',.73,.33)
dark=mat('dark','343640',.66,.37)
black=mat('black','111216',.24,.39)
silver=mat('silver','e9e6d9',.86,.28)
steel=mat('steel','797f87',.81,.32)
red=mat('red','ee1325' if not modern else 'b71928',.22,.24)
jade=mat('jade','277372',.63,.25)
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
def body(par,m,sect,n=20,pow=.77,name='Hull',smooth=True):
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
root=pivot('Falcon',(0,0,0),None)
shoulder={s:pivot('Shoulder'+a,(s*.68,-.33,.15),root) for s,a in both()}
neck=pivot('Neck',(0,-1.4,.03),root)
body(neck,white,[(-2.60,.145,.218,.24),(-2.27,.095,.355,.34),(-1.88,.08,.42,.391),(-1.61,.075,.437,.421),(-1.37,.054,.473,.449)],18)
body(neck,gold,[(-2.46,.082,.225,.249),(-2.29,.067,.309,.344),(-1.87,.055,.327,.436),(-1.71,.045,.285,.425)],16,.55)
body(neck,gold,[(-2.43,.389,.086,.046),(-1.82,.464,.09,.051),(-1.32,.475,.091,.047)],10)
body(neck,white,[(-2.63,.116,.196,.21),(-2.42,.11,.284,.29),(-2.14,.081,.351,.339),(-1.86,.073,.375,.389)])
# Silver inset and six black bars on neck.
sweep(neck,silver,[[(-w,y,z),(-w,y,z-.026),(w,y,z-.026),(w,y,z)] for y,w,z in [(-2.48,.136,-.187),(-2.26,.179,-.284),(-1.897,.186,-.378)]])
for x in [-.19,.19]:
    rod(neck,gold,(x*.744,-2.456,-.178),(x,-1.897,-.343),.048)
for i in range(6):
    y=-2.405+i*.087;z=-.229-i*.0295
    rod(neck,black,(-.134,y,z),(.134,y,z),.036,n=8)
head=pivot('Head',(0,-2.52,.075),neck)
# Lower beak turns independently about the two silver temple caps.
beak=pivot('Beak',(0,-3.026,.041),head)
body(head,white,[(-3.44,.171,.162,.098),(-3.345,.166,.231,.153),(-3.17,.148,.271,.205),(-2.94,.126,.307,.247),(-2.69,.14,.327,.256),(-2.44,.204,.298,.216),(-2.224,.28,.24,.137),(-2.081,.373,.138,.046)],16,.70)
# Upper hook, inset black mouth and curved inner wedge.
body(head,gold,[(-3.883,.008,.017,.014),(-3.86,.078,.053,.097),(-3.817,.135,.083,.123),(-3.762,.178,.117,.119),(-3.695,.197,.141,.110),(-3.592,.203,.17,.113),(-3.425,.189,.205,.121),(-3.297,.165,.213,.14)],16,.79)
body(head,black,[(-3.723,.087,.095,.018),(-3.59,.097,.157,.028),(-3.372,.074,.184,.03),(-3.153,.031,.173,.068)],10,.69)
body(beak,brass,[(-3.733,.062,.102,.018),(-3.645,.014,.136,.051),(-3.484,-.001,.143,.042),(-3.096,.032,.145,.058),(-2.95,.041,.093,.044)],12,.8)
body(beak,black,[(-3.669,.058,.126,.013),(-3.578,.053,.144,.02),(-3.309,.035,.143,.025),(-3.095,.06,.126,.031)],12,.69)
for s,a in both():
    extr(beak,gold,[(-3.746,.088),(-3.614,.052),(-3.528,.03),(-3.124,.085),(-3.013,.078),(-3.018,-.041),(-3.49,-.05),(-3.619,-.086),(-3.785,.021)],s*.078,s*.165,0,.013)
    rod(head,steel,(s*.143,-3.026,.041),(s*.254,-3.026,.041),.075,n=18,b=.006)
# The dorsal ridge descends toward the tip of the beak.
body(head,dark,[(-3.457,.288,.054,.024),(-3.348,.326,.065,.039),(-3.154,.379,.076,.051),(-2.936,.419,.075,.055),(-2.609,.447,.079,.054),(-2.294,.455,.063,.043),(-1.981,.470,.034,.025)],14,.71)
body(head,black,[(-3.374,.349,.038,.013),(-3.119,.398,.051,.028),(-2.894,.449,.055,.021),(-2.471,.482,.049,.018),(-1.989,.487,.027,.012)],12,.7)
for s,a in both():
    def side(m,pts,x1,x2,k=0):return extr(head,m,pts,s*x1,s*x2,0,k)
    # Two cambered temple blades, separated by a dark reveal.
    side(ivory,[(-3.172,.164),(-3.03,-.031),(-2.775,-.098),(-2.404,.004),(-2.145,.282),(-2.361,.318),(-2.799,.21)],.172,.337,.016)
    side(black,[(-3.468,.245),(-3.262,.088),(-3.086,.119),(-2.657,.318),(-2.982,.379),(-3.318,.315)],.183,.301,.009)
    side(red,[(-3.405,.219),(-3.29,.154),(-3.19,.189),(-3.099,.285),(-3.33,.224)],.261,.314,.005)
    side(white,[(-3.483,.307),(-3.382,.244),(-3.191,.254),(-2.831,.36),(-2.392,.396),(-2.079,.413),(-1.995,.49),(-2.468,.482),(-2.885,.457),(-3.215,.396)],.053,.337,.022)
    side(silver,[(-3.086,.219),(-2.579,.369),(-2.129,.388),(-2.04,.405),(-2.318,.248),(-2.784,.127)],.28,.35,.009)
    side(white,[(-3.105,.192),(-2.856,.291),(-2.542,.346),(-2.174,.363),(-2.038,.395),(-2.31,.193),(-2.712,.091),(-2.908,.094)],.285,.364,.018)
    side(white,[(-3.465,.184),(-3.272,.113),(-3.139,.181),(-2.897,.153),(-2.626,.133),(-2.397,.031),(-2.755,-.134),(-2.986,-.111),(-3.288,.025)],.188,.321,.015)
    side(steel,[(-2.884,.063),(-2.51,.076),(-2.602,-.025),(-2.824,-.072)],.298,.334,.005)
    side(black,[(-2.841,.049),(-2.576,.059),(-2.639,-.009),(-2.823,-.047)],.312,.345,.004)
    for j in range(3):
        y=-2.80+j*.057
        rod(head,steel,(s*.347,y,-.026+j*.009),(s*.347,y+.048,.049),.009,n=7)
    pin(head,s,-3.026,.041,.345,.061)
    side(dark,[(-3.377,.073),(-3.193,.083),(-3.202,.041),(-3.35,.043)],.305,.33)
tail=pivot('Tail',(0,1.14,.02),root)
import body as torso
torso.build(sys.modules[__name__])
for s,a in both():
    x=s*.522
    hip=pivot('Hip'+a,(x,.86,-.34),root)
    grip=pivot('Grip'+a,(x,.87,-1.259),hip)
    hook=pivot('Hook'+a,(x,.745,-1.367),grip)
    talon=pivot('Talon'+a,(x,.445,-1.478),hook)
    heel=pivot('Heel'+a,(x,1.03,-1.36),grip)
    spur=pivot('Spur'+a,(x,1.226,-1.466),heel)
    def flat(p,m,coords,w,k=.02,off=0):
        o=extr(p,m,coords,x-w+off,x+w+off,0,k)
        if off:
            # Splay the three knuckles progressively without translating the hinge axes.
            for v in o.data.vertices:
                v.co.x+=off*max(0,.74-v.co.y)*.709
    rod(hip,ivory,(x-s*.046,.86,-.15),(x,.86,-.91),.141,.217,14,.018)
    flat(hip,white,[(.58,-.294),(.677,-.159),(.945,-.136),(1.123,-.332),(1.137,-.617),(.986,-.971),(.766,-.98),(.56,-.625)],.207,.058)
    pin(hip,s,.831,-.388,.75,.161)
    rod(hip,brass,(x,.87,-.841),(x,.87,-1.27),.088,n=14)
    rod(hip,gold,(x,.87,-.96),(x,.87,-1.225),.094,n=14)
    rod(hip,white,(x,.87,-.909),(x,.87,-.997),.163,.125,12,.01)
    flat(grip,brass,[(.606,-1.331),(.78,-1.129),(.99,-1.147),(1.149,-1.381),(.942,-1.557),(.704,-1.543)],.184)
    rod(grip,gold,(x-.216,.87,-1.26),(x+.216,.87,-1.26),.122,b=.012)
    pin(grip,s,.87,-1.26,.748,.067)
    for d in [-1,0,1]:
        off=d*.184
        flat(hook,gold,[(.843,-1.449),(.785,-1.278),(.642,-1.247),(.402,-1.319),(.324,-1.483),(.402,-1.602),(.61,-1.531)],.083,.016,off)
        front=.024+abs(d)*.067
        flat(talon,gold,[(.533,-1.534),(.433,-1.344),(.276,-1.352),(.13,-1.426),(front,-1.582),(front-.022,-1.6912),(.204,-1.6912),(.279,-1.658)],.077,.019,off)
        rod(talon,silver,(x+off*1.207-.084,.445,-1.478),(x+off*1.207+.084,.445,-1.478),.041,n=10)
    rod(hook,brass,(x-.277,.745,-1.367),(x+.277,.745,-1.367),.091)
    pin(hook,s,.745,-1.367,.809,.046)
    flat(heel,gold,[(.935,-1.421),(1.007,-1.281),(1.173,-1.304),(1.318,-1.444),(1.216,-1.541),(1.084,-1.514)],.099)
    flat(spur,gold,[(1.118,-1.501),(1.204,-1.371),(1.352,-1.423),(1.489,-1.567),(1.514,-1.6912),(1.322,-1.6912)],.087,.018)
    rod(heel,silver,(x-.105,1.226,-1.466),(x+.105,1.226,-1.466),.037,n=10)
if modern:
    import modern as upgrade
    upgrade.reinforce(sys.modules[__name__])
import wing
wing.wings(sys.modules[__name__])
import relief;relief.seat(sys.modules[__name__])
import fit;fit.seats(sys.modules[__name__])
nodes.update({o.name:o for o in scene.objects if o.type=='EMPTY'})
for p in nodes.values():
    if '_home' in p:del p['_home']
    p.rotation_mode='XYZ'
# Consolidate all child plates by pivot for live rendering.
bpy.context.view_layer.update()
def merge(p):
    obs=[o for o in p.children if o.type=='MESH']
    if not obs:return
    if len(obs)>1:
        with bpy.context.temp_override(active_object=obs[0],selected_editable_objects=obs):
            bpy.ops.object.join()
    o=obs[0];o.name=p.name+' metalwork';o.data.name=o.name
    old=o.matrix_local.copy();o.data.transform(old);o.matrix_parent_inverse.identity();o.matrix_basis=Matrix.Identity(4)
    return o
if modern and not os.environ.get('TRIAL'):
    upgrade.texture(sys.modules[__name__])
for p in nodes.values():merge(p)
bpy.context.view_layer.update()
count=sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH')
print('BUDGET',count,len(nodes),'articulations',flush=True)
def setpose(name):
    # Body pitch, neck, head, leg sweep, tail, shoulder, fold, tip, curl
    pitch,n,h,leg,t,flap,fold,sw,curl={
        'Docked':(0,0,0,89,0,0,1,0,.85),
        'Raptor':(-31,6,24,29,1,43,-27,0,.035),
        'Standing':(-89,2,2,77,88,0,124,0,0),
        'Flight':(0,0,0,56,0,2,1,0,.63),
        'Folded':(-89,-1,1,86,69,0,4,90,1),
        'Open':(0,0,0,0,0,0,0,0,0),
        'Closed':(0,0,0,0,0,0,0,0,1),
        'Raised':(0,0,0,0,0,55,8,0,0),
        'Down':(0,0,0,0,0,-38,-9,0,0),
        'Forward':(-57.5,-4.1,50.6,54.5,27.635,-90,0,0,.00),
        'Call':(0,0,0,56,0,2,1,0,.63),
        'Swoop':(-80,2,78,26,18,-83.6,0,0,.205),
    }[name]
    curl=min(.85,curl)  # Stop before the rear spur meets the center hook.
    root.location=(0,0,0)
    for p in nodes.values():p.rotation_euler=(0,0,0)
    neck.location.y=-1.4+(.48 if name in ['Standing','Folded'] else 0)
    if name=='Forward':neck.location.y+=.5892
    if name=='Swoop':neck.location.y+=.184
    beak.rotation_euler.x=radians({'Forward':31,'Call':44,'Swoop':44}.get(name,0))
    root.rotation_euler.x=radians(pitch)
    neck.rotation_euler.x=radians(n)
    head.rotation_euler.x=radians(h)
    tail.rotation_euler.x=radians(t)
    for s,a in both():
        for pre,ang in [('Hip',leg),('Grip',-pitch-leg if name not in ['Flight','Folded','Docked'] else 8),('Hook',54*curl),('Talon',76*curl),('Heel',-41*curl),('Spur',-63*curl)]:
            nodes[pre+a].rotation_euler.x=radians(ang)
        nodes['Shoulder'+a].location.y=-.33
        nodes['Shoulder'+a].location.x=s*(.908 if name in ('Forward','Swoop') else .68)
        nodes['Shoulder'+a].rotation_euler.y=radians(-s*flap)
        if name=='Forward':
            # Incline the extended wings just far enough to let the edge brace
            # sit alongside the grounded talons and the tail fan.
            sh=nodes['Shoulder'+a]
            sh.location.y=-.505
            sh.rotation_euler=(Matrix.Rotation(radians(-4.561),3,'X') @ sh.rotation_euler.to_matrix()).to_euler('XYZ')
        if name=='Docked':
            nodes['Shoulder'+a].location.x=s*.867
            nodes['Shoulder'+a].rotation_euler.z=radians(-s*19)
        nodes['Fold'+a].rotation_euler.y=radians(-s*fold)
        nodes['Sweep'+a].rotation_euler.z=radians(-s*sw)
        nodes['Sweep'+a].location.z=.786-.06 if name=='Folded' else -.06
        nodes['Riser'+a].location.z=.393-.06 if name=='Folded' else -.06
        # Carrier follows the lift slide, while the wings rotate independently.
        nodes['Rail'+a].location=nodes['Shoulder'+a].location
    bpy.context.view_layer.update()
    if name in ['Standing','Raptor','Folded','Forward','Swoop']:
        root.location.z=-min((o.matrix_world@v.co).z for o in scene.objects if o.type=='MESH' for v in o.data.vertices)
        bpy.context.view_layer.update()
def pair(o):
    q=o.rotation_euler.to_quaternion()
    return {'p':[o.location.x,o.location.z,-o.location.y],'q':[q.x,q.z,-q.y,q.w]}
poses={}
names=['Raptor','Standing','Flight','Folded','Open','Closed','Raised','Down','Forward','Call','Swoop','Docked']
for name in names:
    setpose(name)
    poses[name]={k:pair(o) for k,o in nodes.items()}
root['poses']=json.dumps(poses,separators=(',',':'))
root['edition']=edition
root['triangles']=count
setpose('Flight')
if modern:
    # Tangent-space normal maps require triangle or quad faces for GLB.
    # Keep the original larger planar faces in the editable Blender project.
    for o in list(scene.objects):
        if o.type=='MESH':
            mod=o.modifiers.new('Normal map export', 'TRIANGULATE')
            mod.min_vertices=5
bpy.ops.export_scene.gltf(filepath=str(dest/'Falcon.glb'),export_animations=False,export_extras=True,export_yup=True,export_tangents=modern and not os.environ.get("TRIAL"),export_keep_originals=False,export_apply=modern,export_cameras=False,export_lights=False)
if modern:
    for o in list(scene.objects):
        if o.type=='MESH':o.modifiers.remove(o.modifiers['Normal map export'])
for i,name in enumerate(names):
    setpose(name)
    frame=1+i*30
    scene.timeline_markers.new(name,frame=frame)
    for p in nodes.values():
        p.keyframe_insert('rotation_euler',frame=frame)
        if p in (root,neck) or p.name.startswith(('Sweep_','Riser_','Shoulder_','Rail_')):p.keyframe_insert('location',frame=frame)
scene.frame_start=1;scene.frame_end=301
scene.frame_set(1)
scene.render.fps=30
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Hangar')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.62,.69,.80,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.74
for s in bpy.context.screen.areas:
    if s.type=='VIEW_3D':
        v=s.spaces.active
        v.overlay.show_overlays=False;v.shading.color_type='MATERIAL'
        v.region_3d.view_rotation=Vector((.84,-1,.44)).to_track_quat('Z','Y')
        v.region_3d.view_location=(0,0,2.1);v.region_3d.view_distance=13.1
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Falcon.blend'),compress=True)

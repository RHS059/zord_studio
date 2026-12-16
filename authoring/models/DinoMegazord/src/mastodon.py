"""Reuse the T-Rex Pivot Mastodon (the Zord Studio v35 rig).

Original actions are sampled in local space, retaining all 377 source parts.
The detached head rides on its own pivot with origin at the extended handle.
Attachment queries are Mastodon-local and do not require a depsgraph update.
"""
from pathlib import Path
import math
import bpy
import bmesh
from mathutils import Vector, Quaternion, Matrix

SOURCE = Path(__file__).resolve().parent.parent / 'core/T-Rex-Pivot.blend'
DOCK = Vector((0, -.381, 4.992))
SCALE = .814 * 1.1
_M = {}
_tracks = []
_head = None
_RISE = 1.018
_HANDLE = Vector((0., .056 + .228 * math.cos(_RISE) + .792, .652 + .228 * math.sin(_RISE)))
_SADDLE = Vector((0., 2.48, .138))


def _empty(name,parent=None):
    obj=bpy.data.objects.new('Mas_' + name, None)
    bpy.context.collection.objects.link(obj)
    obj.empty_display_size=.054
    obj.parent=parent
    obj.hide_render=False
    return obj


def _weld(i, mesh):
    # The source contains non-indexed GPU triangle streams. Weld each solid
    # separately if its end face shares a ring with another solid.
    bm=bmesh.new()
    bm.from_mesh(mesh)
    if i==659:
        # The source radius and palm clearance are both 0.0765, leaving
        # coplanar contacts at float precision. Machine the grip 0.00015
        # under nominal per face, matching the tolerance of the twin pods.
        for v in bm.verts:
            v.co.x*=.07635/.0765
            v.co.z*=.07635/.0765
    if i in (601,608,620,627,659):
        bm.faces.ensure_lookup_table()
        groups=[]
        start=0
        boundary=set()
        for fi,face in enumerate(bm.faces):
            pts=[tuple(round(n,6) for n in v.co) for v in face.verts]
            for a,b in zip(pts,pts[1:]+pts[:1]):
                edge=(a,b) if a<b else (b,a)
                if edge in boundary: boundary.remove(edge)
                else: boundary.add(edge)
            if not boundary:
                groups.append({v for f in bm.faces[start:fi+1] for v in f.verts})
                start=fi+1
        for group in groups:
            bmesh.ops.remove_doubles(bm,verts=list(group),dist=1.e-6)
    else:
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1.e-6)
    if i in (445,595):
        # The two little driver bosses nest against the tips of the wing
        # rails. Trim the rail end, preserving its original beveled profile.
        seed=next(v for v in bm.verts if abs(v.co.y+.3545)<1e-5 and
                  abs(v.co.z-.423)<1e-5 and abs(abs(v.co.x)-.244)<1e-5)
        rail={seed}
        todo=[seed]
        while todo:
            v=todo.pop()
            for edge in v.link_edges:
                w=edge.other_vert(v)
                if w not in rail:
                    rail.add(w)
                    todo.append(w)
        for v in rail:
            if v.co.y>-.6:
                v.co.y-=.119
    holes=[e for e in bm.edges if e.is_boundary]
    if holes:
        if i in (639,647,648,649,650):
            # Lathed fastener lips and trunk tip. Bridge the inner and
            # outer rings at the underside to leave the recesses intact.
            for sign in (-1,1):
                rings=[e for e in holes if sign*e.verts[0].co.x>0]
                faces=bmesh.ops.bridge_loops(bm,edges=rings)['faces']
                for f in faces:f.material_index=rings[0].link_faces[0].material_index
        else:
            bmesh.ops.holes_fill(bm,edges=holes,sides=0)
    assert all(e.is_manifold for e in bm.edges) and all(v.is_manifold for v in bm.verts), f'Open seam in Mastodon donor {i}'
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    bm.to_mesh(mesh)
    bm.free()
    mesh.update()


def _part(name, parent, ctr, dim, mat, angle=0., pin=False):
    bm=bmesh.new()
    if pin:
        bmesh.ops.create_cone(bm,cap_ends=True,cap_tris=False,segments=24,
            radius1=dim[1]/2,radius2=dim[1]/2,depth=dim[0],
            matrix=Matrix.Rotation(math.pi/2,4,'Y'))
    else:
        bmesh.ops.create_cube(bm,size=1.,matrix=Matrix.Diagonal(Vector((*dim,1))))
    bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(.014,min(dim)*.16),
                    segments=2,affect='EDGES')
    m=bpy.data.meshes.new('Mas_'+name)
    bm.to_mesh(m)
    bm.free()
    m.materials.append(mat)
    obj=bpy.data.objects.new('Mas_'+name,m)
    bpy.context.collection.objects.link(obj)
    obj.parent=parent
    obj.location=ctr
    obj.rotation_euler.x=angle
    return obj


def _rack():
    # Mount the shoulder accessories on the axial wing stops. The top
    # surfaces are level even when the two deltoids rotate independently.
    top=_M[294]
    dark=_M[614].data.materials[0]
    bright=_M[659].data.materials[0]
    for wing in (_M[293],_M[448]):
        _part('Outer landing block',wing,(0.,1.2342,.120),(.287,.0773,.287),dark)
        _part('Upper receiver',wing,(0.,1.287,.120),(.306,.0278,.305),bright)
        _part('Receiver shoe',wing,(0.,1.321,.120),(.268,.04,.263),dark)
    # The reinforced shoe spans both lower hooks, between the forelegs.
    for sign in (-1.,1.):
        _part('Shoe pin',top,(sign*.2615,.022,-.269),(.0498,.154,.154),bright,pin=True)
    target=Vector((0.,_SADDLE.z/SCALE,1.832-_SADDLE.y/SCALE))
    _part('Back shoe strut',top,(0.,.022,-.27705),(.473,.212,.2659),dark)
    stop=target.z+.227
    _part('Back shoe sleeve',top,(0.,.022,(stop-.41)*.5),(.51,.232,-stop-.4102),bright)
    _part('Back shoe face',top,target-Vector((0.,.064,0.)),(.655,.128,.454),dark)


def build():
    """Append the same asset and pivot hierarchy as the Tyrannosaurus."""
    global _head
    _M.clear()
    _tracks.clear()
    with bpy.data.libraries.load(str(SOURCE),link=False) as (source,dest):
        dest.objects=[n for n in source.objects if '_Mastodon_' in n and 'coupling' not in n]
    for obj in dest.objects:
        if obj is None: continue
        i=int(obj.name[4:].split('_',1)[0])
        _M[i]=obj
        bpy.context.collection.objects.link(obj)
        obj.name='Mas_'+obj.name.split('_Mastodon',1)[1].lstrip('_')+'_'+str(i)
        if obj.type=='EMPTY':
            obj.empty_display_size=.045
        if obj.type=='MESH':
            _weld(i,obj.data)
        if obj.animation_data and obj.animation_data.action:
            action=obj.animation_data.action
            if i not in (297,618):
                curves=tuple(action.fcurves)
                tr=tuple(c for c in curves if c.data_path=='location')
                qr=tuple(c for c in curves if c.data_path=='rotation_quaternion')
                _tracks.append((i,tr,qr))
            obj.animation_data_clear()
    # Both exported scales (.814) are fixed. Keep the caller's controls at
    # unit scale so they can be used as rigid attachment frames.
    root=_empty('Mastodon')
    _M[297].parent=root
    _M[297].location=(0.,0.,0.)
    _M[297].scale=(SCALE,)*3
    _head=_empty('Shield')
    _M[618].parent=_head
    _M[618].location=-_HANDLE*SCALE
    _M[618].rotation_quaternion=Quaternion()
    _M[618].scale=(SCALE,)*3
    _rack()
    pose(0.,0.)
    _head.location=shield_home()
    return root


def _phase(x,start,stop):
    p=min(1.,max(0.,(x-start)/(stop-start)))
    return p*p*(3.-2.*p)


def pose(t,u,pitch=0.,hook=None,close=1.):
    """Sample at animal-to-tank t, arms-down u and external pitch (rad)."""
    if hook is None:hook=_phase(t,.31,.57)
    f=170.+310.*t+135.*u
    for i,tr,qr in _tracks:
        ff=499.+79.*hook if i in (655,658,661,662) else f
        if 369<=i<=407 and f>=600.:
            ff=610.+4.5*close
        o=_M[i]
        if tr: o.location=tuple(c.evaluate(ff) for c in tr)
        if qr:
            o.rotation_quaternion=Quaternion(tuple(c.evaluate(ff) for c in qr)).normalized()
            if 369<=i<=407:
                # Mirror the matched finger stops of the left grip.
                _M[i+150].rotation_quaternion=o.rotation_quaternion
    # Oppose chassis pitch about the two seated shoulder pivots. Both
    # palms retain their physical exchange axles and the forearms rotate
    # at the original elbow pins.
    for i in (304,454):
        obj=_M[i]
        obj.rotation_quaternion=Quaternion((1,0,0),-pitch*_phase(t,.71,1.)) @ obj.rotation_quaternion
    _M[471].rotation_quaternion=Quaternion((0,0,1),math.radians(12.)*_phase(u,.82,1.)) @ _M[471].rotation_quaternion
    lead=_phase(u,.75,1.)
    _M[454].rotation_quaternion=Quaternion((1,0,0),math.radians(-30)*lead) @ _M[454].rotation_quaternion
    _M[304].rotation_quaternion=(Quaternion((0,0,1),math.radians(-14)*lead)
                                @ Quaternion((0,1,0),math.radians(16)*lead)
                                @ Quaternion((1,0,0),math.radians(-5)*lead)
                                @ _M[304].rotation_quaternion)


def _local(i):
    obj=_M[i]
    m=obj.matrix_basis.copy()
    while obj!=_M[297]:
        obj=obj.parent
        m=obj.matrix_basis @ m
    return m


def shield():
    return _head


def shield_home():
    return _local(295) @ (Vector((0.,-2.04255,-.011))+_HANDLE)


def wrist(side):
    return _local(414 if side>0 else 564) @ Vector((0.,0.,-.335))


def _held(side):
    m=_local(373 if side>0 else 523)
    v=m @ Vector((0.,.5535/.880875,1556./16384.+.0765/.880875))
    z=m.col[0].xyz.normalized()
    y=-m.col[1].xyz.normalized()
    b=Matrix((y.cross(z),y,z)).transposed().to_4x4()
    b.translation=v
    return b


def grip(side):
    return _held(side).translation


def shield_held():
    return _held(1) @ Matrix.Rotation(-math.pi/2,4,"X") @ Matrix.Translation((0,.15,0))


def sword_held():
    return _held(-1)


def saddle():
    return _SADDLE+Vector((0.,0.,.00305))


def pad(side):
    return _local(293 if side>0 else 448) @ Vector((0.,1.341,.120))

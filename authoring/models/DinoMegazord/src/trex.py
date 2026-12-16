"""The original Pivot study, with a stationary helmet and articulated shin keys.

The core keeps its native dimensions under a single 1.1 scale. All coordinates
inside Part7_Scene are in the source file's Blender units. The external assembly
origin is on the centerline at the level of the retracted soles.
"""
from pathlib import Path
from math import radians
import bpy
import bmesh
from mathutils import Vector, Quaternion

_SOURCE = Path(__file__).resolve().parent.parent / "core" / "T-Rex-Pivot.blend"
TILT = 77.
_SCALE = 1.1
_SHIFT = Vector((0., .07, -1.102))
_PIVOT = Vector((0., .416, .142))
_AXLE = Vector((.0081, -.905, -.436))
_objs, _tracks, _keys, _bind = {}, {}, {}, {}
_root = None


def _rx(angle):
    return Quaternion((1., 0., 0.), radians(angle))


def _ease(a, b, x):
    s = max(0., min(1., (x-a)/(b-a)))
    return s*s*(3.-2.*s)


def _new(name, parent, pos=(0., 0., 0.), mesh=None):
    ob = bpy.data.objects.new("Rex_" + name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    ob.location = pos
    if mesh is None:
        ob.empty_display_size = .08
    return ob


def _hardware(parent, name, center, size, part, radius=.012, round_pin=False):
    me = bpy.data.meshes.new("Rex_" + name)
    bm = bmesh.new()
    if round_pin:
        bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24,
                              radius1=.5, radius2=.5, depth=1.)
        for v in bm.verts:
            v.co = Vector((v.co.z, v.co.x, v.co.y))
    else:
        bmesh.ops.create_cube(bm, size=1.)
    bmesh.ops.scale(bm, vec=Vector(size)/_SCALE, verts=bm.verts[:])
    edges = [e for e in bm.edges if not round_pin or abs(e.verts[0].co.x-e.verts[1].co.x)<1e-7]
    bmesh.ops.bevel(bm, geom=edges, offset=radius/_SCALE, segments=2,
                    affect='EDGES', clamp_overlap=True)
    bm.normal_update()
    bm.to_mesh(me)
    bm.free()
    me.materials.append(_objs[part].active_material)
    return _new(name, parent, Vector(center)/_SCALE, me)


def _coupler(side, sign):
    ankle = _objs[14 if sign>0 else 69]
    v = _AXLE.copy()
    v.x *= sign
    pivot = _new("Latch" + side, ankle, v/_SCALE)
    # Pin center coincides with the named socket plane on both lower legs.
    key = _new("Key" + side, pivot, -_PIVOT/_SCALE)
    _hardware(key, "Tab" + side, (0., 0., -.090), (.362, .362, .36), 172, .029)
    _hardware(key, "Footing" + side, (0., .075, .100), (.396, .524, .154), 175, .024)
    _hardware(key, "Web" + side, (0., .28, .135), (.31, .296, .152), 170)
    _hardware(key, "Bearing" + side, _PIVOT, (.337, .189, .189), 172, .008, True)
    _hardware(key, "Axle" + side, _PIVOT, (.59, .115, .115), 170, .006, True)
    for i in (-1, 1):
        p = _PIVOT + Vector((.296*i, 0., 0.))
        _hardware(key, "Cap" + side+str(i), p, (.025, .08, .08), 172, .006, True)
        p = v + Vector((.228*i, .102, .023))
        _hardware(ankle, "Ear" + side+str(i), p, (.107, .324, .176), 170, .033)
    _keys[side] = pivot


def _read_curves(obj, name):
    if not obj.animation_data or not obj.animation_data.action:
        return
    a = obj.animation_data.action
    _tracks[name] = [(c.data_path, c.array_index, c) for c in a.fcurves]
    obj.animation_data_clear()


def _transform(part, f):
    xyz, q = _bind[part]
    xyz, q = xyz.copy(), q.copy()
    for path, i, curve in _tracks.get(part, ()):
        if path == "rotation_quaternion":
            q[i] = curve.evaluate(f)
        elif path == "location":
            xyz[i] = curve.evaluate(f)
    q.normalize()
    return xyz, q


def _leg(t, u):
    fold = 211.*_ease(.025, .9, t)
    tip = TILT*t*(1-u)
    hip = -39.*_ease(.25, 1., t)*(1-u) - tip
    key = -90.*(1.-_ease(.21, .75, t)) + 90.*u
    return fold, hip, tip, key, 0.


def offset(t, u):
    """Vector to midpoint of the keys, in unit-scale external root space."""
    f, hip, tip, key, knee = _leg(t, u)
    p, q = _bind[4][0] + _bind[5][0], _rx(hip)
    for part in (3, 16, 15, 14):
        loc, rot = _transform(part, f)
        p += q @ loc
        q = q @ rot
        if part == 15:
            q = q @ _rx(knee)
    out = _SHIFT + p*_SCALE + _rx(-tip) @ (_AXLE - _rx(key) @ _PIVOT)
    out.x = 0.
    return out


def build():
    global _root
    _objs.clear()
    _keys.clear()
    _tracks.clear()
    _bind.clear()
    with bpy.data.libraries.load(str(_SOURCE), link=False) as (src, dst):
        dst.objects = [n for n in src.objects if n.startswith('Part') and 'Mastodon' not in n]
    _root = _new("Tyrannosaurus", None)
    mount = _new("PivotStudy", _root, _SHIFT)
    mount.scale = (_SCALE,)*3
    for ob in dst.objects:
        bpy.context.collection.objects.link(ob)
        index = int(ob.name.partition('_')[0][4:])
        _objs[index] = ob
        ob.name = 'Rex_' + ob.name
        if not ob.parent or index == 670:
            ob.parent = mount
        if ob.type == 'EMPTY':
            ob.empty_display_size = .05
        _bind[index] = ob.location.copy(), ob.rotation_quaternion.copy()
        _read_curves(ob, index)

    # The helmet is a stationary part of the spine, independent of neck rotation.
    helmet = _objs[137]
    helmet.parent = _objs[122]
    helmet.location = (0., .30, 2.59)
    helmet.rotation_quaternion = _rx(90.)
    _coupler("L", 1)
    _coupler("R", -1)
    for i in (673, 677):
        # Terminate the nickel button against the Mastodon saddle.
        cap = _objs[i]
        for v in cap.data.vertices:
            p = cap.matrix_basis @ v.co
            p.y = .984 + (p.y-.984)*.38
            v.co = cap.matrix_basis.inverted() @ p
    _greave("L", _objs[15])
    _greave("R", _objs[70])
    # The forward shroud encloses the helmet. Pin its base to the spine
    # and relieve the old solid rear floor that crossed the helmet pedestal.
    _objs[159].parent = _objs[122]
    _objs[159].location = (0., .359, 1.942)
    # Narrow the concealed throat and keel depth once, preserving all the
    # bevels and leaving the rotating snout a real pocket ahead of them.
    for part, factor in ((160, .412), (131, .34), (134, .34)):
        for v in _objs[part].data.vertices:
            v.co.y *= factor
    for v in _objs[142].data.vertices:
        if v.co.y < -.36:
            v.co.y = -.36 + (v.co.y+.36)*.28
            v.co.z -= .14
    for v in _objs[172].data.vertices:
        if v.co.y > 0.02 and v.co.z < -.3:
            v.co.y = .02 + .032*(v.co.y-.02)
    _cowling()
    for side,sign in (("L",1.),("R",-1.)):
        _panel(_objs[122],"Neck guide"+side,.592*sign,.644*sign,
               [(-.51,1.943),(-.498,2.006),(-.416,2.18),(-.234,2.269),
                (.075,2.215),(.295,2.064),(.269,1.952),(.15,1.94)],175,.015)
        _panel(_objs[122],"Neck return"+side,.644*sign,.648*sign,
               [(-.423,2.024),(-.316,2.165),(-.019,2.158),(-.063,2.009)],174,.002)
    _sew()
    pose(0., 0.)
    return _root


def pose(t, u, h=None):
    """Fold the legs, rise with the tank, then open the door and reveal the helmet."""
    if h is None:
        h = u
    fold, hip, tip, key, knee = _leg(t, u)
    head = 614. + h*346.
    hand = 480.*t + 134.*_ease(.02, .38, h)
    tail = 0.
    for part in _tracks:
        if part == 137:
            continue
        f = fold if part<115 else head if part<180 else hand if part<241 else tail
        xyz, rot = _transform(part, f)
        ob = _objs[part]
        ob.location = xyz
        ob.rotation_quaternion = rot
    for side, leg, ankle in (("L", 4, 14), ("R", 62, 69)):
        _objs[leg].rotation_quaternion = _rx(hip)
        _objs[ankle+1].rotation_quaternion = _rx(knee) @ _objs[ankle+1].rotation_quaternion
        _objs[ankle].rotation_quaternion = _rx(-tip-hip-knee) @ _objs[ankle].rotation_quaternion
        _keys[side].rotation_euler.x = radians(key)

    # Clear the folded kneecaps with the small arm's original double elbow.
    swing = _ease(55., 77., tip)
    for shoulder, elbow in ((187,185),(218,216)):
        _objs[shoulder].rotation_quaternion = _rx(-34.*swing) @ _objs[shoulder].rotation_quaternion
        _objs[elbow].rotation_quaternion = _rx(34.*swing) @ _objs[elbow].rotation_quaternion
    _objs[133].location.y = .187 + .066*_ease(.25,.54,h)
    # Slide the crown before tipping the dinosaur snout into the open bay.
    neck = _objs[138]
    rise = _ease(.29, .68, h)
    quat = _rx(-.95*tip)
    # The dinosaur shell runs around the helmet as the torso pitches. During the
    # reveal the sliding shell dives forward of the visor and into the keel.
    clear = Vector((0., .30, 2.59)) - quat @ Vector((0., .819, .41))
    neck.location = clear.lerp(Vector((0., .19, 2.085)), rise)
    neck.rotation_quaternion = quat @ neck.rotation_quaternion
    _objs[164].location.y = -.025*rise
    for ob, sign in _returns:
        ob.location.x = sign*.072*_ease(.37,.5,h)
    for i, sign in ((146,1.),(153,-1.)):
        spread = _ease(.885,1.,h)
        _objs[i].location.x += sign*.061*spread
        _objs[i].rotation_quaternion = Quaternion((0.,0.,1.),radians(-26.*sign*spread)) @ _objs[i].rotation_quaternion
    for i, tank, back in zip((247,252,257,263,269,276,282,289),
                             (-34.,-1.,-2.,-15.,-14.,-5.,-2.,10.),
                             (1.,15.,40.,32.,15.,-6.,-5.,3.)):
        _objs[i].rotation_quaternion = _rx(t*((1.-u)*tank + u*back))


def _panel(parent, name, x0, x1, outline, part, bevel=.018):
    """Closed milled part from one side elevation in the study's local units."""
    bm = bmesh.new()
    a, b = [[bm.verts.new((x,y,z)) for y,z in outline] for x in (x0,x1)]
    bm.faces.new(a)
    bm.faces.new(b)
    for i in range(len(a)):
        bm.faces.new([a[i-1],a[i],b[i],b[i-1]])
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bmesh.ops.bevel(bm, geom=list(bm.edges), offset=bevel, segments=3,
                    clamp_overlap=True, affect='EDGES')
    me = bpy.data.meshes.new("Rex_" + name)
    bm.to_mesh(me)
    bm.free()
    me.materials.append(_objs[part].active_material)
    return _new(name, parent, mesh=me)


def _greave(side, knee):
    # The fixed yoke follows the shank, so the return encloses the folded
    # ankle while remaining part of the shin in the extended animal stance.
    for sign in (-1.,1.):
        n = side + ("Inner" if sign<0 else "Outer")
        _panel(knee, "Shank" + n, sign*.258,sign*.399,
               [(-.182,-.251),(-.1,-.193),(.104,-.235),(.386,-.573),
                (.443,-.672),(.286,-.713),(.087,-.627),(-.166,-.431)], 170)
        _panel(knee, "Recess" + n, sign*.399,sign*.410,
               [(-.108,-.284),(-.019,-.265),(.299,-.558),(.315,-.669),
                (.177,-.574),(-.085,-.385)], 172,.004)
        _panel(knee, "Flash" + n, sign*.411,sign*.421,
               [(-.073,-.314),(-.016,-.311),(.26,-.566),(.261,-.602),
                (.194,-.549),(-.059,-.37)], 175,.003)
    _panel(knee, "Patella" + side, -.317,.317,
           [(-.223,-.263),(-.144,-.251),(-.077,-.386),(.130,-.584),
            (.198,-.659),(.105,-.668),(-.201,-.445)], 172)
    _panel(knee, "Patella lip" + side, -.285,.285,
           [(-.238,-.282),(-.213,-.28),(-.195,-.433),(.107,-.652),
            (.098,-.679),(-.224,-.453)], 170,.007)
    _panel(knee, "Vent" + side, -.153,.153,
           [(-.241,-.309),(-.235,-.309),(-.223,-.418),(-.232,-.418)], 172,.002)

def _stitch(parent, parts, name):
    """Join exported color streams, retaining the authored split normals."""
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    # Carry loop normals through the weld. A mesh's active material corresponds
    # to its single source stream. Preserve both flat and custom shaded regions.
    normal = bm.loops.layers.float_vector.new("source")
    for i, part in enumerate(parts):
        data = part.data
        mat = part.matrix_basis
        mesh.materials.append(part.active_material)
        pts = [bm.verts.new(mat @ v.co) for v in data.vertices]
        corner = data.corner_normals
        rot = mat.to_3x3().inverted().transposed()
        for poly in data.polygons:
            f = bm.faces.new(tuple(pts[k] for k in poly.vertices))
            f.material_index = i
            f.smooth = poly.use_smooth
            for l, src in zip(f.loops, poly.loop_indices):
                l[normal] = rot @ corner[src].vector
    bmesh.ops.remove_doubles(bm, verts=list(bm.verts), dist=1.e-6)
    # Delete only the coincident center cap on the visor and three slivers
    # on the edge of the sculpted hip guards. No surface is re-hulled.
    trim = set()
    for e in bm.edges:
        if len(e.link_faces) != 3:
            continue
        for f in e.link_faces:
            if all(abs(v.co.x)<1e-6 for v in f.verts) or sum(a.is_boundary for a in f.edges)==2:
                trim.add(f)
    if trim:
        bmesh.ops.delete(bm, geom=list(trim), context='FACES')
    assert all(e.is_manifold for e in bm.edges), name
    # Preserve triangulation along narrow bevels. Lift only the collinear
    # middle vertices eight millionths of a source unit toward the adjacent
    # surface interior. This avoids duplicate diagonals in near-flat strips.
    for f in list(bm.faces):
        if f.calc_area() > 1e-12:
            continue
        edge = max(f.edges, key=lambda e: e.calc_length())
        mid = next(v for v in f.verts if v not in edge.verts)
        other = next(face for face in edge.link_faces if face != f)
        axis = (edge.verts[1].co - edge.verts[0].co).normalized()
        vec = mid.co - other.calc_center_median()
        vec -= axis * vec.dot(axis)
        if vec.length < 1e-6:
            vec = axis.orthogonal()
        mid.co += vec.normalized()*8e-6
    # Some eye and pin castings share a point. Each disconnected face fan
    # needs its own copy of that vertex to form distinct closed solids.
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    slots = {}
    points = []
    regular = {}
    for v in bm.verts:
        if v.is_manifold:
            regular[v] = len(points)
            points.append(tuple(v.co))
            continue
        todo = set(v.link_faces)
        while todo:
            group = {todo.pop()}
            front = group
            while front:
                front = {a for f in front for e in f.edges if v in e.verts
                         for a in e.link_faces if a in todo}
                group |= front
                todo -= front
            for f in group:
                slots[v, f] = len(points)
            points.append(tuple(v.co))
    normals = [tuple(l[normal]) for f in bm.faces for l in f.loops]
    faces = [tuple(regular[v] if v in regular else slots[v,f] for v in f.verts) for f in bm.faces]
    mesh.from_pydata(points, [], faces)
    for p, f in zip(mesh.polygons, bm.faces):
        p.material_index = f.material_index
        p.use_smooth = f.smooth
    bm.clear()
    bm.from_mesh(mesh)
    assert all(v.is_manifold for v in bm.verts), name
    bm.free()
    mesh.update()
    mesh.normals_split_custom_set(normals)
    new = _new(name, parent, mesh=mesh)
    for part in parts:
        bpy.data.objects.remove(part, do_unlink=True)
    return new


def _sew():
    groups = {}
    for i, part in _objs.items():
        if part.type == 'MESH':
            key = (part.parent, i if i>=669 else 0)
            groups.setdefault(key, []).append(part)
    for (parent, index), parts in groups.items():
        name = parent.name[4:].replace('_shell','') + ('_'+str(index) if index else '') + "_cast"
        _stitch(parent, parts, name)


_returns=[]
def _cowling():
    # These are the two cheek returns and the red roof on the sliding crown.
    # They surround the stationary helmet until the chest opens.
    crown = _objs[163]
    for side, s in (("L",1.),("R",-1.)):
        _panel(crown,"Cowl" + side, .584*s, .627*s,
               [(.042,-.652),(.075,-.786),(.174,-.832),(.898,-.815),
                (1.044,-.642),(1.044,-.141),(.89,-.011),(.145,-.012),
                (.08,-.127),(.04,-.319),(.098,-.489)],175,.012)
        _panel(crown,"Duct" + side,.627*s,.637*s,
               [(.188,-.704),(.81,-.703),(.937,-.587),(.937,-.361),
                (.81,-.287),(.395,-.287),(.244,-.445)],174,.004)
        _panel(crown,"Duct return"+side,.637*s,.645*s,
               [(.27,-.685),(.79,-.686),(.88,-.581),(.88,-.414),
                (.81,-.351),(.423,-.352),(.304,-.454)],175,.003)
        for i in range(3):
            a=.493+i*.119
            _panel(crown,"Louvre"+side+str(i),.645*s,.652*s,
                   [(a,-.4),(a+.055,-.4),(a+.023,-.546),(a-.032,-.546)],
                   172,.002)
        _panel(crown,"Comb" + side,.313*s,.601*s,
               [(.062,-.061),(.168,.017),(.883,.017),(1.041,-.112),
                (1.04,-.157),(.865,-.068)],175,.012)
        _panel(crown,"Crown line"+side,.376*s,.515*s,
               [(.212,.018),(.247,.028),(.829,.028),(.842,.018)],174,.003)
        _panel(crown,"Skirt"+side,.44*s,.59*s,
               [(.081,-.78),(.825,-.78),(.903,-.719),(.903,-.784),
                (.861,-.851),(.099,-.851)],172,.012)
    _returns.clear()
    _returns.extend((o, -1 if o.name.rstrip("01234").endswith("L") else 1)
                    for o in crown.children if o.type=="MESH")
    # Rear slope bridges to the silver roof, while a narrow opening admits
    # the neck post. Keep the stowed crown under the chest lip.
    _panel(crown,"Roof channel",-.37,.37,
           [(.864,.017),(.912,.016),(1.049,-.097),
            (1.049,-.152),(.992,-.157),(.858,-.034)],175,.012)
    _panel(_objs[122],"Rear plate",-.4,.4,
           [(.487,2.07),(.577,2.046),(.582,2.627),(.548,2.73),
            (.492,2.751),(.479,2.728)],172,.015)
    # A fixed collar supports the helmet on each side of the rotating snout.
    for s in (-1.,1.):
        _panel(_objs[122],"Throat rail"+str(s),.43*s,.54*s,
               [(.382,1.756),(.525,1.716),(.592,1.951),
                (.542,2.254),(.466,2.253),(.397,2.13)],172,.015)
    _panel(_objs[122],"Throat socket",-.441,.441,
           [(.377,1.771),(.545,1.765),(.557,2.027),(.483,2.15),
            (.314,2.151),(.281,1.983)],172,.021)

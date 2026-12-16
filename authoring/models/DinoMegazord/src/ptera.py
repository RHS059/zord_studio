"""Pterodactyl Dinozord • ivory beak, twin-fold wings and collar.

Local +Z is dorsal, -Y is forward. All lengths are in assembly space. The
sculpted ventral chevrons turn outwards when the root pitches -90 degrees.
Use build() once, then pose(t, u). Access the two independent accessories
at pod(-1) and pod(+1); the caller controls their docking trajectories.
"""

import math
from math import sin, cos, pi, radians as rad

import bpy
import bmesh
from mathutils import Vector


HOOK = (0., 1.27, .66)
LATCHES = {s: (1.53 * s, -.38, .66) for s in (-1, 1)}
POD_CENTERS = {s: (s * .60, 1.31, -.807) for s in (-1, 1)}
pods = {}
joints = {}
_mats = {}
_sides = (-1, 1)
_names = {-1: '.R', 1: '.L'}


def pod(s):
    return pods[s]


def _palette():
    # Colors specified in sRGB, assigned to Blender in linear light.
    for name, color, metal, rough in [
        ('Vermilion', 'c4142b', .22, .245),
        ('Enamel', 'a20c24', .24, .255),
        ('Claret', '77102a', .26, .29),
        ('Crimson', 'ed1833', .19, .255),
        ('Keel', '440e1a', .34, .335),
        ('Pewter', '6e717a', .85, .34),
        ('Brushed', 'b1b3bb', .76, .31),
        ('Silver', 'e4e5e7', .79, .245),
        ('Bright', 'e9e8e5', .55, .245),
        ('Pearl', 'f7f5f0', .18, .23),
        ('Lacquer', '1a337d', .32, .255),
        ('Cobalt', '193eae', .21, .215),
        ('Indigo', '111f4b', .38, .335),
        ('Carbon', '20212a', .39, .31),
        ('Amber', 'ffb122', .36, .23),
        ('Gold', 'f4a300', .69, .255),
        ('Light', 'ffda40', .52, .245),
    ]:
        key = 'Pte_' + name
        mat = bpy.data.materials.get(key) or bpy.data.materials.new(key)
        mat.use_nodes = True
        vals = [int(color[i:i+2], 16) / 255 for i in (0, 2, 4)]
        rgba = tuple(c / 12.92 if c <= .04045 else ((c+.055)/1.055)**2.4
                     for c in vals) + (1.,)
        mat.diffuse_color = rgba
        mat.metallic, mat.roughness = metal, rough
        bsdf = mat.node_tree.nodes.get('Principled BSDF')
        bsdf.inputs['Base Color'].default_value = rgba
        bsdf.inputs['Metallic'].default_value = metal
        bsdf.inputs['Roughness'].default_value = rough
        bsdf.inputs['Coat Weight'].default_value = .23 if metal < .4 else .085
        bsdf.inputs['Coat Roughness'].default_value = .185
        _mats[name] = mat


def _node(name, parent=None, pos=(0, 0, 0)):
    ob = bpy.data.objects.new('Pte_' + name, None)
    bpy.context.collection.objects.link(ob)
    ob.empty_display_type = 'PLAIN_AXES'
    ob.empty_display_size = .105
    ob.parent = parent
    ob.location = pos
    joints[name] = ob
    return ob


def _part(parent, name, mat, verts, faces, bevel=0., smooth=False, segments=3):
    mesh = bpy.data.meshes.new('Pte_' + name)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    # Caps with a nonplanar perimeter need explicit stable diagonals.
    if not smooth:
        bmesh.ops.connect_verts_nonplanar(bm, angle_limit=.001, faces=bm.faces[:])
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(_mats[mat])
    ob = bpy.data.objects.new(mesh.name, mesh)
    bpy.context.collection.objects.link(ob)
    ob.parent = parent
    if bevel or smooth:
        mesh.polygons.foreach_set('use_smooth', [True]*len(mesh.polygons))
    if bevel:
        be = ob.modifiers.new('Rolled edge', 'BEVEL')
        be.width = bevel
        be.segments = min(segments, 1 if bevel < .005 else 2 if bevel < .011 else 3)
        be.limit_method = 'ANGLE'
        be.angle_limit = rad(26)
        be.harden_normals = True
        if not smooth:
            wn = ob.modifiers.new('Panel normals', 'WEIGHTED_NORMAL')
            wn.keep_sharp = True
            wn.weight = 65
    return ob


def _loft(parent, name, mat, rows, bevel=0., smooth=False, segments=3):
    n = len(rows[0])
    assert all(len(row) == n for row in rows)
    verts = sum(rows, [])
    last = len(verts)-n
    faces = [list(range(n))[::-1], list(range(last, last+n))]
    for k in range(0, last, n):
        for i in range(n):
            a, b = k+i, k+(i+1)%n
            faces.append((a, b, b+n, a+n))
    return _part(parent, name, mat, verts, faces, bevel, smooth, segments)


def _slab(parent, name, mat, axis, contour, lo, hi, bevel=.008, segments=3):
    def vert(z, a, b):
        return ((z,a,b), (a,z,b), (a,b,z))[axis]
    rings = [[vert(z,a,b) for a,b in contour] for z in (lo,hi)]
    return _loft(parent, name, mat, rings, bevel, segments=segments)


def _box(parent, name, mat, center, dims, bevel=.017):
    x,y,z = center
    rx,ry,rz = [v/2 for v in dims]
    return _slab(parent, name, mat, 2, [(x-rx,y-ry), (x+rx,y-ry),
                 (x+rx,y+ry), (x-rx,y+ry)], z-rz,z+rz,bevel)


def _round(parent, name, mat, axis, center, r, length, bevel=.005, n=32):
    a,b = [[center[j] for j in range(3) if j != i] for i in range(3)][axis]
    contour = [(a+r*cos(2*pi*i/n),b+r*sin(2*pi*i/n)) for i in range(n)]
    return _slab(parent,name,mat,axis,contour,center[axis]-length/2,
                 center[axis]+length/2,bevel,2)


def _sleeve(parent, name, mat, axis, center, ri, ro, length, bevel=.003, n=24):
    """Annular solid on a fixed pin with radial running clearance."""
    v=[]
    for i in range(n):
        for r, d in [(ri,-.5),(ro,-.5),(ro,.5),(ri,.5)]:
            xyz = [r*cos(2*pi*i/n), r*sin(2*pi*i/n)]
            xyz.insert(axis,d*length)
            v.append(tuple(a+b for a,b in zip(xyz,center)))
    f=[]
    for i in range(n):
        for j in range(4):
            f.append((4*i+j, 4*i+(j+1)%4,
                      4*((i+1)%n)+(j+1)%4, 4*((i+1)%n)+j))
    return _part(parent,name,mat,v,f,bevel,segments=2)


def _lerp(pairs, x):
    for (a,b), (c,d) in zip(pairs, pairs[1:]):
        if x <= c:
            return b + (x-a)*(d-b)/(c-a)
    return pairs[-1][1]


# Arc length, transverse distance, height along the armor. All rim and
# facet vertices are generated from this same cross-section.
_keel = [(0., 0., -.513), (.49, .489, -.509), (.62, .618, -.485),
         (1.12, 1.108, -.369), (1.47, 1.410, -.183),
         (1.81, 1.596, .108), (2.015, 1.628, .310)]


def _skin(d,y,e):
    a = abs(d)
    x = _lerp([(k,x) for k,x,z in _keel], a)
    z = _lerp([(k,z) for k,x,z in _keel], a)
    slope = _lerp([(0,0),(.49,3),(.62,13),(1.12,23),(1.47,46),
                   (1.81,72),(2.015,88)],a)
    return ((x+sin(rad(slope))*e) * (-1 if d<0 else 1), y, z-cos(rad(slope))*e)


def _strip(root, name, mat, section, front, back, inside, outside, bevel=.01):
    def orient(fn,d):
        return fn(abs(d)) if callable(fn) else fn
    rows = []
    for d in section:
        a,b = orient(front,d),orient(back,d)
        rows.append([_skin(d,a,inside),_skin(d,b,inside),
                     _skin(d,b,outside),_skin(d,a,outside)])
    return _loft(root,name,mat,rows,bevel)


def _facet(root,name,points,metal='Silver',height=.097):
    # Articulated look of stamped triangles: broad facets rise to a
    # central apex and include a small rolled edge on the perimeter.
    # Split outer facets at the bends of the U so the broad chrome
    # triangles follow the underlying curvature without clipping it.
    ring=[]
    for (x,y),(u,v) in zip(points,points[1:]+points[:1]):
        ring.append((x,y))
        if abs(u-x)>.25:
            stops=[r for r in (-1.81,-1.47,-1.12,1.12,1.47,1.81)
                   if min(x,u)+.04 < r < max(x,u)-.04]
            for r in sorted(stops,reverse=u<x):
                ring.append((r,y+(v-y)*(r-x)/(u-x)))
    points=ring
    n=len(points)
    cx,cy=[sum(p[i] for p in points)/n for i in range(2)]
    apex = _skin(cx,cy,height)
    lower=[_skin(x,y,-.025) for x,y in points]
    upper=[_skin(x,y,.053) for x,y in points]
    faces=[list(range(n))]
    for i in range(n):
        j=(i+1)%n
        faces.extend([(i,j,n+j,n+i), (n+i,n+j,2*n)])
    return _part(root,name,metal,lower+upper+[apex],faces,.009 if n <= 4 else 0.)


def _collar(root):
    path=[d for d,_,_ in _keel]
    path.insert(3,.873)
    full=[-d for d in path[:0:-1]]+path
    edge = lambda a: _lerp([(0,.88),(.49,.84),(.62,.8),(1.12,.678),
                             (1.47,.66),(1.81,.66),(2.015,.664)],a)
    brow = lambda a: _lerp([(0,-.826),(.49,-.806),(.62,-.708),
                             (1.12,-.739),(1.47,-.77),(2.015,-.77)],a)
    rim = lambda a: _lerp([(0,-.359),(.49,-.359),(.62,-.526),
                            (1.12,-.54),(1.47,-.54),(2.015,-.54)],a)
    hem = lambda a: _lerp([(0,.478),(.49,.478),(.62,.381),(.873,.195),
                            (1.12,.195),(1.47,.229),(2.015,.284)],a)
    _strip(root,'Cast collar','Enamel',full,brow,edge,-.181,.002,.023)
    _strip(root,'Tooth recess','Pewter',full,rim,hem,.001,.011,0.)
    _strip(root,'Lower lip','Vermilion',full,hem,edge,.001,.073,.016)
    _strip(root,'Folded leading rim','Vermilion',full,brow,rim,-.055,.071,.015)
    _strip(root,'Neck bridge','Enamel',[-.49,0,.49],-.816,-.489,-.242,-.061,.013)
    _strip(root,'Cervical inlay','Crimson',[-.486,0,.486],-.831,-.806,-.21,.032,.007)
    # At rest the leading rim reads as the lip of the flying shell.
    # Upright the same stepped rim frames a single central inverted V.
    _facet(root,'Heart plate',[(-.467,-.342),(.467,-.342),(0,.454)],
           'Bright',.092)
    _slab(root,'Delta badge','Crimson',1,[(-.167,-.343),(.167,-.343),
                     (0,-.474)],-.846,-.829,.005)
    for s in _sides:
        side=_names[s]
        def plate(name, coords, m='Silver', h=.099):
            _facet(root,name+side,[(x*s,y) for x,y in coords],m,h)
        plate('Inner bite',[(.48,-.309),(.024,.462),(.474,.462),
                              (.839,.199)],'Silver',.093)
        plate('Inner fang',[(.513,-.346),(.635,-.51),(1.26,-.518),
                            (.865,.161)],'Bright',.091)
        plate('Outer bite',[(1.289,-.499),(.89,.18),(1.156,.18),
                            (1.455,.211),(1.791,.239)],'Silver',.111)
        plate('Outer fang',[(1.317,-.519),(1.97,-.519),(1.97,.261),(1.821,.241)],
              'Bright',.106)
        # Dorsal structure: the channel between the two raised cheeks
        # is reserved for the head and the full length of its carrier.
        _strip(root,'Dorsal rib'+side,'Vermilion',[s*d for d in
               (.244,.49,.62,1.12,1.47,1.81)],lambda a:brow(a)+.041,
               lambda a:brow(a)+.16,-.262,-.179,.013)
        _strip(root,'Inner reveal'+side,'Claret',[s*d for d in (.51,.62,1.12,1.47,1.81)],
               lambda a:brow(a)-.004,lambda a:brow(a)+.001,-.130,-.104,.002)
        _strip(root,'Inner lip'+side,'Vermilion',[s*d for d in (.62,1.12,1.47)],
               lambda a:edge(a)-.115,edge,-.225,-.171,.012)
        _slab(root,'Carrier cheek'+side,'Enamel',0,
              [(-.791,-.309),(-.791,-.012),(-.604,.091),(-.397,.091),
               (-.281,-.012),(-.127,-.053),(.752,-.053),(.76,-.346)],
              s*.214,s*.47,.02)
        _slab(root,'Carrier shield'+side,'Vermilion',0,
              [(-.658,-.021),(-.601,.056),(-.449,.056),(-.378,-.02),
               (-.378,-.175),(-.658,-.175)],s*.468,s*.486,.008)
        _round(root,'Neck axle cap'+side,'Brushed',0,(s*.491,-.51,-.068),.087,.025)
        _round(root,'Neck axle lock'+side,'Pewter',0,(s*.508,-.51,-.068),.051,.012,.003,8)
        # Two chamfered red ears at the crest of the upper chest rim.
        _slab(root,'Raised lug'+side,'Vermilion',0,
              [(-.733,-.018),(-.802,.008),(-.938,.129),(-.943,.265),
               (-.881,.304),(-.733,.304)],s*1.429,s*1.684,.023)
        # Shoulder latches are hollow U-shaped brackets in plan view.
        _slab(root,'Shoulder backing'+side,'Enamel',0,
              [(-.758,.155),(-.758,.305),(-.644,.395),(-.046,.395),
               (.021,.337),(.024,.144)],s*1.393,s*1.73,.018)
        _slab(root,'Shoulder sill'+side,'Brushed',0,
              [(-.74,.36),(-.74,.497),(-.22,.497),(-.14,.566),
               (-.04,.562),(-.04,.369)],s*1.342,s*1.732,.012)
        for i,x in enumerate([1.342,1.63]):
            _slab(root,'Clasp jaw %d'%i+side,'Silver',0,
                  [(-.743,.445),(-.743,.66),(-.13,.66),(-.041,.575),(-.041,.44)],
                  s*x,s*(x+.102),.013)
        _box(root,'Clasp seat'+side,'Pewter',(s*1.537,-.52,.499),(.174,.397,.012),.005)
        _slab(root,'Lock tang'+side,'Brushed',0,
              [(-.33,.492),(-.33,.619),(-.413,.622),(-.429,.659),
               (-.389,.693),(-.215,.693),(-.207,.494)],s*1.473,s*1.599,.009)
        _box(root,'Wing saddle'+side,'Enamel',(s*1.555,.3,.229),(.343,.711,.159),.019)
        for i,y in enumerate([.036,.637]):
            _slab(root,'Hinge cheek %d'%i+side,'Vermilion',1,
                [(s*x,z) for x,z in [(1.413,.224),(1.413,.435),(1.478,.527),
                 (1.661,.527),(1.742,.438),(1.742,.224)]],y-.054,y+.038,.012)
        _round(root,'Wing spindle'+side,'Brushed',1,(s*1.586,.324,.423),.068,.765,.006)
        _round(root,'Wing spindle cap'+side,'Silver',1,(s*1.586,.693,.423),.097,.031,.006)
        _round(root,'Spindle lock'+side,'Pewter',1,(s*1.586,.711,.423),.052,.011,.002,8)


def _rear(root):
    # A forked dorsal cradle accepts the retracted crown. The lower hook
    # projects through the crossbar at the rear of this deep channel.
    for s in _sides:
        side=_names[s]
        _slab(root,'Cradle runner'+side,'Enamel',0,[(.216,-.287),(.216,.063),
              (.34,.149),(.704,.149),(.847,.291),(1.206,.291),
              (1.313,.17),(1.32,-.323),(.781,-.444)],
              s*.201,s*.384,.017)
        _slab(root,'Runner cover'+side,'Vermilion',0,[(.267,-.04),(.267,.032),
              (.364,.106),(.752,.106),(.87,.235),(1.179,.235),
              (1.179,.034),(.89,.034),(.718,-.04)],s*.38,s*.403,.009)
        _box(root,'Receiver cheek'+side,'Claret',(s*.267,1.284,.362),(.141,.19,.302),.015)
        _round(root,'Latch axle'+side,'Pewter',0,(s*.346,1.279,.386),.065,.035,.005)
        _round(root,'Axle end'+side,'Brushed',0,(s*.365,1.279,.386),.034,.01,.003,8)
    for s in _sides:
        side=_names[s]
        _slab(root,'Lower hook'+side,'Enamel',0,[(1.152,.419),(1.152,.536),(1.064,.587),
         (1.064,.66),(1.337,.66),(1.337,.425)],s*.157,s*.302,.013)
        _box(root,'Latch cushion'+side,'Pewter',(s*.231,1.208,.657),(.117,.214,.012),.005)
    _slab(root,'Keel block','Vermilion',0,[(.731,-.431),(.731,-.155),
          (1.441,-.15),(1.546,-.27),(1.546,-.472),(1.408,-.54),
          (1.197,-.54),(1.133,-.329),(.994,-.273)],-.227,.227,.018)
    _slab(root,'Rear wing','Enamel',2,[(-.97,1.278),(-.919,1.521),(-.29,1.516),
              (-.227,1.556),(.227,1.556),(.29,1.516),(.919,1.521),(.97,1.278),
              (.305,1.074),(-.305,1.074)],-.318,-.161,.013)
    # The ribbed stripes wrap under the central jaw. On the assembled
    # chest this is the narrow colored spine between armor and belt.
    arc=[(.509,-.619,.277),(.635,-.637,.282),(.765,-.634,.279),
         (.89,-.606,.268),(1.012,-.527,.241),(1.107,-.374,.217)]
    _loft(root,'Curved escutcheon','Vermilion',
          [[(-w,y,z),(w,y,z),(w,y,-.193),(-w,y,-.193)] for y,z,w in arc],.016)
    def stripe(name,mat,a,b,depth):
        _loft(root,name,mat,[[(w*a,y,z-depth),(w*b,y,z-depth),
                              (w*b,y,z+.006),(w*a,y,z+.006)]
                             for y,z,w in arc],.004)
    stripe('Navy center','Indigo',-.204,.204,.012)
    for s in _sides:
        side=_names[s]
        stripe('Yellow ribbon'+side,'Gold',s*.196,s*.612,.016)
        for i in range(12):
            def striprow(y):
                z=_lerp([(t,d) for t,d,w in arc],y)
                w=_lerp([(t,w) for t,d,w in arc],y)
                return [(x*w*s,y,z-depth) for x,depth in
                        [(.206,.022),(.607,.022),(.607,.011),(.206,.011)]]
            a=.553+i*.044
            _loft(root,'Gold flute %d'%i+side,'Light',[striprow(a),striprow(a+.036)],.003)
    _box(root,'Belt boss','Vermilion',(0,1.366,-.491),(.519,.356,.238),.025)
    _box(root,'Belt relief','Keel',(0,1.361,-.608),(.398,.136,.026),.012)
    _box(root,'Belt stripe','Light',(0,1.361,-.622),(.362,.095,.023),.007)
    for s in _sides:
        side=_names[s]
        _slab(root,'Tailplane fence'+side,'Vermilion',0,[(1.069,-.357),
               (1.315,-.388),(1.54,-.355),(1.536,.012),(1.388,-.022),
               (1.221,-.132)],s*.928,s*.987,.013)
        _slab(root,'Ceramic inset'+side,'Indigo',2,[(s*.425,1.433),
                (s*.425,1.169),(s*.812,1.27),(s*.871,1.355),
                (s*.817,1.453)],-.17,-.112,.013)
        _slab(root,'Ceramic crest'+side,'Lacquer',2,[(s*.47,1.411),
                (s*.47,1.218),(s*.776,1.299),(s*.825,1.362),
                (s*.786,1.418)],-.118,-.094,.009)
        _box(root,'Pod seat'+side,'Claret',(s*.60,1.310,-.347),(.263,.27,.086),.014)
        _slab(root,'Pylon'+side,'Enamel',0,[(1.136,-.36),(1.18,-.526),(1.438,-.526),
              (1.469,-.36)],s*.483,s*.717,.02)
        # The silver face doubles as a pad for the flying accessories.
        _slab(root,'Hip shield'+side,'Brushed',2,[(s*x,y) for x,y in
             [(.248,.954),(.967,1.248),(.967,1.513),(.248,1.513)]],
             -.564,-.347,.011)
        _slab(root,'Silver belt wing'+side,'Bright',2,[(s*x,y) for x,y in
             [(.248,1.237),(.961,1.245),(.961,1.512),(.248,1.512)]],
             -.587,-.54,.009)
        _slab(root,'Blue inset rim'+side,'Pewter',2,[(s*x,y) for x,y in
             [(.323,1.265),(.727,1.287),(.323,1.481)]],-.593,-.581,.004)
        _slab(root,'Blue inset'+side,'Lacquer',2,[(s*x,y) for x,y in
             [(.338,1.281),(.675,1.301),(.338,1.458)]],-.601,-.591,.003)


def _pod_kit(root, s):
    side=_names[s]
    arm = pods[s] = _node('Pod'+side,root,POD_CENTERS[s])
    _box(arm,'Dorsal mount'+side,'Pewter',(0.,0.,.147),(.204,.207,.117),.012)
    _slab(arm,'Pod fin'+side,'Brushed',1,[(-.179,-.081),(-.179,.082),
        (-.117,.149),(.117,.149),(.179,.082),(.179,-.081),(.12,-.147),
        (-.12,-.147)],-.16,.127,.013)
    for i,(y,r,l,m) in enumerate([
            (.134,.136,.069,'Pewter'),(.169,.112,.012,'Carbon'),
            (-.173,.148,.071,'Pewter'),(-.277,.16,.137,'Brushed'),
            (-.423,.138,.209,'Silver'),(-.504,.143,.061,'Pewter'),
            (-.637,.113,.203,'Silver'),(-.746,.121,.04,'Brushed'),
            (-.829,.115,.147,'Silver'),(-.909,.099,.04,'Pewter'),
            (-.929,.073,.011,'Carbon')]):
        _round(arm,'Pod casting %02d'%i+side,m,1,(0,y,0),r,l,.005,20)
    for sign in _sides:
        _box(arm,'Pod enamel'+_names[sign]+side,'Enamel',
             (sign*.18,-.014,.008),(.01,.192,.069),.003)
        _box(arm,'Pod rail'+_names[sign]+side,'Brushed',
             (sign*.112,-.623,.007),(.019,.147,.035),.005)
    for i in range(8):
        d=2*pi*i/8
        _round(arm,'Seat rib %02d'%i+side,'Brushed',1,
                (.122*cos(d),-.422,.122*sin(d)),.024,.139,.0025,16)


def _clip(poly, axis, edge, direction):
    out=[]
    for a,b in zip(poly,poly[1:]+poly[:1]):
        ia,ib=(direction*(p[axis]-edge)>=0 for p in [a,b])
        if ia:
            out.append(a)
        if ia != ib:
            t=(edge-a[axis])/(b[axis]-a[axis])
            out.append(tuple(v+(w-v)*t for v,w in zip(a,b)))
    return out


def _wing(root,s):
    side=_names[s]
    a,b=1.586,2.923
    primary=_node('Wing'+side,root,(s*a,0,.423))
    tip=_node('Outer'+side,primary,(s*(b-a),0,-.056))
    _sleeve(primary,'Pivot sleeve'+side,'Silver',1,(0,.335,0),.073,.098,.472,.005)
    _slab(primary,'Wing spar'+side,'Bright',2,[(s*x,y) for x,y in
        [(.082,.161),(.193,.161),(.46,-.011),(.489,-.011),
         (.489,.778),(.465,.778),(.208,.519),(.082,.514)]],-.041,.041,.007)
    for h in _sides:
        for k,y0 in enumerate([.147,.345,.529]):
            y1=.241+.091*k
            pts=[(.195,y1),(.426,y0),(.507,y0),(.507,y0+.014),(.427,y0+.014),(.195,y1+.014)]
            _slab(primary,'Spar scribe %d'%k+_names[h]+side,'Pewter',2,
                  [(s*x,y) for x,y in pts],h*.039,h*.044,0.)
    # The two end sections fold together before the shoulder lifts.
    outline=[(2.037,-.242),(4.013,-.242),(4.04,-.22),(4.027,-.193),
             (3.016,.553),(2.037,.553)]
    for k,(parent,origin,offset,lo,hi) in enumerate([
        (primary,a,0.,2.037,b-.006),(tip,b,.056,b+.006,4.04)]):
        def contour(poly):
            return [(s*(x-origin),y+.227) for x,y in poly]
        glyph=('%d'%k)+side
        poly=_clip(_clip(outline,0,lo,1),0,hi,-1)
        _slab(parent,'Wing core '+glyph,'Pewter',2,contour(poly),
              offset-.019,offset+.019,.004,2)
        for f in range(4):
            low,high=-.241+f*.19875,-.054+f*.19875
            cell=_clip(_clip(poly,1,low,1),1,high,-1)
            if not cell: continue
            # Shallow transverse grooves continue to the tapered edge.
            for h in _sides:
                sid=' %d'%f+_names[h]+glyph
                # Underside relief for the full stroke of the tip hinge.
                channel = cell if h > 0 else _clip(cell,0,b+(2*k-1)*.034,2*k-1)
                _slab(parent,'Flight vane'+sid,'Silver',2,contour(channel),
                      offset+h*.017,offset+h*.039,.006,2)
                cuts=[]
                for j in range(1,17):
                    u=2.039+.125*j
                    strip=_clip(_clip(channel,0,u-.003,1),0,u+.003,-1)
                    if not strip or max(y for x,y in strip)-low<.023: continue
                    # One disconnected group of fine inlaid lines per vane.
                    cuts.append(contour(strip))
                if cuts:
                    v,faces=[],[]
                    for cut in cuts:
                        start=len(v)
                        n=len(cut)
                        for z in (offset+h*.0375,offset+h*.0396):
                            v.extend((x,y,z) for x,y in cut)
                            faces.append(list(range(len(v)-n,len(v))))
                        for j in range(n):
                            l=start+j
                            r=start+(j+1)%n
                            faces.append((l,r,r+n,l+n))
                    _part(parent,'Laser lines'+sid,'Brushed',v,faces)
        # Captive knuckles stagger along the same transverse pin.
        for j in range(k,6,2):
            _sleeve(parent,'Feather joint %d'%j+side,'Brushed',1,
                    (s*(b-origin),.052+.132*j,offset-.056),.022,.032,.126,.0018,16)
            _slab(parent,'Feather web %d'%j+side,'Brushed',1,
                  [(s*(b-origin+d*(2*k-1)),offset+h) for d,h in
                   [(.015,-.032),(.031,-.059),(.063,-.053),(.063,-.012),(.025,-.012)]],
                  .001+.132*j,.102+.132*j,.003)
    # Keep the pin captive in the inboard knuckle. The other five
    # knuckles turn around it with clearance on both sides.
    _round(primary,'Spindle keeper'+side,'Brushed',1,
           (s*(b-a),.052,-.056),.024,.078,.002,16)
    _round(primary,'Outer spindle'+side,'Pewter',1,
           (s*(b-a),.384,-.056),.018,.802,.002,16)


# y, half-width, underside, crown, maximum-width line.
_face = [(-1.063,.018,.041,.088,.067),(-1.039,.039,.028,.102,.067),
        (-.88,.067,.014,.122,.067),(-.71,.087,.006,.143,.066),
        (-.578,.103,-.008,.163,.066),(-.491,.118,-.024,.187,.066),
        (-.38,.138,-.032,.216,.068),(-.227,.164,-.041,.233,.071),
        (-.106,.172,-.042,.242,.075),(.038,.174,-.035,.241,.083),
        (.131,.154,.02,.242,.122),(.254,.101,.108,.252,.172),
        (.406,.037,.222,.266,.247),(.445,.009,.25,.266,.256)]


def _cheek(y,z):
    w,b,t,m=[_lerp([(a[0],a[i]) for a in _face],y) for i in (1,2,3,4)]
    return w*max(0.,1.-((z-m)/((t-m) if z>=m else (m-b)))**2)**.5


def _head(root):
    neck=_node('Neck',root,(0,-.51,-.068))
    chin=_node('Head',neck,(0,-.852,0))
    _round(root,'Cervical axle','Pewter',0,(0,-.51,-.068),.069,.454,.006)
    _sleeve(neck,'Neck bush','Brushed',0,(0,0,0),.074,.106,.309,.005)
    _slab(neck,'Neck carrier','Brushed',0,[(-.791,-.083),(-.791,.018),(-.53,.027),
             (-.176,.081),(-.087,.081),(-.087,-.084),(-.202,-.084),
             (-.278,-.106),(-.638,-.106)],-.096,.096,.014)
    _box(neck,'Neck ridge','Silver',(0,-.419,-.106),(.085,.319,.018),.006)
    for s in _sides:
        side=_names[s]
        _slab(neck,'Cervical reveal'+side,'Pewter',0,[
              (-.697,-.031),(-.342,-.048),(-.233,-.016),(-.17,.013),
              (-.627,.013)],s*.095,s*.10,.002)
        _slab(neck,'Cervical raised line'+side,'Silver',0,[
              (-.606,-.013),(-.34,-.03),(-.279,-.008),(-.568,-.005)],
              s*.10,s*.104,.001)
    _round(neck,'Occipital hinge','Silver',0,(0,-.852,0),.049,.302,.005)
    _box(neck,'Carrier end','Brushed',(0,-.798,-.019),(.182,.088,.062),.007)
    for s in _sides:
        _round(neck,'Occipital key'+_names[s],'Pewter',0,
               (s*.152,-.852,0),.056,.012,.003,8)
        _sleeve(chin,'Crown pivots'+_names[s],'Silver',0,(s*.12,0,0),
                .053,.078,.042,.004)
        _slab(chin,'Crown yoke'+_names[s],'Pearl',0,
              [(-.076,.121),(-.054,.054),(.055,.054),(.047,.147)],
              s*.099,s*.141,.005)
    def ring(y,w,b,t,m):
        return [(w*cos(i*pi/12),y,.123+m+sin(i*pi/12)*((t-m) if i<12 else (m-b)))
                 for i in range(24)]
    _loft(chin,'Fuselage','Pearl',[ring(*row) for row in _face],.003,True)
    # A thin return beneath the bill creates the dark carved mouth.
    for i,(y, half) in enumerate([(-.779,.004),(-.751,.003)]):
        samples=[]
        for d in (y-half,y+half):
            w,b,t,m=[_lerp([(a[0],a[j]) for a in _face],d) for j in [1,2,3,4]]
            samples.append(ring(d,w+.001,b-.002,t+.002,m))
        _loft(chin,'Bill ring %d'%i,'Bright',samples,0,True)
    for s in _sides:
        side=_names[s]
        def inlay(name,mat,points,inner,outer,b=.001):
            _loft(chin,name+side,mat,[[(s*(_cheek(y,z)+offset),y,z+.123)
                  for y,z in points] for offset in (inner,outer)],b)
        # Loft a continuous tapered seam along the curved beak.
        seam=[]
        for y,lo,hi in [(-1.036,.047,.054),(-.88,.044,.052),
                         (-.71,.041,.05),(-.579,.04,.049),(-.49,.039,.048),
                         (-.405,.039,.047),(-.336,.036,.043)]:
            seam.append([(s*(_cheek(y,z)+bias),y,z+.123) for z,bias in
                         [(lo,-.004),(lo,.004),(hi,.004),(hi,-.004)]])
        _loft(chin,'Bill line'+side,'Brushed',seam,.0006)
        inlay('Facial groove','Pewter',[(-.349,.044),(-.346,.092),(-.34,.129),
              (-.323,.154),(-.326,.094),(-.338,.044)],-.003,.005,.001)
        eye=[(-.553,.103),(-.47,.151),(-.36,.181),(-.228,.181),
             (-.263,.124),(-.37,.112),(-.482,.103)]
        inlay('Orbital line','Gold',eye,-.012,.006)
        inner=[(-.526,.107),(-.467,.144),(-.358,.172),(-.245,.173),
               (-.269,.131),(-.369,.119),(-.475,.109)]
        inlay('Lens','Amber',inner,.001,.011)
        for part,mat,y,z,r,depth in [('Iris','Pewter',-.363,.144,.026,.017),
                                     ('Pupil','Carbon',-.369,.144,.017,.022),
                                     ('Eye glint','Pearl',-.373,.151,.006,.024)]:
            ellipse=[(y+r*cos(i*pi/10),z+r*sin(i*pi/10)) for i in range(20)]
            inlay(part,mat,ellipse,depth-.008,depth,.0006)


def _ramp(t,lo,hi):
    x=max(0.,min(1.,(t-lo)/(hi-lo)))
    return x*x*(3.-2.*x)


def pose(t, u=0.):
    """Independently seek the beak tuck and nested wing fold. No root edits.

    t=0 is flight, t=1 is the compact plate. u is assembly progress.
    The plate stays locked throughout its move from the yoke to the chest.
    """
    dip=_ramp(t,0.,.16)
    tuck=_ramp(t,.16,.54)
    pitch=-20.-140.*tuck
    joints['Neck'].rotation_euler.x=rad(pitch)
    joints['Head'].rotation_euler.x=rad(25.+40.*dip-89.*tuck)
    fold=_ramp(t,.54,.755)
    sweep=_ramp(t,.75,1.)
    for s in _sides:
        side=_names[s]
        joints['Wing'+side].rotation_euler.y=-s*rad(9.+170.*sweep)
        joints['Outer'+side].rotation_euler.y=s*rad(4.+176.*fold)


def build():
    """Build the visible rig in the current collection without altering its scene."""
    joints.clear()
    pods.clear()
    _palette()
    root = _node('Pterodactyl')
    _collar(root)
    _rear(root)
    _head(root)
    for s in _sides:
        _wing(root,s)
        _pod_kit(root,s)
    pose(0.,0.)
    return root

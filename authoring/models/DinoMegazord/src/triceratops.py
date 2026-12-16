"""Blue Triceratops • rigid, reversible Dino / folded / lower-leg assembly.

Coordinates: Blender +Z up, -Y toward nose, axle line at z=.85.
build() creates the geometry. pose(fold, stand) controls only the child pivots.
"""
from math import pi, sin, cos, radians, atan2, sqrt
from mathutils import Vector
import bpy
import bmesh

_ID = "Tri_"
_parts = {}
_pivots = {}
_paint = {}


def _material(key, rgb, metal, roughness, emission=0):
    c = [int(rgb[i:i + 2], 16) / 255. for i in (0, 2, 4)]
    linear = [(v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4) for v in c] + [1.]
    m = bpy.data.materials.new(_ID + key)
    m.diffuse_color = linear
    m.metallic, m.roughness = metal, roughness
    m.use_nodes = True
    b = m.node_tree.nodes.get('Principled BSDF')
    b.inputs['Base Color'].default_value = linear
    b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = roughness
    if metal < .5:
        b.inputs['Coat Weight'].default_value = .29
        b.inputs['Coat Roughness'].default_value = .19
    if emission:
        b.inputs['Emission Color'].default_value = linear
        b.inputs['Emission Strength'].default_value = emission
    _paint[key] = m


def _pivot(name, p=(0., 0., 0.), parent='chassis'):
    obj = bpy.data.objects.new(_ID + name, None)
    obj.empty_display_type = 'PLAIN_AXES'
    obj.empty_display_size = .13
    bpy.context.collection.objects.link(obj)
    _pivots[name] = Vector(p)
    if parent:
        obj.parent = _parts[parent]
        obj.location = _pivots[name] - _pivots[parent]
    _parts[name] = obj
    return obj


def _solid(name, verts, faces, color, bevel=.01, group='chassis', smooth=False):
    data = bpy.data.meshes.new(_ID + name)
    data.from_pydata([Vector(p) - _pivots[group] for p in verts], [], faces)
    data.update()
    bm = bmesh.new()
    bm.from_mesh(data)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    if smooth:
        for f in bm.faces:
            f.smooth = True
        for e in bm.edges:
            e.smooth = e.calc_face_angle(0.) < .76
    bm.to_mesh(data)
    bm.free()
    obj = bpy.data.objects.new(_ID + name, data)
    bpy.context.collection.objects.link(obj)
    obj.parent = _parts[group]
    data.materials.append(_paint[color])
    if bevel:
        mod = obj.modifiers.new("Milled edge", "BEVEL")
        mod.segments = 3 if bevel > .018 else (1 if bevel <= .005 else 2)
        # Keep the bevel below half the minimum sheet gauge so quarter
        # rounds never collapse either edge of a narrow relief or livery.
        mod.width = min(bevel, .36 * min(max(v[j] for v in verts)-min(v[j] for v in verts)
                                        for j in range(3)))
        mod.limit_method = 'ANGLE'
        mod.angle_limit = .47
        mod.harden_normals = True
        mod.use_clamp_overlap = True
        n = obj.modifiers.new("Panel normals", 'WEIGHTED_NORMAL')
        n.keep_sharp = True
    return obj


def _loft(name, rows, color, bevel=.01, group='chassis', smooth=False, closed=False):
    n = len(rows[0])
    count = len(rows)
    faces = []
    if not closed:
        faces.extend([list(reversed(range(n))), list(range(n * (count - 1), n * count))])
    for i in range(count if closed else count - 1):
        a, b = i * n, (i + 1) % count * n
        for j in range(n):
            k = (j + 1) % n
            faces.append((a + j, b + j, b + k, a + k))
    return _solid(name, [v for row in rows for v in row], faces, color, bevel, group, smooth)


def _profile(name, x1, x2, yz, color, bevel=.01, group='chassis'):
    return _loft(name, [[(x, y, z) for y, z in yz] for x in (x1, x2)], color, bevel, group)


def _box(name, ctr, dims, color, bevel=.01, group='chassis'):
    x, y, z = ctr
    a, b, c = [d / 2 for d in dims]
    return _profile(name, x - a, x + a,
                    [(y - b, z - c), (y + b, z - c), (y + b, z + c), (y - b, z + c)],
                    color, bevel, group)


def _round(name, p, direction, sections, color, group='chassis', bevel=.004, n=24):
    axis = Vector(direction).normalized()
    ex = axis.orthogonal().normalized()
    ey = axis.cross(ex)
    rings = []
    for d, r in sections:
        rings.append([Vector(p) + axis * d + (ex * cos(2 * pi * i / n) +
                      ey * sin(2 * pi * i / n)) * r for i in range(n)])
    return _loft(name, rings, color, bevel, group, True)


def _pin(name, x1, x2, y, z, r, color, bevel=.007, group='chassis', n=24):
    return _round(name, (0, y, z), (1, 0, 0), [(x1, r), (x2, r)], color, group, bevel, n)


def _Y(x):
    return (x - 490.) * .0075


def _Z(y):
    return (552. - y) * .00705


def _side(s, name, x, end, points, color, bevel=.01, group='chassis'):
    # Use the lateral photograph as a dimensioned orthographic elevation.
    return _profile(name + ('.L' if s > 0 else '.R'), s * x, s * end,
                    [(_Y(y), _Z(z)) for y, z in points], color, bevel, group)


def _tracks(s):
    def capsule(center, half, r):
        return [(center + j * half + r * cos(a + k * pi / 8), .17 + r * sin(a + k * pi / 8))
                for j, a in ((1, -pi / 2), (-1, pi / 2)) for k in range(9)]
    for label, px in (('Fore', 366), ('Hind', 633)):
        y = _Y(px)
        _profile(label + ' track', .465 * s, .77 * s, capsule(y, .397, .17), 'rubber', .012)
        _profile(label + ' track shoulder', .77 * s, .779 * s, capsule(y, .397, .151), 'slate', .004)
        _profile(label + ' recess', .779 * s, .784 * s, capsule(y, .397, .133), 'rubber', .002)
        for a in (-.39, -.126, .126, .39):
            r = .126 if abs(a) < .3 else .14
            _pin(label + ' roller', .784 * s, .798 * s, y + a, .17, r, 'tread', .005, n=18)
            _pin(label + ' arbor', .798 * s, .802 * s, y + a, .17, r * .59, 'slate', .003, n=16)
        for i in range(12):
            _box('Tread shoe', (s * .62, y + (i - 5.5) * .07, .009),
                 (.325, .044, .018), 'tread', .004)


def _badges(s):
    def glyph(name, pts):
        _side(s, name, .864, .876, pts, 'ivory', .004)
    for label, panel in (
        ('Triceratops', [(292, 466), (424, 466), (424, 510), (327, 510), (292, 494)]),
        ('Calf', [(600, 466), (705, 466), (705, 510), (600, 510)])):
        _side(s, label + ' trim', .839, .858, panel, 'slate', .009)
        mx = sum(p[0] for p in panel) / len(panel)
        mz = sum(p[1] for p in panel) / len(panel)
        _side(s, label + ' enamel', .858, .865,
              [(mx + (x - mx) * .96, mz + (z - mz) * .91) for x, z in panel], 'rubber', .004)
    glyph('Fore rune F', [(356, 485), (390, 485), (390, 489), (374, 489),
                           (374, 493), (399, 493), (407, 472), (419, 472),
                           (419, 479), (408, 503), (364, 503)])
    glyph('Fore rune T', [(296, 472), (389, 472), (389, 482), (338, 482), (338, 503),
                           (326, 502), (319, 498), (319, 481), (314, 481), (314, 496),
                           (296, 488)])
    glyph('Fore rune foot', [(344, 490), (350, 490), (356, 503), (344, 503)])
    glyph('Aft rune', [(608, 474), (697, 474), (697, 494), (673, 494), (673, 503),
                      (653, 503), (653, 486), (689, 486), (689, 482), (641, 482),
                      (641, 503), (627, 503), (627, 491), (623, 491), (618, 503), (608, 503)])


def _flank(s):
    # Outer blue wheel covers step outward in three planes.
    def arch(label,stations,paint):
        # Compound return. Vary section width along the sweep over the axle.
        sections=[]
        for pixel,roof,sill,w in stations:
            sections.append([(s*x, _Y(pixel), _Z(z)) for x,z in [
                (.343,sill), (.343,roof+10), (.35,roof+4), (.385,roof+1),
                (.41,roof), (w-.155,roof), (w-.113,roof+1), (w-.068,roof+3),
                (w-.033,roof+7), (w-.011,roof+13), (w,roof+21), (w,sill)]])
        _loft(label,sections,paint,.008,'chassis',True)
    arch('Fore shoulder', [(251,359,404,.665),(263,347,418,.686),
         (274,337,437,.701),(282,330,428,.714),(291,324,416,.726),
         (301,320,400,.734),(312,317,390,.737),(324,316,383,.738)],'blue')
    arch('Arch crown', [(326,316,383,.738),(346,316,383,.738),
        (369,318,383,.738),(390,321,383,.738),(411,325,383,.738)],'blue')
    arch('Arch taper', [(413,326,383,.737),(430,329,408,.735),
         (450,340,408,.715)],'blue')
    _side(s, 'Breast rail', .35, .68,
          [(270, 496), (270, 379), (308, 347), (417, 356), (447, 361), (447, 496)], 'deep', .035)
    _side(s, 'Leading lamp', .686, .75, [(270, 399), (273, 378), (303, 378), (303, 399)], 'steel', .009)
    _side(s, 'Top latch', .738, .747, [(333, 352), (353, 352), (353, 365), (333, 365)], 'steel', .006)
    _side(s, 'Fender', .675, .779, [(266, 459), (295, 421), (318, 393), (335, 380),
                        (407, 380), (429, 411), (439, 456)], 'deep', .017)
    _side(s, 'Fender saddle', .778, .792, [(353, 382), (406, 382), (426, 408), (353, 408)], 'blue')
    _side(s, 'Leading side skirt', .695, .84, [(265, 510), (265, 454), (345, 411), (447, 411),
                                        (447, 518), (311, 518), (286, 510)], 'blue', .022)
    _side(s, 'Fore belt line', .839, .846, [(269, 454), (353, 453), (355, 456), (269, 459)], 'deep', .002)
    for a in (0, 37):
        _side(s, 'Vent bezel', .84, .852, [(359+a, 450), (363+a, 431), (382+a, 431),
                                            (386+a, 450), (385+a, 458), (360+a, 458)], 'silver', .005)
        _side(s, 'Vent baffle', .852, .855, [(361+a, 450), (365+a, 433), (380+a, 433),
                                             (384+a, 450), (383+a, 456), (362+a, 456)], 'steel', .004)
    _side(s, 'Center skirt', .6, .79, [(448, 411), (518, 411), (534, 421),
                                        (534, 510), (448, 510)], 'azure', .024)
    _pin('Lock rivet', .789 * s, .796 * s, _Y(520), _Z(431), .029, 'silver', .004, n=12)
    _side(s, 'Rear quarter', .357, .693,
          [(511, 405), (511, 343), (574, 339), (602, 335), (611, 322), (625, 317),
           (681, 317), (681, 392), (593, 404), (567, 463), (537, 463), (537, 421)], 'blue', .021)
    _side(s, 'Rear cap', .552, .693, [(683, 316), (711, 316), (730, 353),
                                    (730, 502), (683, 502)], 'blue', .023)
    _side(s, 'Rail latch', .693, .71, [(555, 360), (592, 360), (592, 383), (555, 383)], 'steel', .011)
    _side(s, 'Return cheek', .683, .761, [(550, 473), (554, 443), (567, 416), (582, 405),
                                           (599, 401), (599, 470)], 'deep', .014)
    _side(s, 'Return cowl', .68, .799, [(601, 465), (601, 396), (665, 388),
                                         (700, 398), (714, 408), (720, 429), (720, 464)], 'blue', .017)
    _side(s, 'Tensioner', .691, .811,
          [(645, 465), (645, 426), (664, 411), (661, 390), (661, 367), (689, 367), (692, 389), (701, 398), (671, 465)], 'steel', .012)
    _side(s, 'Return lock', .811, .818, [(663, 389), (692, 389), (694, 394), (664, 394)], 'silver', .004)
    _side(s, 'Aft side skirt', .67, .84, [(536, 462), (720, 462), (720, 518), (536, 518)], 'blue', .017)
    _side(s, 'Aft belt line', .839, .848, [(545, 494), (592, 492), (592, 497), (545, 496)], 'deep', .002)
    _tracks(s)
    _badges(s)


def _carriage():
    # The heel slides out of a central tunnel. Nothing above the folded tail
    # channel extends across its swept cross-section.
    _pivot('Heel')
    _pivot('Shoe', (0,-1.8,.85))
    _pivot('Rocker', (0, -1.8, 1.354))
    _pivot('Face', (0, -1.8, .85), 'Shoe')
    _box('Backbone', (0, .653, .64), (1.32, 2.284, .465), 'deep', .043)
    _box('Belly', (0, .559, .353), (.89, 2.082, .115), 'slate', .033)
    _box('Central cradle', (0, .059, .936), (1.30, 2.50, .129), 'rubber', .027)
    _box('Tail bed', (0, -.075, 1.045), (.733, 2.75, .091), 'tread', .015)
    _box('Front transverse', (0, -1.552, 1.162), (1.22, .241, .36), 'deep', .028)
    _pin('Bridge', -.217, .217, -1.548, 1.324, .185, 'blue', .016)
    _pin('Bridge band', -.076, .076, -1.548, 1.324, .188, 'azure', .011)
    _box('Heel plunger', (0, -1.078, .452), (.621, 1.095, .611), 'deep', .039, 'Heel')
    _box('Heel shoe', (0, -1.632, .456), (.665, .036, .652), 'blue', .019, 'Heel')
    _box('Heel grip', (0, -1.658, .45), (.638, .016, .602), 'tread', .006, 'Heel')
    for k in range(-2, 3):
        _box('Grip slot', (k * .12, -1.669, .45), (.052, .006, .543), 'slate', .003, 'Heel')
    for s in (-1, 1):
        _flank(s)
        _box('Drive shaft', (s * .505, .16, 1.135), (.28, 1.72, .301), 'tread', .032)
        _box('Under rail', (s * .526, .027, .914), (.327, 3.02, .364), 'blue', .019)
        _box('Heel housing', (s * .514, -.921, .65), (.337, 1.379, .86), 'blue', .023)
        _box('Heel skin', (s * .318, -1.103, .45), (.018, .9, .49), 'steel', .009, 'Heel')
        _box('Claw carrier', (s * .61, -1.818, .27), (.368, .13, .33), 'deep', .025, 'Shoe')
        for k in range(-1, 2):
            _side(s, 'Claw', .424 + .134 * (k+1), .523 + .134 * (k+1),
                  [(225, 552), (226, 543), (227, 537), (230, 528), (236, 522),
                   (242, 518), (250, 516), (253, 521), (257, 527), (257, 552)], 'silver', .012, 'Shoe')
        # The upper shin is relieved for the moving T-Rex ankle block.
        _box('Rear insert', (s * .3875, 1.4325, 1.128), (.325, .215, .584), 'steel', .014)
        _box('Rear bearing', (s * .3875, 1.66, .985), (.325, .24, .33), 'deep', .013)
        _box('Wing bearing', (s * .591, 1.48, 1.021), (.251, .62, .48), 'blue', .017)
        _pin('Peg shoulder', s * .226, s * .51, 1.55, 1.15, .17, 'silver', .007)
        _pin('Peg collar', s * .226, s * .236, 1.55, 1.15, .134, 'slate', .004)
        _pin('Axle crown', s * .524, s * .567, 1.545, 1.148, .151, 'steel', .01)
        _side(s, 'Deck land', .369, .593,
              [(566, 339), (604, 333), (610, 330), (606, 324), (570, 330)], 'silver', .008)
        for i in range(4):
            _box('Bed rib', (s * .143, -.73 + .32 * i, 1.096), (.256, .027, .022), 'slate', .005)
        # A 2:1 rocker under the collar keeps the silver claws on the
        # floor while the lower leg turns. The two cheek links straddle
        # solid concentric bosses. Radius is half of the toe extension.
        _pin('Rocker mount', s*.338, s*.507, -1.8, 1.354, .128, 'deep', .011)
        _pin('Rocker rim', s*.331, s*.338, -1.8, 1.354, .085, 'steel', .006)
        _profile('Lift arm', s*.223, s*.329, [(-1.887,.85),(-1.88,1.354),
                (-1.847,1.447),(-1.771,1.447),(-1.714,1.382),(-1.729,.85)],
                 'blue',.018,'Rocker')
        _pin('Arm hinge', s*.221, s*.329, -1.8, 1.354, .112, 'blue', .01, 'Rocker')
        _pin('Arm runner', s*.221, s*.329, -1.8, .85, .122, 'steel', .01, 'Rocker')
        _box('Runner rail', (s*.32,-1.8,1.093), (.019,.107,.284), 'steel',.008,'Rocker')
    _box('Knee seat', (0, 1.553, .778), (.462, .478, .144), 'slate', .011)
    _box('Rear retainer', (0, 1.7875, .995), (.45, .025, .31), 'deep', .009)
    _box('Front retainer', (0, 1.315, 1.13), (.45, .02, .58), 'steel', .008)
    _box('Ankle bridge', (0,-1.81,.50), (1.163,.116,.158), 'deep',.026,'Shoe')
    _box('Foot casting', (0,-1.848,.352), (1.224,.094,.164), 'blue',.022,'Shoe')
    _box('Toe return', (0,-1.848,.224), (.92,.128,.099), 'deep',.018,'Shoe')
    for s in (-1,1):
        _profile('Ankle gusset', s*.332, s*.529, [(-1.864,.46),(-1.882,.86),
                       (-1.708,.86),(-1.733,.55)], 'blue',.014,'Shoe')
        _pin('Ankle bearing', s*.331, s*.536, -1.8,.85,.116, 'deep', .011, 'Shoe')
        _pin('Ankle face', s*.536, s*.557, -1.8,.85,.084, 'steel', .008, 'Shoe')
        _pin('Ankle button', s*.557, s*.563, -1.8,.85,.062, 'slate', .006, 'Shoe')
    _pin('Neck axle', -.219, .219, -1.8, .85, .117, 'blue', .01, 'Face')
    _box('Neck anchor',(0,-1.979,.85),(.405,.218,.159),'deep',.015,'Face')
    _pin('Bridge bearing', -.219, .219, -1.8, 1.354, .125, 'deep', .013)
    _box('Axle cradle', (0,-1.709,1.24),(.42,.257,.383),'blue',.021)
    for s in (-1,1):
        _side(s,'Shoulder return',.585,.70,
              [(248,392),(256,375),(268,377),(273,412),(285,431),
               (274,470),(261,483),(257,464),(252,430)], 'deep',.016)
        _side(s,'Cheek return',.584,.678,
              [(211,377),(226,355),(257,365),(264,384),(262,462),
               (247,475),(224,474),(218,450)], 'deep',.016,'Face')
        _side(s,'Toe housing',.706,.784, [(246,462),(255,457),(258,468),
              (260,478),(263,504),(262,527),(245,516)],'blue',.017,'Shoe')



_SHAFT_Y, _SHAFT_Z = .964, 1.494
_LENGTH = 1.98


def _tail():
    y, z = _SHAFT_Y, _SHAFT_Z
    _pivot('Tail', (0, y, z))
    _pivot('Twins', (0, y + _LENGTH, z), 'Tail')
    _pin('Hinge', -.242, .242, y, z, .156, 'slate', .006, 'Tail')
    _pin('Hinge cap', -.242, .242, y, z, .213, 'silver', .013, 'Tail')
    for s in (-1, 1):
        _pin('Hinge bearing', s*.245, s*.358, y, z, .182, 'steel', .008)
        _pin('Hinge band', s*.248, s*.268, y, z, .187, 'silver', .006)
    def row(d, width, height):
        e = min(.059, .5 * height)
        return [(x, y + d, z + dz) for x, dz in
                ((-width+e, -height), (width-e, -height), (width, -height+e),
                 (width, height-e), (width-e, height), (-width+e, height),
                 (-width, height-e), (-width, -height+e))]
    for i, steps in enumerate((
        [(.025, .236, .187), (.51, .217, .18), (.558, .21, .18)],
        [(.558, .194, .156), (.984, .171, .151), (1.21, .158, .133)],
        [(1.21, .141, .12), (1.5, .12, .106)],
        [(1.5, .11, .097), (1.81, .109, .085), (2.03, .098, .062)])):
        _loft('Tail segment %02d' % i, [row(*r) for r in steps], 'silver', .014, 'Tail')
    # Ribbed bevels on each link. The folded face reveals a dorsal U-bracket.
    _loft('Lift ridge', [row(.508, .224, .187), row(.578, .22, .18)], 'ivory', .007, 'Tail')
    for s in (-1, 1):
        _box('Socket cheek', (s*.203, y+.206, z-.195), (.058,.459,.091), 'silver', .009, 'Tail')
        _box('Socket return', (0, y+.206+s*.203, z-.195), (.356,.053,.091), 'silver', .009, 'Tail')
    _box('Socket interior', (0, y+.207, z-.188), (.352, .35, .011), 'steel', .007, 'Tail')
    _pin('Tail swivel', -.124, .124, y + _LENGTH, z, .074, 'steel', .007, 'Tail')
    for s in (-1, 1):
        p = (s * .208, y+_LENGTH, z)
        _round('Tail pod', p, (0, -1, 0),
               [(-.188,.044), (-.177,.068), (-.149,.083), (.102,.083), (.126,.087),
                (.129,.075), (.255,.066), (.348,.049), (.365,.045)], 'silver', 'Twins', .005)
        _round('Pod collar', p, (0, -1, 0), [(.094,.086), (.108,.086)], 'steel', 'Twins', .003)
        _round('Pod face', p, (0,-1,0), [(.365,.034),(.368,.034)], 'slate', 'Twins', .003)


def _frill():
    # Hard stepped frill with the raised ivory band carried around both temples.
    flank = [(.0, 1.98), (.151, 1.97), (.233, 1.93), (.237, 1.84),
             (.298, 1.806), (.37, 1.852), (.555, 1.768), (.669, 1.68),
             (.648, 1.582), (.721, 1.51), (.808, 1.51), (.915, 1.349),
             (.957, 1.174), (.902, 1.121), (.915, 1.004), (.986, .956),
             (.987, .765), (.931, .634), (.814, .582), (.766, .474),
             (.52, .402), (.26, .372), (0, .366)]
    profile = flank + [(-x, z) for x, z in reversed(flank[1:-1])]
    def section(r, y):
        return [(r*x, _Y(y) - .058*(1-z/2), 1.07 + r*(z - 1.07)) for x, z in profile]
    _loft('Parietal collar', [section(.834,207), section(.954,225), section(.945,236),
                              section(.877,242)], 'deep', .017, 'Face')
    # Upper rim is a closed band with bevels at every scallop.
    def band(r, p, d):
        return (r*p[0], _Y(d) - .058 * (1 - p[1]/2), 1.07 + r*(p[1]-1.07))
    rim = list(reversed([(-x,z) for x,z in flank[1:19]])) + flank[:19]
    _loft('Ivory frill welt', [[band(.90,p,216), band(1.,p,221), band(1.,p,235),
                              band(.912,p,235)] for p in rim], 'ivory', .009, 'Face')
    for s in (-1,1):
        # Beveled fans fan outward from the horn seats to the frill rim.
        for i, (a,b,c,d) in enumerate([
                ((.286,1.302),(.28,1.498),(.425,1.756),(.597,1.663)),
                ((.491,1.021),(.469,1.213),(.726,1.435),(.835,1.164)),
                ((.519,.749),(.57,.906),(.892,.932),(.856,.7))]):
            def plate(a,b,c,d,offset):
                return [(s*x, _Y(y)+offset, z)
                        for (x,z),y in zip((a,b,c,d), (171 if i!=2 else 178,
                                                        177 if i!=2 else 193,216,216))]
            _loft('Temple vane', [plate(a,b,c,d,-.033),plate(a,b,c,d,.069)], 'blue', .014, 'Face')


# Longitudinal stations read at the beak, eye, horn roots and rear collar.
# (profile abscissa, half beam, upper ridge line, lower jaw line)
_SKULL = [(82,.023,424,445), (88,.082,415,453), (94,.12,411,451), (110,.202,404,455),
          (132,.296,393,457), (154,.395,379,463), (170,.465,364,469),
          (191,.58,340,480), (208,.702,313,492), (225,.805,288,498)]


def _station(t):
    for p,q in zip(_SKULL,_SKULL[1:]):
        if t <= q[0]:
            k = (t-p[0])/(q[0]-p[0])
            return tuple(a+(b-a)*k for a,b in zip(p[1:],q[1:]))
    return _SKULL[-1][1:]


def _face():
    _frill()
    rows=[]
    for p,w,upper,lower in _SKULL:
        crown, jaw = _Z(upper), _Z(lower)
        z = _Z(min(438, max(421,upper+7)))
        slope = min(.152, w*.52)
        contour = [(0,crown), (slope,crown-.009), (w*.77,z+(crown-z)*.49),
                   (w*.991,z+.005), (w,z-.057), (.935*w,z-(z-jaw)*.53),
                   (.75*w,jaw+.023), (.47*w,jaw), (0,jaw)]
        rows.append([(x,_Y(p),h) for x,h in contour + [(-x,h) for x,h in reversed(contour[1:-1])]])
    _loft('Brow and beak', rows, 'blue', .009, 'Face', True)
    _loft('Mandible', [[(-w,_Y(y),_Z(b)), (w,_Y(y),_Z(b)), (w,_Y(y),_Z(a)), (-w,_Y(y),_Z(a))]
                         for y,w,a,b in [(95,.059,447,457),(107,.135,440,460),(148,.227,440,464),
                                         (184,.348,439,477),(206,.385,441,481)]], 'deep', .012, 'Face')
    # A folded inlay follows the crest from the nose to the crown. Solid
    # negative spaces sit on the same stations, preventing drifting decals.
    def crest(name, coords, paint, offset, thickness):
        rows=[]
        for px,w in coords:
            z=_Z(_station(px)[1])+offset
            rows.append([(-w,_Y(px),z-thickness),(w,_Y(px),z-thickness),
                         (w,_Y(px),z),(-w,_Y(px),z)])
        _loft(name,rows,paint,.005,'Face')
    crest('Ivory median', [(80,.024),(86,.064),(102,.102),(126,.137),(154,.175),
                           (170,.188),(191,.207),(208,.222),(225,.232)], 'ivory',.02,.038)
    crest('Crown enamel', [(178,.038),(182,.052),(196,.053),(198,.104),(200,.107),
                           (201,.182),(208,.189),(225,.205)], 'blue',.032,.018)
    crest('Central heraldry', [(132,.054),(136,.06),(150,.061),(152,.149),
                                (164,.159),(166,.114)], 'blue',.033,.018)
    for s in (-1,1):
        for label, prongs in [('Coronet',[(184,.127,.16),(187,.117,.18),
                (199,.118,.184),(203,.118,.184)]), ('Trident',[(163,.095,.151),
                (173,.118,.162),(176,.138,.156)])]:
            _loft(label, [[(s*x,_Y(a),_Z(_station(a)[1])+offset)
                       for x,offset in [(l,.013),(r,.013),(r,.032),(l,.032)]]
                       for a,l,r in prongs], 'blue',.004,'Face')
        def eye(name, data, paint, offset, depth):
            rings=[]
            for xp, top, bottom in data:
                w=_station(xp)[0]+offset
                rings.append([(s*x,_Y(xp),_Z(z)) for x,z in (
                      (w-depth,top),(w,top),(w,bottom),(w-depth,bottom))])
            _loft(name,rings,paint,.003,'Face')
        eye('Optic trim', [(107,431,435),(117,421,438),(129,417,441),(148,419,445),
             (162,420,443),(179,418,432),(194,412,414)], 'deep', .017,.051)
        eye('Ivory sclera', [(111,431,434),(119,423,436),(130,419,438),
             (147,420,442),(161,422,440),(176,421,433),(191,414,415)], 'ivory', .026,.022)
        eye('Scarlet lens', [(122,430,432),(128,422,432),(138,421,433),
             (150,422,431),(160,423,424)], 'signal', .036,.016)
        _round('Horn seat', (s*.356,_Y(179),_Z(392)), (s*.304,-.89,.325),
               [(-.094,.152),(-.016,.129),(.034,.123)], 'deep','Face',.007)
        hornbase=(s*.356,_Y(179),_Z(392))
        axis=(s*.304,-.89,.325)
        _round('Brow spike', hornbase, axis, [(-.018,.116),(.031,.121),(.17,.112),
                    (.186,.107),(.195,.108),(.277,.099),(.298,.093),(.304,.095),
                    (.495,.071),(.661,.036),(.689,.017)],'silver','Face',.003)
        for d,r in ((.183,.109),(.293,.096)):
            _round('Horn band',hornbase,axis,[(d,r+.004),(d+.01,r)],'steel','Face',.002)
    _loft('Nasal spike', [[(s*w,_Y(px),_Z(y)) for s, px, y in
                              ((-1,f,b),(1,f,b),(1,r,b),(-1,r,b))]
                           for w,f,r,b in ((.089,89,120,414),(.076,90,105,394),
                                           (.013,90,93,378))],'blue',.006,'Face')


def build():
    """Create an independent, rigid donor with named editable pivot objects."""
    _parts.clear()
    _paint.clear()
    _pivots.clear()
    for params in [
        ('blue','112E83',.21,.265),('deep','0D205D',.20,.29),
        ('azure','173D97',.22,.24),('ivory','F7F7F4',.18,.24),
        ('rubber','111621',.09,.48),('tread','202533',.22,.4),
        ('slate','3A4051',.67,.35),('silver','E0E4EA',.83,.29),
        ('steel','8A94A1',.84,.355),('signal','FF0712',.24,.21,.32)
    ]:
        _material(*params)
    root = _pivot('chassis', parent=None)
    _carriage()
    _tail()
    _face()
    # Leave a small relief for head tilt above the heel.
    for obj in tuple(_parts['Face'].children):
        if not obj.name.startswith((_ID+'Neck axle', _ID+'Neck anchor')):
            obj.location.y = -.118
    pose(0.,0.)
    return root


def pose(t,u):
    """Fold tail into its bed, then extend the heel and level the face."""
    t = min(max(float(t),0.),1.)
    u = min(max(float(u),0.),1.)
    angle=radians(31+149*t)
    _parts['Tail'].rotation_euler.x=angle
    _parts['Twins'].rotation_euler.x=-angle
    stand = pi*.5*u
    _parts['Face'].rotation_euler.x=radians(13)*u
    reach = 1.008*sin(stand)
    _parts['Shoe'].rotation_euler.x = -stand
    _parts['Shoe'].location.y = -1.8 - reach*cos(stand)
    _parts['Shoe'].location.z = .85 + reach*sin(stand)
    _parts['Rocker'].rotation_euler.x = -2*stand
    _parts['Heel'].location.y = -.978*(1-cos(stand))

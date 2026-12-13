"""Zord Studio bipedal hip. Nominal units are millimeters, with Z up.

Call assembly() to get a freestanding Hip and a dictionary of six independent
local pivots. Connect a leg at each Z pivot. All rigid detail stays attached.
"""

import math
from math import sin, cos, pi, atan2
import bpy
import bmesh
from mathutils import Vector
from hip_looks import rgba


def collection(name):
    col = bpy.data.collections.new(name)
    bpy.context.scene.collection.children.link(col)
    return col


def mat(name, role, state, overlay, metal=0.24, rough=0.32):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    m["hipRole"] = role
    m["hipGraphite"] = "#" + state
    m["hipColor"] = "#" + overlay
    bs = m.node_tree.nodes.get("Principled BSDF")
    bs.inputs["Metallic"].default_value = metal
    bs.inputs["Roughness"].default_value = rough
    m.diffuse_color = bs.inputs["Base Color"].default_value = rgba(state)
    return m


def pivot(name, col, parent=None, loc=(0, 0, 0), axis=None, limits=None):
    obj = bpy.data.objects.new(name, None)
    col.objects.link(obj)
    obj.parent = parent
    obj.location = loc
    obj.empty_display_type = "PLAIN_AXES"
    obj.empty_display_size = 1.9
    obj.lock_location = (True,) * 3
    obj.lock_scale = (True,) * 3
    if axis is not None:
        obj.lock_rotation = tuple(axis != a for a in "XYZ")
        obj["hipAxis"] = axis
    if limits:
        con = obj.constraints.new("LIMIT_ROTATION")
        con.name = "Swing stop"
        con.owner_space = "LOCAL"
        con.use_limit_y = True
        con.min_y, con.max_y = map(math.radians, limits)
        con.use_transform_limit = True
    return obj


def mesh(name, parent, loc, verts, faces, material, bevel=0.08, seg=3):
    me = bpy.data.meshes.new(name)
    me.from_pydata(verts, [], faces)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    for e in bm.edges:
        e.smooth = e.calc_face_angle(0) < math.radians(32)
    for p in bm.faces:
        p.smooth = True
    bm.to_mesh(me)
    bm.free()
    me.update()
    obj = bpy.data.objects.new(name, me)
    parent.users_collection[0].objects.link(obj)
    obj.parent = parent
    obj.location = loc
    obj.lock_location = obj.lock_rotation = obj.lock_scale = (True,) * 3
    obj.data.materials.append(material)
    if bevel:
        b = obj.modifiers.new("Rolled edge", "BEVEL")
        b.width = bevel
        b.segments = seg
        b.limit_method = "ANGLE"
        b.angle_limit = math.radians(32)
        b.use_clamp_overlap = True
        b.harden_normals = True
        w = obj.modifiers.new("Face weighted normals", "WEIGHTED_NORMAL")
        w.keep_sharp = True
        w.weight = 60
    return obj


def orient(x, y, z, a):
    return (x, y, z) if a == "Z" else ((x, z, y) if a == "Y" else (z, x, y))


def extrude(name, parent, loc, profile, d, a, material, b=0.08, bore=0):
    n = len(profile)
    v = [orient(x, y, z, a) for z in (-d / 2, d / 2) for x, y in profile]
    f = [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)]
    if bore:
        ring = [(bore * cos(atan2(y, x)), bore * sin(atan2(y, x))) for x, y in profile]
        v.extend(orient(x, y, z, a) for z in (-d / 2, d / 2) for x, y in ring)
        for i in range(n):
            j = (i + 1) % n
            f.extend(
                [
                    (i + 2 * n, j + 2 * n, j + 3 * n, i + 3 * n),
                    (i, j, j + 2 * n, i + 2 * n),
                    (i + n, j + n, j + 3 * n, i + 3 * n),
                ]
            )
    else:
        f.extend([tuple(range(n)), tuple(range(n, n * 2))])
    return mesh(name, parent, loc, v, f, material, b)


def cyl(name, parent, loc, r, d, a, material, b=0.06, bore=0, n=48, flat=None):
    profile = [
        (r * cos(i * 2 * pi / n), max(flat if flat is not None else -r, r * sin(i * 2 * pi / n)))
        for i in range(n)
    ]
    return extrude(name, parent, loc, profile, d, a, material, b, bore)


def cutrect(w, h, c):
    x = w * 0.5
    y = h * 0.5
    if not c:
        return [(-x, -y), (x, -y), (x, y), (-x, y)]
    return [
        (-x + c, -y),
        (x - c, -y),
        (x, -y + c),
        (x, y - c),
        (x - c, y),
        (-x + c, y),
        (-x, y - c),
        (-x, -y + c),
    ]


def box(name, parent, loc, dim, material, b=0.08, c=0, a="Z"):
    u, v, d = orient(*dim, a) if a != "X" else (dim[1], dim[2], dim[0])
    return extrude(name, parent, loc, cutrect(u, v, c), d, a, material, b)


def subdivided(path, count=64):
    """Add radial samples to the plate edges for a round central bore."""
    angles = {i * 2 * pi / count for i in range(count)}
    verts = [Vector(p) for p in path]
    for vtx in verts:
        ang = atan2(vtx[1], vtx[0]) % (2 * pi)
        angles = {a for a in angles if abs(atan2(sin(a - ang), cos(a - ang))) > 0.018}
        angles.add(ang)
    profile = []
    for ang in sorted(angles):
        ray = Vector((cos(ang), sin(ang)))
        for v0, v1 in zip(verts, verts[1:] + verts[:1]):
            edge = v1 - v0
            if abs(ray.cross(edge)) < 1e-7:
                continue
            t = v0.cross(edge) / ray.cross(edge)
            if t < 0:
                continue
            frac = (t * ray - v0).dot(edge) / edge.length_squared
            if -0.00001 <= frac <= 1.00001:
                profile.append(tuple(t * ray))
                break
    return profile


def assembly(parent=None, scale=1.0):
    """Add a centered, neutral joint and report its mount and attachment nodes.

    Set scale to the desired center-to-center spacing divided by 28.
    The left side is positive X. Y is the local swing on each X barrel.
    """
    beam = mat("01 • Crossmember", "center", "82929B", "D7383E")
    post = mat("01 • Spine boss", "center", "697C87", "CA2730")
    roll = mat("02 • X trunnion", "X", "425665", "245CCD")
    rollrim = mat("02 • X thrust flange", "X", "657985", "4679DC")
    axle = mat("03 • Y spindle", "Y", "5E747D", "19AE65")
    axlerim = mat("03 • Y shoulder", "Y", "87989E", "47C080")
    yoke = mat("04 • Clevis", "housing", "586B79", "8F43AE")
    shield = mat("04 • Bearing cover", "housing", "637988", "A24BBB")
    peg = mat("05 • Leg tenon", "Z", "546B78", "586579")
    head = mat("05 • Thigh bearing", "Z", "8C9CA1", "93A3AF")
    seal = mat("06 • Dry gasket", "trim", "202C36", "1D2734", 0.05, 0.44)
    steel = mat("06 • Stainless", "trim", "B8C4CE", "C1CBD1", 0.87, 0.295)
    index = mat("06 • Alignment paint", "trim", "E5EEF0", "F5F2DD", 0.03, 0.375)

    col = collection("01 · Pelvic beam")
    root = pivot("Hip", col, parent)
    root.scale = (scale,) * 3
    joints = {}

    root["description"] = (
        "Paired hip master. The positive X side is the machine’s left. All three axes use local units."
    )
    box("Center • crown beam", root, (0, 0, 0), (15.6, 5.1, 4.8), beam, 0.22, 0.72, "X")
    cyl("Center • receiver", root, (0, 0, 1.97), 3.45, 8.65, "Z", post, 0.18, 2.18)
    cyl("Center • neck base", root, (0, 0, 2.44), 3.52, 0.48, "Z", beam, 0.075, 2.18)
    cyl("Center • receiver lip", root, (0, 0, 6.04), 3.51, 0.73, "Z", post, 0.11, 2.18)
    cyl("Center • well", root, (0, 0, 2.7), 2.225, 0.24, "Z", seal, 0.04)
    cyl("Center • bushing", root, (0, -3.13, 0.18), 2.17, 1.36, "Y", post, 0.13)
    cyl("Center • gasket", root, (0, -3.82, 0.18), 1.74, 0.23, "Y", seal, 0.04)
    cyl("Center • retainer", root, (0, -3.99, 0.18), 1.54, 0.43, "Y", steel, 0.11, 0.68)
    cyl("Center • cap socket", root, (0, -4.035, 0.18), 0.78, 0.37, "Y", steel, 0.04, 0.5, 6)
    for s, side in [(1, "L"), (-1, "R")]:
        col = collection(("02 · Left" if s == 1 else "03 · Right") + " • " + side)

        def nm(label):
            return label + "." + side

        X = pivot("Hip_X." + side, col, root, (s * 14, 0, 0), "X")
        Y = pivot("Hip_Y." + side, col, X, (0, 0, 0), "Y", (-95, 15) if s == 1 else (-15, 95))
        Z = pivot("Thigh_Z." + side, col, Y, (0, 0, -9.75), "Z")
        joints.update({nm("X"): X, nm("Y"): Y, nm("Z"): Z})
        cyl(nm("Beam • shoulder"), root, (s * 7.88, 0, 0), 2.48, 0.6, "X", post, 0.07)
        cyl(nm("Beam • bearing"), root, (s * 8.24, 0, 0), 2.19, 0.34, "X", seal, 0.04)
        cyl(nm("Beam • pin"), root, (s * 8.93, 0, 0), 1.56, 1.94, "X", steel, 0.055)
        cyl(nm("Beam • pin keeper"), root, (s * 9.56, 0, 0), 1.866, 0.35, "X", steel, 0.04)
        cyl(nm("Roll • barrel"), X, (0, 0, 0), 4.04, 5.32, "Y", roll, 0.14, 1.74, 64)
        # Turned axle with a groove captive under a two-piece sleeve.
        cyl(nm("Roll • sleeve"), X, (-s * 5.0825, 0, 0), 2.37, 0.855, "X", roll, 0.075, 1.63)
        cyl(nm("Roll • groove"), X, (-s * 4.447, 0, 0), 2.37, 0.577, "X", roll, 0.05, 1.96)
        cyl(nm("Roll • stop"), X, (-s * 3.6725, 0, 0), 2.37, 1.035, "X", roll, 0.07, 1.63)
        cyl(nm("Roll • collar"), X, (-s * 5.17, 0, 0), 2.457, 0.54, "X", rollrim, 0.08, 1.63)
        cyl(nm("Swing • through pin"), Y, (0, 0, 0), 1.67, 8.46, "Y", axle, 0.065)
        profile = subdivided(
            [
                (-4.62, -8.78),
                (4.62, -8.78),
                (5.24, -8.16),
                (5.24, 1.28),
                (3.95, 2.61),
                (2.61, 3.12),
                (-2.61, 3.12),
                (-3.95, 2.61),
                (-5.24, 1.28),
                (-5.24, -8.16),
            ]
        )
        for sy, label in [(-1, "front"), (1, "rear")]:
            cyl(nm("Roll • thrust " + label), X, (0, sy * 2.748, 0), 3.39, 0.235, "Y", seal, 0.035, 1.74)
            extrude(nm("Clevis • " + label), Y, (0, sy * 3.65, 0), profile, 1.43, "Y", yoke, 0.145, 1.76)
            cyl(nm("Swing • seat " + label), Y, (0, sy * 4.405, 0), 2.895, 0.183, "Y", seal, 0.035, 1.77)
            cyl(nm("Swing • cap " + label), Y, (0, sy * 4.445, 0), 2.68, 0.65, "Y", axle, 0.11)
            cyl(
                nm("Swing • bearing " + label),
                Y,
                (0, sy * 4.788, 0),
                2.22,
                0.245,
                "Y",
                axlerim,
                0.055,
                1.71,
            )
            cyl(nm("Swing • recess " + label), Y, (0, sy * 4.767, 0), 0.98, 0.16, "Y", seal, 0.05, n=32)
            cyl(
                nm("Swing • hex " + label),
                Y,
                (0, sy * 4.843, 0),
                0.86,
                0.215,
                "Y",
                steel,
                0.048,
                0.48,
                6,
            )
            # The cross-seam lands on the lower thrust bearing cover.
            outline = [
                (-4.83, -7.26),
                (-4.13, -6.65),
                (-2.75, -6.65),
                (-2.32, -7.03),
                (2.32, -7.03),
                (2.75, -6.65),
                (4.13, -6.65),
                (4.83, -7.26),
                (4.83, -8.00),
                (4.42, -8.41),
                (-4.42, -8.41),
                (-4.83, -8.00),
            ]
            extrude(
                nm("Clevis • rebate " + label), Y, (0, sy * 4.37, 0), outline, 0.083, "Y", seal, 0.035
            )
            inset = [(x * 0.977, -7.55 + (z + 7.55) * 0.855) for x, z in outline]
            extrude(
                nm("Clevis • plate " + label), Y, (0, sy * 4.449, 0), inset, 0.137, "Y", shield, 0.065
            )
            box(
                nm("Clevis • index " + label),
                Y,
                (0, sy * 4.507, -7.72),
                (0.56, 0.07, 0.55),
                steel,
                0.032,
            )
        # A saddle closes the exposed outside wall, leaving room for the barrel.
        saddle = [
            (4.225, -0.43),
            (4.99, -0.43),
            (5.175, -0.76),
            (5.175, -5.57),
            (3.74, -5.57),
            (3.74, -2.38),
        ]
        extrude(
            nm("Clevis • outer saddle"),
            Y,
            (0, 0, 0),
            [(s * x, z) for x, z in saddle],
            6.25,
            "Y",
            yoke,
            0.13,
        )
        extrude(
            nm("Clevis • bridge"),
            Y,
            (0, 0, -6.845),
            subdivided(cutrect(10.3, 6.65, 0.58)),
            3.87,
            "Z",
            yoke,
            0.16,
            2.20,
        )
        cyl(nm("Clevis • bearing"), Y, (0, 0, -9.08), 4.04, 0.91, "Z", shield, 0.10, 2.20)
        cyl(nm("Clevis • seal"), Y, (0, 0, -9.548), 3.68, 0.21, "Z", seal, 0.04, 2.2)
        cyl(nm("Thigh • neck"), Z, (0, 0, 2.69), 2.12, 5.56, "Z", peg, 0.075)
        cyl(nm("Thigh • retention"), Z, (0, 0, 5.135), 2.89, 0.46, "Z", head, 0.065)
        cyl(nm("Thigh • turntable"), Z, (0, 0, -0.39), 3.47, 0.812, "Z", head, 0.115)
        cyl(nm("Thigh • spigot"), Z, (0, 0, -3.49), 1.97, 5.68, "Z", peg, 0.105, flat=-1.65)
        cyl(nm("Thigh • keeper"), Z, (0, 0, -6.44), 1.692, 0.65, "Z", seal, 0.05)
        cyl(nm("Thigh • bead"), Z, (0, 0, -7.39), 1.98, 1.49, "Z", head, 0.2, flat=-1.65)
        box(nm("Thigh • key"), Z, (0, -1.65, -3.23), (0.49, 0.075, 3.24), index, 0.035)
        box(nm("Thigh • datum"), Z, (0, -3.446, -0.39), (0.55, 0.09, 0.51), index, 0.035)

    return root, joints

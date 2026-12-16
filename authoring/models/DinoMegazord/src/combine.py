"""Five rigid donors, two latches and one continuous 24 fps assembly.

Use build(), then pose(frame) for random access or bake() for editable keys.
Blender world coordinates use +Z up and -Y forward. Positive X is robot left.
"""
from math import radians, cos, sin, pi
from pathlib import Path
import sys

import bpy
from mathutils import Matrix, Vector, Quaternion

HERE = str(Path(__file__).resolve().parent)
if HERE not in sys.path:
    sys.path.insert(0, HERE)

import triceratops
import saber
import trex
import mastodon
import ptera

START, END, FPS = 1, 624, 24
MARKERS = {
    1: "Dinozords",
    12: "Release Mammoth head",
    26: "Fold legs, tails and wings",
    84: "Approach back",
    118: "Back latch",
    149: "Align knee pins",
    168: "Knee lock",
    186: "Mount Pterodactyl",
    210: "Mount shield",
    236: "Attack Tank",
    264: "Uncouple accessories",
    322: "Stand",
    420: "Open chest",
    440: "Forearm turnover",
    468: "Seat Tyrannosaurus head",
    500: "Horn lock",
    532: "Chest hook",
    552: "Upper latches",
    562: "Shoulder mounts",
    606: "Set hand grips",
    616: "Megazord",
}
SIDES = (-1, 1)
# Measured local pivots shared by the Tiger and the Triceratops.
HALF_TRACK = 1.14
ANKLE = Vector((0, -1.8, .85))
SOCKET = Vector((0, 1.55, 1.15))
PTE_HOOK = Vector((0, 1.27, .66))
POD_BIND = {}
ROOTS = {}
PARTS = []
STOW = -14.
V = Vector


def ease(f, start, end):
    x = max(0., min(1., (f - start) / (end - start)))
    return x * x * (3 - 2 * x)


def rx(a):
    return Quaternion((1, 0, 0), radians(a))


def block(position, rotation=0):
    """Return a rigid transform from a position and either X degrees or quaternion."""
    if isinstance(position, Matrix):
        return position.copy()
    q = rotation if isinstance(rotation, Quaternion) else rx(rotation)
    return Matrix.LocRotScale(V(position), q, None)


def mix(a, b, t, arc=(0., 0., 0.)):
    if t <= 0:
        return a.copy()
    if t >= 1:
        return b.copy()
    return block(a.translation.lerp(b.translation, t) + V(arc) * (4 * t * (1-t)),
                 a.to_quaternion().slerp(b.to_quaternion(), t))


def shift(base, offset):
    out = base.copy()
    out.translation += V(offset)
    return out


def locate(obj, matrix):
    # Set the local transform directly. This works without a dependency graph
    # evaluation per frame, and leaves each donor's original fixed scale alone.
    obj.location = matrix.translation
    obj.rotation_mode = 'QUATERNION'
    obj.rotation_quaternion = matrix.to_quaternion()


def _sword():
    """One-piece transform for the silver accessory shown on sheet 1."""
    root = bpy.data.objects.new("Power Sword", None)
    bpy.context.collection.objects.link(root)
    root.empty_display_size = .16

    def metal(name, color, m, rough):
        mat = bpy.data.materials.new("Sword • " + name)
        mat.use_nodes = True
        mat.diffuse_color = (*color, 1.)
        shader = mat.node_tree.nodes.get("Principled BSDF")
        for slot, value in (("Base Color", mat.diffuse_color), ("Metallic", m), ("Roughness", rough)):
            shader.inputs[slot].default_value = value
        return mat

    chrome = metal("Polished edge", (.76, .80, .86), .92, .22)
    steel = metal("Brushed flats", (.47, .53, .61), .87, .32)
    dark = metal("Relief", (.065, .08, .115), .8, .34)
    silver = metal("Satin pommel", (.31, .33, .37), .73, .37)
    enamel = metal("Ruby enamel", (.52, .007, .014), .35, .21)

    def solid(name, vertices, faces, palette, slots, bevel):
        mesh = bpy.data.meshes.new("Sword • " + name)
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        for mat in palette:
            mesh.materials.append(mat)
        for poly, slot in zip(mesh.polygons, slots):
            poly.material_index = slot
        obj = bpy.data.objects.new(mesh.name, mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = root
        if bevel:
            b = obj.modifiers.new("Rolled edge", "BEVEL")
            b.width, b.segments = bevel, 2
            b.limit_method = 'ANGLE'
            b.angle_limit = .32
            b.harden_normals = True
            obj.modifiers.new("Face normals", "WEIGHTED_NORMAL").keep_sharp = True
        return obj

    def loft(name, loops, palette, slots, bevel=.004):
        n = len(loops[0])
        verts = sum(loops, [])
        faces = [tuple(reversed(range(n)))]
        ids = [0]
        for k in range(len(loops)-1):
            for i in range(n):
                a, b = k*n+i, k*n+(i+1) % n
                faces.append((a, b, b+n, a+n))
                ids.append(slots[k % len(slots)][i % len(slots[k % len(slots)])])
        faces.append(tuple(range(len(verts)-n, len(verts))))
        return solid(name, verts, faces, palette, ids+[0], bevel)

    def circle(z, r, count=20):
        return [(r*cos(2*pi*i/count), r*sin(2*pi*i/count), z) for i in range(count)]

    grip = [(-.86,.057),(-.83,.068),(-.75,.068),(-.715,.062),(-.67,.062),
            (-.645,.066),(.50,.066),(.53,.085),(.62,.085),(.67,.132),(.75,.132)]
    loft("Grip", [circle(z,r) for z,r in grip],
         [steel, silver, dark], [[i] for i in (0,1,0,1,0,2,0,1,0,0)])
    for i in range(12):
        z = -.612 + .096*i
        loft(f"Grip ring {i+1:02d}", [circle(z,.0677),circle(z+.018,.0677)], [silver], [[0]], .001)
    # A shallow center step and separated polished bevels carry a highlight
    # along the full taper. Loops are CCW as seen from above.
    shape = [(-1,0),(-.66,-.57),(-.22,-.70),(-.15,-.60),(0,-1),(.15,-.60),
             (.22,-.70),(.66,-.57),(1,0),(.66,.57),(.22,.70),(.15,.60),
             (0,1),(-.15,.60),(-.22,.70),(-.66,.57)]
    stations = [(.67,.20,.092),(.79,.52,.092),(.95,.465,.087),(1.26,.304,.075),
                (1.68,.216,.069),(2.10,.196,.063),(4.51,.108,.044),(4.95,.062,.031),(5.22,.006,.006)]
    loft("Fluted spine", [[(x*w,y*d,z) for x,y in shape] for z,w,d in stations],
         [chrome,steel,dark], [[0,1,2,0,0,2,1,0]*2], .002)
    for side in SIDES:
        # Swept prongs flanking the forged center.
        star = [(.04,.69),(.27,.63),(.52,.55),(.48,.78),(.32,1.04),
                (.17,1.24),(.23,.93),(.35,.70),(.20,.73)]
        star = [(x*side,z) for x,z in star]
        if side < 0:
            star.reverse()
        n = len(star)
        verts = [(x,y,z) for y in (-.075,.075) for x,z in star]
        faces = [tuple(range(n)),tuple(reversed(range(n,n*2)))]
        faces += [(i,i+n,(i+1)%n+n,(i+1)%n) for i in range(n)]
        solid(("Left" if side>0 else "Right")+" fin",verts,faces,[steel,chrome],[0,0]+[1]*n,.013)
    for s in SIDES:
        for label, w, y, surface in (("Bezel",.163,.084,chrome),("Core",.120,.103,enamel)):
            z = .862
            verts = [(x,s*(y+d),z+h) for d in (-.017,.010)
                     for x,h in ((0,-1.16*w),(w,0),(0,1.42*w),(-w,0))]
            faces = [(0,1,2,3),(7,6,5,4)]+[(i,i+4,(i+1)%4+4,(i+1)%4) for i in range(4)]
            if s<0:
                faces=[tuple(reversed(f)) for f in faces]
            solid(label+str(s),verts,faces,[surface],[0]*6,.009)
    return root


def _sockets():
    """Twin carriers align when the treads meet and nest along the inside of each calf."""
    import bmesh
    steel = bpy.data.materials["Sword • Satin pommel"]
    edge = bpy.data.materials["Sword • Polished edge"]
    black = bpy.data.materials["Sword • Relief"]

    def solid(parent, name, at, dims, material, angle=0., pin=False):
        bm = bmesh.new()
        if pin:
            bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=24,
                radius1=dims[1]/2, radius2=dims[1]/2, depth=dims[0],
                matrix=Matrix.Rotation(pi / 2, 4, "Y"))
        else:
            bmesh.ops.create_cube(bm,size=1.,matrix=Matrix.Diagonal(V((*dims,1))))
        bmesh.ops.bevel(bm,geom=list(bm.edges),offset=min(.014,min(dims)*.18),
                        profile=.5,segments=2,affect='EDGES')
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        mesh.materials.append(material)
        obj = bpy.data.objects.new(name,mesh)
        bpy.context.collection.objects.link(obj)
        obj.parent = parent
        obj.location = at
        obj.rotation_euler.x = radians(angle)

    carriers = []
    for side in SIDES:
        p = ROOTS['triceratops'] if side>0 else saber.chassis
        unit = 'Tri_' if side>0 else 'Sab_'
        at = V((side*(.126-HALF_TRACK),-1.02,1.18))
        pivot = bpy.data.objects.new(unit+'Hook cradle',None)
        bpy.context.collection.objects.link(pivot)
        pivot.parent = p
        pivot.empty_display_size = .07
        pivot.location = at
        carriers.append(pivot)
        solid(p,unit+'Cradle axle',at+V((side*.124,0,0)),(.39,.148,.148),steel,pin=True)
        solid(p,unit+'Stake',at+V((side*.233,0,0)),(.155,.247,.232),black)
        solid(pivot,unit+'Bushing',(0,0,0),(.116,.202,.202),edge,pin=True)
        solid(pivot,unit+'Carrier stem',(0,0,.86),(.086,.135,1.605),black)
        solid(pivot,unit+'Cradle sleeve',(0,0,.43),(.106,.168,.656),steel)
        solid(pivot,unit+'Sleeve lip',(0,0,.751),(.116,.187,.072),edge)
        center=V((0,0,1.74))
        solid(pivot,unit+'Slide cheek',center,(.112,.26,.277),black,-18)
        for i in SIDES:
            dv=rx(-18)@V((-side*.082,0,i*.098))
            solid(pivot,unit+'Retaining flange',center+dv,(.054,.25,.055),steel,-18)
    # The bird's ventral surface faces outward. The lower catch slides from
    # the pelvis first, followed by the two stops on the folded wrists.
    torso = ROOTS['trex']
    def mechanism(name, parent):
        ob = bpy.data.objects.new('Rex_'+name, None)
        bpy.context.collection.objects.link(ob)
        ob.parent = parent
        ob.empty_display_size = .06
        return ob

    solid(torso,'Rex_Buckle foot',(0,-.742,3.268),(.69,.243,.359),black)
    solid(torso,'Rex_Buckle edge',(0,-.843,3.268),(.65,.056,.315),steel)
    stem = mechanism('Buckle slide',torso)
    latch = mechanism('Buckle latch',stem)
    solid(stem,'Rex_Buckle slide',(0,-.931,3.268),(.584,.355,.264),black)
    solid(latch,'Rex_Buckle tongue',(0,-1.228,3.268),(.527,.377,.208),steel)
    solid(latch,'Rex_Lower clasp',(0,-1.3817,3.329),(.66,.130,.282),black)
    solid(latch,'Rex_Lower clasp lip',(0,-1.344,3.177),(.56,.14,.039),edge)
    # Find both wrist coordinate frames in the latched pose once. The
    # sockets then travel with the original hands through all three modes.
    trex.pose(1,1,1)
    bpy.context.view_layer.update()
    for side in SIDES:
        label = 'L' if side>0 else 'R'
        wrist = next(o for o in torso.children_recursive if o.name.endswith('_Wrist'+label))
        mount = mechanism('Tang socket '+label,wrist)
        mount.matrix_basis = wrist.matrix_world.inverted() @ torso.matrix_world
        solid(mount,'Rex_Tang beam',(side*1.375,-1.234,4.897),(.437,.161,.178),black)
        solid(mount,'Rex_Tang face',(side*1.535,-1.3567,4.914),(.182,.120,.149),steel)
    return carriers,stem,latch


def build():
    """Build in a fresh scene. Retain model data, materials and hierarchy."""
    global PARTS, CARRIERS, BUCKLE, CLASP, SHIELD_HOME
    old = set(bpy.context.scene.objects)
    ROOTS.clear()
    for key, module in (("trex",trex),("mastodon",mastodon),("triceratops",triceratops),
                        ("saber",saber),("ptera",ptera)):
        ROOTS[key] = module.build()
    ROOTS["shield"] = mastodon.shield()
    ROOTS["sword"] = _sword()
    CARRIERS, BUCKLE, CLASP = _sockets()
    for s in SIDES:
        POD_BIND[s] = ptera.pod(s).matrix_basis.copy()
    SHIELD_HOME = block((5.25,5.41,0)) @ block(mastodon.shield_home())
    PARTS = [o for o in bpy.context.scene.objects if o not in old]
    scene = bpy.context.scene
    scene.frame_start, scene.frame_end, scene.render.fps = START, END, FPS
    scene.render.fps_base = 1
    for frame, label in MARKERS.items():
        scene.timeline_markers.new(label, frame=frame)
    pose(START)
    bpy.context.view_layer.update()
    return ROOTS


def base_at(side, approach, stand):
    """Keep the front hinge planted while the two tail sockets rise."""
    angle = rx(90*stand)
    anchor = V((side*(HALF_TRACK+1.9*(1-approach)), -3.2*(1-approach), .85))
    return block(anchor - angle @ ANKLE, angle)


def _shield(f, carrier):
    home = SHIELD_HOME
    if f < 38:
        return shift(home, (0, -1.16*ease(f,12,38), .46*ease(f,20,38)))
    away = block((5.25,-2.05,4.2))
    if f < 74:
        return mix(shift(home,(0,-1.16,.46)),away,ease(f,38,74),(.35,0,.3))
    tank = block((0,.78,2.92),-18)
    safe = shift(tank,rx(-18) @ V((0,-2.58,0)))
    if f < 165:
        return away
    if f < 190:
        return mix(away,safe,ease(f,165,190),(0,-1,.16))
    if f < 264:
        return mix(safe,tank,ease(f,190,210))
    if f < 282:
        return mix(tank,safe,ease(f,264,282))
    off = block((5.5,-3.,5.),-5)
    if f < 322:
        return mix(safe,off,ease(f,282,322),(0,-.89,.8))
    if f < 558:
        return off
    held = carrier @ mastodon.shield_held()
    close = shift(held, held.to_quaternion() @ V((0,-1.35,0)))
    if f < 590:
        return mix(off,close,ease(f,558,590),(0,-.35,.6))
    return mix(close,held,ease(f,590,606))


def _sword_path(f, carrier):
    parked = block((STOW,-3.,4.),15)
    if f < 533:
        return parked
    held = carrier @ mastodon.sword_held()
    above = shift(held,held.to_quaternion() @ V((0,0,1.67)))
    if f < 580:
        return mix(parked,above,ease(f,533,580),(0,-1.3,2.5))
    return mix(above,held,ease(f,580,604))


def _plate(f, body, carrier):
    # Stage the plate off the left shoulder to expose the chest hinge and helmet.
    # Catch the lower hook first, then seat the two upper latches together.
    flight = block((-1.,-.6,8.7),-7)
    clear = block((-1.7,-2.4,9.6),-16)
    if f < 99:
        return mix(flight,clear,ease(f,24,99),(0,0,.6))
    saddle = carrier @ V(mastodon.saddle())
    pitch = carrier.to_quaternion() @ rx(-180.)
    tank = block(saddle-pitch@PTE_HOOK,pitch)
    high = shift(tank,(0,0,1.8))
    if f < 164:
        return mix(clear,high,ease(f,99,164),(-1,0,.68))
    if f < 264:
        return mix(high,tank,ease(f,164,186))
    if f < 287:
        return mix(tank,high,ease(f,264,287))
    forward = block((4.65,-3.85,12.15),-106)
    if f < 322:
        return mix(high,forward,ease(f,287,322),(0,0,1.65))
    if f < 487:
        return forward
    chest_center = V((0,-2.110,4.60))
    fulcrum = PTE_HOOK + V((0,.07,0))
    target = body @ (chest_center + rx(-90)@fulcrum)
    pitch = rx(-66-24*ease(f,532,552))
    seating = block(target-pitch@fulcrum,pitch)
    return mix(forward,seating,ease(f,487,532),(.40,-.82,-1.16))


def _pod(f, s, plate, carrier):
    home = plate @ POD_BIND[s]
    if f < 110:
        return home
    clear = block((s*4.32,-3.5,6.5))
    if f < 152:
        return mix(shift(home,plate.to_quaternion()@V((0,0,-.82*ease(f,110,126)))),clear,ease(f,126,152))
    wrist = block(carrier @ V(mastodon.wrist(s)) + V((0,-.1751,0)))
    front = shift(wrist,(0,-1.5,0))
    if f < 208:
        return mix(clear,front,ease(f,172,208),(s*.6,0,-.3))
    if f < 264:
        return mix(front,wrist,ease(f,208,236))
    if f < 284:
        return mix(wrist,front,ease(f,264,284))
    standby = block((s*4.48,.65,8.35),-90)
    if f < 322:
        return mix(front,standby,ease(f,284,322),(s*1.45,-.5,.45))
    if f < 500:
        return standby
    seat = block(carrier @ V(mastodon.pad(s)) + V((0,0,.1751)),-90)
    above = shift(seat,(0,0,1.15))
    if f < 537:
        return mix(standby,above,ease(f,500,537),(s*.5,0,.78))
    return mix(above,seat,ease(f,537,562))


def pose(frame):
    """Exact direct evaluation in any order, with no inherited playback state."""
    f = float(frame)
    stand = ease(f,322,420)
    track = ease(f,74,149)
    fly = ease(f,26,94)
    pull = ease(f,20,84)
    head = ease(f,420,500)
    arms = ease(f,426,491)
    fan = ease(f,34,95)
    pitch = trex.TILT*pull*(1-stand)
    triceratops.pose(ease(f,20,74),stand)
    saber.pose(ease(f,17,81),stand)
    trex.pose(pull,stand,head)
    mastodon.pose(fan,arms,radians(pitch)*fan,ease(f,44,101),ease(f,606,616))
    ptera.pose(fly,head)

    BUCKLE.location.y = .235*(1-ease(f,493,512))
    CLASP.location.y = .251*(1-ease(f,507,526))
    for pivot in CARRIERS:
        pivot.rotation_euler.x = radians(-90*(1-ease(f,96,145)+ease(f,284,320)))

    left, right = (base_at(s,track,stand) for s in (1,-1))
    socket = base_at(0,1,stand) @ SOCKET
    q = rx(pitch)
    landed = block(socket - q @ V(trex.offset(pull,stand)),q)
    rest = block((0,4.1,1.098))
    hover = shift(landed,(0,0,1.67))
    body = mix(rest,hover,ease(f,20,84),(0,.15,.56)) if f<84 else mix(hover,landed,ease(f,132,168))
    docked = body @ block(mastodon.DOCK)
    home = block((5.25,5.41,0))
    high = shift(docked,(0,3.84,1.7))
    if f<87:
        carrier = mix(home,high,ease(f,34,87),(2.12,2.15,1.58))
    else:
        carrier = mix(high,docked,ease(f,87,118))
    plate = _plate(f,body,carrier)
    shield = _shield(f,carrier)
    sword = _sword_path(f,carrier)

    transforms = dict(trex=body,mastodon=carrier,ptera=plate,triceratops=left,
                      saber=right,shield=shield,sword=sword)
    for name, matrix in transforms.items():
        locate(ROOTS[name],matrix)
    for side in SIDES:
        locate(ptera.pod(side),plate.inverted() @ _pod(f,side,plate,carrier))
    return transforms


def _static_span(values, tol=1.e-6):
    lo, hi = min(values),max(values)
    return hi-lo <= tol


def _sample_keys(values, tol=1.e-6):
    """Keep both ends of holds. Preserve every frame of actual motion."""
    select = [0]
    for i in range(1,len(values)-1):
        if abs(values[i]-values[i-1])>tol or abs(values[i]-values[i+1])>tol:
            select.append(i)
    select.append(len(values)-1)
    return select


def bake():
    """Write ordinary local location and rotation curves to the moving parts.

    No drivers or Python callbacks are required when opening the result.
    Repeated calls update the same collection of parts.
    """
    if not ROOTS:
        raise RuntimeError("Call build() first")
    tracks = {}
    for obj in PARTS:
        if obj.animation_data and obj.animation_data.action:
            obj.animation_data_clear()
        rotation = {'QUATERNION':'rotation_quaternion',
                    'AXIS_ANGLE':'rotation_axis_angle'}.get(obj.rotation_mode,'rotation_euler')
        tracks[obj] = (rotation,[],[])
    for frame in range(START,END+1):
        pose(frame)
        for obj,(path,loc,rot) in tracks.items():
            loc.append(tuple(obj.location))
            q = getattr(obj,path)
            if path=='rotation_quaternion':
                q = q.copy()
                if rot and q.dot(Quaternion(rot[-1])) < 0:
                    q.negate()
            elif path=='rotation_euler' and rot:
                q = q.copy()
                q.make_compatible(type(q)(rot[-1],q.order))
            rot.append(tuple(q))
    pose(START)
    count = 0
    for obj,(rotation,loc,rot) in tracks.items():
        action = None
        for path,table in (('location',loc),(rotation,rot)):
            # Keep a constant quaternion coefficient in sync with any sign flip.
            setattr(obj,path,table[0])
            for channel, values in enumerate(zip(*table)):
                if _static_span(values):
                    continue
                if action is None:
                    action = bpy.data.actions.new("Assemble · "+obj.name)
                    obj.animation_data_create().action = action
                indices = _sample_keys(values)
                curve = action.fcurves.new(path,index=channel,action_group="Rigid motion")
                curve.keyframe_points.add(len(indices))
                curve.keyframe_points.foreach_set('co',[v for i in indices for v in (START+i,values[i])])
                for key in curve.keyframe_points:
                    key.interpolation = 'LINEAR'
                curve.update()
                count += 1
    bpy.context.scene.frame_set(START)
    return count

"""Fit the three-axis bipedal master and its six live bearings to Red Ape.

The master’s +X side is Ape's +u (R). Its X/Y/Z axes become local
+Y/+X/-Z in the inverted arm bind frame. Only the initial machining
uses a unit conversion. All carriers and their children retain unit scale.
"""
import bpy
from mathutils import Vector
import bmesh
import kit, edition, master_hip
from ape import xyz, profile, drum, q, stamp

HEIGHT = 1.625


def center():
    # Match both the satin thigh and the center of its telescoping race.
    return .346 * (.846 if edition.modern else 1.)


def _stock(o):
    # Preserve the master dimensions when the standard plates are tapered.
    o['hip_stock'] = True
    return o


def _cartridge(root, stance):
    """Re-house the original master in the same bind space as the leg shells."""
    frame, pivots = master_hip.assembly()
    pitch = center()
    unit = pitch / 14.
    carrier = kit.joint(root, 'Ape / pelvic beam', xyz(0, 0, HEIGHT))
    mount = {frame: carrier}
    for s,side,source in ((1, 'R', 'L'), (-1, 'L', 'R')):
        axis = xyz(s*pitch, 0, HEIGHT)
        shoulder = kit.joint(carrier, 'Ape / hip pitch '+side, axis)
        stirrup = kit.joint(shoulder, 'Ape / hip spread '+side, axis,
                             rot=(-s*stance,0,0), interval=(.04,.46))
        endpoint = xyz(s*pitch, 0, HEIGHT + pivots['Z.'+source].location.z*unit)
        thigh = kit.joint(stirrup, 'Ape / hip '+side, endpoint)
        for original, target in zip('XYZ', (shoulder,stirrup,thigh)):
            mount[pivots[original+'.'+source]] = target

    finishes = {'Crossmember':'dark','Spine boss':'steel','X trunnion':'dark',
                'X thrust flange':'brass','Y spindle':'dark','Y shoulder':'gold',
                'Clevis':'black','Bearing cover':'dark','Leg tenon':'steel',
                'Thigh bearing':'steel','Dry gasket':'rubber','Stainless':'silver',
                'Alignment paint':'white'}
    # Use every solid from the independent assembly. Remap the mesh-local
    # axes without adding a parent scale to any mobile part. Material slots
    # must go through the shared finish and atlas in the same way as the suit.
    def convert(pt):
        x,y,z = pt
        return Vector((y,x,-z))*unit

    members = list(frame.children_recursive)
    collections = {c for o in [frame,*members] for c in o.users_collection}
    materials = set()
    for o in members:
        if o.type!='MESH':
            continue
        parent = mount[o.parent]
        paint = o.data.materials[0]
        materials.add(paint)
        key = finishes[paint.name.split(' • ')[-1].split('.')[0]]
        o.data.materials.clear()
        o.data.materials.append(kit.material(key))
        for old in list(o.users_collection):
            old.objects.unlink(o)
        parent.users_collection[0].objects.link(o)
        o.parent = parent
        o.location = convert(o.location)
        for v in o.data.vertices:
            v.co = convert(v.co)
        # One axial subdivision per 15 degrees is ample on internal
        # spindle races at this scale. Keep the angular clevis sections.
        if len(o.data.vertices) in (96,192) and 'cap' not in o.name:
            me = o.data
            verts = [v.co.copy() for v in list(me.vertices)[::2]]
            faces = [tuple(dict.fromkeys(i//2 for i in f.vertices)) for f in me.polygons]
            me.clear_geometry()
            me.from_pydata(verts, [], [f for f in faces if len(f)>=3])
            bm = bmesh.new()
            bm.from_mesh(me)
            for face in bm.faces:
                face.smooth = True
            for edge in bm.edges:
                edge.smooth = edge.calc_face_angle(0)<.56
            bm.to_mesh(me)
            bm.free()
        o.data.update()
        # Small edge rounds on internal pins only need one segment here.
        if o.name.startswith(('Swing • cap','Clevis • plate','Center • crown')):
            for mod in o.modifiers:
                if mod.type=='BEVEL':
                    mod.width *= unit
                    mod.segments = 1
        else:
            o.modifiers.clear()
        label = o.name
        if label.endswith(('.R','.L')):
            label = label[:-1]+('L' if label.endswith('.R') else 'R')
        o.name = 'Hip master • '+label
        if kit.surface_artist:
            kit.surface_artist.uv(o.data,key)
        _stock(o)
    for node in mount:
        bpy.data.objects.remove(node,do_unlink=True)
    for col in collections:
        bpy.data.collections.remove(col)
    for ma in materials:
        if not ma.users:
            bpy.data.materials.remove(ma)

    # A sealed backing surrounds the transverse beam under the saddle.
    # The end flanges stop short of the rotating X trunnions.
    for sign in (-1,1):
        _stock(profile(carrier,'Pelvic housing','dark',0,0,HEIGHT,
               [(r*unit,a*unit) for r,a in ((3.50,2.9),(5.95,2.9),
                (6.47,3.4),(6.47,5.45),(5.70,6.14),(4.55,6.86),
                (3.90,7.51),(3.5,7.51))],'X',32,sign))
        _stock(profile(carrier,'Pelvic housing • trim','steel',0,0,HEIGHT,
               [(r*unit,a*unit) for r,a in ((5.80,5.2),(6.58,5.2),
                (6.58,5.6),(5.80,5.6))],'X',32,sign))
    # Short male stud on the underside of the red pelvis seats in the
    # original upper receiver. The polished shoulder meets the upper lip.
    _stock(drum(carrier,'Pelvic dowel','steel',(0,0,HEIGHT+4.65*unit),
                2.115*unit,3.72*unit,'Z',24,.002))
    _stock(drum(carrier,'Pelvic boss','dark',(0,0,HEIGHT+7.*unit),
                3.83*unit,1.22*unit,'Z',24,.004))


def hip_joint(root,s,stance):
    if not any(o.name=='Ape / pelvic beam' for o in root.children):
        _cartridge(root,stance)
    return bpy.data.objects['Ape / hip '+('L' if s<0 else 'R')]


def upper_thigh(hip,s):
    """The keyed thigh post seats inside the silver sleeve of the leg."""
    u = center()
    unit = u/14.
    z = HEIGHT - unit*10.5
    r = (.846 if edition.modern else 1.)*.326*.715
    seat = 2.005*unit
    _stock(profile(hip,'Femur • shoulder','silver',s*u,0,0,
           [(seat,1.294),(r,1.294),(r,z-.030),(r-.016,z-.012),
            (.62*r,z),(.43*r,z),(seat,z)],'Z',32))
    # A wide turntable and a rounded outer shroud carry the
    # load over the entire shoulder of the silver cylinder. The machined
    # central spigot remains engaged in the bore throughout the yaw stroke.
    def lip(owner,name,m,section):
        _stock(profile(owner,'Upper leg • '+name,m,s*u,0,HEIGHT,
                       [(rad*unit,level*unit) for rad,level in section],'Z',32))
    lip(hip,'flange','steel',[(3.32,-10.56),(7.22,-10.58),(7.52,-10.41),
        (7.52,-9.99),(7.35,-9.82),(3.32,-9.82)])
    lip(hip.parent,'bearing','rubber',[(3.65,-9.60),(7.27,-9.60),
        (7.27,-9.07),(3.65,-9.07)])
    lip(hip.parent,'seat','black',[(3.96,-9.24),(7.72,-9.24),(8.05,-9.01),
        (8.28,-8.50),(8.24,-7.77),(8.03,-6.71),(7.52,-5.60),(7.18,-5.26),
        (6.84,-5.26),(6.84,-8.84),(3.96,-8.84)])
    lip(hip.parent,'thrust ring','brass',[(8.12,-8.45),(8.41,-8.45),
        (8.41,-8.03),(8.12,-8.03)])


def pelvic_shell(p):
    from ape_torso import _upper, _sym
    # The original solid skirt intersected both yokes. Form a central
    # keel and a pair of deep wells under the load plate instead.
    q(p,'Pelvis • load plate','red',(0,0,_upper(1.813)),(1.170,.848,.062),.016,2)
    stamp(p,'Pelvis • center rib','red',[(v,_upper(w)) for v,w in (
          (-.441,1.468),(.385,1.491),(.397,1.812),(.112,1.812),
          (.112,1.543),(-.134,1.543),(-.134,1.812),(-.441,1.812))],
          -.083,.083,'X',.014,2)
    for s in (-1,1):
        stamp(p,'Pelvis • caisson','wine',[(v,_upper(w)) for v,w in (
              (-.402,1.548),(-.303,1.540),(-.198,1.555),(-.159,1.571),
              (-.120,1.655),(-.075,1.735),(.086,1.735),(.139,1.671),
              (.177,1.527),(.396,1.555),(.396,1.808),(-.402,1.808))],
              *sorted((s*.071,s*.116)),'X',.012)
    def fair(name,mat,bottom,a,b):
        edge = _sym([(0,1.824),(.600,1.824)])+list(reversed(_sym(bottom)))
        ob = stamp(p,'Pelvis • '+name,mat,[(u,_upper(w)) for u,w in edge],a,b,b=.012,seg=2)
        for vtx in ob.data.vertices:
            z=vtx.co.z+ob.location.z+p['pivot'][2]
            # Flare toward the advancing thigh without shortening the
            # plate on the outside of the V.
            vtx.co.x-=min(1,max(0,(z-(8.30-_upper(1.806)))/.21))*.110
    bottom=[(0,1.436),(.070,1.460),(.132,1.575),(.201,1.647),
            (.284,1.680),(.384,1.686),(.471,1.684),(.574,1.698),(.620,1.708)]
    fair('arch','wine',bottom,-.458,-.411)
    fair('plate','red',[(x,z+.014) for x,z in bottom],-.477,-.438)
    # The inboard faces terminate on the measured fore/aft swing arcs.
    for s in (-1,1):
        stamp(p,'Pelvis • wheel well','rubber',[(v,_upper(w)) for v,w in (
              (-.435,1.725),(-.331,1.767),(-.134,1.773),(-.065,1.786),
              (.079,1.786),(.142,1.733),(.199,1.683),(.272,1.645),
              (.339,1.610),(.395,1.590),(.395,1.814),(-.435,1.814))],
              *sorted((s*.111,s*.586)),'X',.008,2)
        flank=[(-.463,1.821),(.409,1.821),(.455,1.791),(.455,1.582),
               (.320,1.610),(.195,1.646),(.115,1.674),(.046,1.675),
               (-.056,1.685),(-.128,1.735),(-.352,1.762),(-.494,1.715)]
        stamp(p,'Pelvis • flank','red',[(v,_upper(w)) for v,w in flank],
              *sorted((.579*s,.624*s)),'X',.012,2)

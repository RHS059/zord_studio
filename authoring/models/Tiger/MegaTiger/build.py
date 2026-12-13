"""Composite kinematic rig using the actual four Thunderzord components and White Tiger.
Run with Blender 4.3.2 -b --python-exit-code 1 -P build.py -- Enamel proof."""
from pathlib import Path
import math
from mathutils import Euler
here=Path(__file__).resolve().parent
kit=(here.parent/'Tiger'/'kit.py').read_text()
exec(kit.replace("dest.mkdir(exist_ok=True)",""))
dest=here/edition
dest.mkdir(exist_ok=True)
objGet=bpy.data.objects.get
def update():
    bpy.context.view_layer.update()
def pull(path):
    bpy.ops.import_scene.gltf(filepath=str(path),import_pack_images=True,merge_vertices=True,import_shading='NORMALS')
    update()
def remove(o):
    if not o:return
    for child in list(o.children):remove(child)
    bpy.data.objects.remove(o,do_unlink=True)
def euler(x=0,y=0,z=0):return Euler(tuple(radians(a) for a in (x,y,z)),'XYZ').to_quaternion()
def turn(o,x=0,y=0,z=0):
    o.rotation_mode='QUATERNION';o.rotation_quaternion=euler(x,y,z)
def setWorld(o,parent,pt,rot=(0,0,0)):
    update()
    o.parent=parent
    o.matrix_parent_inverse=Matrix.Identity(4)
    o.matrix_basis=parent.matrix_world.inverted()@Matrix.LocRotScale(Vector(pt),euler(*rot),Vector((1.,1.,1.)))
    update()
def empty(name):
    o=bpy.data.objects.new(name,None);scene.collection.objects.link(o)
    return o
def attach(name,parent,pt=(0,0,0),rot=(0,0,0)):
    o=empty(name)
    o['_home']=[0.,0.,0.]
    setWorld(o,parent,pt,rot)
    return o
def joinChildren(root):
    update()
    items=[c for c in root.children if c.type=='MESH']
    if not items:return
    if len(items)>1:
        with bpy.context.temp_override(active_object=items[0],selected_editable_objects=items):
            bpy.ops.object.join()
    items[0].name=root.name+' metalwork'
def tris(o):return sum(len(f.vertices)-2 for f in o.data.polygons) if o.type=='MESH' else 0
def total():return sum(tris(o) for o in scene.objects)
pull(here.parent/'Tiger'/edition/'Tiger-Warrior.glb')
root=objGet('Tiger')
remove(objGet('Gold_tail'))
pull(here.parents[1]/'Mechanics'/'Thunder'/edition/'Thunder.glb')
scene.frame_set(1000)
for o in list(scene.objects):
    o.animation_data_clear()
for name in ('Dragon','Lion • Crown','Lion • Gauntlet -1','Lion • Gauntlet 1'):
    remove(objGet(name))
scene.frame_set(1)
update()
print('MERGE',total(),flush=True)
# New crown with a continuous curved rising profile, inset garnet and tipped wings.
def crown():
    helmet=objGet('WarriorLift')
    hood=objGet('WarriorCrown')
    for o in list(hood.children):remove(o)
    cap=attach('Imperial crest',hood)
    def tier(m,levels,n=22):
        def ring(z,w,d,dy,rise):
            return [(w*sin(i*2*pi/n),dy-d*cos(i*2*pi/n),z+rise*abs(sin(i*2*pi/n))**4) for i in range(n)]
        # A hollow, returned rim around the mask. The uppermost crown
        # closes above the existing helmet, leaving real room for it.
        if levels[0][0]>=9.35:
            return sweep(cap,m,[ring(*a) for a in levels],smooth=True)
        rows=[ring(*a) for a in levels]
        for z,w,d,dy,rise in (levels[-1],levels[0]):
            rows.append(ring(z,w-.037,d-.043,dy,rise))
        N=len(rows)
        faces=[(i*n+j,i*n+(j+1)%n,(i+1)%N*n+(j+1)%n,(i+1)%N*n+j) for i in range(N) for j in range(n)]
        mesh(cap,m,sum(rows,[]),faces,smooth=True)
    tier(white,[(8.749,.47,.482,-.275,.012),(8.804,.518,.57,-.246,.045),(9.19,.624,.66,-.202,.118),(9.384,.64,.718,-.2,.155),(9.414,.625,.704,-.2,.163)])
    tier(red,[(8.72,.526,.726,-.235,.028),(8.743,.558,.754,-.235,.022),(8.819,.558,.762,-.235,.025),(8.832,.55,.757,-.235,.021)])
    tier(silver,[(8.822,.531,.76,-.236,.02),(8.861,.563,.786,-.236,.022),(9.218,.677,.8,-.203,.108),(9.25,.672,.793,-.203,.102)])
    tier(ivory,[(8.941,.59,.794,-.229,.054),(8.959,.605,.803,-.229,.055),(9.13,.648,.812,-.215,.098),(9.149,.651,.811,-.215,.098)])
    tier(gold,[(9.184,.666,.814,-.203,.108),(9.206,.695,.831,-.204,.102),(9.335,.723,.84,-.207,.138),(9.366,.71,.83,-.207,.139)])
    tier(white,[(9.352,.709,.817,-.209,.143),(9.393,.73,.84,-.209,.168),(9.454,.671,.825,-.207,.18),(9.47,.642,.745,-.199,.151)])
    front(cap,white,[(-.276,9.36),(-.132,9.764),(.135,9.764),(.276,9.36)],-.759,.91,.023)
    front(cap,gold,[(-.175,9.419),(-.094,9.584),(.094,9.584),(.175,9.419)],-.835,.171,.011)
    for s,_ in both():
        badge(cap,s,white,[(.446,9.296),(.738,9.642),(.671,9.235),(.541,9.023)],-.344,.72,.018)
        badge(cap,s,gold,[(.52,9.301),(.693,9.517),(.621,9.262),(.564,9.174)],-.363,.067,.009)
        rod(cap,black,(s*.382,-.224,8.659),(s*.527,-.224,8.659),.211,n=14,b=.009)
        rod(cap,gold,(s*.521,-.224,8.659),(s*.547,-.224,8.659),.143,n=14,b=.005)
        rod(cap,silver,(s*.541,-.224,8.659),(s*.566,-.224,8.659),.102,n=12)
        for j in range(4):
            x=s*(.174+.079*j)
            front(cap,steel,[(x-.021,9.017), (x+.021,9.017), (x+.025,9.096),(x-.025,9.096)],-1.05+.94*x*x,.077,.005)
        badge(cap,s,red,[(.009,8.686),(.067,8.551),(.337,8.598),(.377,8.692),(.248,8.712)],-.881,.073,.006)
    rod(cap,silver,(0,-.94,8.851),(0,-1.081,8.851),.171,n=20,b=.009)
    rod(cap,gold,(0,-1.073,8.851),(0,-1.105,8.851),.145,n=18,b=.006)
    globe(cap,red,(0,-1.096,8.851),(.116,.089,.116))
    # The new helmet seats on the circumference of the original mask.
    # Cut a real stepped hollow first, including its brow and ear clearances.
    update()
    from relief import hollow
    mask=objGet('WarriorMask metalwork')
    hollow(cap,mask,.009)
    joinChildren(cap)
crown()
pelvis=objGet('Pelvis')
torso=objGet('Thorax')
# Red Dragon's two outer legs take the place of the lower white casings.
# The Tiger's lower leg controls now pivot the fitted chassis and boot toe base.
def legs(s,a,animal):
    femur=objGet('Femur'+a);shin=objGet('Shin'+a)
    ankle=objGet('Ankle'+a)
    if not ankle:
        ankle=empty('Ankle'+a);ankle.parent=shin
    for ob in list(shin.children):
        if ob!=ankle:remove(ob)
    for ob in list(ankle.children):remove(ob)
    femur.location.x=.854*s
    femur.location.z-=.029
    turn(femur,0,-s*8.6,0);turn(shin)
    ankle.location=(0,0,-4.209)
    turn(ankle,0,s*8.6,0);update()
    support=attach('Knee carrier'+a,shin)
    center=shin.matrix_world.translation
    x=center.x
    # Separate yokes either side of the mobile femur pivot. Make a true
    # cradle for its exposed steel pin, leaving a gap down its center.
    shell(support,dark,x,[(2.19,.319,.398,.052),(2.47,.359,.434,.032),(3.125,.39,.416,-.017),(3.283,.368,.297,-.016)],.021)
    box(support,steel,(x,-.423,2.865),(.667,.107,.651),.014)
    for i in range(3):
        box(support,black,(x,-.482,2.752+.145*i),(.41,.025,.054),.004)
    for k in (-1,1):
        u=x+.527*k
        rod(support,dark,(u-.056,0,3.675),(u+.056,0,3.675),.212,n=14,b=.009)
        extr(support,dark,[(-.187,3.686),(.187,3.686),(.232,3.205),(-.238,3.201)],u-.052,u+.052,0,.015)
    joinChildren(support)
    # Folded white hip guards with the rim strip, square knee cassette and cutaway.
    guard=attach('Folded greave'+a,femur)
    x=.857*s
    def plate(m,outline,y,d,k=.01):front(guard,m,[(x+s*v,z)for v,z in outline],y,d,k)
    # The folded hip guards are thin shields with returned edges and
    # a relieved top. The rear pocket accepts the full-size femur.
    plate(white,[(-.63,4.43),(.57,4.43),(.808,4.204),(.843,3.672),(.646,3.639),(.441,3.884),(-.477,3.82),(-.558,3.659),(-.672,3.876)],-.721,.129,.017)
    plate(black,[(-.611,4.419),(.534,4.419),(.691,4.108),(-.621,4.108)],-.755,.046,.007)
    plate(red,[(-.612,4.463),(.537,4.463),(.556,4.404),(-.612,4.404)],-.764,.082,.005)
    plate(white,[(-.621,4.385),(.567,4.385),(.576,4.352),(-.62,4.352)],-.767,.036,.003)
    box(guard,ivory,(x,-.803,4.245),(.428,.115,.346),.027)
    box(guard,dark,(x,-.88,4.249),(.278,.068,.244),.009)
    for j in range(3):box(guard,steel,(x,-.924,4.176+.073*j),(.25,.05,.024),.003)
    for k in (-1,1):
        u=x+s*k*(.576 if k<0 else .69)
        extr(guard,white,[(-.68,4.38),(.062,4.354),(.389,4.127),(.311,3.899),(-.676,3.869)],u-.065,u+.065,0,.023)
    rod(guard,steel,(x-.577,-.253,4.18),(x-.478,-.253,4.18),.09,n=12)
    rod(guard,steel,(x+.478,-.253,4.18),(x+.678,-.253,4.18),.09,n=12)
    for q in (-1,1):
        rod(guard,silver,(x+s*.644,q*.277,4.152),(x+s*.788,q*.277,4.152),.169,n=12,b=.009)
        rod(guard,red,(x+s*.786,q*.277,4.152),(x+s*.799,q*.277,4.152),.115,n=12)
    joinChildren(guard)
    foot=objGet(animal);tower=objGet(animal+' • raise chassis')
    anchor=ankle.matrix_world.translation
    setWorld(foot,ankle,anchor+Vector((.026*s,0,-.209)))
    setWorld(tower,shin,anchor,(0,-s*8.6,0))
    # The tower sits at a splayed angle in this assembly. Counterbore
    # each inside cheek around the level axle, leaving the outer foil intact.
    for v in tower.data.vertices:
        u=v.co
        if .536<abs(u.x)<.56 and u.z<.49:
            u.x=math.copysign(.631,u.x)
    # Seat the window in a shallow recess on the forward bulkhead.
    objGet(animal+' • forward hatch').location.y-=.015
    objGet(animal+' • throat').location+=Vector((0,-.104,-.514))
    # Slim striker between the Tiger hinge and boot spine.
    mounts=attach('Telescopic brace'+a,shin)
    for sideid in [-1,1]:
        rod(mounts,dark,(center.x+.407*sideid,.309,3.222),(center.x+.72*sideid,.441,2.626),.048,n=10)
    joinChildren(mounts)
legs(-1,'_R','Unicorn');legs(1,'_L','Griffin')
for s,a in both():
    shoulder=objGet('Shoulder'+a);cuff=objGet('Pauldron'+a)
    shoulder.location.x=2.282*s
    turn(shoulder,0,-s*9,0)
    turn(cuff,0,s*99,0)
    cuff.location.z=.303
    elbow=objGet('Elbow'+a)
    turn(elbow,-11 if s<0 else -12,0,0)
    turn(objGet('Forearm'+a),0,0,9*s)
    turn(objGet('Fist'+a),0,0,-9*s)
    lionpaw=objGet('Lion • Paw '+str(s))
    setWorld(lionpaw,shoulder,(s*2.25,0,9.124),(180,-s*90,0))
    objGet('Lion • Gilt panel '+str(s)).location.y-=.047
    lock=attach('Scapular collar'+a,shoulder)
    x=2.224*s
    octo(lock,black,(x,0,8.23),(.368,.482,.816),.016)
    rod(lock,steel,(2.269*s,0,7.816),(2.269*s,0,7.822),.051,n=10)
    rod(lock,steel,(x,0,8.516),(x,0,8.693),.203,n=14)
    rod(lock,gold,(x,0,8.549),(x,0,8.591),.309,n=16)
    joinChildren(lock)
# Keep the lion dome and chin, attached by the socket between the shoulders.
lion=objGet('Lion')
setWorld(lion,torso,(0,1.151,7.171),(0,0,180))
lionChin=objGet('Lion • Chin')
lionChin.location.z+=.018
# Two catch flanges to bridge from the rear rail into the chin rather
# than relying on invisible transform constraints.
for s,a in both():
    support=objGet('Scapular collar'+a)
    # The chin lock follows the back via Lion, not the shoulder pivots.
    tie=attach('Rear catch'+a,lion)
    box(tie,black,(s*.56,1.811,6.063),(.15,.433,.442),.016)
    joinChildren(tie)
bird=objGet('Firebird')
for o in bird.children_recursive:
    if 'primaries' in o.name:
        turn(o,0,0,53 if 'starboard' in o.name else -53)
        o.location.y-=.085
        o.location.x+=(.051 if modern else .054) if "port" in o.name else 0
    elif 'wing' in o.name:o.location.x+=.081 if 'starboard' in o.name else -.081
    elif 'prow' in o.name:o.location.y+=.210
    elif 'quill' in o.name:
        o.location.y+=.117
        turn(o,0,34 if '-1' in o.name else -34,0)
    elif 'vane' in o.name:
        o.location.y-=.061+.044*int(o.name[-1])
        o.location.z=-.582-.393*int(o.name[-1])
fork=objGet('Firebird • tail fork');fork.location.z=-.681;fork.location.y=-.244
fore=objGet('Forearm_R')
setWorld(bird,fore,(-3.176,-2.849,4.453),(-14,-9,180))
# Axle under the folded wings.
rack=attach('Firebird coupling',fore)
# Side saddle on the outside of the folded paw, bypassing the wrist.
rod(rack,dark,(-3.739,-1.015,4.658),(-3.739,-2.708,4.541),.141,n=14,b=.012)
rod(rack,steel,(-3.512,-1.051,4.637),(-3.739,-1.051,4.637),.164,n=14,b=.007)
rod(rack,gold,(-3.739,-2.282,4.568),(-3.739,-2.344,4.565),.177,n=16)
rod(rack,steel,(-3.739,-2.48,4.551),(-3.739,-2.61,4.545),.162,n=14)
joinChildren(rack)
update()
floor=min((o.matrix_world@v.co).z for o in scene.objects if o.type=='MESH' for v in o.data.vertices)
root.location.z-=floor
update()
print('INITIAL',total(),flush=True)
for o in scene.objects:
    if o.type=='MESH' and not o.parent:
        print('STRAY',o.name)
# LOD budget. Lock all human and feline face volumes and hands.
keep=('Lion • Gilt','Lion • Flank','Tiger_','Warrior','Imperial','Middle','Index','Ring','Little','Thumb','Fist','Wrist')
candidates=[o for o in scene.objects if o.type=='MESH' and not o.name.startswith(keep) and tris(o)>260]
locked=total()-sum(tris(o) for o in candidates)
ratio=min(1,(98700-locked)/(total()-locked))
print('LOCKED',locked,'ratio',ratio,flush=True)
if ratio<1:
    for o in candidates:
        bm=bmesh.new();bm.from_mesh(o.data)
        bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001)
        bm.to_mesh(o.data);bm.free()
        md=o.modifiers.new("Plate optimization","DECIMATE")
        md.ratio=ratio
        md.use_collapse_triangulate=True
    update()
    dg=bpy.context.evaluated_depsgraph_get()
    print('OUT',sum(tris(o.evaluated_get(dg)) for o in scene.objects),flush=True)
if 'proof' in args:
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(dest/'MegaTiger.blend'),compress=True)
if not 'draft' in args:
    bpy.ops.export_scene.gltf(filepath=str(dest/'MegaTiger.glb'),export_format='GLB',export_apply=True,export_animations=False,export_extras=True,export_tangents=modern,export_keep_originals=False)
def tangents(path):
    """At collapsed UVs only, construct an orthogonal unit tangent."""
    import numpy as np,json
    b=bytearray(path.read_bytes())
    end=20+int.from_bytes(b[12:16],'little')
    doc=json.loads(b[20:end])
    def view(k,n):
        a=doc['accessors'][k]
        v=doc['bufferViews'][a['bufferView']]
        return np.ndarray((a['count'],n),'<f4',b,end+8+v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',n*4),4))
    for m in doc['meshes']:
        for p in m['primitives']:
            att=p['attributes']
            if 'TANGENT' not in att:continue
            t=view(att['TANGENT'],4)
            n=view(att['NORMAL'],3)
            for k in np.flatnonzero(np.linalg.norm(t[:,:3],axis=1)<1.e-6):
                v=np.cross(n[k],np.eye(3)[abs(n[k]).argmin()])
                t[k,:3]=v/np.linalg.norm(v)
    path.write_bytes(b)
if modern and 'draft' not in args:tangents(dest/'MegaTiger.glb')

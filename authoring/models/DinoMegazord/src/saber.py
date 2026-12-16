"""Sabertooth Tiger. X across, -Y forward, Z up.
All rotations use the physical axle centers. pose(t, u) folds the
animal (t), then prepares the foot for the parent's +90*u shin lift.
"""
import bpy
import bmesh
from math import pi, sin, cos, acos, radians

KNEE = (0, 1.8, .85)
SOCKET = (0, 1.55, 1.42)
HINGE = (0, -1.8, .85)

def _material(name, hexcolor, metal, rough):
    m = bpy.data.materials.new('Sab_' + name)
    c = [k/255 for k in bytes.fromhex(hexcolor)]
    c = [k/12.92 if k < .04045 else ((k+.055)/1.055)**2.4 for k in c] + [1.]
    m.diffuse_color, m.metallic, m.roughness = c, metal, rough
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get('Principled BSDF')
    for slot, v in [('Base Color', c), ('Metallic', metal), ('Roughness', rough),
                    ('Coat Weight', .28 if metal < .5 else .07), ('Coat Roughness', .22)]:
        if slot in bsdf.inputs:
            bsdf.inputs[slot].default_value = v
    return m

def _link(name, parent, p, mesh=None):
    o = bpy.data.objects.new('Sab_' + name, mesh)
    bpy.context.collection.objects.link(o)
    o.parent = parent
    o.location = p
    if mesh is None:
        o.empty_display_type = 'PLAIN_AXES'
        o.empty_display_size = .115
    return o

def _solid(name, p, rings, mat, w=.01):
    """Closed section loft. Each ring is a perimeter with matching indices."""
    n = len(rings[0])
    m = len(rings)
    vs = [v for ring in rings for v in ring]
    fs = [list(range(n-1,-1,-1)), list(range(n*(m-1),n*m))]
    for i in range(m-1):
        for j in range(n):
            a,b=i*n+j,i*n+(j+1)%n
            fs.append((a,b,b+n,a+n))
    mesh = bpy.data.meshes.new('Sab_'+name)
    mesh.from_pydata(vs,[],fs)
    mesh.update()
    bm = bmesh.new()
    bm.from_mesh(mesh)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    for edge in bm.edges:
        edge.smooth = edge.calc_face_angle(0) < .57
    for f in bm.faces:
        f.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    mesh.materials.append(mat)
    o = _link(name,p,(0,0,0),mesh)
    if w:
        b = o.modifiers.new('Edge relief','BEVEL')
        b.width = min(w, min((mesh.vertices[e.vertices[1]].co-mesh.vertices[e.vertices[0]].co).length for e in mesh.edges)*.34)
        b.segments = 2
        b.harden_normals = True
        b.angle_limit = .57
        b.use_clamp_overlap = True
    nrm = o.modifiers.new('Panel normals','WEIGHTED_NORMAL')
    nrm.keep_sharp=True
    nrm.weight=65
    return o

def _box(n,p,c,d,m,w=.01):
    x,y,z=c
    a,b,h=(v/2 for v in d)
    return _solid(n,p,[[(x+i*a,y+j*b,z+k*h) for i,j in ((-1,-1),(1,-1),(1,1),(-1,1))] for k in (-1,1)],m,w)

def _plate(n,p,a,b,yz,m,w=.01):
    return _solid(n,p,[[(x,y,z) for y,z in yz] for x in (a,b)],m,w)

def _cap(n,p,a,b,xy,m,w=.01):
    return _solid(n,p,[[(x,y,z) for x,y in xy] for z in (a,b)],m,w)

def _disk(n,p,x1,x2,y,z,r,m,w=.009,k=32):
    return _plate(n,p,x1,x2,[(y+r*cos(i*2*pi/k),z+r*sin(i*2*pi/k)) for i in range(k)],m,w)

def _barrel(n,p,stations,m,w=.012):
    # Each section: y, half-width, floor, crown, corner clip
    rings=[]
    for y,x,b,t,c in stations:
        rings.append([(-x+c,y,b),(x-c,y,b),(x,y,b+c),(x,y,t-c),
                      (x-c,y,t),(-x+c,y,t),(-x,y,t-c),(-x,y,b+c)])
    return _solid(n,p,rings,m,w)

def _ribbon(n,p,x,d,pts,m,w=.007):
    return _solid(n,p,[[(x+a*d/2,y,z+c) for a,c in ((-1,0),(1,0),(1,h),(-1,h))] for y,z,h in pts],m,w)

def _inset(points,f):
    y=sum(a for a,b in points)/len(points)
    z=sum(b for a,b in points)/len(points)
    return [(y+(a-y)*f,z+(b-z)*f) for a,b in points]

def _palette():
    global yellow,sun,ochre,red,scarlet,black,dark,steel,light,alloy,gloss
    yellow=_material('Taxi yellow','F3A714',.18,.246)
    sun=_material('Upper enamel','FFBC27',.135,.235)
    ochre=_material('Goldenrod','B6660D',.25,.31)
    red=_material('Scarlet enamel','BA1124',.18,.235)
    scarlet=_material('Optic','EF2324',.22,.165)
    black=_material('Recesses','11141B',.42,.32)
    dark=_material('Manganese','373F4B',.77,.35)
    steel=_material('Brushed alloy','ADB6C0',.78,.32)
    light=_material('Silver','DDE2E7',.76,.254)
    alloy=_material('Gunmetal','74808B',.78,.284)
    gloss=_material('Emblem keyline','F9F7E9',.28,.25)

def _head(b):
    global head, carriage, heel, heelsleeve, fang
    # Ankle cradle, sliding heel and nesting dovetail.
    carriage=_link('Ankle carriage',b,HINGE)
    head=_link('Head swivel',carriage,(0,0,0))
    fang=[]
    _barrel('Guide block',b,[(-1.64,.427,.648,1.133,.132),(-1.498,.47,.613,1.34,.155),(-1.338,.507,.612,1.396,.152)],yellow,.025)
    _box('Slide track',b,(0,-1.593,.93),(.586,.083,.538),ochre,.017)
    _barrel('Ankle guide',carriage,[(-.639,.153,-.081,.066,.034),(-.428,.173,-.084,.078,.031),
                      (-.214,.186,-.091,.092,.041),(-.191,.188,-.091,.094,.034)],steel,.013)
    for s in (-1,1):
        _box('Heel well side',b,(s*.465,-1.312,.377),(.082,.826,.45),yellow,.023)
        _box('Heel flange',b,(0,-1.306,.375+s*.207),(.867,.825,.052),ochre,.009)
    _disk('Collar',b,-.417,.417,-1.788,.85,.188,yellow,.012)
    _box('Heel stop',b,(0,-.904,.379),(.879,.09,.44),dark,.018)
    heelsleeve=_link('Heel sleeve',b,(0,-1.56,.401))
    heel=_link('Heel sole',b,(0,-1.904,.41))
    for s in (-1,1):
        _box('Outer rail',heelsleeve,(s*.374,.068,-.016),(.061,.565,.329),dark,.012)
        _box('Enclosure lip',heelsleeve,(0,.068,-.016+s*.144),(.695,.565,.035),alloy,.009)
    _box('Heel ram',heel,(0,.413,-.021),(.657,.683,.225),steel,.022)
    _box('Heel pad',heel,(0,.061,0),(.865,.122,.412),black,.018)
    for s in (-1,1):
        _box('Heel trim',heel,(s*.338,.062,0),(.084,.104,.341),yellow,.012)
        _box('Guide stripe',carriage,(s*.125,-.388,.088),(.044,.188,.022),dark,.003)
        _disk('Ankle bezel',b,s*.418,s*.44,-1.788,.85,.159,steel,.01)
        _disk('Locking hub',b,s*.437,s*.46,-1.788,.85,.1,dark,.006,12)
        # Twin lower stringers bridge the forefoot and the heel. Their
        # black tread surfaces share the contact plane of the nose and paws.
        _plate('Instep',carriage,s*.342,s*.435,[(-.803,-.777),(-.781,-.616),(-.584,-.551),
             (-.365,-.385),(-.272,-.258),(-.209,-.342),(-.219,-.788)],steel,.017)
        _plate('Instep rib',carriage,s*.428,s*.447,[(-.76,-.717),(-.694,-.647),(-.435,-.541),
             (-.401,-.56),(-.484,-.681)],alloy,.009)
        _box('Instep sole',carriage,(s*.39,-.488,-.803),(.108,.566,.094),dark,.014)
    _barrel('Ankle housing',carriage,[(-.488,.204,-.288,.085,.052),(-.392,.228,-.334,.103,.065),
                     (-.279,.258,-.334,.115,.076),(-.19,.26,-.141,.119,.057)],yellow,.017)
    _barrel('Forefoot brace',carriage,[(-.367,.25,-.78,-.303,.033),(-.316,.25,-.796,-.227,.061),
                         (-.217,.25,-.749,-.309,.052)],alloy,.012)
    _box('Forefoot tread',carriage,(0,-.321,-.806),(.689,.233,.088),dark,.01)
    # Convex upper head and jaw. The silver chin and the black heel share
    # the Z=-.85 contact plane when the ankle is locked.
    _barrel('Nape',head,[(-.68,.366,-.325,.283,.125),(-.45,.439,-.337,.357,.144),
                         (-.24,.446,-.281,.427,.145),(-.117,.424,-.213,.418,.139),
                         (.011,.397,-.176,.364,.132),(.123,.36,-.134,.222,.111)],yellow,.025)
    _barrel('Skull',head,[(-1.321,.25,-.358,-.083,.081),(-1.189,.367,-.398,.003,.096),
                          (-.91,.426,-.438,.124,.09),(-.467,.395,-.374,.19,.115),
                          (-.238,.341,-.325,.16,.102)],yellow,.023)
    _barrel('Jaw gap',head,[(-1.243,.278,-.452,-.303,.049),(-.884,.331,-.523,-.317,.091),
                            (-.526,.316,-.43,-.273,.044)],black,.014)
    _barrel('Chin',head,[(-1.279,.237,-.561,-.421,.041),(-1.151,.306,-.618,-.427,.056),
                         (-.942,.318,-.707,-.449,.077),(-.631,.332,-.714,-.409,.072),
                         (-.411,.251,-.534,-.302,.072)],light,.018)
    _barrel('Underjaw shoe',head,[(-1.172,.264,-.639,-.525,.038),(-.967,.316,-.79,-.531,.057),
                                 (-.518,.319,-.795,-.478,.059),(-.391,.239,-.522,-.392,.05)],steel,.016)
    _box('Ball of foot',head,(0,-.746,-.805),(.615,.449,.09),alloy,.021)
    _box('Jaw keel',head,(0,-1.259,-.493),(.354,.107,.092),steel,.011)
    for s in (-1,1):
        _plate('Jaw rib',head,s*.313,s*.337,[(-1.006,-.614),(-.68,-.63),(-.612,-.564),(-.963,-.561)],steel,.007)
    for i in (-1,0,1):
        _box('Chin vent',head,(i*.078,-1.313,-.493),(.044,.01,.03),dark,.004)
    _barrel('Brow',head,[(-1.138,.17,.052,.133,.034),(-1.021,.322,.056,.202,.061),
                         (-.722,.411,.138,.293,.062),(-.47,.403,.165,.33,.067),(-.205,.316,.162,.301,.043)],sun,.013)
    for s in (-1,1):
        # Eye lens flares out into the temple in two sloping planes.
        for name,m,x,h in (('Eye gasket',black,.013,.114),('Optic lens',scarlet,.032,.073)):
            _solid(name,head,[[(s*(a+dx+x),y,z+k*h) for dx,k in ((-.078,0),(.011,0),(.011,1),(-.078,1))]
                              for a,y,z in ((.163,-1.142,-.012),(.326,-1.024,.004),(.402,-.731,.067))],m,.007)
        _plate('Jowl',head,.331*s,.494*s,[(-1.08,-.111),(-.87,.02),(-.416,.076),
                 (-.353,-.255),(-.601,-.367),(-.907,-.362)],yellow,.019)
        _plate('Temple armor',head,s*.306,s*.483,[(-.866,.089),(-.63,.239),(-.392,.231),
                 (-.325,.08),(-.709,.051)],sun,.014)
        _solid('Ear',head,[[(s*x,y,z) for x,y in ring] for z,ring in (
             (.117,[(.289,-.855),(.427,-.813),(.456,-.39),(.327,-.37)]),
             (.398,[(.411,-.764),(.501,-.715),(.51,-.406),(.411,-.42)]),
             (.474,[(.456,-.727),(.52,-.687),(.531,-.509),(.454,-.497)]))],sun,.018)
        _solid('Ear inset',head,[[(s*(x+off),y,z) for x,y,z in ((.371,-.745,.21),(.366,-.49,.21),
                    (.446,-.512,.423),(.446,-.701,.423))] for off in (-.005,.019)],ochre,.006)
        _plate('Ear rim',head,s*.482,s*.49,[(-.711,.093),(-.614,.143),(-.568,.143),(-.65,.093)],black,.004)
        for i in range(2):
            y=-.524-.068*i
            _plate('Cheek slot',head,s*.49,s*.503,[(y,-.115),(y+.024,-.115),(y+.002,-.001),(y-.022,-.001)],black,.004)
        # Split muzzle and socketed saber tooth.
        _solid('Muzzle',head,[[(s*x,y,z) for x,z in ring] for y,ring in (
            (-1.436,[(.015,-.319),(.203,-.314),(.241,-.122),(.044,-.112)]),
            (-1.282,[(.008,-.389),(.342,-.387),(.363,-.039),(.031,-.035)]),
            (-1.043,[(.02,-.378),(.372,-.325),(.383,.045),(.029,.033)]))],yellow,.022)
        _disk('Fang socket',head,.316*s,.385*s,-1.257,-.181,.124,ochre,.011)
        o=_link('Saber hinge',head,(s*.439,-1.257,-.181))
        fang.append(o)
        _plate('Saber',o,-.054,.054,[(-.112,-.012),(-.085,.078),(.061,.11),(.13,.036),
                        (.162,-.128),(.377,-.686),(.356,-.748),(.307,-.719),(.031,-.289)],light,.019)
        _plate('Saber flute',o,.053*s,.056*s,[(.029,-.153),(.111,-.123),(.34,-.662),(.285,-.584)],steel,.004)
    _barrel('Nose',head,[(-1.465,.111,-.261,-.124,.021),(-1.399,.124,-.212,-.056,.023),
                         (-1.129,.115,-.052,.129,.031)],steel,.013)
    _barrel('Nose tip',head,[(-1.48,.097,-.251,-.148,.019),(-1.451,.11,-.259,-.14,.025)],dark,.006)
    crest=[(-1.16,.041,.103),(-1.035,.137,.106),(-.795,.227,.107),(-.527,.269,.107),(-.395,.257,.111)]
    _ribbon('Crown piping',head,0,.257,crest,light,.011)
    _ribbon('Racing stripe',head,0,.179,[(y,z+h-.006,.017) for y,z,h in crest],red,.006)
    _ribbon('Split stripe',head,0,.048,[(y,z+h+.007,.016) for y,z,h in crest[:3]],light,.005)

def _body(p):
    global tail
    # Monocoque: lower forward drum, bridge and U-frame around the tail.
    _barrel('Shoulder barrel',p,[(-1.536,.453,.609,1.299,.146),(-1.38,.524,.608,1.417,.164),
               (-1.26,.541,.61,1.46,.171),(-.899,.545,.615,1.48,.172),(-.819,.545,.155,1.476,.172),
               (-.626,.551,.216,1.397,.17),(-.371,.578,.309,1.264,.131),
               (-.267,.579,.396,1.215,.112)],yellow,.037)
    _barrel('Engine bay',p,[(-.384,.272,.436,1.088,.08),(-.195,.279,.448,.943,.081),
               (.99,.273,.46,.916,.086),(1.23,.27,.46,.661,.078),(1.845,.27,.456,.656,.078)],dark,.022)
    _barrel('Spinal armor',p,[(-.983,.481,1.341,1.545,.058),(-.674,.522,1.279,1.591,.096),
               (-.297,.532,1.179,1.431,.079),(-.173,.487,1.103,1.291,.071)],sun,.019)
    _box('Shoulder channel',p,(0,-1.024,1.405),(.679,.266,.135),ochre,.016)
    _box('Tail rest',p,(0,.411,.931),(.552,1.370,.072),black,.019)
    _box('Crossmember',p,(0,1.545,.589),(.551,.611,.132),dark,.023)
    for s in (-1,1):
        _plate('Engine wall',p,s*.225,s*.698,[(-.364,.492),(-.364,1.04),(.037,.951),(.903,.951),(.929,.726),(.622,.587)],ochre,.025)
        _plate('Spinal rail',p,s*.316,s*.544,[(-.3,.848),(-.247,1.174),(.017,1.132),
             (.174,1.09),(.875,1.062),(.959,1.152),(1.282,1.152),(1.352,.856)],steel,.019)
        _plate('Flank',p,s*.667,s*.714,[(-.465,.36),(-.439,1.134),(.104,1.045),(.939,.998),
              (1.223,1.091),(1.729,.98),(1.736,.486),(1.393,.34)],yellow,.021)
        _plate('Flank vent bezel',p,s*.707,s*.739,[(.012,.576),(.021,.873),(.478,.851),(.409,.572)],ochre,.016)
        _plate('Flank intake',p,s*.732,s*.75,[(.033,.605),(.04,.851),(.451,.831),(.386,.597)],black,.009)
        _plate('Hip cowling',p,s*.327,s*.714,[(.904,.835),(.943,1.248),(1.079,1.36),
               (1.41,1.391),(1.502,1.289),(1.502,.835)],sun,.024)
        _plate('Rear stripe',p,s*.327,s*.725,[(1.394,.832),(1.394,1.391),(1.578,1.391),
               (1.615,1.267),(1.61,.836)],black,.017)
        _plate('Hip buttress',p,s*.327,s*.714,[(1.611,.808),(1.58,1.226),(1.741,1.198),
               (1.808,1.133),(1.81,.77),(1.731,.811)],yellow,.021)
        _box('Hip lock',p,(s*.597,1.177,1.364),(.121,.03,.011),ochre,.003)
        _disk('Knee port',p,s*.3177,s*.341,1.55,1.15,.189,dark,.005)
        # Raised rear wheel arch and the red sun badge.
        _disk('Haunch',p,s*.673,s*.778,1.301,.609,.506,yellow,.031,40)
        _disk('Wheel inset',p,s*.771,s*.789,1.301,.585,.363,dark,.009)
        _disk('Wheel cover',p,s*.783,s*.795,1.301,.585,.314,steel,.009)
        _box('Wheel hub recess',p,(s*.796,1.302,.411),(.012,.036,.143),dark,.002)
        arch=[(1.312+.497*cos(i*pi/20),.65+.498*sin(i*pi/20)) for i in range(21)]
        arch.extend([(.815,.549),(1.14,.461),(1.485,.475),(1.797,.548)])
        _plate('Wheel brow',p,s*.692,s*.859,arch,sun,.024)
        crest=[(1.312+.381*cos(i*pi/20),.673+.38*sin(i*pi/20)) for i in range(21)]
        crest.extend([(.931,.577),(1.173,.576),(1.173,.69),(1.209,.69),(1.209,.537),
                       (1.415,.537),(1.415,.69),(1.451,.69),(1.451,.576),(1.693,.577)])
        _plate('Sun keyline',p,s*.854,s*.871,crest,gloss,.008)
        _plate('Sun emblem',p,s*.867,s*.876,_inset(crest,.9),red,.004)
        for y in (.958,1.456):
            _box('Sun rays',p,(s*.877,y+.102,.639),(.012,.207,.028),gloss,.003)
        # Scalloped pauldrons arch over the front drive wheels.
        _plate('Shoulder fairing',p,s*.657,s*.88,[(-.965,1.11),(-.918,1.421),
            (-.637,1.528),(-.432,1.459),(-.234,1.333),(-.084,1.111),
            (.021,.803),(-.017,.537),(-.13,.287),(-.291,.155),(-.547,.135),
            (-.584,.267),(-.556,.498),(-.569,.72),(-.658,.955),(-.776,1.076)],yellow,.026)
        _plate('Shoulder chin',p,s*.663,s*.852,[(-.56,.155),(-.592,.345),(-.166,.343),
                                                (-.089,.286),(-.287,.146)],sun,.012)
        cowling=[(.422,-.667),(.504,-1.286),(.613,-1.366),(.771,-1.265),
                 (.901,-1.069),(.922,-.823),(.839,-.711)]
        _cap('Shoulder scoop',p,1.153,1.441,[(s*x,y) for x,y in cowling],sun,.028)
        # Black recess centered on the exterior facet.
        _solid('Armor intake',p,[[(s*(x+off),y,z) for x,y,z in
                 ((.781,-1.244,1.226),(.889,-1.079,1.226),(.889,-1.079,1.343),(.781,-1.244,1.343))]
                  for off in (-.013,.019)],black,.008)
        for x,y in ((.64,-1.095),(.703,-.992),(.796,-.934)):
            _box('Top cut',p,(s*x,y,1.443),(.025,.119,.009),ochre,.003)
        mark=[(-.761,1.198),(-.737,1.389),(-.526,1.341),(-.314,1.21),(-.21,1.032),
                 (-.116,.773),(-.218,.423),(-.57,.449),(-.528,.698),(-.592,.997)]
        _plate('Shoulder shield trim',p,s*.868,s*.902,mark,gloss,.012)
        _plate('Shoulder shield',p,s*.897,s*.916,_inset(mark,.912),red,.009)
        _plate('Shoulder flash',p,s*.914,s*.923,[(-.569,.707),(-.58,.754),(-.363,.751),(-.369,.716)],gloss,.005)
        _plate('Shoulder hook',p,s*.914,s*.923,[(-.238,1.039),(-.278,.989),(-.331,.912),
                  (-.454,.905),(-.44,.868),(-.298,.881),(-.204,1.005)],gloss,.005)
    # Tail doubles as a keyed knee receiver. Rotation is about the
    # center of the rim, so the square socket faces up after stowing.
    tail=_link('Tail pivot',p,(0,1.55,1.15))
    _box('Socket floor',tail,(0,0,-.326),(.615,.575,.064),alloy,.012)
    for s in (-1,1):
        _box('Receiver cheek',tail,(s*.274,0,-.012),(.064,.578,.564),light,.008)
        _box('Receiver rim',tail,(0,s*.257,-.012 if s<0 else -.151),(.484,.064,.564 if s<0 else .286),light,.008)
        _disk('Receiver bearing',tail,s*.288,s*.317,0,0,.151,steel,.008)
    _barrel('Tail spar',tail,[(-.909,.141,-.101,.126,.041),(-.731,.197,-.117,.144,.044),
                              (-.354,.201,-.131,.187,.044),(-.27,.211,-.136,.196,.051)],steel,.015)
    _barrel('Tail end',tail,[(-1.535,.127,-.057,.088,.026),(-1.427,.132,-.071,.103,.029),
                         (-1.351,.157,-.105,.14,.041),(-.774,.171,-.106,.142,.039)],light,.011)
    _box('Tail groove',tail,(0,-1.108,.142),(.046,.422,.011),dark,.003)
    _barrel('Ferrule',tail,[(-1.643,.097,-.066,.073,.021),(-1.562,.133,-.075,.094,.028),
                             (-1.466,.133,-.075,.095,.028)],steel,.01)

def _bolt(p,s,x,y,z,r,slot=True):
    _disk('Joint seat',p,s*x,s*(x+.024),y,z,r,black,.006,24)
    _disk('Button',p,s*(x+.021),s*(x+.045),y,z,r*.835,light,.007,24)
    if slot:
        a=r*.48
        _plate('Slot',p,s*(x+.044),s*(x+.048),[(y-a,z-a*.35),(y+a,z+a*.59),(y+a,z+a*.36),(y-a,z-a*.58)],dark,.002)

def _paw(p,s,d,front=True):
    _disk('Wrist axle',p,-d+.016,d-.016,0,0,.14,steel)
    _bolt(p,s,d-.015,0,0,.116)
    _plate('Paw',p,-d,d,[(-.359,-.156),(-.338,.058),(-.238,.116),(-.121,.131),(-.053,.064),
                           (-.082,-.169),(-.159,-.18),(-.293,-.18)],steel if front else alloy,.012)
    _box('Toe shield',p,(0,-.257,.089),(d*2.02,.17,.091),light,.012)
    for i in range(4):
        x=(i-1.5)*d*.473
        for n,m,k in (('Claw slot',dark,.216),('Claw',light,.155)):
            r=d*k
            y=(-.508 if front else -.451)+abs(i-1.5)*.018+(.023 if m==dark else 0)
            _plate(n,p,x-r,x+r,[(y,-.18),(y+.016,-.076),(y+.098,.042),
                    (-.325,.095),(-.274,.061),(-.265,-.073),(-.327,-.18)],m,.007)
    for a in (-1,1):
        _box('Toe seam',p,(a*d*.742,-.236,.136),(.018,.059,.008),dark,.002)

def _fore(b,s):
    p=_link('Drive',b,(s*.763,-1.18,.55))
    q=_link('Forearm',p,(0,0,-.865))
    r=_link('Wrist slide',q,(0,-.81,0))
    a=_link('Front paw',r,(0,0,0))
    arms.append((p,q,r,a))
    _barrel('Forearm extension',r,[(.142,.112,-.078,.088,.032),(.156,.122,-.08,.089,.032),
                      (.21,.124,-.074,.074,.032),(.591,.122,-.08,.069,.034)],alloy,.012)
    for x in (-.077,.077):
        _box('Extension stripe',r,(x,.343,.085),(.063,.349,.018),light,.004)

    _disk('Shoulder pin',p,s*(-.221),s*.087,0,0,.193,alloy,.013)
    _disk('Inner pulley',p,s*(-.17),s*(-.049),0,0,.495,black,.013,40)
    # Scalloped perimeter on the inner bearing.
    rim=[]
    for i in range(96):
        angle=i*pi/48
        r=.511 if i%4 in (1,2) else .492
        rim.append((r*cos(angle),r*sin(angle)))
    _plate('Geared rim',p,-.101*s,-.037*s,rim,dark,.004)
    _disk('Shoulder cover',p,-.039*s,.121*s,0,0,.438,steel,.027,48)
    _disk('Silver dial',p,.114*s,.152*s,0,0,.319,light,.013,40)
    _disk('Dial inset',p,.146*s,.169*s,0,0,.221,dark,.012)
    _disk('Quarter turn cap',p,.165*s,.19*s,0,0,.201,steel,.012)
    for i in range(2):
        j=(-1)**i
        _plate('Latch channel',p,.189*s,.193*s,[(j*y,j*z) for y,z in
                 [(-.098,.183),(-.064,.104),(.007,.098),(.036,.205)]],dark,.007)
        _plate('Latch',p,.192*s,.207*s,[(j*y,j*z) for y,z in
                 [(-.071,.185),(-.051,.121),(-.002,.12),(.005,.193)]],light,.006)
        _box('Dial notch',p,(s*.191,j*.119,0),(.008,.056,.016),dark,.002)
    _plate('Upper link',p,-.178,.154,[(-.223,-.25),(-.177,-.669),(-.105,-.697),
               (.092,-.697),(.185,-.671),(.247,-.482),(.367,-.268),(.211,-.104)],steel,.021)
    _plate('Upper relief',p,.153*s,.172*s,[(-.114,-.618),(-.107,-.309),(.036,-.229),(.131,-.274),
                                                (.117,-.493),(.069,-.604)],alloy,.008)
    _plate('Upper ridge',p,.17*s,.183*s,[(-.074,-.569),(-.072,-.37),(.074,-.32),(.068,-.457)],light,.006)
    for y in (-.085,.072):
        _disk('Link fastener',p,.151*s,.163*s,y,-.679,.019,dark,.004,12)
    _disk('Elbow',q,-.164,.163,0,0,.168,steel,.01)
    _bolt(q,s,.161,0,0,.154,False)
    _plate('Hinge slot',q,.207*s,.21*s,[(.127,-.057),(-.002,-.057),(-.061,-.019),
           (-.061,.028),(-.03,.062),(.114,.062),(.121,.043),(-.016,.043),(-.039,.024),
           (-.039,-.016),(-.001,-.04),(.127,-.04)],dark,.003)
    _plate('Elbow block',q,-.171,.171,[(-.196,-.114),(-.196,.179),(-.086,.144),(-.062,-.099)],steel,.011)
    _plate('Radius top',q,-.167,.167,[(-.668,.111),(-.661,.151),(-.278,.211),(-.166,.166),(-.166,.11)],steel,.009)
    _plate('Radius base',q,-.168,.168,[(-.668,-.096),(-.668,-.13),(-.561,-.148),(-.185,-.128),(-.188,-.096)],steel,.009)
    for side in (-1,1):
        _plate('Radius side',q,.135*side,.179*side,[(-.659,.075),(-.652,.154),(-.277,.21),(-.132,.138),
                                     (-.108,-.091),(-.156,-.122),(-.579,-.149),(-.663,-.104)],steel,.01)
    for x in (-.081,.0,.081):
        _plate('Forearm flute',q,x-.023,x+.023,[(-.668,.105),(-.659,.162),(-.353,.233),
                                        (-.247,.222),(-.159,.16),(-.255,.135)],light,.005)
    _plate('Forearm inset',q,.178*s,.187*s,[(-.477,-.045),(-.414,.018),(-.204,.034),(-.229,-.021)],alloy,.004)
    _box('Forearm cut',q,(.179*s,-.596,.002),(.012,.021,.087),dark,.004)
    _paw(a,s,.207)

def _rear(b,s):
    # Articulated hock with the rollers exposed below the fairing.
    p=_link('Hip',b,(s*.467,1.392,.6))
    q=_link('Hock',p,(0,0,-.676))
    a=_link('Back paw',q,(0,0,-.675))
    rear.append((p,q,a))
    _disk('Hip drum',p,-.114,.158,0,0,.199,alloy,.018)
    _disk('Hip pin',p,s*(-.191),s*.1995,0,0,.108,dark,.011)
    _plate('Thigh',p,-.131,.125,[(-.19,.022),(-.186,-.333),(-.063,-.537),(.089,-.537),
                        (.165,-.341),(.164,.056)],alloy,.021)
    _plate('Thigh panel',p,s*.121,s*.135,[(-.107,-.313),(-.048,-.528),(.073,-.544),(.114,-.288)],dark,.007)
    _plate('Tarsus',q,-.116,.122,[(-.051,-.086),(-.128,-.171),(.01,-.534),(.054,-.542),
                                      (.139,-.274),(.076,-.084)],steel,.016)
    _plate('Hock spine',q,-.088,.091,[(-.081,-.321),(.025,-.526),(.095,-.551),
                                  (.163,-.411),(.114,-.283)],dark,.013)
    for y,z,r in ((0,0,.139),(.045,-.232,.088),(.015,-.422,.091)):
        _disk('Idler',q,-.155,.157,y,z,r,black,.009)
        _bolt(q,s,.152,y,z,r*.781,False)
    _paw(a,s,.181,False)

def _relief():
    # Machine the head slide before posing the assembly. Three different
    # depths permit the axle, carrier and rail to nest in a stepped recess.
    cut = _plate('Temporary guide clearance',head,-.271,.271,
        [(-.655,-.122),(-.655,.108),(-.508,.108),(-.508,.128),(.251,.128),
         (.251,-.413),(-.508,-.413),(-.508,-.122)],dark,0)
    rear = _plate('Temporary axle clearance',head,-.486,.486,
        [(-.204,-.207),(-.204,.199),(.261,.199),(.261,-.207)],dark,0)
    cut.modifiers.clear()
    rear.modifiers.clear()
    parts={}
    for o in tuple(head.children):
        if o.type!='MESH': continue
        n=o.name.rsplit('.',1)[0]
        grooves=[cut] if n in ('Sab_Nape','Sab_Skull','Sab_Chin') else []
        if n=='Sab_Nape':
            grooves.append(rear)
        for bit in grooves:
            mod=o.modifiers.new('Slide relief','BOOLEAN')
            mod.operation='DIFFERENCE'
            mod.solver='EXACT'
            mod.object=bit
            parts[o]=1
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    for o in parts:
        ev=o.evaluated_get(dg)
        mesh=bpy.data.meshes.new_from_object(ev)
        old=o.data
        o.modifiers.clear()
        o.data=mesh
        if not old.users:bpy.data.meshes.remove(old)
    for o in (cut,rear):
        mesh=o.data
        bpy.data.objects.remove(o,do_unlink=True)
        bpy.data.meshes.remove(mesh)

def build():
    global root,chassis,arms,rear
    _palette()
    root=_link('Sabertooth tiger',None,(0,0,0))
    chassis=_link('Chassis',root,(0,0,0))
    arms,rear=[],[]
    _body(chassis)
    _head(chassis)
    _relief()
    for s in (-1,1):
        _fore(chassis,s)
        _rear(chassis,s)
    pose(0,0)
    return root

def _ease(x):
    x = min(1.,max(0.,x))
    return x*x*(3-2*x)

def pose(t,u):
    # Fold the tail over the spine. Swing teeth away while the body is high.
    t,u = min(1.,max(0.,t)), min(1.,max(0.,u))
    tail.rotation_euler.x = radians(-146*(1-t))
    for f in fang:
        f.rotation_euler.x = radians(-195)*_ease(t/.72)
    # Preserve all four paw contacts while lowering the chassis. Hock drive
    # follows a rigid two-bar linkage. Solver is absolute for reverse seeks.
    fore_angle = radians(20-16*t)
    phi = -radians(18)*(1-t) - t*acos((.55-.18-.81*sin(radians(4)))/.865)
    h = .18 + .81*sin(fore_angle) + .865*cos(phi)-.55
    chassis.location.z = h
    lower = radians(23 - 113*(1-(1-t)**1.30))
    upper = -acos((.6+h-.18-.675*cos(lower))/.676)
    for hip,hock,foot in rear:
        hip.rotation_euler.x=upper
        hock.rotation_euler.x=lower-upper
        foot.rotation_euler.x=-lower
    # Fold up past the cheeks as the shin pivots upright.
    v=1-(1-u)**1.9
    end = -radians(128)
    alpha=phi*(1-v)+end*v
    # Solve the final wrist for exact contact of all eight front claws.
    travel=.421
    beta=fore_angle*(1-v)-acos((1.29+.865*sin(end))/(.81+travel))*v
    gamma=-radians(90)*v
    for sh,el,slide,paw in arms:
        slide.location.y=-.81-travel*u**1.87
        sh.rotation_euler.x=alpha
        el.rotation_euler.x=beta-alpha
        paw.rotation_euler.x=gamma-beta
    theta = u*pi/2
    # Forward travel along the horizontal plane keeps the ball planted
    # throughout the lift (the sliding link resolves into body axes).
    carriage.rotation_euler.x=-theta
    head.location.y=-.77*u
    heelsleeve.location.y=-1.56-.461*u**1.65
    heel.location.y=-1.904-.746*u**1.65

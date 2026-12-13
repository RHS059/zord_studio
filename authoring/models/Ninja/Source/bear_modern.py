"""Ninja Bear / chest assembly. Coordinates in combined space."""
from kit import *

def both(profile):
    return profile + [(-x,z) for x,z in profile[::-1]]
def stack(p,n,m,sections,b=0,seg=1,smooth=False):
    nv=len(sections[0])
    vertices=[v for section in sections for v in section]
    end=(len(sections)-1)*nv
    faces=[list(range(nv)),list(range(end,end+nv))]
    for k in range(0,end,nv):
        for i in range(nv):
            j=(i+1)%nv
            faces.append((k+i,k+j,k+j+nv,k+i+nv))
    return mesh(p,n,m,vertices,faces,b,seg,smooth)

def across(p,n,m,profile,low,high,s,b=0,seg=1):
    return prism(p,n,m,profile,s*low,s*high,'X',b,seg)
def layers(p,n,m,seq,b=0,seg=1):
    return stack(p,n,m,[[(x,y,z) for x,z in both(profile)] for y,profile in seq],b,seg)
def decal(p,n,m,pts,depth=.015):
    return stack(p,n,m,[pts,[(x,y+depth,z) for x,y,z in pts]])

def build():
    root=joint(None,'Bear',(0,0,7.16))
    neck=joint(root,'Bear • slide carriage',(0,-.72,7.20),shift=(0,-.78,0),interval=(.52,1))
    # Center chassis and contact plates
    body=[(-.71,7.97),(.76,7.97),(.95,7.826),(.95,6.59),(.89,6.38),(.72,6.26),(-.60,6.26),(-.86,6.53)]
    across(root,'Cast chassis','black',body,-.867,.867,1,.087,2)
    box(root,'Seat • frog','rubber',(0,.04,6.261),(1.32,1.09,.15),.05,1)
    box(root,'Saddle • crane','black',(0,.02,7.976),(1.085,1.164,.078),.033,1)
    box(root,'Lock tongue','black',(0,.08,8.004),(.52,.65,.034),.0169,1)
    box(root,'Key slot','void',(0,.052,8.019),(.21,.34,.013))
    box(root,'Spine','black',(0,.969,7.206),(.538,.16,1.438),.07,1)
    box(root,'Sacrum','rubber',(0,.965,6.394),(1.41,.125,.255),.042,1)
    for s in (-1,1):
        box(root,'Dorsal access plate','rubber',(.555*s,.95,7.08),(.51,.065,1.35),.031,1)
        box(root,'Rear grille','steel',(.445*s,1.01,6.673),(.34,.12,.39),.032,1)
        for z in (6.57,6.64,6.71):box(root,'Louver','void',(.445*s,1.074,z),(.265,.02,.039))
        for x in (.36,.53): cyl(root,'Rear hole','void',(x*s,1.075,6.80),.05,.017,'Y',10)
        box(root,'Latch rail','dark',(s*.578,1.004,7.558),(.381,.073,.474),.028)
        box(root,'Latch receiver','black',(s*.578,1.046,7.557),(.291,.061,.403),.019)
        box(root,'Latch well','void',(s*.578,1.074,7.545),(.225,.034,.252))
        box(root,'Latch hook','steel',(s*.578,1.1,7.635),(.195,.055,.074),.012)
        # Retracting carriage
        shroud=[(-1.08,7.944),(.46,7.944),(.53,7.62),(.47,6.36),(-.875,6.29),(-1.19,6.8)]
        across(neck,'Sliding shoulder casing','black',shroud,.225,.793,s,.051,2)
        across(neck,'Recess','rubber',[(-.885,7.65),(-.21,7.65),(-.16,7.82),(-.84,7.82)],.791,.802,s,.005)
        across(neck,'Strip light','silver',[(-.81,7.69),(-.31,7.69),(-.28,7.78),(-.79,7.78)],.800,.81,s)
        # Main collar, with rake on its side and reveal against the slide.
        across(root,'Abutment','rubber',[(-.85,8.015),(-.545,8.015),(-.132,6.52),(-.30,6.27),(-.51,6.27),(-.95,7.914)],.782,.896,s,.027,1)
        across(root,'Gorget','yellow',[(-.904,8.044),(-.651,8.02),(-.21,6.528),(-.448,6.261),(-.536,6.321),(-.985,7.945)],.805,.922,s,.031,1)
        across(root,'Gorget channel','brass',[(-.865,7.952),(-.751,7.969),(-.372,6.622),(-.461,6.515)],.921,.93,s)
    # Keep the bevels slightly under half the final panel height after fitting the Crane.
    box(root,'Brace','yellow',(0,-.782,7.972),(1.715,.283,.147),.05458,2)
    box(root,'Contact seam','black',(0,-.880,7.94),(1.62,.122,.11),.04694,2)
    box(neck,'Slide bridge','black',(0,-.295,7.602),(.556,1.28,.648),.031,1)
    box(neck,'Slide track','dark',(0,-.359,7.941),(.239,1.21,.035),.01729,1)
    # Armor around the head.
    arch=both([(.602,8.004),(.721,7.954),(.794,7.802),(.802,7.132),(.73,6.633),(.50,6.278)])
    prism(neck,'Face cradle','black',arch,-1.095,-.65,'Y',.063,2)
    archpts=[(.63,7.996),(.724,7.931),(.779,7.797),(.786,7.171),(.724,6.846),(.488,6.29),(.811,6.29),(.847,6.35),(.841,7.82),(.751,8.04)]
    for s in (-1,1):
        across(neck,'Cheek trim','black',[(-.858,8.014),(-.803,7.999),(-1.022,6.972),(-.795,6.381),(-.853,6.366),(-1.123,6.972)],.803,.878,s,.015)
        prism(neck,'Helmet cheek','black',[(x*s,z) for x,z in archpts],-1.111,-.85,'Y',.025,1)
    box(neck,'Helmet trim','gold',(0,-1.042,7.964),(1.175,.172,.093),.03,2)
    carriage=neck
    neck=joint(carriage,'Bear • face slide',(0,-1.09,7.24),shift=(0,-.37,0),interval=(.43,.82))
    # Sculpted bear face with long, angular muzzle
    layers(neck,'Upper face','yellow',[
         (-.597,[(.561,7.821),(.734,7.744),(.766,7.192),(.73,6.889),(.544,6.641),(.493,6.96),(.30,7.238)]),
         (-1.168,[(.516,7.816),(.681,7.677),(.72,7.317),(.649,7.04),(.539,6.791),(.48,7.035),(.313,7.242)]),
         (-1.313,[(.414,7.719),(.611,7.667),(.623,7.326),(.565,7.194),(.495,7.067),(.441,7.159),(.331,7.243)])],.016,1)
    # roof / black visor with center trimmer
    layers(neck,'Armored brow','black',[
        (-.561,[(.513,7.947),(.736,7.89),(.783,7.659),(.753,7.605)]),
        (-1.234,[(.478,7.888),(.679,7.811),(.721,7.759),(.681,7.682)]),
        (-1.392,[(.371,7.795),(.55,7.776),(.548,7.724),(.449,7.679)]),
        (-1.453,[(.191,7.739),(.343,7.715),(.33,7.683),(.183,7.618)])],.015,1)
    for i,(m,dy,w,f) in enumerate([('wine',0,.264,.153),('black',-.008,.225,.129)]):
        # Stepped trapezoid on top of visor
        prof=[(-.966+dy,7.921,w),(-1.234+dy,7.872,w*.842),(-1.388+dy+i*.016,7.785+(.011*i),f)]
        stack(neck,'Brow inlay',m,[[(k*width,y,z+dz+i*.007) for dz,k in ((-.043,-1),(.023,-1),(.023,1),(-.043,1))] for y,z,width in prof])
    layers(neck,'Muzzle','yellow',[
        (-1.18,[(.226,7.68),(.503,7.56),(.551,7.32),(.426,7.203),(.302,7.24)]),
        (-1.402,[(.139,7.618),(.366,7.485),(.415,7.34),(.343,7.229),(.256,7.247)]),
        (-1.58,[(.124,7.489),(.256,7.414),(.302,7.317),(.272,7.229),(.211,7.226)]),
        (-1.708,[(.092,7.401),(.201,7.359),(.223,7.302),(.161,7.241),(.103,7.227)])],.011,1)
    layers(neck,'Nose stripe','dark',[
        (-1.346,[(.209,7.655),(.152,7.599)]),
        (-1.455,[(.155,7.62),(.116,7.558)]),
        (-1.572,[(.103,7.515),(.101,7.478)])],.006,1)
    layers(neck,'Nasal ridge','gold',[
        (-1.512,[(.099,7.559),(.098,7.496)]),
        (-1.608,[(.098,7.489),(.077,7.441)]),
        (-1.730,[(.067,7.393),(.043,7.316)])],.007,1)
    for s in (-1,1):
        # Rounded ear bezels are recessed into the top plate.
        ear=[]
        for y,r,d in [(-1.032,.112,-.065),(-1.236,.138,-.011),(-1.28,.132,0),(-1.294,.094,0),(-1.267,.087,-.003)]:
            ear.append([(s*(.562+cos(a)*r),y+.115*(cos(a)*r),7.808+d+sin(a)*r*.941) for a in (2*pi*i/14 for i in range(14))])
        stack(neck,'Ear','yellow',ear,smooth=True)
        decal(neck,'Inner ear','brass',[(x,y-.007,z) for x,y,z in ear[-1]],.013)
        # Eyes angled in two planes.
        for k,(m,f) in enumerate((('void',1.191),('ruby',1.0))):
            def lens(u,v):
                x=.32+(u-.32)*f;z=7.582+(v-7.582)*f
                return (s*x,-1.508+.296*x+.10*(z-7.58)-k*.015,z)
            eye=[lens(x,z) for x,z in [(.122,7.607),(.449,7.679),(.49,7.623),(.437,7.564),(.241,7.544)]]
            decal(neck,'Optical sensor',m,eye,.162)
    # Short forward cap with the gold visor stripe above.
    layers(neck,'Nose cap','yellow',[
        (-1.676,[(.139,7.379),(.211,7.302),(.151,7.214)]),
        (-1.729,[(.108,7.351),(.147,7.283),(.103,7.222)])],.009)
    # Lower mask and recessed mountain crest
    layers(neck,'Lower mask','yellow',[
         (-.675,[(.664,7.169),(.677,6.929),(.494,6.291)]),
         (-1.161,[(.474,6.927),(.458,6.718),(.395,6.288)]),
         (-1.278,[(.382,6.807),(.37,6.68),(.327,6.289)])],.012)
    for m,f,y in [('brass',1.096,-1.307),('gold',.939,-1.327)]:
        points=[(-.267,6.292),(-.061,6.611),(0,6.529),(.061,6.611),(.267,6.292),(.144,6.292),(.06,6.396),(0,6.322),(-.06,6.396),(-.144,6.292)]
        prism(neck,'Mountain crest',m,[(x*f,6.292+(z-6.292)*f) for x,z in points],y,-1.256,'Y',.006)
    prism(neck,'Peak accent','brass',[(-.127,6.29),(-.059,6.378),(0,6.322),(.059,6.378),(.127,6.29)],-1.324,-1.25)
    prism(neck,'Peak accent','gold',[(-.092,6.292),(-.058,6.339),(0,6.299),(.058,6.339),(.092,6.292)],-1.335,-1.273)
    # Jaw, teeth and pivoting silver bit
    jaw=joint(neck,'Bear • jaw',(0,-1.145,7.107),rot=(16,0,0),shift=(0,-.066,.008),interval=(.12,.33))
    box(neck,'Throat','void',(0,-1.235,7.10),(.927,.238,.448),.045,1)
    layers(jaw,'Lower mandible','yellow',[
       (-1.136,[(.536,7.137),(.477,6.756),(.312,6.697)]),
       (-1.404,[(.403,7.01),(.354,6.844),(.241,6.819)]),
       (-1.65,[(.254,6.938),(.232,6.824),(.177,6.786)])],.018,1)
    layers(jaw,'Mandible trim','gold',[
       (-1.34,[(.342,6.855),(.225,6.783)]),
       (-1.475,[(.232,6.864),(.194,6.788)])],.009,1)
    # Recessed mouth lining and individually tapered incisors flank a dark bite.
    layers(jaw,'Gums','void',[
        (-1.232,[(.374,7.085),(.34,6.994)]),
        (-1.401,[(.327,7.053),(.34,6.965)]),
        (-1.584,[(.202,6.986),(.224,6.903)])],.01)
    prism(neck,'Incisors • upper','ivory',both([(.213,7.276),(.169,7.131),(.135,7.131),(.112,7.195)]),-1.676,-1.604,'Y',.007,1)
    prism(jaw,'Incisors • lower','ivory',both([(.212,6.929),(.171,7.058),(.142,7.058),(.119,6.969)]),-1.628,-1.577,'Y',.007,1)
    bit=joint(neck,'Bear • mouth rail',(0,-1.223,7.092),rot=(58,0,0),interval=(.08,.38))
    slider=joint(bit,'Bear • retracting crossbar',(0,-1.912,7.018),shift=(0,.181,0),interval=(.03,.19))
    cyl(slider,'Bit • center','silver',(0,-1.69,7.083),.078,.968,'X',12,.01)
    for s in (-1,1):
        across(bit,'Bit • bracket','silver',[(-1.051,7.182),(-1.115,7.244),(-1.329,7.146),(-1.513,7.15),(-1.513,7.013),(-1.316,7.002),(-1.139,7.072)],.476,.615,s,.015,1)
        across(slider,'Bit • drawbar','steel',[(-1.409,7.122),(-1.725,7.13),(-1.705,7.035),(-1.429,7.034)],.445,.556,s,.011,1)
        cyl(bit,'Bit • jaw hinge','silver',(s*.605,-1.142,7.158),.104,.234,'X',12)
        cyl(bit,'Bit • recessed cap','dark',(s*.745,-1.142,7.158),.047,.016,'X',8)
        cyl(bit,'Bit • trunnion','silver',(s*.696,-1.142,7.158),.119,.073,'X',12,.011)
        cyl(bit,'Bit • trunnion center','steel',(s*.735,-1.142,7.158),.074,.012,'X',12)
        cyl(slider,'Bit • stop','silver',(s*.425,-1.69,7.083),.151,.141,'X',12,.014,1)
        rod(slider,'Bit • taper','silver',(s*.491,-1.69,7.083),(s*.688,-1.69,7.083),.112,12,0,.071)
        rod(slider,'Bit • tip','silver',(s*.68,-1.69,7.083),(s*.852,-1.69,7.083),.071,12,0,.022)
        cyl(slider,'Bit • heel','steel',(s*.329,-1.69,7.083),.089,.041,'X',12)
        cyl(slider,'Bit • ferrule','steel',(s*.675,-1.69,7.083),.079,.022,'X',12)
        for i in range(2):
            x=.258+i*.088
            y=-1.536+i*.082
            stack(neck,'Fang • upper','ivory',[
                [(s*(x+dx),y+dy,7.282) for dx,dy in [(-.066,-.046),(.055,-.046),(.055,.046),(-.066,.046)]],
                [(s*(x+dx),y+dy,7.126-i*.009) for dx,dy in [(-.016,-.012),(.021,-.012),(.021,.016),(-.016,.016)]]],.005)
        stack(jaw,'Fang • lower','ivory',[
            [(s*x,y,6.945) for x,y in [(.226,-1.509),(.31,-1.509),(.31,-1.417),(.226,-1.417)]],
            [(s*x,y,7.078) for x,y in [(.246,-1.494),(.277,-1.494),(.277,-1.469),(.246,-1.469)]]],.005)
        legs(root,carriage,s)
    for o in root.children_recursive:
        if o.type!='MESH': continue
        for v in o.data.vertices:
            center=o.location+Vector(o.parent['pivot'])
            x,y,z=center+v.co
            if o.parent in (neck,jaw,bit,slider):
                if o.parent in (bit,slider):
                    # Keep the fins and center rod round as the pivot extends.
                    if 'bracket' in o.name:
                        v.co.y-=max(0,(-y-1.012)*.625)
                        v.co.x+=copysign(min(.12,max(0.,y+1.513)*.409),x)
                    elif 'drawbar' in o.name:
                        v.co.y-=max(0,(-y-1.012)*.625)
                    elif 'hinge' in o.name or 'trunnion' in o.name or 'cap' in o.name: v.co.y-=.081
                    else:v.co.y-=.423
                    v.co.z-=.066
                else:
                    if o.name.startswith(('Ear','Inner ear')):
                        v.co.y-=.131
                        v.co.z+=.017
                    if o.name.startswith(('Armored brow','Brow inlay')):
                        # Wedge shaped overhang above the ruby eyes.
                        v.co.z+=(7.78-z)*.08+(.017 if o.name.startswith('Brow inlay') else 0)-max(0,-y-1.2)*.148
                    v.co.y-=max(0,-y-1.012)*.46
                    if o.name.startswith(('Muzzle','Nasal ridge','Nose stripe','Incisors','Fang','Lower mandible','Mandible trim','Gums','Nose cap')):
                        v.co.y-=max(0,-y-1.36)*.194
                    # Spread out the bridge of the nose. Preserve the lower edge
                    # of the chest and taper into the shoulder saddle at the top.
                    if z<=7.05: lift=-.085*max(0,min(1,(z-6.3)/.45))
                    elif z<=7.56: lift=-.085+(z-7.05)*.346
                    else: lift=.09146-.076*(z-7.56)
                    v.co.z+=lift
            if o.name.startswith(('Cast chassis','Sliding shoulder casing','Face cradle','Helmet cheek','Cheek trim','Abutment','Gorget','Gorget channel','Dorsal access plate','Sacrum','Recess','Strip light','Rear grille','Louver','Rear hole')):
                v.co.x-=.282*x*max(0,min(1,(7.65-z)/1.24))
            if o.name.startswith(('Face cradle','Helmet cheek')):
                v.co.y+=max(0,6.86-z)*.42 + max(0,z-6.9)*.16
            if o.name.startswith(('Lower mask','Mountain crest','Peak accent','Sliding shoulder casing')):
                v.co.y+=max(0,6.82-z)*.56
            if o.parent.name.startswith('Bear • foreleg'):
                # Slightly inclined foreleg, keeping the toes level in solo mode.
                v.co.z+=.279-min(.162,max(0,(y+.17)*.189))
            if o.name.startswith('Helmet trim'):v.co.y+=.108
            if o.name.startswith(('Shoulder casting','Shoulder inlay','Shoulder inset','Lever bearing','Lever screw','Shoulder vanes')):
                v.co.x-=copysign(max(0,7.565-z)*.311,x)
    finish(root,carriage,neck)
    # The head rotates over a shallow, flush deck. Leave a little clearance
    # between the rounding on the yoke and the Crane's lower plate.
    for o in root.children_recursive:
        if o.type!='MESH' or o.name in ('Saddle • crane','Lock tongue','Key slot'):continue
        h=o.location.z+o.parent['pivot'][2]
        for v in o.data.vertices:
            v.co.z-=.43*max(0,v.co.z+h-7.958)
    return root

def legs(root,neck,s):
    # The hind legs turn through 90º to form the shoulder sockets.
    side=' R' if s<0 else ' L'
    hip=joint(root,'Bear • haunch'+side,(s*1.10,.19,6.65),rot=(-90,0,0),shift=(0,.335,-.14),interval=(.34,.92))
    cyl(hip,'Inboard spindle','steel',(.88*s,.19,6.65),.174,.272,'X',12)
    cyl(hip,'Bearing seal','rubber',(.897*s,.19,6.65),.203,.058,'X',12)
    across(hip,'Shoulder casting','black',[(-.668,8.048),(.21,8.041),(.357,7.931),(.318,6.726),(.101,6.501),(-.584,6.534),(-.864,6.751),(-.945,7.156)],.902,1.314,s,.137,3)
    across(hip,'Shoulder inset','rubber',[(-.606,8.01),(.172,8.008),(.207,6.58),(-.553,6.616),(-.726,6.784),(-.824,7.132)],1.312,1.332,s,.009)
    across(hip,'Shoulder inlay','black',[(-.586,7.969),(.142,7.971),(.157,6.617),(-.546,6.664),(-.701,6.816),(-.794,7.104)],1.33,1.356,s,.012)
    for j in range(3):
        y=-.609+.079*j
        across(hip,'Shoulder vanes','dark',[(y,7.196),(y,7.857),(y+.029,7.863),(y+.029,7.171)],1.33,1.37,s)
    cyl(hip,'Lever bearing','steel',(1.345*s,.061,6.685),.152,.050,'X',12,.01)
    cyl(hip,'Lever screw','black',(1.37*s,.061,6.685),.077,.017,'X',8)
    # The oblong double port faces upward in bear mode.
    angle=-15.75
    def anchor(x,h,d):
        return (s*x,-.778+sin(radians(-angle))*h-cos(radians(angle))*d,7.736+cos(radians(angle))*h+sin(radians(-angle))*d)
    for k,(m,r,d) in enumerate([('dark',.151,0),('silver',.126,.026)]):
        forms=[]
        for a,scale in [(-.081,.92),(.039,1),(.058,.95),(.064,.84)]:
            ring=[]
            for ss in (1,-1):
                for i in range(9):
                    theta=pi*i/8
                    ring.append(anchor(1.181+ss*.93*r*cos(theta)*scale,ss*(.121+.93*r*sin(theta)*scale),d+a))
            forms.append(ring)
        stack(hip,'Console',m,forms,smooth=True)
    for direction in (-1,1):
        cyl(hip,'Port rim','steel',anchor(1.181,direction*.128,.098),.086,.032,'Y',12,.005,rot=(angle,0,0))
        cyl(hip,'Port','void',anchor(1.181,direction*.128,.114),.059,.012,'Y',12,rot=(angle,0,0))
    box(hip,'Key','dark',anchor(1.181,0,.079),(.105,.067,.038),.008,1,(angle,0,0))
    cyl(hip,'Rotary coupling','yellow',(s*1.341,0,7.68),.332,.089,'X',18,.02)
    cyl(hip,'Coupling trim','dark',(s*1.386,0,7.68),.237,.025,'X',12,.006)
    cyl(hip,'Arm pin','black',(s*1.433,0,7.68),.15,.235,'X',12,.014)
    cyl(hip,'Pin well','void',(s*1.551,0,7.68),.087,.01,'X',12)
    across(hip,'Hock','yellow',[(.18,7.92),(.7,7.91),(.945,7.69),(.901,7.19),(.568,7.08),(.263,6.831)],.905,1.279,s,.042,2)
    across(hip,'Hind paw','yellow',[(.681,7.548),(.758,7.92),(1.179,8.064),(1.421,7.956),(1.46,7.85),(1.46,7.023),(1.1,6.9),(.91,7.159)],.874,1.29,s,.051,2)
    cyl(hip,'Ankle boss','dark',(s*1.288,.895,7.46),.198,.102,'X',12,.014)
    cyl(hip,'Ankle lock','silver',(s*1.342,.895,7.46),.128,.035,'X',8)
    for j in range(3):
        box(hip,'Hind sole grooves','dark',(s*1.082,1.464,7.707-j*.149),(.313,.012,.035))
    claws(hip,s,1.082,1.46,7.105,.365)
    # The forelegs tuck into the underside of the retracting forebody.
    front=joint(neck,'Bear • foreleg'+side,(s*.606,-.54,7.029),rot=(-90,0,0),shift=(s*.232,-.046,-.279),interval=(.03,.49))
    cyl(front,'Front arm socket','yellow',(s*.584,-.54,6.75),.388,.411,'X',20,.034,2)
    cyl(front,'Hub','gold',(s*.785,-.54,6.75),.267,.051,'X',12,.014)
    cyl(front,'Center hub','dark',(s*.812,-.54,6.75),.176,.027,'X',12,.006)
    cyl(front,'Center hub inset','void',(s*.828,-.54,6.75),.121,.014,'X',12)
    across(front,'Front shank','yellow',[(-.342,6.99),(.409,6.97),(.82,6.775),(.728,6.432),(.505,6.36),(-.232,6.464)],.452,.765,s,.038,2)
    across(front,'Front cuff','steel',[(-.13,7.01),(.078,7.01),(.056,6.398),(-.136,6.421)],.423,.789,s,.024)
    across(front,'Front shoe','yellow',[(.442,6.935),(.818,6.965),(.97,6.97),(.97,6.411),(.605,6.30),(.392,6.374)],.41,.803,s,.031,2)
    across(front,'Shank accent','gold',[(.128,6.587),(.327,6.542),(.284,6.338),(.102,6.362)],.436,.782,s,.017)
    cyl(front,'Ankle','dark',(s*.774,.58,6.674),.167,.144,'X',12,.016)
    cyl(front,'Ankle bolt','silver',(s*.844,.58,6.674),.105,.041,'X',8)
    for i in range(4):
        a=i*pi/2+pi/4
        y=-.54+.235*cos(a);z=6.75+.235*sin(a)
        cyl(front,'Front hub fastener','brass',(s*.811,y,z),.024,.017,'X',6)
    for i in range(4):
        a=i*pi/2+pi/4
        y=.276*cos(a);z=7.68+.276*sin(a)
        cyl(hip,'Rear hub fastener','brass',(s*1.387,y,z),.025,.014,'X',6)
    across(front,'Shank • sloped panel','gold',[(.138,6.904),(.633,6.928),(.503,6.774),(.11,6.7)],.744,.781,s,.009)
    across(hip,'Paw • sloped panel','gold',[(.77,7.774),(1.225,7.892),(1.392,7.776),(1.211,7.692),(.978,7.699)],1.271,1.304,s,.008)
    claws(front,s,.607,.97,6.457,.326)

def claws(p,s,center,base,origin,L):
    for i in (-1.5,-.5,.5,1.5):
        x=center+i*.093
        z=origin+abs(i)*.026
        # Metallic pressure cast claws, four per foot.
        across(p,'Claw','gold',[(base-.29,z+.102),(base-.18,z-L*.637),(base-.06,z-L),(base,z-L),(base,z+.066)],x-.043,x+.043,s,.014,1)

def finish(root,carriage,neck):
    # Narrow inset relief along the two cheeks. Smooth, low-profile shoulder fairings.
    for s in (-1,1):
        for i in range(2):
            z=7.508-i*.062
            decal(neck,'Cheek • pinstripe','gold',[(s*.451,-1.475,z),(s*.582,-1.465,z+.046),(s*.571,-1.47,z+.023),(s*.466,-1.479,z-.011)],.06)
        # Curved gold bezel around the temple flows into the chin.
        guide=[(.611,-1.052,7.952,.067),(.745,-1.095,7.902,.06),(.809,-1.123,7.816,.075),(.828,-1.165,7.577,.083),(.791,-1.173,7.285,.073),(.663,-1.149,6.779,.072),(.474,-.968,6.339,.074)]
        loops=[]
        for k,(x,y,z,w) in enumerate(guide):
            prev=guide[max(0,k-1)]
            nxt=guide[min(k+1,len(guide)-1)]
            theta=atan2(nxt[2]-prev[2],nxt[0]-prev[0])
            loops.append([(s*(x-sin(theta)*a*w),y+b,z+cos(theta)*a*w) for a,b in [(-.77,.039),(-.42,-.018),(.42,-.018),(.77,.039),(.79,.19),(-.73,.19)]])
        stack(carriage,'Collar • curved bezel','yellow',loops,smooth=True)
        # Tapered escutcheon line at the outer edge of the retracting head.
        across(carriage,'Neck • sweep','gold',[(-.905,7.789),(-.504,7.855),(-.343,7.832),(-.252,7.644),(-.392,7.644),(-.504,7.737)],.751,.829,s,.007)
        across(root,'Yoke • chamfer','dark',[(-.578,7.895),(.392,7.895),(.65,7.744),(-.376,7.446)],.805,.89,s,.026)
        across(root,'Yoke • pinstripe','gold',[(-.474,7.809),(.369,7.809),(.471,7.739),(-.395,7.619)],.877,.914,s,.009)

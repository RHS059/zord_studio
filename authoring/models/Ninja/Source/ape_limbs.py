"""Ape's two telescoping red arms, authored around the original slide axes."""
from kit import *
from ape import xyz, q, drum, stamp, profile


def shoulder(a, u, v, w, s):
    drum(a,'Trunnion • shoe','black',(u-.268*s,v,w),.088,.049,'X',16,.009)

    # A flanged bell, rising over the pin at the inside front of each arm.
    # The band follows the die line of the bell all the way around the back.
    count=24
    angle=-.406
    def bell(name,mat,section):
        vs=[];fs=[]
        for r,z,k in section:
            for i in range(count):
                t=angle+tau*i/count
                swell=max(0,cos(t-angle))**11
                vs.append(xyz(u+s*r*sin(t),v-.884*r*cos(t),w+z+k*swell))
        for i in range(count):
            for row in range(len(section)):
                x=row*count
                y=((row+1)%len(section))*count
                j=(i+1)%count
                fs.append((x+i,x+j,y+j,y+i))
        mesh(a,name,mat,vs,fs,smooth=True)
    bell('Shoulder • black dome','black',[
        (.014,.236,0),(.087,.231,0),(.156,.211,0),(.210,.174,0),
        (.247,.122,0),(.264,.073,.023),(.269,.024,.064),
        (.269,-.042,.082),(.249,-.042,.082),(.189,.128,0),(.014,.189,0)])
    drum(a,'Shoulder • crown','black',(u,v,w+.231),.018,.010,'Z',12)
    bell('Shoulder • arch','gold',[
        (.250,-.119,0),(.266,-.119,0),(.276,-.110,0),(.276,-.035,.086),
        (.270,-.027,.086),(.248,-.027,.086)])
    bell('Shoulder • lower roll','brass',[
        (.247,-.127,0),(.265,-.127,0),(.272,-.116,0),(.247,-.111,0)])
    def pin(name,material,r,d,off):
        c=xyz(u+s*sin(angle)*off,v-.884*cos(angle)*off,w-.032)
        cyl(a,name,material,c,r,d,'X',20,.005,1,rot=(0,0,-s*.37*180/pi))
    pin('Temple stud • boss','gold',.080,.036,.274)
    pin('Temple stud • seat','brass',.060,.013,.297)
    pin('Temple stud','silver',.050,.014,.309)


def mechanism(a,u,v,w,side,s,modern):
    """A nesting three-stage ram supports a real pin and a separate rotary race."""
    # These two surfaces belong to the bell casting and receive its final
    # fit in ape_modern.shape_armor. Keep the slide concentric with that fit.
    profile(a,'Upper piston • outer shell','black',u,v,w,[
        (.180,-.099),(.188,-.099),(.192,-.096),(.192,.145),
        (.188,.150),(.180,.150)],'Z',24,-1)
    profile(a,'Shoulder • skirt liner','black',u,v,w,[
        (.191,.112),(.210,.112),(.216,.120),(.194,.130)],'Z',24,-1)
    if modern:
        u*=.811
        v*=.769
    k=.786 if modern else .883
    axis=.124
    pin=xyz(u,v,w-axis)
    def slider(name,travel):
        return joint(a,'Ape / '+name+' '+side,pin,
                     shift=(0,0,travel),interval=(.04,.36))
    barrel=slider('bicep',.121)
    ram=slider('piston',.242)
    fork=slider('fork',.363)
    bend=slider('forearm',.363)
    roll=joint(bend,'Ape / swivel '+side,xyz(u,v,w-axis-.15),
               rot=(0,0,s*18),interval=(.005,.16))

    def layer(parent,name,m,section,offset=0,steps=24):
        return profile(parent,name,m,u,v,w-offset,[(k*r,d) for r,d in section],
                'Z',steps,-1)
    # Each tube has its own inside wall. Their shoulders remain captured
    # at full travel, then telescope up under the opaque bell for storage.
    for mount,radius,top,bottom in [(barrel,.168,-.095,.074),
                                    (ram,.148,-.090,.019)]:
        layer(mount,'Upper arm • cylinder','black',[
            (radius-.012,top),(radius,top),(radius,bottom-.007),
            (radius-.004,bottom),(radius-.012,bottom)])
        layer(mount,'Upper arm • lip','dark',[
            (radius-.002,bottom-.017),(radius+.002,bottom-.017),
            (radius+.002,bottom-.010),(radius-.002,bottom-.010)])
    # Recess the front of the fork for the return of the rotary collar
    # as the elbow passes a right angle. The heel remains full height.
    carriage=layer(fork,'Upper arm • carriage','black',[
        (.006,-.109),(.125,-.109),(.132,-.098),(.132,.002),
        (.126,.010),(.006,.010)])
    bridge=drum(fork,'Clevis • bridge','dark',(u,v,w-.0005),.118*k,.017,'Z',20,.003)
    for part in (carriage,bridge):
        origin=Vector(fork['pivot'])+part.location
        for vert in part.data.vertices:
            x,y,z=vert.co+origin
            front=min(0,x+1.98-v)
            vert.co.x-=front*.46
            vert.co.z+=front*.36

    # The transverse axle is part of the elbow. Two stationary annular
    # cheeks straddle its rotating knuckle, with a seated cap on each end.
    z=w-axis
    drum(bend,'Hinge • knuckle','black',(u,v,z),.085*k,.163*k,'X',24,.007)
    drum(bend,'Hinge • transverse shaft','steel',(u,v,z),.041*k,.294*k,'X',20,.002)
    for flank in (-1,1):
        center=u+flank*k*.106
        profile(fork,'Clevis • eye','black',center,v,z,[
            (k*r,k*x) for r,x in ((.045,-.017),(.090,-.017),(.095,-.012),
             (.095,.012),(.090,.017),(.045,.017))],'X',24,flank)
        contour=[(v+k*x,w-d) for x,d in [(-.036,-.009),(.039,-.009),
            (.055,.064),(.045,.079),(-.044,.079),(-.052,.059)]]
        stamp(fork,'Clevis • shoulder','black',contour,center-.015*k,center+.015*k,'X',.005)
        for label,m,r,off,depth in [('washer','brass',.081,.128,.007),
                                    ('face','gold',.069,.136,.010),
                                    ('bearing','dark',.048,.142,.007),
                                    ('pin','steel',.031,.148,.008)]:
            drum(bend,'Hinge • '+label,m,(u+flank*k*off,v,z),r*k,
                 depth*k,'X',20 if label!='pin' else 8,.0015)
        q(bend,'Hinge • key','black',(u+flank*k*.152,v,z),(.003,.038*k,.008*k),.001)
    drum(bend,'Swivel • drive','dark',(u,v,z-.107),.080*k,.126,'Z',22,.005)
    layer(bend,'Swivel • stationary race','black',[
        (.078,.076),(.082,.076),(.084,.087),(.085,.103),(.094,.131),(.078,.131)],axis)
    layer(bend,'Swivel • bearing','steel',[
        (.078,.131),(.094,.131),(.094,.143),(.078,.143)],axis)
    layer(roll,'Swivel • flange','black',[
        (.083,.145),(.105,.145),(.123,.158),(.135,.181),(.009,.181),
        (.009,.172),(.083,.172)],axis)
    layer(roll,'Swivel • gold retaining ring','gold',[
        (.119,.157),(.129,.157),(.136,.165),(.140,.181),(.130,.181)],axis)

    # The wrist and all fingers enter the bracer as one rigid casting.
    # Solid colour breaks above and below the shell expose the roll.
    layer(roll,'Bracer • collar','gold',[
        (.003,.179),(.146,.179),(.204,.194),(.228,.201),
        (.240,.211),(.239,.239),(.217,.239),(.217,.191),
        (.003,.191)],axis)
    layer(roll,'Bracer • chase','brass',[
        (.218,.239),(.238,.239),(.240,.246),(.218,.246)],axis)
    layer(roll,'Bracer • scarlet shell','red',[
        (.217,.244),(.232,.244),(.241,.252),(.241,.278),
        (.230,.438),(.226,.469),(.213,.469)],axis)
    layer(roll,'Bracer • lower seat','wine',[
        (.213,.460),(.229,.460),(.230,.470),(.213,.470)],axis)
    layer(roll,'Cuff','gold',[
        (.213,.469),(.229,.469),(.235,.475),(.233,.514),
        (.227,.521),(.213,.521)],axis)
    # Two fitted rails key the red sleeve to its rotary flange.
    for sidewall in (-1,1):
        q(roll,'Bracer • joint','wine',(u+sidewall*.233*k,v,z-.354),
          (.010*k,.022*k,.170),.003)
    hand=joint(roll,'Ape / hand '+side,xyz(u,v,z-.310),
               shift=(0,0,.297),interval=(.01,.22))
    # The coloured backplate rides with the hand through the whole bore.
    # Its lip and the wrist's bearing remain inside the cuff at full reach.
    drum(hand,'Grasp • runner','dark',(u,v,z-.204),.208*k,.017,'Z',24,.003)
    drum(hand,'Grasp • wrist bearing','wine',(u,v,z-.221),.153*k,.035,'Z',20,.005)
    fist(hand,u,v,z,s,k)


def fist(h,u,v,w,s,k):
    # In this frame x is lateral (away from the body) and y is dorsal
    # travel towards the back of the suit. Index fingers are at the front.
    def pt(x,y,d):
        # The bevels of the knuckles follow the inside of the round cuff.
        x=(x+.012)*1.56
        y*=1.63
        r=hypot(x,y)
        if r>.194:
            f=(.194+.012*(1-exp(-28*(r-.194))))/r
            x*=f
            y*=f
        return xyz(u+s*k*x,v+k*y,w-.213-(d-.318)*1.113)
    def plate(name,m,stations,cut=.24):
        # Crisp chamfers survive both the native export and the low-poly pass.
        vs=[];fs=[]
        for x,y,d,hx,hy in stations:
            k=1-cut
            for dx,dy in ((-1,-k),(-k,-1),(k,-1),(1,-k),
                          (1,k),(k,1),(-k,1),(-1,k)):
                vs.append(pt(x+hx*dx,y+hy*dy,d))
        last=len(vs)-8
        fs.extend((tuple(range(7,-1,-1)),tuple(range(last,last+8))))
        for row in range(0,last,8):
            for i in range(8):
                j=(i+1)%8
                fs.append((row+i,row+j,row+j+8,row+i+8))
        mesh(h,name,m,vs,fs)
    plate('Grasp • wrist','wine',[
        (0,0,.318,.070,.073),(0,0,.381,.083,.082),
        (.026,0,.465,.058,.084)],.45)
    plate('Grasp • backplate','red',[
        (.013,0,.353,.069,.075),(.024,0,.382,.076,.092),
        (.042,0,.472,.068,.108),(.042,0,.501,.052,.096)],.39)
    # A rounded palm bridges the four fingers without filling their joint lines.
    plate('Grasp • palm','wine',[
        (0,0,.438,.049,.071),(0,0,.497,.074,.103),
        (0,0,.554,.069,.098)],.31)
    for i in range(4):
        y=(i-1.5)*.055
        d=.583+(.001,.005,-.003,-.017)[i]
        x=(.065,.073,.070,.059)[i]
        plate('Grasp • knuckle','red',[
            (x,y,.473,.031,.021),(x,y,.492,.040,.026),
            (x,y,d-.027,.041,.026),(x-.008,y,d-.006,.034,.022)])
        plate('Grasp • middle link','red',[
            (-.016,y,d-.048,.046,.021),(-.017,y,d-.036,.056,.025),
            (-.021,y,d+.008,.052,.025),(-.024,y,d+.018,.042,.019)])
        plate('Grasp • curled tip','red',[
            (-.055,y,.468,.021,.018),(-.067,y,.489,.028,.023),
            (-.077,y,d-.024,.030,.025),(-.071,y,d-.009,.020,.019)])
    plate('Grasp • thumb root','red',[
        (-.022,-.056,.383,.029,.024),(-.049,-.071,.412,.043,.034),
        (-.088,-.074,.479,.031,.037),(-.090,-.061,.496,.028,.030)],.40)
    plate('Grasp • opposing thumb','red',[
        (-.098,-.059,.470,.021,.030),(-.111,-.042,.489,.026,.045),
        (-.116,-.009,.527,.022,.038),(-.111,-.004,.538,.016,.032)],.36)


def arm(p,s):
    side='L' if s<0 else 'R'
    modern=abs(p['pivot'][1])<.4
    u=s*(.272/.811 if modern else .296)
    v=.342/.769 if modern else .263
    w=2.878
    slide=(-.340,.548*s,0) if modern else (-.261,.625*s,0)
    a=joint(p,'Ape / shoulder '+side,xyz(u,v,w),rot=(-s*12,10,0),
            shift=slide,interval=(.28,.77))
    a['swing']=[0,52,0]
    shoulder(a,u,v,w,s)
    if not modern:
        # The fixed glove edition has a shallower cavity behind the breastplate.
        for part in a.children:
            origin=V(a['pivot'])+part.location
            for vert in part.data.vertices:
                d=origin.x+vert.co.x+1.98-v
                vert.co.x-=.46*min(0,d+.203)
    mechanism(a,u,v,w,side,s,modern)

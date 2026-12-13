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
    """A three-stage ram carries the two-axis elbow and wrist turntable."""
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
    def layer(parent,name,m,section,offset=0,steps=24):
        return profile(parent,name,m,u,v,w-offset,[(k*r,d) for r,d in section],
                'Z',steps,-1)
    # Each tube has its own inside wall. Their shoulders remain captured
    # at full travel, then telescope up under the opaque bell for storage.
    for mount,radius,top,bottom in [(barrel,.168,-.078 if modern else -.095,.074),
                                    (ram,.148,-.090,.019)]:
        layer(mount,'Upper arm • cylinder','black',[
            (radius-.012,top),(radius,top),(radius,bottom-.007),
            (radius-.004,bottom),(radius-.012,bottom)])
        layer(mount,'Upper arm • lip','dark',[
            (radius-.002,bottom-.017),(radius+.002,bottom-.017),
            (radius+.002,bottom-.010),(radius-.002,bottom-.010)])
    from master_elbow import cartridge, HALF_SPAN
    from ape_sockets import shells, bracer
    z=w-axis
    _,bend=cartridge(fork,u,v,z,k,'Ape / master '+side,'Ape / forearm '+side)
    shells(fork,bend,u,v,k,z+HALF_SPAN,z-HALF_SPAN)
    roll=joint(bend,'Ape / swivel '+side,xyz(u,v,z-.15),
               rot=(0,0,s*18),interval=(.005,.16))
    # Sleeve keys fit the opposed grooves in each white mounting block.
    for part,sign in ((fork,1),(bend,-1)):
        for wall in (-1,1):
            shape=[(u+wall*x*k,v+y*k) for x,y in [
                (.052,-.010),(.067,-.020),(.109,-.020),
                (.109,.020),(.067,.020),(.052,.010)]]
            stamp(part,'Socket • key','black',shape,
                  *sorted((z+sign*.149,z+sign*.166)),'Z')
    # The upper pin locks to the ram. The lower spindle turns in its
    # insert, with a steel thrust washer between socket and bracer.
    drum(fork,'Socket • arbor','black',(u,v,z+.184),.036*k,.061,'Z',12)
    drum(fork,'Socket • retainer','black',(u,v,z+.214),.109*k,.012,'Z',16)
    drum(roll,'Swivel • spindle','dark',(u,v,z-.170),.036*k,.045,'Z',16)
    layer(bend,'Swivel • thrust race','steel',[
        (.101,.169),(.125,.169),(.129,.171),(.129,.173),(.101,.173)],axis)
    layer(roll,'Swivel • flange','black',[
        (.104,.174),(.132,.174),(.143,.177),(.145,.181),(.104,.181)],axis)
    bracer(roll,u,v,z,k)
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

"""Ape's two telescoping red arms, authored around the original slide axes."""
from kit import *
from ape import xyz, q, drum, orb, stamp, profile


def shoulder(a, u, v, w, s):
    # The socket lives in the body while the inset cap travels on the bell.
    drum(a.parent,'Sliding trunnion','black',(.611*s,.042,w-.051),
         .122,.263,'X',20,.018,2)
    drum(a.parent,'Trunnion • trim','dark',(.724*s,.042,w-.051),
         .126,.020,'X',20,.006)
    if abs(a.parent['pivot'][1])<.4:
        # A diagonal guide inside the split back keeps the shoulder captured
        # after its shoe has passed the exposed face of the trunnion.
        rod(a.parent,'Trunnion • guide','black',
            xyz(s*.665,.093,w-.037),xyz(s*.53,.308,w-.024),.061,14,.007)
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
        (.269,-.042,.082),(.249,-.042,.082),(.176,.134,0),(.014,.189,0)])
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


def sleeve(a,b,u,v,w):
    # The machining pass turns the piston to 66% of the blank diameter.
    # A split yoke continues the outer edges around the stowed fist.
    drum(a,'Upper piston','black',(u,v,w-.124),.184,.336,'Z',20,.009)
    # A cowl is open at the rear so the angled forearm can slide past it.
    cuts=[(.120,.092),(.157,.096),(.160,.110),(.160,.295),(.157,.308),
          (.160,.316),(.154,.514),(.151,.531),(.145,.531),(.148,.160),(.120,.156)]
    vs=[];fs=[]
    for i in range(17):
        t=radians(10.71*(i-8))
        start=len(vs)
        end=start+len(cuts)
        vs.extend(xyz(u+r*sin(t),v-r*cos(t),w-d+.040*abs(sin(t))**3*max(0,(d-.316)/.215)) for r,d in cuts)
        if not i:fs.append(tuple(range(end-1,start-1,-1)))
        else:
            for k in range(start,end):
                nextk=k+1 if k+1<end else start
                fs.append((k,nextk,nextk-len(cuts),k-len(cuts)))
    fs.append(tuple(range(start,end)))
    mesh(a,'Bicep • sliding jacket','black',vs,fs,smooth=True)
    for side in (-1,1):
        stamp(a,'Elbow fork','black',[(v+x,w-d) for x,d in (
            (-.064,.213),(.051,.213),(.006,.431),(-.014,.567),
            (-.044,.570),(-.076,.526),(-.081,.399))],
            *sorted((u+side*.139,u+side*.151)),'X',.008)
        drum(a,'Elbow fork • race','dark',(u+side*.151,v-.039,w-.436),.047,.007,'X',14,.002)
        drum(a,'Elbow fork • pin','black',(u+side*.155,v-.039,w-.436),.033,.006,'X',12,.002)
    # Annular pieces leave a continuous pocket for the fist to retract into.
    # Distances below run down from the shoulder in the fully stowed pose.
    def turn(name,m,contour,n=22):
        obj=profile(b,name,m,u,v,w,contour,'Z',n,-1)
        origin=Vector(b['pivot'])+obj.location
        for vert in obj.data.vertices:
            x,y,z=origin+vert.co
            depth=z-5.422
            # Ease the return wall back where it passes the shoulder piston.
            if name.startswith('Flex sleeve'):
                vert.co.y+=(y-u)*.095
                vert.co.x+=.023 if x+1.98<v else .023-(x+1.98-v)*.114
            else:
                vert.co.x+=max(0,1-depth/.33)*.026
    turn('Flex sleeve','black',[
        (.195,.043),(.197,.043),(.202,.055),(.204,.086),(.207,.161),
        (.208,.180),(.208,.192),(.190,.192)])
    turn('Flex sleeve • joint','rubber',[
        (.203,.094),(.206,.094),(.206,.108),(.203,.111)],20)
    turn('Bracer • collar','gold',[
        (.188,.147),(.221,.147),(.232,.157),(.234,.211),(.229,.222),
        (.192,.222)])
    turn('Bracer • chase','brass',[
        (.219,.219),(.230,.219),(.231,.231),(.219,.231)])
    turn('Bracer • scarlet shell','red',[
        (.191,.221),(.220,.221),(.227,.235),(.229,.273),
        (.224,.339),(.200,.535),(.192,.580),(.174,.580)])
    turn('Bracer • lower seat','wine',[
        (.174,.572),(.194,.572),(.194,.591),(.174,.591)])
    turn('Cuff','gold',[
        (.173,.582),(.193,.582),(.200,.591),(.197,.641),(.191,.649),
        (.172,.649)])
    turn('Cuff • inner roll','brass',[
        (.172,.636),(.179,.638),(.178,.651),(.172,.651)])


def fist(h,u,v,w,s):
    # In this frame x is lateral (away from the body) and y is dorsal
    # travel towards the back of the suit. Index fingers are at the front.
    def pt(x,y,d):
        return xyz(u+s*(.96*x+.003),v+.025+.919*y,w-d)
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
    b=joint(a,'Ape / forearm '+side,xyz(u,v,w-.425),
            shift=(-.018,0,.483),rot=(0,13,0),interval=(.04,.36))
    sleeve(a,b,u,v,w)
    h=joint(b,'Ape / hand '+side,xyz(u,v,w-.558),
            shift=(-.06974,0,.30205),interval=(.01,.22))
    fist(h,u,v,w,s)

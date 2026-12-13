"""Frog Zord • articulated forelegs and lower chassis."""
from kit import *

# The upper stop of the telescoping hip carriage.  In the deployed stance,
# the legs rotate about this forward bearing under the Frog's chin.
HIP_Y, HIP_Z = -.437, 4.807
def carriage_shift(s):
    arm=V((0,.33-HIP_Y,5.01-HIP_Z))
    return V((s*.472,0,0))+arm-matxyz((-50,0,0))@arm

def shell(p,n,m,rings,smooth=True):
    N=len(rings[0]); verts=[v for row in rings for v in row]
    faces=[tuple(range(N-1,-1,-1)),tuple(range(len(verts)-N,len(verts)))]
    faces.extend((a+j,a+(j+1)%N,a+N+(j+1)%N,a+N+j) for a in range(0,len(verts)-N,N) for j in range(N))
    return mesh(p,n,m,verts,faces,smooth=smooth)
def oval(z,x,y,w,d,r):
    # Arc corners on pressed shells
    return [(x+a*(w-r)+r*cos(t),y+c*(d-r)+r*sin(t),z) for i,(a,c) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for t in [i*pi/2+k*pi/6 for k in range(4)]]
def skin(p,n,m,spec):
    return shell(p,n,m,[oval(*line) for line in spec])

def face(p):
    # Paired scoops, divided by a metallic ridge over the lip.
    belt=5.692
    profile=[(-1.28,.18,.018),(-1.26,.39,.085),(-1.18,.65,.19),(-1.055,.82,.30),(-.88,.972,.398),(-.669,1.07,.467),(-.41,1.126,.500),(-.185,1.142,.508),(.12,1.132,.508),(.40,1.085,.508),(.67,1.01,.485),(.865,.92,.454),(.99,.855,.404),(1.025,.812,.337)]
    # smoothly tapered superellipse cross sections along nose and hood
    def sect(y,w,h):
        row=[]
        for i in range(-10,11):
            t=i*pi/20
            row.append(((w*sin(t) if abs(i)!=1 else i*max(w*sin(pi/20),min(w*.26,.125))),y,belt+h*max(0,cos(t))**.76))
        return row
    shell(p,'Crown • double camber','black',[sect(*row) for row in profile])
    shell(p,'Snout • center inlay','steel',[[ (x,y,z+.009) for x,y,z in sect(*row)[9:12] ] + [(x*.96,y,z-.032) for x,y,z in sect(*row)[9:12][::-1]] for row in profile])
    arc=[(w,y) for y,w,h in profile]+[(-w,y) for y,w,h in profile[::-1]]
    shell(p,'Chrome jaw seal','steel',[[(x*s,y*s,belt+h) for x,y in arc] for s,h in [(.985,-.077),(1.002,-.057),(1.007,-.02),(.998,.002)]])
    prism(p,'Mouth • recess','void',[(x*.94,y*.956) for x,y in arc],belt-.171,belt-.063,'Z')
    jaw=joint(p,'Mouth hinge',(0,-.26,5.46))
    shell(jaw,'Lower jaw','black',[[(x*s,y*t+o,belt+h) for x,y in arc] for s,t,o,h in [(.36,.32,-.14,-.751),(.49,.50,-.12,-.710),(.69,.67,-.07,-.628),(.815,.785,-.044,-.51),(.904,.87,-.015,-.378),(.94,.92,-.01,-.220),(.94,.93,0,-.116),(.925,.919,0,-.091)]])
    # central undertray
    shell(jaw,'Chin fin','rubber',[[(x*w,y,z+dz) for x,dz in [(-1,0),(-.89,-.026),(.89,-.026),(1,0),(.91,.08),(-.91,.08)]] for y,z,w in [(-1.19,5.55,.31),(-1.125,5.29,.245),(-.995,5.135,.28),(-.79,4.972,.352),(-.469,4.921,.34),(-.16,4.909,.33)]])
    for s in [-1,1]:
        x=s*.455
        socket=[(x+s*u,z) for u,z in [(-.211,6.136),(-.129,6.277),(.107,6.270),(.214,6.168),(.151,5.943),(-.119,5.924)]]
        shell(p,'Optics • hood','black',[[(x+(a-x)*w,y,z+h) for a,z in socket] for y,w,h in [(-.99,.852,-.018),(-.967,.995,0),(-.836,1.,0),(-.474,1.164,-.101),(-.31,1.28,-.148)]])
        cyl(p,'Optics • bezel','dark',(x,-.978,6.142),.131,.054,'Y',18,.013)
        cyl(p,'Optics • shadow','void',(x,-1.009,6.142),.107,.021,'Y',18)
        ball(p,'Optics • lens','ruby',(x,-1.023,6.142),(.179,.124,.175),14,6)
        # detents catching the bear chassis
        box(p,'Dock • mortise','rubber',(s*.427,.462,6.184),(.316,.345,.069),.021)
        box(p,'Dock • inset','void',(s*.427,.462,6.216),(.225,.238,.012),.005)
    box(p,'Dock • spine','black',(0,.777,6.154),(.365,.258,.105),.025)
    for x in [-.065,.065]:
        cyl(p,'Snout • vent','void',(x,-1.235,5.829),.017,.012,'Y',10,rot=(-35,0,0))

def fore(p,s):
    lr='L' if s>0 else 'R'
    ax=s*.71
    q=joint(p,'Forelimb • '+lr,(ax,-.708,5.24),rot=(-20,0,0),shift=(0,0,-.11175),interval=(.04,.79))
    cyl(q,'Glenoid cap','steel',(ax,-.708,5.24),.226,.455,'X',16,.025)
    cyl(q,'Shoulder stud','silver',(ax+s*.234,-.708,5.24),.165,.038,'X',16,.014)
    skin(q,'Upper limb • gauntlet','silver',[
        (4.526,.797*s,-.699,.167,.158,.066),
        (4.565,.792*s,-.699,.202,.191,.079),
        (4.898,.746*s,-.699,.251,.221,.097),
        (5.152,.718*s,-.699,.259,.245,.128),
        (5.335,.698*s,-.691,.217,.190,.11),
        (5.399,.691*s,-.69,.131,.123,.078)])
    # Dual seams at elbow and wrist
    cyl(q,'Elbow • collar','silver',(.797*s,-.693,4.511),.17,.061,'Z',12,.011)
    cyl(q,'Elbow • stem','steel',(.797*s,-.693,4.433),.151,.361,'Z',12)
    q=joint(q,'Elbow • '+lr,(.803*s,-.695,4.51),rot=(-10,0,0),shift=(0,0,-.184),interval=(.08,.84))
    skin(q,'Forearm cuff','silver',[(4.004,.84*s,-.70,.151,.143,.047),(4.039,.84*s,-.70,.176,.179,.067),
      (4.341,.813*s,-.697,.226,.195,.093),(4.433,.807*s,-.696,.221,.193,.102),(4.482,.80*s,-.696,.184,.150,.066)])
    for side in [-1,1]:
        x=s*.82
        pts=[(x+u*side,z) for u,z in [(.03,4.094),(.043,4.34),(.086,4.407),(.176,4.446),(.185,4.38),(.133,4.08)]]
        prism(q,'Cuff • recessed flutes','steel',pts,-.897,-.856,b=.006)
    cyl(q,'Wrist • bearing','steel',(.84*s,-.689,4.009),.151,.072,'Z',12)
    box(q,'Wrist • hinge','dark',(.842*s,-.688,3.919),(.273,.267,.274),.035)
    cyl(q,'Wrist • swivel','silver',(.842*s,-.692,3.90),.144,.323,'X',12,.024)
    q=joint(q,'Palm fold • '+lr,(.842*s,-.692,3.90),rot=(-60,0,0),interval=(.25,.89))
    x=s*.84
    pts=[(-.739,3.541),(-.858,3.684),(-.846,3.819),(-.779,3.886),(-.630,3.827),(-.555,3.712),(-.548,3.425),(-.622,3.419)]
    prism(q,'Palm','silver',pts,x-.276,x+.276,'X',b=.024)
    box(q,'Palm • rebate','dark',(x,-.847,3.889),(.258,.104,.253),.021)
    box(q,'Wrist lock','silver',(x,-.866,3.891),(.216,.091,.212),.016)
    for i in range(4):
        u=x+(i-1.5)*.133
        prism(q,'Fore digit','silver',[(-.874,3.723),(-.824,3.623),(-.66,3.351),(-.589,3.308),(-.514,3.33),(-.526,3.716),(-.69,3.715)],u-.054,u+.054,'X',b=.011)

def pivot_cap(p,x,y,z,r,s):
    cyl(p,'Bearing seat','black',(x-s*.098,y,z),r*1.12,.313,'X',20)
    cyl(p,'Cap • bronze trim','brass',(x+s*.055,y,z),r,.065,'X',20)
    # Spun gold cap with fine offset rolled lip
    circles=[(0,r*.965),(.036,r),(.062,r*.921),(.05,r*.813),(.093,r*.725),(.125,r*.25)]
    shell(p,'Cap • sunburst','gold',[[(x+s*(u+.062),y+v*cos(t*pi/10),z+v*sin(t*pi/10)) for t in range(20)] for u,v in circles])

def foot(p,s):
    x=s*1.095
    # Hinged heel and inset five-toed toe plate.
    pts=[(-1.471,.0),(.85,.0),(.85,.155),(.719,.395),(.315,.564),(-.194,.566),(-.524,.462),(-1.21,.358),(-1.416,.268)]
    prism(p,'Foot • sabot','black',pts,x-.611,x+.611,'X',b=.037,seg=2)
    prism(p,'Foot • tread','rubber',[(-1.425,0),(.845,0),(.845,.115),(-1.44,.115)],x-.609,x+.609,'X',b=.014)
    # inset face and separate silver toes
    pts=[(-.544,.468),(-.601,.512),(-1.261,.407),(-1.452,.315),(-1.484,.058),(-1.176,.047)]
    prism(p,'Toecap • inset','steel',pts,x-.437,x+.437,'X',b=.018)
    for i in range(5):
        xr=x+(i-2)*.192
        pts=[(-.777,.477),(-.793,.529),(-1.299,.445),(-1.48,.311),(-1.558,.012),(-1.367,.012),(-1.268,.216),(-.899,.339)]
        prism(p,'Toe • crown','silver',pts,xr-.057,xr+.057,'X',b=.021)
    # Moving socket under the shin
    prism(p,'Heel saddle','rubber',[(-.29,.416),(.293,.39),(.279,.609),(.232,.925),(.097,1.128),(-.164,1.117),(-.248,.726)],x-.378,x+.378,'X',b=.037)
    cyl(p,'Heel pivot','steel',(x,0,1.23),.261,.694,'X',12)
    cyl(p,'Heel • rocker','dark',(x,0,.583),.155,.834,'X',14,.015)
    cyl(p,'Heel • pin','silver',(x+s*.409,0,.583),.102,.067,'X',12,.009)

def badge(p,s):
    # Slightly proud red satin insert. Its lettering and rim bend with the fascia.
    rows=[(1.378,1.006,-.947,.334),(1.973,.976,-.849,.333),(2.598,.939,-.789,.327),(2.725,.932,-.816,.327),(3.413,.891,-.81,.332)]
    def panel(n,m,seq,d=.045):
        return shell(p,n,m,[[(s*(x+u),y+v,z) for u,v in [(-w,0),(w,0),(w,d),(-w,d)]] for z,x,y,w in seq],smooth=False)
    panel('Greave • frame','black',[(z,x,y+.021,w+.041) for z,x,y,w in rows],.332)
    panel('Greave • gilt border','gold',rows)
    panel('Greave • red enamel','red',[(z+( .018 if i==0 else -.047 if i==4 else 0),x,y-.009,w-.052) for i,(z,x,y,w) in enumerate(rows)])
    x=s*.886; z=3.144
    for r,y,m in [(.248,-.858,'brass'),(.233,-.88,'gold'),(.179,-.904,'brass'),(.161,-.919,'gold')]:
        prism(p,'Clan pentagon',m,[(x+sin(i*2*pi/5)*r,z+cos(i*2*pi/5)*r) for i in range(5)],y,y+.055,b=.008)
    prism(p,'Crest • curl','brass',[(x+s*dx,z+dz) for dx,dz in [(.183,.054),(.075,.079),(-.039,.007),(-.037,-.052),(.006,-.038),(-.004,-.021),(.058,.04)]],-.942,-.887,b=.008)

def boot(p,s):
    # Vertical ring sections. Upper and lower bores drive the changing
    # cross section. Large flats carry the crest and side discs.
    rows=[
      (.794,1.043,.389,.237,.135),
      (.832,1.043,.500,.429,.188),
      (.907,1.043,.572,.602,.202),
      (.998,1.043,.632,.777,.225),
      (1.104,1.041,.644,.859,.232),
      (1.314,1.029,.646,.871,.232),
      (1.53,1.003,.637,.859,.231),
      (2.03,.978,.601,.781,.22),
      (2.492,.95,.573,.728,.208),
      (2.72,.934,.562,.711,.20),
      (3.072,.904,.555,.692,.192),
      (3.317,.889,.546,.637,.186),
      (3.499,.884,.534,.502,.193),
      (3.588,.882,.508,.358,.174),
      (3.634,.88,.449,.235,.161),
      (3.64,.88,.393,.184,.142)]
    def ring(row,extra=0):
        z,x,w,d,r=row
        cy=min(.099,max(0,z-2.88)*.28)
        return oval(z,s*x,-cy,w+extra,d+extra-cy,r+extra)
    shell(p,'Greave • body','black',[ring(row) for row in rows])
    def cut(z):
        for n,m in zip(rows,rows[1:]):
            if n[0]<=z<=m[0]:
                t=(z-n[0])/(m[0]-n[0]);return [a+(b-a)*t for a,b in zip(n,m)]
    def band(n,m,h,w,r):
        shell(p,n,m,[ring(cut(h+t*w),offset) for t,offset in [(-.50,-.008),(-.37,r),(.37,r),(.50,-.008)]])
    for i in range(4): band('Greave • raised rib','black',1.704+i*.108,.071,.015)
    band('Greave • trim','silver',2.435,.242,.01)
    for z,x,r in [(1.23,1.668,.381),(3.18,1.43,.315)]:
        pivot_cap(p,s*x,0,z,r,s)
        xi=.421 if z<2 else .36
        cyl(p,'Inboard hinge','rubber',(s*(xi+.071),0,z),r,.237,'X',14)
        cyl(p,'Inboard lock','black',(s*(xi-.036),0,z),r*.83,.07,'X',14,.018)
        cyl(p,'Spindle • socket','void',(s*(xi-.079),0,z),.077,.021,'X',8)
    # Rear screen divided in two, with dark insert panels and raised bars.
    def screen(m,z1,z2,w,dx,d):
        shell(p,'Rear vents',m,[[(s*(x+dx+u),r+v+d-min(.198,max(0,z-2.88)*.56),z) for u,v in [(-w,0),(w,0),(w,-.135),(-w,-.135)]] for z,x,_,r,_ in [cut(z1),cut(z2)]],False)
    screen('silver',2.079,2.846,.384,0,.025)
    screen('black',2.115,2.495,.346,0,.035)
    for i in [-1,1]:screen('rubber',2.535,2.806,.159,i*.187,.035)
    for z in [2.869,2.931]:screen('rubber',z,z+.038,.304,0,.023)
    badge(p,s)

def thigh(p,s):
    # tapered cheek and recessed bearing
    x=.829*s
    pts=[(-.262,3.511),(-.36,4.861),(-.245,5.18),(.032,5.381),(.394,5.347),(.551,5.211),(.675,5.051),(.698,4.409),(.481,4.04),(.215,3.876),(.156,3.541),(-.129,3.383)]
    prism(p,'Thigh • shell','silver',pts,x-.344,x+.344,'X',b=.066,seg=2)
    cyl(p,'Hip • boss','dark',(s*1.13,HIP_Y,HIP_Z),.253,.136,'X',18,.017)
    cyl(p,'Hip • cap','silver',(s*1.193,HIP_Y,HIP_Z),.189,.055,'X',18,.017)
    cyl(p,'Pelvic slide','steel',(s*.74,.33,5.01),.205,.828,'X',14)
    cyl(p,'Knee • hinge','dark',(s*.898,.0,3.18),.218,.765,'X',12)
    cyl(p,'Pelvic bearing','steel',(s*.829,HIP_Y,HIP_Z),.234,.608,'X',14,.014)
    cyl(p,'Hip • lock','steel',(s*1.22,HIP_Y,HIP_Z),.059,.019,'X',6)
    # Additional knee dome in the frog form
    cyl(p,'Knee • barrel','silver',(s*.806,.0,3.18),.477,.690,'X',16,.037)
    # Metal shield follows the rounded knee as the black shin rotates.
    cover=[(.127,2.637),(-.092,2.566),(-.303,2.625),(-.48,2.727),(-.591,2.892),(-.646,3.109),(-.628,3.422),(-.540,4.103),(-.621,4.589),(-.674,4.790),(-.644,4.965),(-.505,5.162),(-.205,5.356),(.163,5.412),(.267,5.202),(.178,3.383),(.363,2.801)]
    prism(p,'Thigh • arc shield','silver',cover,x-.319,x+.319,'X',b=.043,seg=2)
    cyl(p,'Knee • locking drum','dark',(s*.85,0,3.18),.533,.879,'X',20,.019)
    prism(p,'Knee • clevis','dark',[(-.04,3.29),(.29,3.23),(.249,3.644),(.190,3.856),(-.126,4.056),(-.25,3.778)],x-.291,x+.291,'X',b=.026)
    box(p,'Thigh • lower band','steel',(x,.244,4.132),(.696,.547,.043),.015)
    prism(p,'Thigh • access plate','steel',[(.382,4.031),(.545,4.223),(.637,4.422),(.661,4.89),(.518,5.118),(.278,5.199),(.035,5.142),(-.128,4.915),(-.138,4.037)],min(s*1.166,s*1.196),max(s*1.166,s*1.196),'X',b=.009)
    prism(p,'Thigh • backplate','silver',[(.380,4.071),(.532,4.241),(.614,4.422),(.630,4.88),(.487,5.098),(.278,5.162),(.053,5.107),(-.095,4.912),(-.098,4.076)],min(s*1.192,s*1.219),max(s*1.192,s*1.219),'X',b=.007)
def build():
    p=joint(None,'Frog',(0,.33,5.01))
    cyl(p,'Pelvic transverse','black',(0,.33,5.01),.37,1.657,'X',16,.039)
    prism(p,'Pelvic yoke','black',[(-.628,4.914),(-.621,4.766),(-.444,4.59),(.033,4.59),(.307,4.968),(.191,5.255),(-.431,5.212)],-.459,.459,'X',b=.05)
    cyl(p,'Forward trunnion','dark',(0,HIP_Y,HIP_Z),.173,1.39,'X',14,.012)
    box(p,'Central carrier','black',(0,.329,5.028),(1.22,.946,.711),.12,2)
    cyl(p,'Pivot shaft','steel',(0,.809,5.111),.125,.858,'X',16,.016)
    for i in [-1,1]:
        cyl(p,'Shaft seat','dark',(i*.39,.809,5.111),.168,.126,'X',16,.016)
    neck=joint(p,'Dorsal hinge',(0,.33,5.01),rot=(90,0,0),interval=(.18,.94))
    box(neck,'Bridge','black',(0,.317,5.463),(.974,.696,1.24),.105,2)
    box(neck,'Extending chassis','rubber',(0,.297,5.938),(.851,.594,.498),.055,2)
    head=joint(neck,'Crown slide',(.0,.33,5.65),rot=(-90,0,0),shift=(0,-.223,1.164),interval=(.18,.94))
    face(head)
    for s in (-1,1):
        fore(head,s)
        lr='L' if s>0 else 'R'
        femur=joint(p,'Hip • '+lr,(s*.829,HIP_Y,HIP_Z),rot=(-50,0,0),shift=carriage_shift(s),interval=(.12,.83))
        thigh(femur,s)
        shin=joint(femur,'Knee • '+lr,(s*.881,0,3.18),rot=(140,0,0),shift=(s*.167,0,0),interval=(.12,.83))
        boot(shin,s)
        heel=joint(shin,'Ankle • '+lr,(s*1.04,0,1.23),rot=(-90,0,0),shift=(-s*.036,-.162,.887),interval=(.12,.83))
        foot(heel,s)
    return p

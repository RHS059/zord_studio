"""Frog Zord • articulated forelegs, Ninja edition."""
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
    return [(x+a*(w-r)+r*cos(t),y+c*(d-r)+r*sin(t),z) for i,(a,c) in enumerate([(1,1),(-1,1),(-1,-1),(1,-1)]) for t in [i*pi/2+k*pi/4 for k in range(3)]]
def skin(p,n,m,spec):
    return shell(p,n,m,[oval(*line) for line in spec])

def face(p):
    # Paired scoops, divided by a metallic ridge over the lip.
    belt=5.692
    profile=[(-1.236,.163,.017),(-1.214,.34,.084),(-1.169,.555,.175),(-1.027,.763,.30),(-.846,.919,.403),(-.69,.994,.469),(-.443,1.073,.496),(-.171,1.091,.508),(.12,1.083,.508),(.40,1.047,.508),(.673,1.006,.488),(.917,.919,.435),(1.025,.757,.335)]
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
    shell(jaw,'Lower jaw','black',[[(x*s,y*t+o,belt+h) for x,y in arc] for s,t,o,h in [(.25,.31,-.123,-.728),(.452,.484,-.094,-.688),(.613,.614,-.071,-.608),(.759,.727,-.051,-.524),(.868,.841,-.031,-.39),(.93,.903,-.01,-.224),(.946,.936,0,-.116),(.925,.919,0,-.091)]])
    for s in [-1,1]:
        x=s*.421
        socket=[(x+s*u,z) for u,z in [(-.211,6.136),(-.129,6.277),(.107,6.270),(.214,6.168),(.151,5.884),(-.119,5.879)]]
        shell(p,'Optics • hood','black',[[(x+(a-x)*w,y,z+h) for a,z in socket] for y,w,h in [(-.99,.852,-.018),(-.967,.995,0),(-.836,1.,0),(-.474,1.164,-.101),(-.31,1.28,-.148)]])
        cyl(p,'Optics • bezel','steel',(x,-.978,6.142),.141,.064,'Y',14,.012)
        cyl(p,'Optics • shadow','void',(x,-1.009,6.142),.119,.021,'Y',14)
        ball(p,'Optics • lens','ruby',(x,-1.023,6.142),(.18,.123,.158),16,7)
        # detents catching the bear chassis
        box(p,'Dock • mortise','rubber',(s*.427,.462,6.184),(.316,.345,.069),.021)
        box(p,'Dock • inset','void',(s*.427,.462,6.216),(.225,.238,.012),.005)
    box(p,'Dock • spine','black',(0,.777,6.154),(.365,.258,.105),.025)
    for x in [-.065,.065]:
        cyl(p,'Snout • vent','void',(x,-1.182,5.821),.022,.088,'Y',10,rot=(-35,0,0))

def fore(p,s):
    lr='L' if s>0 else 'R'
    ax=s*.71
    q=joint(p,'Forelimb • '+lr,(ax,-.708,5.24),rot=(-20,0,0),shift=(0,0,-.11175),interval=(.04,.79))
    cyl(q,'Glenoid cap','steel',(ax,-.708,5.24),.226,.455,'X',14)
    cyl(q,'Shoulder stud','silver',(ax+s*.234,-.708,5.24),.165,.038,'X',14)
    skin(q,'Upper limb • gauntlet','steel',[
        (4.526,.797*s,-.699,.167,.158,.066),
        (4.565,.792*s,-.699,.202,.191,.079),
        (4.898,.746*s,-.699,.244,.221,.085),
        (5.152,.718*s,-.699,.259,.245,.128),
        (5.335,.698*s,-.691,.217,.190,.11),
        (5.399,.691*s,-.69,.131,.123,.078)])
    # Two tapered faces with an understated recessed edge.
    panel(q,'Thigh • inner spar','steel',[(.517,5.189),(.688,5.233),(.907,5.304),(1.043,5.179),(1.114,4.899),(1.021,4.586),(.572,4.583),(.489,4.968)],s,-.902,-.576,.052)
    panel(q,'Thigh • satin spar','silver',[(.562,5.158),(.705,5.206),(.939,5.252),(1.011,5.111),(1.054,4.904),(.972,4.611),(.607,4.61),(.544,4.918)],s,-.962,-.872,.036)
    panel(q,'Thigh • folded rib','steel',[(.89,5.169),(.941,5.099),(.979,4.893),(.904,4.665),(.867,4.661),(.92,4.907)],s,-.973,-.943,.005)
    # Dual seams at elbow and wrist
    cyl(q,'Elbow • collar','silver',(.797*s,-.693,4.511),.17,.061,'Z',12)
    cyl(q,'Elbow • stem','steel',(.797*s,-.693,4.433),.151,.361,'Z',12)
    q=joint(q,'Elbow • '+lr,(.803*s,-.695,4.51),rot=(-10,0,0),shift=(0,0,-.184),interval=(.08,.84))
    skin(q,'Forearm cuff','silver',[(4.004,.84*s,-.70,.151,.143,.047),(4.039,.84*s,-.70,.176,.179,.067),
      (4.341,.813*s,-.697,.226,.195,.093),(4.433,.807*s,-.696,.221,.193,.102),(4.482,.80*s,-.696,.184,.150,.066)])
    panel(q,'Quadricep • center','steel',[(.562,4.481),(1.097,4.481),(1.079,4.123),(1.016,3.974),(.648,3.973),(.559,4.114)],s,-.897,-.54,.032)
    for side in [-1,1]:
        x=.82
        panel(q,'Quadricep • twin rail','silver',[(x+side*u,z) for u,z in [(.03,4.459),(.241,4.465),(.232,4.167),(.167,4.012),(.031,4.017)]],s,-.954,-.846,.024)
        panel(q,'Quadricep • tracing','steel',[(x+side*u,z) for u,z in [(.076,4.384),(.198,4.403),(.166,4.367),(.097,4.309),(.073,4.128)]],s,-.965,-.923)
    cyl(q,'Wrist • bearing','steel',(.84*s,-.689,4.009),.151,.072,'Z',12)
    box(q,'Wrist • hinge','dark',(.842*s,-.688,3.919),(.273,.267,.274),.035)
    cyl(q,'Wrist • swivel','silver',(.842*s,-.692,3.90),.144,.323,'X',12,.024)
    q=joint(q,'Palm fold • '+lr,(.842*s,-.692,3.90),rot=(-60,0,0),interval=(.25,.89))
    x=s*.84
    pts=[(-.739,3.541),(-.858,3.684),(-.846,3.819),(-.779,3.886),(-.630,3.827),(-.555,3.712),(-.548,3.425),(-.622,3.419)]
    prism(q,'Palm','silver',pts,x-.276,x+.276,'X',b=.024)
    box(q,'Palm • rebate','dark',(x,-.847,3.889),(.258,.104,.253),.021)
    box(q,'Wrist lock','silver',(x,-.866,3.891),(.216,.091,.212))
    for i in range(4):
        u=x+(i-1.5)*.133
        prism(q,'Fore digit','silver',[(-.874,3.723),(-.824,3.623),(-.66,3.351),(-.589,3.308),(-.514,3.33),(-.526,3.716),(-.69,3.715)],u-.054,u+.054,'X',b=.009)


def panel(p,n,m,pts,s,a,h,b=0):
    return prism(p,n,m,[(s*x,z) for x,z in pts],a,h,'Y',b)
def sideplate(p,n,m,pts,s,a,h,b=0):
    return prism(p,n,m,pts,min(s*a,s*h),max(s*a,s*h),'X',b)

def pivot_cap(p,x,y,z,r,s):
    cyl(p,'Bearing seat','rubber',(x-s*.126,y,z),r*1.127,.334,'X',16)
    cyl(p,'Cap • steel trim','steel',(x+s*.055,y,z),r,.064,'X',16)
    cyl(p,'Cap • annular groove','void',(x+s*.081,y,z),r*.912,.031,'X',16)
    cyl(p,'Cap • brass disk','gold',(x+s*.098,y,z),r*.847,.073,'X',16,.027)
    cyl(p,'Cap • hub','brass',(x+s*.136,y,z),r*.457,.031,'X',8)
    cyl(p,'Cap • button','gold',(x+s*.154,y,z),r*.332,.021,'X',8)

def foot(p,s):
    x=s*1.037
    # Stepped rubber outsole and angular prow
    pts=[(-1.55,.085),(.931,.085),(.91,.196),(.739,.412),(.29,.568),(-.286,.611),(-.726,.529),(-1.359,.379),(-1.521,.272)]
    prism(p,'Foot • sabot','black',pts,x-.539,x+.539,'X',b=.043)
    prism(p,'Foot • tread','rubber',[(-1.537,0),(.927,0),(.939,.113),(-1.547,.135)],x-.548,x+.548,'X',b=.023)
    for k in [-1,1]:
        sideplate(p,'Foot • gunmetal skirt','dark',[(-1.476,.162),(-1.423,.321),(-.911,.441),(-.67,.372),(-.091,.222),(-.129,.151)],s,1.037+k*.53,1.037+k*.561,.01)
        sideplate(p,'Foot • accent','steel',[(-1.422,.24),(-.952,.347),(-.782,.284),(-1.411,.189)],s,1.037+k*.554,1.037+k*.569)
        sideplate(p,'Heel • strike','steel',[(.144,.16),(.76,.156),(.694,.323),(.399,.397)],s,1.037+k*.525,1.037+k*.551)
    # Ten inset teeth clad in silver, rooted in the serrated retaining plate
    prism(p,'Metatarsal plate','dark',[(-.858,.442),(-.873,.516),(-1.257,.461),(-1.557,.309),(-1.573,.026),(-1.247,.025)],x-.459,x+.459,'X',b=.022)
    for i in range(5):
        u=x+(i-2)*.181
        path=[(-1.022,.498,.076),(-1.25,.501,.094),(-1.511,.412,.113),(-1.625,.264,.111),(-1.674,.036,.096)]
        shell(p,'Toe • steel knuckle','silver',[
            [(u+a*w*.677,y+b,z+c) for a,b,c in [(-.723,0,0),(.723,0,0),(1,.026,-.021),(1,.217,-.141 if z>.15 else 0),(-1,.217,-.141 if z>.15 else 0),(-1,.026,-.021)]]
            for y,z,w in path],False)
        # A separate raised backstrap breaks the polished plane of each toe.
        prism(p,'Toe • inset',[ 'steel','dark' ][i%2],[(-1.097,.504),(-1.238,.515),(-1.415,.458),(-1.389,.42),(-1.109,.461)],u-.037,u+.037,'X')
    # Four planes contour the toe cowl; the center line is a red rib in a gold channel.
    groups=[(-1.356,.479,.166),(-1.184,.527,.238),(-.881,.595,.304),(-.512,.623,.351),(-.253,.61,.29)]
    shell(p,'Instep • crown','black',[
        [(x+a*w,y,z+c) for a,c in [(-.654,0),(.654,0),(1,-.101),(.84,-.301),(-.84,-.301),(-1,-.101)]] for y,z,w in groups],False)
    for w1,w2,m,d in [(-.31,.31,'dark',.008),(-.23,.23,'steel',.021),(-.716,-.568,'steel',.012),(.568,.716,'steel',.012)]:
        shell(p,'Instep • racing inlay',m,[[(x+a*w,y,z+d+h) for a,h in [(w1,0),(w2,0),(w2,-.041),(w1,-.041)]] for y,z,w in groups],False)
    # Reduce sole length and toe rise; joint centers remain unscaled.
    for o in p.children:
        if o.type!='MESH': continue
        oy=o.location.y
        oz=o.location.z+1.23
        for v in o.data.vertices:
            v.co.y=(v.co.y+oy)*.835-oy
            v.co.z=(v.co.z+oz)*.921-oz
    prism(p,'Heel saddle','rubber',[(-.29,.416),(.293,.39),(.279,.609),(.232,.925),(.097,1.128),(-.164,1.117),(-.248,.726)],x-.305,x+.305,'X')
    cyl(p,'Heel pivot','steel',(x,0,1.23),.261,.694,'X',10)
    cyl(p,'Heel • rocker','dark',(x,0,.583),.173,.776,'X',14)
    cyl(p,'Heel • pin','silver',(x+s*.386,0,.583),.102,.067,'X',12)

def badge(p,s):
    # A peaked center with segmented enamel on a stepped perimeter frame.
    def lamina(n,m,rows,t):
        shell(p,n,m,[[(s*(x+w*dx),y+dy,z+dz) for dx,dy,dz in [(-1,0,0),(0,-.034,-.045),(1,0,0),(1,t,0),(0,t,-.045),(-1,t,0)]] for z,x,w,y in rows],False)
    # Lacquered shin guard. The gilt rails are continuous over the crease.
    shape=[(1.121,1.036,.194,-.721),(1.245,1.03,.318,-.791),(1.758,1.003,.329,-.829),(2.281,.969,.296,-.764),(2.718,.943,.319,-.728),(2.947,.925,.345,-.761)]
    lamina('Shin • undertray','black',shape,.234)
    lamina('Shin • bright frame','gold',[(z,x,w-.013,y-.021) for z,x,w,y in shape],.051)
    lamina('Shin • lacquer','red',[(z,x,w-.055,y-.034) for z,x,w,y in shape],.049)
    for z,x,w,y in [shape[2],shape[4]]:
        lamina('Shin • articulation break','wine',[(z-.018,x,w-.057,y-.048),(z+.008,x,w-.057,y-.045)],.046)
    # A restrained set of silver stops at the top of the taper.
    for k in (-1,1):
        rail=[(1.224,1.03,.356,-.742),(1.817,1.003,.379,-.751),(2.267,.969,.322,-.69),(2.759,.948,.396,-.655),(3.21,.91,.414,-.634)]
        shell(p,'Shin • perimeter cove','dark',[[(s*(x+k*(w+a)),y+v,z) for a,v in [(-.034,0),(.024,0),(.069,.054),(.071,.173),(-.054,.111)]] for z,x,w,y in rail],False)
        for i in range(2):
            z=2.581+i*.102
            x=.935+k*(.357+.012*i)
            box(p,'Shin • ferrule','steel',(s*x,-.686,z),(.088,.074,.05),.009)
    # Interlocking pentagonal knee shield.
    for k in (-1,1):
        a=.903
        pts=[(a+k*dx,z) for dx,z in [(.184,2.862),(.441,2.94),(.497,3.177),(.444,3.429),(.301,3.497),(.202,3.371)]]
        panel(p,'Knee • cheek','black',pts,s,-.707,-.228,.058)
        pts=[(a+k*dx,z) for dx,z in [(.269,3.263),(.449,3.279),(.425,3.322),(.278,3.311)]]
        panel(p,'Knee • reflector','steel',pts,s,-.713,-.652)
    outline=[(.554,3.368),(.912,3.526),(1.266,3.368),(1.212,2.895),(.904,2.788),(.622,2.895)]
    for name,m,f,d,b in [('Knee • saddle','black',1.06,-.811,.029),('Knee • fillet','steel',.993,-.851,.014),('Knee • rim','gold',.902,-.884,.01),('Knee • enamel','red',.803,-.917,.012)]:
        panel(p,name,m,[(.912+(x-.912)*f,3.153+(z-3.153)*f) for x,z in outline],s,d,d+(.386 if f>1 else .066),b)
    x=s*.912; z=3.161
    for r,y,m in [(.222,-.948,'brass'),(.195,-.967,'gold')]:
        prism(p,'Clan pentagon',m,[(x+sin(i*2*pi/5)*r,z+cos(i*2*pi/5)*r) for i in range(5)],y,y+.049,b=.011)
    prism(p,'Crest • curl','brass',[(x+s*dx,z+dz) for dx,dz in [(.161,.054),(.075,.079),(-.039,.007),(-.037,-.052),(.006,-.038),(-.004,-.021),(.058,.04)]],-.978,-.954)

def boot(p,s):
    # Long concave break at the ankle, sprung convex outer calf.
    rows=[(.746,1.041,.332,.255,.12),(.804,1.042,.405,.415,.154),(.993,1.041,.468,.574,.17),(1.176,1.039,.489,.653,.182),(1.412,1.019,.503,.706,.172),(1.739,1.006,.533,.769,.17),(1.974,.992,.541,.755,.178),(2.281,.971,.534,.688,.189),(2.57,.95,.492,.668,.185),(2.775,.943,.481,.639,.159),(3.165,.908,.498,.596,.155),(3.388,.891,.466,.499,.144),(3.545,.884,.414,.298,.111),(3.589,.882,.334,.159,.088)]
    def ring(row,e=0):
        z,x,w,d,r=row
        return oval(z,s*x,0,w+e,d+e,r+e)
    shell(p,'Greave • flowing shell','black',[ring(row) for row in rows],True)
    def cut(z):
        for n,m in zip(rows,rows[1:]):
            if n[0]<=z<=m[0]:
                t=(z-n[0])/(m[0]-n[0]);return [a+(b-a)*t for a,b in zip(n,m)]
    def band(n,m,h,w,r):
        shell(p,n,m,[ring(cut(h+t*w),offset) for t,offset in [(-.5,-.01),(-.37,r),(.37,r),(.5,-.01)]])
    for z,w,d,m in [(1.794,.046,.016,'rubber'),(1.898,.045,.016,'rubber'),(2.01,.042,.016,'rubber'),(2.386,.145,.021,'silver')]:
        band('Greave • flex band',m,z,w,d)
    # The frog's hind discs are the exposed ankle and knee bearings.
    for z,x,r in [(1.23,1.506,.304),(3.18,1.387,.263)]:
        pivot_cap(p,s*x,0,z,r,s)
        xi=.585 if z<2 else .468
        cyl(p,'Inboard hinge','rubber',(s*(xi+.071),0,z),r,.237,'X',14)
        cyl(p,'Inboard lock','dark',(s*(xi-.036),0,z),r*.83,.07,'X',12,.009)
        cyl(p,'Spindle • socket','void',(s*(xi-.079),0,z),.077,.021,'X',8)
    # A low-profile rear spine follows the bend of the calf.
    def side(m,seq,w,d):
        shell(p,'Calf • swept inlay',m,[[(s*(x+wid+h+d),y+v,z) for h,v in [(0,-w),(0,w),(-.078,w),(-.078,-w)]] for z,y in seq for _,x,wid,_,_ in [cut(z)]],False)
    side('dark',[(1.194,.364),(1.82,.451),(2.536,.317),(2.88,.246)],.127,.028)
    side('black',[(1.29,.375),(1.82,.449),(2.536,.317),(2.804,.269)],.088,.045)
    side('steel',[(1.482,.408),(1.82,.449),(2.239,.371)],.022,.051)
    for i in range(3):
        z=2.316+i*.096
        y=.378-i*.026
        side('steel',[(z,y),(z+.029,y-.008)],.058,.053)
    def rear(m,z1,z2,w,dy):
        shell(p,'Rear vents',m,[[(s*(x+u),r+v+dy,z) for u,v in [(-w,0),(w,0),(w,-.128),(-w,-.128)]] for z,x,_,r,_ in [cut(z1),cut(z2)]],False)
    rear('steel',2.136,2.791,.318,.043)
    rear('void',2.193,2.729,.273,.062)
    for i in range(4):rear('dark',2.232+i*.123,2.291+i*.123,.25,.092)
    badge(p,s)

def thigh(p,s):
    # tapered cheek and recessed bearing
    x=.829*s
    pts=[(-.262,3.511),(-.36,4.861),(-.245,5.18),(.032,5.381),(.394,5.347),(.551,5.211),(.675,5.051),(.698,4.409),(.481,4.04),(.215,3.876),(.156,3.541),(-.129,3.383)]
    prism(p,'Thigh • shell','steel',pts,x-.294,x+.294,'X',b=.065)
    cyl(p,'Hip • boss','dark',(s*1.089,HIP_Y,HIP_Z),.253,.136,'X',14)
    cyl(p,'Hip • cap','silver',(s*1.138,HIP_Y,HIP_Z),.189,.055,'X',14,.016)
    cyl(p,'Pelvic slide','steel',(s*.74,.33,5.01),.205,.828,'X',14)
    cyl(p,'Knee • hinge','dark',(s*.898,.0,3.18),.218,.765,'X',12)
    cyl(p,'Pelvic bearing','steel',(s*.829,HIP_Y,HIP_Z),.234,.608,'X',12)
    cyl(p,'Hip • lock','steel',(s*1.164,HIP_Y,HIP_Z),.059,.019,'X',6)
    # Additional knee dome in the frog form
    cyl(p,'Knee • barrel','silver',(s*.806,.0,3.18),.477,.690,'X',14)
    # Metal shield follows the rounded knee as the black shin rotates.
    cover=[(.127,2.637),(-.092,2.566),(-.303,2.625),(-.48,2.727),(-.591,2.892),(-.646,3.109),(-.628,3.422),(-.540,4.103),(-.621,4.589),(-.674,4.790),(-.644,4.965),(-.505,5.162),(-.205,5.356),(.163,5.412),(.267,5.202),(.178,3.383),(.363,2.801)]
    prism(p,'Thigh • arc shield','silver',cover,x-.279,x+.279,'X',b=.036)
    cyl(p,'Knee • locking drum','dark',(s*.85,0,3.18),.468,.792,'X',14)
    prism(p,'Knee • clevis','dark',[(-.04,3.29),(.29,3.23),(.249,3.644),(.190,3.856),(-.126,4.056),(-.25,3.778)],x-.291,x+.291,'X',b=.026)
    sideplate(p,'Thigh • sheath','dark',[(-.351,4.017),(-.236,4.812),(.077,5.169),(.449,5.118),(.652,4.951),(.687,4.331),(.41,4.014)],s,1.08,1.141,.017)
    box(p,'Thigh • lower band','steel',(x,.244,4.132),(.584,.491,.04),.015)
    prism(p,'Thigh • access plate','steel',[(.382,4.031),(.545,4.223),(.637,4.422),(.661,4.89),(.518,5.118),(.278,5.199),(.035,5.142),(-.128,4.915),(-.138,4.037)],min(s*1.128,s*1.157),max(s*1.128,s*1.157),'X',b=.009)
    prism(p,'Thigh • backplate','silver',[(.380,4.071),(.532,4.241),(.614,4.422),(.630,4.88),(.487,5.098),(.278,5.162),(.053,5.107),(-.095,4.912),(-.098,4.076)],min(s*1.151,s*1.174),max(s*1.151,s*1.174),'X',b=.007)
    for j in range(3):
        v=.049+j*.132
        sideplate(p,'Thigh • rail','steel',[(v,4.213),(v+.067,4.189),(v+.135,4.773),(v+.065,4.828)],s,1.167,1.196)
def build():
    p=joint(None,'Frog',(0,.33,5.01))
    cyl(p,'Pelvic transverse','black',(0,.33,5.01),.37,1.657,'X',16,.039)
    prism(p,'Pelvic yoke','black',[(-.54,4.941),(-.477,4.811),(-.37,4.665),(.033,4.665),(.307,4.968),(.191,5.255),(-.431,5.212)],-.41,.41,'X',b=.05)
    cyl(p,'Forward trunnion','dark',(0,HIP_Y,HIP_Z),.173,1.39,'X',14,.012)
    box(p,'Central carrier','black',(0,.329,5.028),(1.22,.946,.711),.12)
    cyl(p,'Pivot shaft','steel',(0,.809,5.111),.125,.858,'X',12)
    for i in [-1,1]:
        cyl(p,'Shaft seat','dark',(i*.39,.809,5.111),.168,.126,'X',12)
    neck=joint(p,'Dorsal hinge',(0,.33,5.01),rot=(90,0,0),interval=(.18,.94))
    box(neck,'Bridge','black',(0,.317,5.463),(.974,.696,1.24),.105)
    box(neck,'Extending chassis','rubber',(0,.297,5.938),(.851,.594,.498),.055)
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

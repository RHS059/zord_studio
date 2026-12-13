"""Hinged vermilion waist assembly. The bird's back faces outward.
The two hinge axes on each wing carry the flight panels around the hips,
leaving the centreline open for the Lion clasp. The sunburst tail retracts
along a spine behind the long folding neck."""
from kit import *

def build():
    root=joint(None,'Firebird',(0,.79,5.35),rot=(90,0,0),interval=(.05,.46))
    hull(root,'Bird • engine housing','red',[(0,.782,4.574,.372,.155,.049),(0,.777,4.777,.764,.263,.081),(0,.791,5.414,.912,.31,.109),(0,.801,5.886,.644,.278,.071),(0,.812,6.058,.461,.24,.061)],.023)
    box(root,'Spine • docking channel','wine',(0,.637,5.35),(.442,.069,1.3),.023)
    for s in [-1,1]:
        wing(root,s)
    fan(root)
    bird_head(root)

def wing(root,s):
    tag=' • '+('port' if s<0 else 'starboard')
    upper=joint(root,'Firebird • wing'+tag,(1.72*s,.79,5.611),rot=(0,0,s*104),interval=(.38,.894))
    lower=joint(upper,'Firebird • primaries'+tag,(1.72*s,-.789,5.611),rot=(0,0,s*56),interval=(.599,.995))
    # A continuous planform split at two vertical piano hinges. Each panel
    # has its own local horizontal distance and relief measured out of its skin.
    # Fixed root spans the pelvis. The two moving leaves retain their
    # authored section and sweep outside the hip flange in both modes.
    def rear(u,z,h):
        reach=.463*max(0,min(1,(u-.3)/.9))
        return (s*(u+reach),.79+h,z)
    def side(u,z,h):return (s*(1.72+h),.79-u,z)
    def fore(u,z,h):return (s*(1.72-u),-.789-h,z)
    def leaf(p,fn,n,m,pts,h0,h1,b=0):
        return loft(p,n,m,[[fn(u,z,h) for u,z in pts] for h in (h0,h1)],b)
    for obj,x,y in [(upper,1.72,.79),(lower,1.72,-.789)]:
        for z,d in [(5.171,.261),(5.541,.445),(5.993,.411)]:
            cyl(obj,'Feather hinge','red',(s*x,y,z),.103,d,'Z',8)
        cyl(obj,'Knuckle • pin','steel',(s*x,y,5.61),.057,1.176,'Z',8)
    # Root shield and outboard trailing surfaces.
    points=[
        (root,rear,[(.055,5.89),(.397,5.911),(.703,5.988),(1.044,6.127),(1.212,6.118),(1.222,5.057),(.991,4.941),(.975,4.834),(.241,4.433),(.055,4.42)],[(.254,.479),(.521,.742),(.788,1.014),(1.037,1.178)],[4.562,4.715,4.892,5.045]),
        (upper,side,[(.047,6.132),(.371,6.182),(.931,6.191),(1.524,6.133),(1.542,5.008),(1.271,4.974),(.881,4.923),(.499,4.947),(.056,5.045)],[(.099,.431),(.48,.791),(.835,1.147),(1.201,1.49)],[5.066,4.994,4.994,5.047]),
        (lower,fore,[(.043,6.11),(.371,6.086),(.798,5.938),(1.063,5.781),(1.169,5.53),(1.105,4.46),(.997,4.398),(.848,4.594),(.532,4.796),(.311,4.919),(.049,4.992)],[(.08,.282),(.334,.55),(.586,.78),(.819,.993)],[5.03,4.886,4.733,4.526])]
    for j,(obj,fn,pts,bays,levels) in enumerate(points):
        leaf(obj,fn,'Flight panel','red',pts,-.108,.073,.026)
        for k,((a,b),h) in enumerate(zip(bays,levels)):
            slope=[b-a,-.01,a-b][j]*.586
            top=(5.68+(.21*a) if j==0 else 5.807 if j==1 else 5.837-.334*a)
            panel=[(a,h),(b,h+slope),(b,top+slope),(a,top)]
            leaf(obj,fn,'Recess • feather','wine',panel,.071,.083)
            leaf(obj,fn,'Feather • insert','red',[(a+.012,h+.041),(b-.012,h+slope+.04),(b-.012,top+slope-.019),(a+.012,top-.018)],.082,.09)
            # Moulded ribs and etched washboard, including fine feather teeth.
            for i in range(8 if modern else 6):
                base=h+.09+i*(top-h-.19)/(7 if modern else 5)
                edge=base+slope
                # Open underside fully inset into the feather skin.
                vs=[fn(t,y+dy,d) for t,y in ((a+.019,base),(b-.019,edge)) for dy,d in [(-.005,.089),(.011,.104),(.024,.089)]]
                face=[(0,3,4,1),(1,4,5,2)]
                if (V(vs[3])-V(vs[0])).cross(V(vs[4])-V(vs[0])).dot(V(fn(0,0,1))-V(fn(0,0,0)))<0:face=[tuple(reversed(t)) for t in face]
                mesh(obj,'Feather • scallop','red',vs,face)
            leaf(obj,fn,'Flight panel • spar','red',[(a-.032,h-.046),(a+.008,h-.017),(a+.008,top),(a-.028,top)],.047,.126)
        # Rounded return to a thin leading edge.
        rim=pts[:[5,4,5][j]]
        loft(obj,'Leading edge','red',[[fn(u,z+v,h) for v,h in [(-.143,-.075),(-.124,.109),(-.036,.129),(.013,.077),(.008,-.069)]] for u,z in rim])
    # Wing emblem, traced in the flat to stay legible around both corners.
    def mark(p,fn,pts,col,depth,bevel=0):
        leaf(p,fn,'Wing • cloisonné',col,pts,depth-.008,depth,bevel)
    key=[(.301,5.552),(.972,5.794),(1.191,5.994),(1.113,5.777),(.965,5.356),(.335,4.986)]
    face=[(.341,5.51),(.991,5.746),(1.128,5.888),(.953,5.39),(.373,5.062)]
    tile=[(.36,5.487),(1.005,5.733),(1.061,5.793),(.934,5.407),(.395,5.11)]
    mark(root,rear,key,'gold',.136,.003)
    mark(root,rear,face,'black',.142)
    mark(root,rear,tile,'red',.149)
    mark(root,rear,[(.544,5.286),(.663,5.445),(.63,5.558),(.829,5.536),(.741,5.438)],'gold',.158)
    mark(root,rear,[(.574,5.327),(.692,5.451),(.67,5.53),(.796,5.519),(.72,5.447)],'orange',.163)
    mark(upper,side,[(.134,5.775),(.314,6.132),(1.466,6.097),(1.441,5.794),(.731,5.838)],'palegold',.139)
    mark(upper,side,[(.18,5.806),(.338,6.1),(1.43,6.065),(1.412,5.825),(.666,5.868)],'black',.145)
    for k in range(5):
        a=.437+.184*k
        mark(upper,side,[(a,6.034),(a+.102,6.03),(a+.102,6.044),(a,6.046)],'gold',.154)
    mark(lower,fore,[(.096,6.066),(.371,6.034),(.758,5.911),(1.004,5.748),(1.079,5.559),(.673,5.685),(.283,5.776),(.11,5.802)],'gold',.131)
    mark(lower,fore,[(.127,6.032),(.366,6.006),(.733,5.887),(.96,5.718),(1.002,5.619),(.657,5.719),(.301,5.803),(.137,5.826)],'black',.139)
    cyl(lower,'Sun seal','red',fore(.256,5.913,.14),.079,.018,'Y',14)
    for a,z in [(.44,5.811),(.751,5.729)]:
        mark(lower,fore,[(a,z),(a+.024,z-.007),(a+.043,z+.071),(a+.107,z+.032),(a+.126,z+.056),(a+.027,z+.115)],'gold',.152)

def fan(root):
    # The two fork feathers scissor over the retracting telescopic middle one.
    fork=joint(root,'Firebird • tail fork',(0,.923,5.446),shift=(0,0,-.711),interval=(.081,.287))
    def layer(p,n,m,pts,v,d=.035,b=0):prism(p,n,m,pts,v,v+d,'Y',b)
    plate=[(0,5.62),(.131,5.582),(.155,5.45),(.128,5.344),(.236,5.209),(.21,4.971),(.113,4.822),(0,4.744),(-.113,4.822),(-.21,4.971),(-.236,5.209),(-.128,5.344),(-.155,5.45),(-.131,5.582)]
    layer(fork,'Tail • escutcheon','gold',plate,.86,.092,.011)
    for s in [-1,1]:
        parent=joint(fork,'Firebird • swan quill '+str(s),(.146*s,.885,5.244),rot=(0,-s*34,0),interval=(.018,.182))
        def half(obj,pts,m,k,d=.041,b=0):layer(obj,'Sun tail',m,[(s*u,z) for u,z in pts],k,d,b)
        half(parent,[(.049,5.181),(.116,5.353),(.273,5.265),(.331,5.06),(.302,4.746),(.241,4.522),(.195,4.432),(.192,4.939),(.083,4.871)],'gold',.851,.074,.011)
        half(parent,[(.151,5.215),(.267,5.137),(.291,4.968),(.254,4.769),(.236,5.043)],'brass',.924,.006)
        half(parent,[(.174,5.308),(.277,5.206),(.278,5.142),(.169,5.205)],'palegold',.926,.012)
        for i in range(3):
            z=5.544-.067*i
            half(fork,[(.011,z),(.105-.012*i,z-.003),(.078-.015*i,z-.052),(.011,z-.047)],'black',.951,.011)
        half(fork,[(.013,4.889),(.087,5.036),(.013,5.143)],'black',.953,.011)
    for i in range(3):
        member=joint(fork,'Firebird • telescoping vane '+str(i),(0,.844,5.243),shift=(0,0,-.38-.393*i),interval=(.033*i,.221+.039*i))
        w=.155-i*.028
        y=.876-.042*i
        hull(member,'Reinforced rectrix','gold',[(0,y,4.576,1.4*w,.043,.016),(0,y,4.642,1.68*w,.055,.018),(0,y,5.315,2*w,.079,.023)],.006)
        layer(member,'Rectrix • ridge','brass',[(-.021,5.173),(.021,5.173),(0,4.626)],y+.029,.011)

def bird_head(root):
    neck=joint(root,'Firebird • unfold prow',(0,.989,5.922),rot=(160,0,0),interval=(.263,.577))
    cyl(root,'Neck spindle','gold',(0,.937,5.926),.124,.461,'X',14,.009)
    for s in [-1,1]:
        cyl(root,'Neck axle • knuckle','red',(.193*s,.945,5.926),.153,.144,'X',12,.017)
    hull(neck,'Long neck','red',[(0,1.069,4.96,.333,.201,.043),(0,1.068,5.249,.288,.256,.047),(0,1.019,5.703,.262,.233,.053),(0,1.018,5.972,.184,.199,.032)],.013)
    for s in [-1,1]:
        rod(neck,'Neck • rail','gold',(s*.148,1.173,4.968),(s*.099,1.145,5.623),.019,8)
        prism(neck,'Beak cradle','red',[(.98,5.088),(.93,4.703),(1.042,4.641),(1.197,4.686),(1.202,5.088)],s*.239,s*.268,'X')
    loft(neck,'Golden spine','gold',[[(-w,y,z),(0,y+h,z),(w,y,z),(0,y-.082,z)] for z,y,h,w in [(4.978,1.171,.101,.068),(5.181,1.18,.112,.056),(5.458,1.18,.063,.062),(5.822,1.134,.04,.086),(6.021,1.097,.025,.031)]],.008)
    for i in range(2):
        z=5.01+.284*i
        for s in [-1,1]:
            rod(neck,'Prow • trim','gold',(s*(.226-.039*i),1.189,z+.063),(0,1.288,z),.012,6)
    head=joint(neck,'Firebird • beak',(0,1.094,4.88),rot=(22,0,0),shift=(0,0,-.181),interval=(.081,.391))
    hull(head,'Firebird • cheek','red',[(0,1.099,4.379,.368,.212,.067),(0,1.095,4.478,.448,.264,.082),(0,1.072,4.868,.374,.216,.073),(0,1.039,4.933,.269,.208,.061)],.023)
    hull(head,'Beak • ivory tip','gold',[(0,1.047,4.153,.042,.035,.01),(0,1.019,4.31,.284,.131,.035),(0,1.023,4.535,.424,.234,.048)],.01)
    hull(head,'Gape','black',[(0,1.096,4.222,.064,.081,.021),(0,1.108,4.483,.317,.126,.034)],.005)
    hull(head,'Gold brow','gold',[(0,.957,4.517,.244,.118,.03),(0,.932,4.634,.274,.092,.032),(0,.947,4.843,.057,.062,.018)])
    hull(head,'Mandible','gold',[(0,1.141,4.239,.041,.045,.009),(0,1.167,4.469,.283,.066,.025)])
    loft(neck,'Crown ridge','gold',[[(-w,y,z),(0,y-h,z),(w,y,z),(0,y+.079,z)] for z,y,h,w in [(4.978,.987,.066,.063),(5.451,.955,.059,.039),(5.879,.929,.074,.059)]])
    for s in [-1,1]:
        prism(head,'Firebird • eye','black',[(.967,4.53),(.919,4.786),(1.055,4.704),(1.062,4.624)],s*.157,s*.211,'X',.008)
        prism(head,'Firebird • eye lens','gold',[(.98,4.575),(.948,4.742),(1.027,4.695),(1.041,4.637)],s*.203,s*.217,'X',.004)

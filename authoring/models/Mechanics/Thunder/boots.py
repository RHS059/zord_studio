"""The two chariots turn up on their ankle trunnions. The centre of the
chassis stays open for the core's legs. Coordinates in the side patterns
are measured aft and up from the trunnion with the chassis lying down.
"""
from kit import *

def build():
    for name,x in [('Unicorn',-.97),('Griffin',.97)]:
        unit(name,x)

def unit(name,x):
    yellow=x>0
    paint='yellow' if yellow else 'blue'
    stripe='yellow' if yellow else 'teal'
    trim='silver' if yellow else 'palegold'
    root=joint(None,name,(x,0,.92))
    shin=joint(root,name+' • raise chassis',(x,0,.92),rot=(-90,0,0),interval=(.17,.86))
    # The keel and wedge stay level when the socket swings upward.
    sole=[(-.657,-2.22),(.657,-2.22),(.934,-1.78),(.934,.85),(.86,.93),(-.86,.93),(-.934,.85),(-.934,-1.78)]
    prism(root,'Keel • tread','rubber',[(x+i,j) for i,j in sole],.0,.078,'Z',.014)
    box(root,'Underframe','black',(x,-.658,.116),(1.72,1.73,.117),.022)
    for k in range(6):
        box(root,'Ground rail','black',(x,.61-.45*k,.032),(1.61 if k<5 else 1.54,.114,.064))
    # Chamfered racing fairing with continuous centre ribbon, bent to the top surface.
    steps=[(-2.217,.315,.66),(-2.073,.53,.737),(-1.749,.597,.923),(-1.52,.67,.924),(-1.02,.931,.924),(-.805,.944,.877)]
    def section(r):
        y,h,w=r
        return [(x+u,y,z) for u,z in [(-w,.118),(w,.118),(w,h-.066),(w-.071,h),(-w+.071,h),(-w,h-.066)]]
    loft(root,'Tapered toe','black',[section(r) for r in steps],.016)
    def lane(label,m,series,a,b,off):
        rows=[]
        for y,z in series:
            rows.append([(x+u,y-d*.59,z+d*.807) for u,d in [(a,off-.011),(b,off-.011),(b,off),(a,off)]])
        loft(root,label,m,rows)
    path=[(-2.221,.128)]+[r[:2] for r in steps]
    lane('Centre stripe • foil',trim,path,-.306,.306,.011)
    lane('Centre stripe • keyline','void',path,-.264,.264,.015)
    lane('Centre stripe • enamel',stripe,path,-.254,.254,.019)
    for d in [-1,1]:
        v=d*.199
        lane('Centre stripe • pinline','black',path,v-.007,v+.007,.023)
    for y,z,s in [(-2.06,.533,.211),(-1.94,.558,.21),(-1.29,.79,.52),(-1.215,.829,.52),(-.93,.936,.06)]:
        lane('Band • engraved line','black',[(y-.011,z-s*.011),(y+.011,z+s*.011)],-.265,.265,.024)
        lane('Band • gilt',trim,[(y-.006,z-s*.006),(y+.006,z+s*.006)],-.263,.263,.026)
    lane('Nose cap • marker','red',[(-1.39,.738),(-1.32,.775)],-.116,.116,.028)
    box(root,'Hinge base','black',(x,-.14,.189),(1.065,1.15,.126),.025)
    # Twin axle towers, with concentric outboard seats for the trunnions.
    for s in (-1,1):
        prism(root,'Bearing tower','black',[(-.19,.192),(.012,.192),(.006,.92),(-.161,.92)],x+s*.467,x+s*.535,'X')
    cyl(root,'Floating axle','dark',(x,0,.92),.136,1.076,'X',16,.012)
    # Bottom of the socket. Side walls occupy separate lanes from the toe.
    # Split ramps clear the rolling axle down the middle. The shoulder
    # of each ramp supports the foot without protruding into its tread.
    for edge in (-1,1):
        prism(shin,'Socket sill','black',[(x-.45,.19*edge),(x+.45,.19*edge),(x+.45,.65*edge),(x-.45,.65*edge)],.96,1.057,'Z',.019)
        box(shin,'Socket bed','rubber',(x,.406*edge,1.061),(.911,.363,.034))
    # Rear has an exposed roll hinge and layered castings.
    box(shin,'Rear shield','black',(x,.814,3.077),(1.66,.192,1.79),.035)
    box(shin,'Rear shield • joint','black',(x,.754,1.87),(1.402,.076,.642),.017)
    box(shin,'Rear shield • relief','void',(x,.914,3.395),(1.19,.042,.48),.02)
    box(shin,'Rear shield • step','dark' if modern else 'black',(x,.793,1.929),(1.168,.055,.435),.012)
    for z in [3.397,1.022]:
        for s in [-1,1]:
            cyl(shin,'Return roller','black',(x+s*.601,.747,z),.052,.095,'X',10,0)
    box(shin,'Breast bulkhead','black',(x,-.809,3.148),(1.27,.091,1.538),.016)
    # A striped wing badge is exposed on the sloped hood in animal form.
    badge=joint(shin,name+' • forward hatch',(x,-.86,3.25),rot=(0,0,0))
    box(badge,'Hood window • gilt',trim,(x,-.878,3.25),(.941,.042,.77),.014)
    box(badge,'Hood window • enamel',paint,(x,-.899,3.25),(.9,.014,.731))
    cyl(badge,'Sun disc','gold',(x,-.91,3.407),.087,.023,'Y',14)
    cyl(badge,'Sun disc • inset','red',(x,-.925,3.407),.057,.011,'Y',14)
    for s in [-1,1]:
        def badgeface(pts):
            prism(badge,'Plumed heraldry','palegold',[(x+s*a,b) for a,b in pts],-.903,-.919,'Y')
        badgeface([(0,3.116),(.133,3.22),(.158,3.54),(.264,3.54),(.234,3.496),(.209,3.49),(.194,3.08),(.029,3.044)])
        for j in range(5):
            z=3.076+j*.085
            badgeface([(.175,z),(.407,z+.067),(.407,z+.113),(.175,z+.043)])
    # Shell outlines run in a common chassis coordinate system, with distinct inlays.
    for s in [-1,1]:
        def at(a):return x+s*a
        def side(p,n,m,pts,a,b,r=0):
            return prism(p,n,m,pts,at(a),at(b),'X',r)
        def flank(n,m,pts,a,b,r=0):
            return side(shin,n,m,[(.92-v,.92+u) for u,v in pts],a,b,r)
        side(root,'Keel • rear shoe','silver',[(.27,.113),(.51,.285),(.892,.285),(.914,.104)],.805,.941,.016)
        side(root,'Sill • running board',trim,[(-.581,.114),(.34,.114),(.25,.243),(-.438,.243)],.917,.939)
        side(root,'Sill • pinstripe',stripe,[(-.507,.143),(.31,.143),(.23,.209),(-.407,.209)],.934,.944)
        for i in range(3):box(root,'Rear shoe • slit','void',(at(.943),.743+i*.043,.177),(.005,.018,.064))
        side(root,'Lower fairing','black',[(.283,.185),(.257,.467),(.047,.467),(-.193,.505),(-.348,.596),(-.49,.786),(-1.29,.508),(-1.714,.508),(-1.714,.153),(-.767,.153),(-.568,.244),(.031,.244)],.66,.919,.021)
        side(root,'Lightning • foil',trim,[(.017,.622),(-.854,.086),(-1.821,.086),(-1.821,.336),(-1.11,.336),(-.442,.779)],.913,.938)
        side(root,'Lightning • enamel',stripe,[(-.001,.657),(-.881,.126),(-1.798,.126),(-1.798,.293),(-1.082,.293),(-.138,.853)],.931,.942)
        # Continue the stripe over both chamfers and turn across the foot.
        for m,z0,z1,e in [(trim,.09,.327,.008),(stripe,.129,.288,.015)]:
            bands=[]
            for u,y in [(.93,-1.786),(.663,-2.22),(.343,-2.22)]:
                bands.append([(at(u+k),y-k,z) for k,z in [(e-.009,z0),(e-.009,z1),(e,z1),(e,z0)]])
            loft(root,'Toe band',m,bands)
        for m,w,l,y,z in [(trim,.189,.114,-1.106,.888),('orange',.147,.083,-1.109,.894),('red',.051,.064,-1.112,.899)]:
            box(root,'Running light',m,(at(.466 if m!='red' else .508),y,z),(w,l,.011),rot=(27,0,0))
        # Sculpted ankle supports. A narrow axle below allows foot and body to rotate.
        outline=[(-.23,.512),(-.292,.84),(-.288,1.049),(-.119,1.297),(.186,1.675),(.411,1.907),(.604,1.99),(.751,1.982),(.943,1.912),(1.188,1.806),(1.469,1.726),(1.744,1.704),(2.325,1.75),(2.925,1.723),(3.059,1.605),(3.059,.076),(2.983,.018),(1.462,.018),(1.237,.305),(.513,.298),(.347,.318),(.308,.567)]
        flank('Ankle strut','black',outline,.544,.855,.0)
        cap=[(1.312,.327),(1.404,.226),(2.852,.226),(2.984,.429),(2.984,1.481),(2.839,1.607),(2.31,1.627),(2.028,1.719),(1.871,1.71),(1.394,1.651),(1.343,1.429)]
        flank('Quarter plate','black',cap,.809,.908,.032)
        for i in range(5 if modern else 3):
            flank('Quarter plate • rib','dark' if modern else 'black',[(2.17+i*.12,.359),(2.213+i*.12,.36),(2.245+i*.12,1.482),(2.201+i*.12,1.493)],.901,.919)
        if yellow:
            flag=[(1.399,1.433),(1.931,1.673),(2.767,1.64),(2.813,1.567),(2.393,1.544),(2.246,1.262),(2.218,.716),(2.342,.513),(1.986,.483),(1.624,.715),(1.598,1.15)]
            flame=[(1.445,1.43),(1.943,1.632),(2.351,1.601),(2.197,1.266),(2.166,.705),(2.264,.558),(1.998,.529),(1.68,.744),(1.649,1.17)]
            uv=[(1.74,.91),(1.874,.914),(2.07,1.138),(2.063,1.024),(1.987,.916),(1.923,.809),(1.863,.818)]
        else:
            flag=[(1.45,1.168),(1.692,1.428),(2.459,1.428),(2.69,.998),(2.69,.639),(1.707,.639),(1.707,.519),(1.569,.519),(1.45,.629)]
            flame=[(1.511,1.154),(1.701,1.362),(2.433,1.362),(2.635,.986),(2.635,.697),(1.642,.697),(1.642,.586),(1.591,.586),(1.511,.646)]
            uv=[(1.826,.846),(1.974,.93),(2.106,.908),(2.066,1.063),(1.957,1.189),(1.973,1.065),(1.919,.948)]
            flank('Rear stripe',trim,[(1.461,.057),(2.933,.057),(2.934,.197),(1.476,.197)],.843,.867)
            flank('Rear stripe • inset','teal',[(1.495,.093),(2.895,.093),(2.891,.163),(1.495,.163)],.862,.874)
        flank('House flag • border','palegold',flag,.904,.929)
        flank('House flag • panel','red' if yellow else 'teal',flame,.922,.935)
        flank('House flag • comet','orange',uv,.931,.941)
        # Inlay wraps over the top of the trunnion. Raised edges establish the three feathers.
        # Wrap four raked vanes around the axle instead of applying a flat grille.
        # The upper blade follows the hooked casting all the way to its nose.
        border=[(.233,.74),(1.255,.74),(1.392,1.401),(1.606,1.659),(1.193,1.704),(.938,1.785),(.674,1.931),(.506,1.884),(-.003,1.333),(.176,1.239),(.265,1.051)]
        flank('Swept vane • footing','black',border,.816,.889)
        outer=[(.278,.786),(1.229,.786),(1.333,1.4),(1.523,1.621),(1.13,1.662),(.908,1.747),(.672,1.88),(.506,1.819),(.066,1.352),(.208,1.229),(.307,1.046)]
        flank('Swept vane • frame',trim,outer,.886,.903)
        inner=[(.319,.833),(1.196,.833),(1.287,1.397),(1.429,1.599),(1.106,1.626),(.891,1.704),(.656,1.831),(.526,1.776),(.129,1.352),(.263,1.232),(.345,1.055)]
        flank('Swept vane • well','black',inner,.9,.911)
        fins=[
            [(.364,.873),(1.152,.873),(1.176,.984),(.38,.963)],
            [(.393,1.022),(1.186,1.043),(1.206,1.155),(.51,1.132),(.375,1.117)],
            [(.355,1.171),(1.217,1.21),(1.244,1.356),(.722,1.302),(.265,1.32)],
            [(.201,1.384),(.627,1.362),(1.254,1.417),(1.353,1.568),(.977,1.582),(.837,1.65),(.647,1.773),(.546,1.729)]]
        for i,fin in enumerate(fins):
            flank('Swept vane • scallop','gold' if yellow else 'blue',fin,.907,.92)
            if i and not yellow:
                a,b=fin[0],fin[1]
                flank('Split vane • highlight','teal',[a,b,(b[0],b[1]+.018),(a[0],a[1]+.018)],.919,.924)
        if yellow:
            for i in range(3):
                z=.91+.16*i
                for a,b in [(.486,.649),(.696,1.156)]:
                    flank('Split vane','black',[(a,z),(b,z+.017),(b,z+.042),(a,z+.026)],.918,.929)
        if modern:
            for i in range(5):
                z=.238+i*.197
                flank('Keel • heat sink','dark',[(1.535+i*.126,.08),(1.579+i*.126,.08),(1.579+i*.126,.182),(1.535+i*.126,.182)],.84,.866)
            for y in (-1.68,-1.537,-1.394):
                side(root,'Lightning • louver','dark',[(y,.164),(y+.056,.164),(y+.118,.255),(y+.063,.255)],.94,.946)
            for j in range(4):
                y=-1.823+.027*j
                lane('Chevron','dark',[(y,.58+.21*(y+1.82)),(y+.011,.582+.21*(y+1.82))],s*.161,s*.225,.027)
            for z in [2.315,2.401,2.483]:
                box(shin,'Cooling duct','dark',(at(.538),.918,z),(.315,.012,.045))
        # Axle rings and central enamel.
        for d,r,l,m in [(.833,.367,.124,'black'),(.885,.304,.064,'rubber'),(.916,.244,.031,'red'),(.932,.209,.013,'wine'),(.939,.195,.01,'red')]:
            cyl(shin,'Trunnion • medallion',m,(at(d),0,.92),r,l,'X',12,0)
        if modern:
            for i in range(12):
                a=i*30
                box(shin,'Knurl','steel',(at(.911),.292*cos(radians(a)),.92+.292*sin(radians(a))),(.022,.049,.027),rot=(a,0,0))
            for u,v in [(2.83,1.48),(2.82,.462),(1.466,.413),(.981,.514),(.395,.534)]:
                cyl(shin,'Lock nut','steel',(at(.889),.92-v,.92+u),.051,.102,'X',6)
                cyl(shin,'Tool socket','void',(at(.941),.92-v,.92+u),.022,.007,'X',6)
        for k in range(3):
            z=1.95+.08*k
            side(shin,'Expansion ribs','rubber',[(-.76,z),(-.489,z),(-.474,z+.053),(-.779,z+.053)],.839,.875)
    neck_and_head(shin,name,x,paint,yellow)

def neck_and_head(shin,name,x,paint,yellow):
    # The eccentric neck axis lifts the head clear of the bonnet; the second
    # hinge keeps the muzzle parallel to the road as the neck opens.
    neck=joint(shin,name+' • lift neck',(x,-.996,1.786),rot=(116,0,0),shift=(0,-.052,.015),interval=(.08,.67))
    head=joint(neck,name+' • level head',(x,-1.379,3.29),rot=(-118 if yellow else -114,0,0),shift=(0,-.122,.529),interval=(.046,.722))
    # Captive forehead rails move away from the neck intake on folding.
    head.location.y-=.381
    head['rest']=list(head.location)
    cyl(neck,'Neck rotor','black',(x,-.996,1.786),.245,1.055,'X',14,.02)
    hull(neck,'Pivot clamp',paint,[(x,-1.086,1.474,.754,.4,.081),(x,-1.113,1.703,.919,.692,.089),(x,-1.172,1.984,.926,.713,.078),(x,-1.187,2.238,.908,.544,.061)],.022)
    hull(neck,'Vented neck',paint,[(x,-1.209,2.102,.899,.592,.098),(x,-1.132,2.444,.856,.409,.062),(x,-1.113,2.911,.828,.307,.051),(x,-1.118,3.345,.796,.326,.066)],.022)
    # A stepped neck saddle leaves clearance for the sliding forehead.
    cyl(neck,'Nape • swivel','dark',(x,-1.247,3.29),.051,.628,'X',12,.008)
    # The head lifts clear on the twin outboard rocker links.
    for u in [-.335,.335]:
        rod(neck,'Nape • offset rocker','dark',(x+u,-1.152,3.053),(x+u,-1.311,3.451),.051,8)
    throat=joint(neck,name+' • throat',(x,-1.54,2.212))
    throat.location.y+=.197
    throat['rest']=list(throat.location)
    outline=[(x+a,z) for a,z in [(-.367,1.817),(.367,1.817),(.375,2.351),(.289,2.879),(-.289,2.879),(-.375,2.351)]]
    def throat_panel(label,m,coords,d,r):
        def w(u,z,k):return (u,-1.509-(z-1.821)*.179-k,z)
        return loft(throat,label,m,[[w(u,z,k) for u,z in coords] for k in (d-.019,d)],r)
    throat_panel('Intake frame','gold' if yellow else 'navy',outline,.025,.007)
    throat_panel('Intake','void' if yellow else 'navy',[(x+(a-x)*.917,2.33+(z-2.33)*.941) for a,z in outline],.038,.008)
    if yellow or modern:
        for j in range(11):
            z=1.916+j*.084
            box(throat,'Intake • vane','pyrite' if yellow else 'dark',(x,-1.548-(z-1.821)*.179,z),(.625 if j<7 else .542,.02,.019),rot=(-11,0,0))
    for s in [-1,1]:
        def panel(n,m,pts,a,b,r=0):
            prism(neck,n,m,[(y+.167*max(0,(z-2.29)/.9),z) for y,z in pts],x+s*a,x+s*b,'X',r)
        panel('Neck • recessed duct','gold' if yellow else 'palegold',[(-1.047,2.156),(-1.353,2.156),(-1.489,3.072),(-1.217,3.072)],.39,.445)
        panel('Neck • shadow','void' if yellow else 'navy',[(-1.081,2.184),(-1.322,2.184),(-1.455,3.037),(-1.23,3.037)],.44,.452)
        for k in range(6):
            z=2.163+k*.142;y=-1.046-k*.025
            panel('Neck • gill',paint,[(y,z),(y-.289,z+.085),(y-.292,z+.118),(y-.005,z+.033)],.446,.46)
        if modern:
            rod(neck,'Steering damper • chrome','silver',(x+s*.382,-.963,1.856),(x+s*.389,-1.157,3.131),.053,8)
            rod(neck,'Steering damper • housing','dark',(x+s*.388,-.978,1.911),(x+s*.388,-1.062,2.488),.077,9)
    for i in range(8):
        y=-.904-.0132*i
        box(neck,'Nape • stepped plate','yellow' if yellow else 'gold',(x,y,2.031+.117*i),(.478,.089,.099))
    # Riding head: z is the fore-aft axis, the forehead faces -Y.
    if yellow:
        rows=[(x,-1.366,2.405,.411,.419,.058),(x,-1.406,2.497,.529,.549,.075),(x,-1.407,2.783,.594,.573,.079),(x,-1.446,3.112,.766,.625,.093),(x,-1.406,3.357,.844,.783,.117),(x,-1.334,3.705,.775,.677,.101),(x,-1.279,3.826,.677,.491,.078)]
    else:
        rows=[(x,-1.454,2.461,.338,.408,.066),(x,-1.461,2.585,.465,.501,.069),(x,-1.434,2.91,.507,.541,.081),(x,-1.416,3.116,.711,.676,.082),(x,-1.404,3.361,.826,.701,.092),(x,-1.344,3.678,.693,.567,.105),(x,-1.297,3.766,.564,.481,.094)]
    hull(head,'Faceted muzzle',paint,rows,.017)
    muzzle=[(-1.178,2.512),(-1.356,2.452),(-1.394,2.892),(-1.262,3.148),(-1.086,3.117),(-1.032,2.732)]
    prism(head,'Jaw • line','wine' if yellow else 'navy',muzzle,x-.173,x+.173,'X',.011)
    prism(head,'Jaw',paint,[(-1.141,2.561),(-1.208,2.531),(-1.104,3.111),(-.973,2.852),(-.974,2.655)],x-.167,x+.167,'X',.013)
    for s in [-1,1]:
        def cheek(n,m,pts,a,b,r=0):
            prism(head,n,m,pts,x+s*a,x+s*b,'X',r)
        # Angular cheek and a real dark inset below the brow lip.
        cheek('Temple',paint,[(-1.263,3.024),(-1.565,3.034),(-1.685,3.224),(-1.656,3.534),(-1.375,3.673),(-1.136,3.563),(-1.099,3.247)],.304,.44,.02)
        cheek('Eye • bezel','black',[(-1.443,3.049),(-1.615,3.195),(-1.61,3.417),(-1.445,3.388),(-1.391,3.243)],.411,.451,.009)
        cheek('Eye • lens','ruby',[(-1.471,3.121),(-1.57,3.22),(-1.563,3.39),(-1.456,3.326),(-1.431,3.217)],.448,.463,.006)
        cheek('Brow',paint,[(-1.578,3.017),(-1.677,3.184),(-1.736,3.427),(-1.623,3.59),(-1.574,3.26)],.317,.478,.014)
        cheek('Jowl • channel','brass' if yellow else 'palegold',[(-1.284,2.589),(-1.437,2.742),(-1.461,3.034),(-1.388,3.18),(-1.367,2.801),(-1.262,2.637)],.216,.322,.008)
        cheek('Snout • inlet','brass' if yellow else 'navy',[(-1.511,2.513),(-1.578,2.562),(-1.557,2.661),(-1.481,2.604)],.221,.288,.009)
        cyl(head,'Temple pin','gold' if yellow else 'silver',(x+s*.438,-1.356,3.519),.06,.033,'X',12)
        if yellow:
            # Silver visor sweeps from the crest over the outside of the eye.
            pts=[(.069,3.273),(.226,3.321),(.337,3.432),(.357,3.555),(.418,3.555),(.444,3.369),(.401,3.217),(.294,3.099),(.118,3.024)]
            loft(head,'Swept silver brow','silver',[[(x+s*u,-1.886+u*.204+k,z) for u,z in pts] for k in (.129,.016)],.02)
            cheek('Splayed ear','yellow',[(-1.318,3.483),(-1.521,3.529),(-1.602,3.729),(-1.502,3.764),(-1.194,3.754)],.223,.488,.019)
        else:
            # Spade ears are tapered in thickness as well as front outline.
            loft(head,'Outrigger ear','blue',[[(x+s*a,y,z) for y,z in ring] for a,ring in [(.303,[(-1.657,3.397),(-1.376,3.488),(-1.348,3.654),(-1.662,3.662)]),(.524,[(-1.614,3.47),(-1.498,3.526),(-1.493,3.67),(-1.622,3.67)])]],.012)
            prism(head,'Bridge • lights','ruby',[(x+s*a,z) for a,z in [(.143,3.246),(.306,3.332),(.269,3.245),(.146,3.19)]],-1.734,-1.779,'Y',.006)
    if modern:
        for k in range(4):
            z=3.414+.064*k
            for side in (-1,1):
                box(head,'Brow • louvers','brass' if yellow else 'navy',(x+side*.218,-1.758+.016*k,z),(.076,.082,.021),rot=(-13,0,0))
    if yellow:
        hull(head,'Armored nasal ridge','yellow',[(x,-1.673,2.773,.176,.064,.022),(x,-1.742,3.105,.228,.152,.031),(x,-1.757,3.529,.219,.214,.047)],.011)
        for i in range(3):box(head,'Snout • silver flute','silver',(x,-1.713-.015*i,2.779+.079*i),(.178+i*.027,.106,.063),.008)
        for z,r,l,r2 in [(3.599,.163,.39,.153),(3.827,.161,.075,.16),(3.937,.149,.146,.112),(4.047,.117,.076,.113),(4.177,.102,.196,.087),(4.286,.084,.037,.079),(4.404,.078,.208,.026)]:
            cyl(head,'Backswept horn','silver',(x,-1.813+(z-3.605)*.23,3.572+.824*(z-3.605)),r,l*.829,'Z',10,.006 if l>.1 else 0,r2=r2,rot=(-15.65,0,0))
    else:
        # Crown plates taper to a physical little gold point above the dark nose.
        for k,(z,y,a,z2,y2,b) in enumerate([(2.948,-1.775,.067,3.225,-1.86,.132),(3.239,-1.86,.132,3.505,-1.83,.155),(3.519,-1.83,.156,3.634,-1.762,.157),(3.644,-1.758,.156,3.751,-1.638,.146),(3.761,-1.632,.145,3.844,-1.489,.131),(3.837,-1.469,.129,3.868,-1.205,.116)]):
            loft(head,'Crown • segment','gold',[[(x+u,v+d,w) for u,d in [(-r*.8,0),(r*.8,0),(r,.033),(r*.91,.19),(-r*.91,.19),(-r,.033)]] for w,v,r in [(z,y,a),(z2,y2,b)]],.009)
        cyl(head,'Crown • socket','gold',(x,-1.72,2.911),.085,.116,'Z',12,.008)
        rod(head,'Crown • point','gold',(x,-1.72,2.891),(x,-1.633,2.694),.054,12,.007,.01)
        hull(head,'Nose','navy',[(x,-1.699,2.578,.134,.073,.021),(x,-1.71,2.714,.205,.101,.036),(x,-1.699,2.764,.132,.08,.021)],.008)

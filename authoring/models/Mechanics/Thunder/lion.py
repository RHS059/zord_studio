"""Green Lion. The legs fold into the two pauldrons. The plume is the tail.
Everything is built at its assembled pivot, including the open helmet shell.
"""
from kit import *

def turn(p,n,m,center,profile,axis='Z',steps=24,sweep=(0,360)):
    # Revolve a closed thickness profile, leaving the bore open.
    a,b=map(radians,sweep); full=(b-a>=2*pi-.001)
    f=[];v=[];w=len(profile)
    for i in range(steps+int(not full)):
        t=a+(b-a)*i/steps
        for r,h in profile:
            x,y=r*sin(t),-r*cos(t)
            v.append(V(center)+V({'Z':(x,y,h),'Y':(x,h,-y),'X':(h,x,y)}[axis]))
    for i in range(steps):
        for j in range(w):
            x=i*w+j;y=i*w+(j+1)%w
            f.append([x,y,(y+w)%len(v),(x+w)%len(v)])
    if not full:f.extend((list(range(w)),list(range(steps*w,len(v)))))
    return mesh(p,n,m,v,f,smooth=True)

def ridge(p,n,m,coords,depth=.04,bevel=0):
    # A swept relief can taper to follow the changing local curvature.
    return loft(p,n,m,[[(x,y,z),(a,b,c),(a,b+depth,c),(x,y+depth,z)] for (x,y,z),(a,b,c) in coords],bevel)

def crest(p):
    q=joint(p,'Lion • Crown',(0,0,8.78),rot=(0,0,180),shift=(0,-.247,-.29),interval=(.75,.87))
    # True hollow helmet, with a second raised lip around the opening.
    def casting(*args,**kwargs):
        # Flaring the rear quarter above the ear tabs lets the crown drop
        # over the swept fins while retaining a compact face opening.
        obj=turn(*args,**kwargs)
        c=obj.location+V(q['pivot'])
        for v in obj.data.vertices:
            x,y,z=v.co+c
            aft=max(0,min(1,y/.21))
            rise=max(0,min(1,(z-8.70)/.415))
            x*=1.084+aft*(.225+rise*.115)
            y*=1.084+aft*(.334+rise*.161)
            v.co=V((x,y,z))-c
        obj.data.update()
    casting(q,'Kabuto • skirt','black',(0,0,0),
        [(.605,8.265),(.675,8.265),(.712,8.30),(.69,8.52),(.667,8.614),(.645,8.63),(.667,8.655),(.657,8.815),(.595,8.82)],steps=24,sweep=(30,330))
    casting(q,'Rolled neck guard','rubber',(0,0,0),[(.62,8.27),(.697,8.27),(.718,8.29),(.72,8.325),(.695,8.33),(.63,8.33)],steps=24,sweep=(30,330))
    casting(q,'Kabuto • crown','black',(0,0,0),
        [(.604,8.80),(.677,8.80),(.689,8.826),(.676,8.885),(.653,8.97),(.606,9.10),(.55,9.202),(.47,9.295),(.36,9.365),(.235,9.413),(.075,9.426),(.075,9.37),(.236,9.35),(.367,9.30),(.461,9.235),(.528,9.13),(.586,8.995)],steps=24)
    for s in [-1,1]:
        def cheek(n,m,pts,d,b=0):
            return loft(q,n,m,[[(s*x,-.801+(x-.27)*.64+k,z) for x,z in pts] for k in (d,d+.08)],b)
        cheek('Lacquered fukigaeshi','pyrite',[(.215,8.565),(.467,8.80),(.83,9.101),(.715,8.463),(.452,8.224),(.36,8.224)],.02,.024)
        cheek('Cheek bevel','gold',[(.257,8.564),(.474,8.79),(.805,9.063),(.698,8.477),(.443,8.24),(.378,8.245)],-.007,.016)
        for j,pts in enumerate([[(.386,8.548),(.695,8.818),(.652,8.669),(.43,8.46)],[(.45,8.428),(.655,8.616),(.623,8.488),(.479,8.349)],[(.514,8.714),(.601,8.836),(.737,8.959),(.701,8.858)]]):
            x=sum(a for a,z in pts)/4;z=sum(b for a,b in pts)/4
            cheek('Stripe inlay','black',[(x+(a-x)*1.103,z+(y-z)*1.103) for a,y in pts],-.028)
            cheek('Vermilion enamel','red',pts,-.037)
        ridge(q,'Gilt visor rim','gold',[((s*x,y,z),(s*a,b,c)) for x,y,z,a,b,c in [
            (0,-.823,8.607,0,-.838,8.54),(.238,-.802,8.62,.194,-.834,8.532),(.395,-.73,8.74,.257,-.8,8.565),(.52,-.676,8.874,.422,-.705,8.744)]],.083,.012)
        ridge(q,'Crescent brow','gold',[((s*x,y,z),(s*a,b,c)) for x,y,z,a,b,c in [
            (0,-.85,8.92,0,-.881,8.698),(.135,-.83,8.89,.127,-.85,8.744),(.264,-.78,8.901,.279,-.8,8.784),(.364,-.724,8.955,.43,-.738,8.799),(.443,-.668,9.029,.534,-.66,8.893),(.502,-.586,9.155,.546,-.6,9.041),(.53,-.547,9.193,.538,-.548,9.169)]],.135,.015)
        ridge(q,'Gorget','pyrite',[((s*x,y,z),(s*a,b,c)) for x,y,z,a,b,c in [
            (.181,-.84,8.551,.277,-.82,8.562),(.293,-.791,8.262,.394,-.752,8.236)]],.139,.012)
    # Dark visor behind the raised brows leaves the Dragon chin visible.
    loft(q,'Recessed visor','black',[
        [(x,y,z) for x,y in [(-.442,-.663),(-.192,-.758),(0,-.775),(.192,-.758),(.442,-.663),(.419,-.566),(.189,-.67),(0,-.694),(-.189,-.67),(-.419,-.566)]]
        for z in (8.586,8.84)],.016)
    box(q,'Keystone slot','void',(0,-.912,8.828),(.041,.012,.065),.004)
    # The front ridge arcs away from the face as it meets the dome.
    loft(q,'Forehead diadem','gold',[ [(-w,y+.07,z),(0,y-.05,z),(w,y+.07,z),(w*.8,y+.115,z),(-w*.8,y+.115,z)] for w,y,z in [(.347,-.805,8.859),(.214,-.745,9.019),(.124,-.622,9.18),(.056,-.441,9.319),(.022,-.302,9.387)]],.014)
    turn(q,'Keystone','gold',(0,-.901,8.885),[(.045,.088),(.165,.091),(.156,-.007),(.12,-.033),(.09,-.033),(.065,-.018),(.062,.023)],'Y',18)
    cyl(q,'Keystone lock','void',(0,-.908,8.885),.065,.013,'Y',16)
    # The hanger is curved in profile and ribbed on both sides.
    for z,r,h,m in [(9.408,.153,.073,'pyrite'),(9.453,.187,.039,'gold'),(9.495,.113,.084,'pyrite'),(9.551,.168,.06,'gold')]:
        cyl(q,'Crest socket',m,(0,0,z),r,h,'Z',12,0)
    path=[(-.249,9.994),(-.199,10.065),(-.085,10.086),(.122,10.072),(.326,10.034),(.55,9.953),(.753,9.819),(.909,9.638),(1.024,9.43),(1.101,9.244),(1.143,9.04),(1.194,8.847),(1.263,8.71),(1.188,8.734),(1.064,8.83),(.961,8.963),(.852,8.965),(.841,9.169),(.778,9.324),(.693,9.434),(.543,9.537),(.397,9.581),(.264,9.583),(.154,9.519),(-.082,9.519)]
    prism(q,'Recurved plume','gold',path,-.063,.063,'X',.021)
    for s in [-1,1]:
        for r in [.629,.715,.8]:
            pts=[(.163+r*sin(t),9.171+r*cos(t)) for t in [.104,.291,.478,.665,.852,1.039,1.225,1.411,1.56]]
            pts+=[(.163+(r+.033)*sin(t),9.171+(r+.033)*cos(t)) for t in [1.56,1.411,1.225,1.039,.852,.665,.478,.291,.104]]
            prism(q,'Plume reed','pyrite',pts,s*.055,s*.077,'X',0)
        for y,z in [(-.149,9.998),(.2,9.608),(.89,9.606),(.961,9.041),(1.171,8.799)]:
            cyl(q,'Flush rivet','palegold',(s*.068,y,z),.025,.022,'X',8)
        cyl(q,'Plume ferrule','gold',(s*.077,.011,9.769),.194,.075,'X',16,.012)
    ball(q,'Twin cabochon','emerald',(0,.011,9.769),(.501,.373,.379),16,8)

def carapace(p):
    # Five pieces wrap over the front and sides but leave the back open.
    def shell(n,m,rows):
        profiles=[]
        for z,w,front,yarm,side in rows:
            a=[(0,front),(.55*w,front+.019),(.78*w,front+.05),(.89*w,front+.113),(.96*w,front+.208),(w,yarm),(w,side),(w-.097,side),(w-.097,yarm+.03),(.9*w,front+.252),(.78*w,front+.184),(0,front+.173)]
            profiles.append([(x,y,z) for x,y in a]+[(-x,y,z) for x,y in a[-2:0:-1]])
        # Bridged U section, no doubled central edges.
        loft(p,n,m,profiles,.016,1,True)
    shell('Black breastplate','black',[(6.77,1.343,-.988,-.532,.21),(6.85,1.391,-1.035,-.47,.28),(6.975,1.405,-1.079,-.44,.3),(7.31,1.482,-1.117,-.388,.328),(7.352,1.484,-1.117,-.388,-.261),(7.851,1.528,-1.113,-.34,-.257),(7.881,1.524,-1.108,-.336,.326),(8.079,1.498,-1.009,-.31,.313),(8.211,1.454,-.852,-.247,.294),(8.27,1.42,-.764,-.186,.236)])
    # Gold belly remains concave to admit the Dragon body.
    shell('Fluted cuirass','pyrite',[(6.246,.84,-.911,-.588,-.317),(6.31,.937,-.952,-.583,-.284),(6.56,1.061,-.982,-.565,-.173),(6.727,1.233,-1.001,-.533,.159),(6.841,1.348,-1.015,-.494,.259)])
    for s in [-1,1]:
        for x0,x1 in [(.24,.49),(.49,.755),(.755,.971)]:
            ridge(p,'Sunburst flute','gold',[((s*(x0*f),y,z),(s*x1*f,y+.034,z-.024)) for z,y,f in [(6.302,-.997,.802),(6.597,-1.043,1),(6.851,-1.083,1.22),(6.968,-1.112,1.285)]],.102,.016)
        ridge(p,'Swept breast stripe','gold',[((s*x,y,z),(s*a,b,c)) for x,y,z,a,b,c in [
            (0,-1.069,8.146,0,-1.129,8.048),(.313,-1.065,8.131,.312,-1.118,8.032),(.511,-1.082,8.065,.477,-1.119,7.969),(.658,-1.111,7.925,.584,-1.15,7.842),(.754,-1.131,7.753,.644,-1.157,7.669),(.901,-1.127,7.446,.807,-1.155,7.373),(1.008,-1.107,7.28,.933,-1.128,7.192),(1.138,-1.062,7.139,1.082,-1.082,7.038),(1.244,-1.048,7.078,1.234,-1.058,6.956),(1.338,-.937,7.071,1.349,-.907,6.967),(1.415,-.588,7.088,1.408,-.577,6.967)]],.086,.014)
        loft(p,'Red deltoid','red',[[(s*x,y,z) for x,y in [(1.208,-.99),(1.356,-.927),(1.494,-.732),(1.54,-.43),(1.54,.235),(1.418,.235),(1.377,-.568),(1.207,-.849)]] for z in [7.811,8.179]],.035)
        ridge(p,'Shoulder scarlet','red',[((s*x,y,z),(s*a,b,c)) for x,y,z,a,b,c in [(1.114,-1.016,8.236,1.475,-.843,8.228),(1.221,-1.144,7.983,1.529,-.898,7.981),(1.329,-1.091,7.693,1.49,-.878,7.678),(1.387,-1.016,7.607,1.468,-.819,7.606)]],.119,.018)
        for j in range(3):
            x=1.202+.053*j
            box(p,'Lion cooling slit','void',(s*x,-1.045+.034*j,7.412+.033*j),(.031,.053,.179),0,rot=(12,0,-s*21))
    # A relieved U receives the coif without crossing the neck bore.
    prism(p,'Mantle','black',[(-1.442,-.844),(1.442,-.844),(1.442,.068),
        (.622,.068),(.622,-.49),(.443,-.673),(-.443,-.673),(-.622,-.49),
        (-.622,.068),(-1.442,.068)],8.188,8.249,'Z',.016)
    # A black-green glass face floats inside a stepped gold bezel.
    turn(p,'Solar bezel','gold',(0,0,7.21),[(.548,-1.072),(.646,-1.044),(.706,-1.119),(.707,-1.208),(.673,-1.265),(.632,-1.282),(.607,-1.261),(.606,-1.223)],'Y',28)
    turn(p,'Gasket','rubber',(0,0,7.21),[(.537,-1.165),(.624,-1.171),(.622,-1.264),(.58,-1.266)],'Y',24)
    # A turned lens with a flat fastening face clears the folded snout.
    rows=[]
    for i in range(7):
        a=1.557*i/6
        rows.append([(.6185*cos(a)*sin(j*pi/12),-1.147-.401*sin(a),7.21+.6185*cos(a)*cos(j*pi/12)) for j in range(24)])
    loft(p,'Emerald orbital','emerald',rows,0,1,True)
    for k in range(4):
        t=k*pi*.5
        box(p,'Bezel lock','gold',(.703*sin(t),-1.168,7.21+.703*cos(t)),(.184,.133,.098),.02,rot=(0,90*k,0))
def lionhead(p):
    # Lion head tilts up between the paws. The shotai clasp becomes its beard.
    q=joint(p,'Lion • Chin',(0,-1.185,5.777),rot=(90,0,0),shift=(0,.301,.298),interval=(.32,.8))
    hull(q,'Nape','black',[(0,-1.142,5.443,.902,.44,.08),(0,-1.154,5.727,1.431,.564,.123),(0,-1.178,6.069,1.287,.557,.124),(0,-1.118,6.212,.89,.434,.096)],.03)
    hull(q,'Verdant mask','emerald',[(0,-1.29,5.528,.53,.50,.132),(0,-1.302,5.735,.877,.52,.123),(0,-1.248,6.087,1.004,.491,.141),(0,-1.183,6.21,.69,.443,.096)],.017)
    for s in [-1,1]:
        def fac(n,m,pts,d,b=0):
            return loft(q,n,m,[[(s*x,z0+d+.39*x,z) for x,z in pts] for z0 in (0,.108)],b)
        for j in range(3):
            z=6.125-j*.184
            w=.802+.053*j
            ridge(q,'Flared mane','gold',[((s*.377,-1.513,z-.075),(s*.333,-1.49,z-.263)),((s*.609,-1.416,z+.012),(s*.611,-1.396,z-.238)),((s*w,-1.212,z+.108),(s*(w+.064),-1.217,z-.117))],.222,.024)
            fac('Mane recess','black',[(.411,z-.151),(.582,z-.053),(w-.033,z+.028),(w+.023,z-.069),(.637,z-.098),(.422,z-.184)],-1.686)
        fac('Eye socket','black',[(.032,5.853),(.458,6.02),(.441,5.834),(.178,5.765)],-1.696,.008)
        fac('Cut lens','ruby',[(.102,5.867),(.416,5.971),(.359,5.876),(.167,5.814)],-1.71,.009)
        fac('Lion brow','gold',[(0,6.028),(.358,6.135),(.553,6.062),(.443,6.03),(.027,5.872),(0,5.886)],-1.729,.013)
        fac('Raised temple','emerald',[(0,6.112),(.372,6.201),(.51,6.166),(.435,6.113),(0,6.012)],-1.68,.009)
        fac('Nasal bridge','gold',[(0,5.854),(.126,5.808),(.438,5.825),(.422,5.752),(.124,5.71),(0,5.757)],-1.719,.011)
        fac('Whisker pad','emerald',[(0,5.746),(.229,5.799),(.432,5.741),(.275,5.656),(0,5.648)],-1.73,.012)
        fac('Whisker trim','gold',[(0,5.667),(.338,5.682),(.437,5.702),(.319,5.609),(0,5.618)],-1.719,.014)
        fac('Fang','palegold',[(.309,5.613),(.37,5.636),(.307,5.403)],-1.647,.005)
        fac('Mandible','emerald',[(0,5.612),(.284,5.614),(.199,5.477),(0,5.461)],-1.694,.016)
        ridge(q,'Angular beard','gold',[((s*.036,-1.574,5.463),(s*.223,-1.469,5.49)),((s*.049,-1.541,5.264),(s*.164,-1.428,5.229)),((s*.017,-1.431,4.987),(s*.059,-1.374,5.023))],.237,.018)
    hull(q,'Nose','gold',[(0,-1.668,5.69,.106,.216,.026),(0,-1.665,5.808,.217,.272,.042),(0,-1.701,5.857,.249,.19,.03)],.014)
    hull(q,'Beard point','pyrite',[(0,-1.299,4.926,.086,.144,.027),(0,-1.39,5.247,.271,.233,.06),(0,-1.412,5.483,.371,.327,.107)],.011)

def articulated_palm(wrist,s,tag,x):
    import handkit
    # Narrow stem inside the turned chrome lip, then offset the knuckle
    # plate so the whole closed grip sits under the forearm's centre.
    ball(wrist,'Wrist • bearing','rubber',(x,0,4.425),(.493,.421,.279),12,6)
    cyl(wrist,'Wrist • thrust ring','steel',(x,0,4.381),.213,.079,'Z',12)
    handkit.link(wrist,s,(x+.145*s,0,4.325),.706)

def hand(p,s):
    # Folded gauntlets lie between the forelegs.
    x=s*2.195
    q=joint(p,'Lion • Gauntlet '+str(s),(x,0,6.18),rot=(0,0,90*s),shift=(-1.546*s,.121,1.824),interval=(.2,.76))
    # The red fist docks inside a full-depth open bell. A rounded-square
    # bore clears the corners of the knuckles all the way to the cuff.
    from dragon import ring_mesh
    def rim(z,w,d):
        def unit(a):return copysign(abs(a)**.385,a)
        return [(x+w*unit(cos(j*pi/8)),d*unit(sin(j*pi/8)),z)for j in range(16)]
    def shell(name,m,levels):
        ring_mesh(q,name,m,[rim(*row)for row in levels])
    shell('Bell vambrace','black',[(6.22,.5,.481),(6.224,.547,.544),(6.189,.564,.565),
        (5.832,.586,.577),(5.687,.6,.581),(5.49,.585,.573),
        (4.923,.583,.585),(4.722,.536,.548),(4.598,.48,.467),
        (4.551,.465,.421),(4.553,.28,.278),(4.619,.281,.277),
        (4.625,.429,.388),(4.713,.491,.474),(4.942,.551,.554),
        (5.44,.551,.539),(5.798,.532,.518)])
    shell('Armour band','rubber',[(5.819,.579,.56),(5.816,.6,.59),(5.767,.613,.608),
        (5.704,.613,.608),(5.68,.588,.571)])
    for t in [-1,1]:
        prism(q,'Lacquer dart','red',[(x+s*a,z) for a,z in [(-.367,5.678),(.111,5.678),(.311,5.462),(-.349,5.462)]],t*.556,t*.595,'Y',.011)
    shell('Chrome cuff','silver',[(4.61,.422,.401),(4.595,.49,.478),(4.511,.486,.467),
        (4.419,.447,.427),(4.405,.278,.278),(4.437,.264,.254)])
    turn(q,'Cuff socket','dark',(x,0,0),[(.219,4.586),(.346,4.59),(.357,4.479),(.223,4.445)],steps=16)
    tag='R' if s<0 else 'L'
    q=joint(q,'Wrist_'+tag,(x,0,4.421))
    if modern:
        articulated_palm(q,s,tag,x)
        return
    # Grip aperture is cut all the way through the fist.
    turn(q,'Fist','black',(x,0,4.561),[(.221,-.35),(.319,-.35),(.383,-.286),(.383,.271),(.323,.341),(.216,.341),(.189,.306),(.188,-.317)],'Y',12)
    turn(q,'Grip lining','steel',(x,0,4.561),[(.188,-.302),(.20,-.264),(.20,.263),(.188,.307),(.173,.29),(.173,-.274)],'Y',12)
    for t in [-1,1]:
        box(q,'Wrist frame','black',(x,t*.316,4.913),(.512,.078,.155),.014)
    for dx in [-1,1]:
        prism(q,'Glove web','black',[(x+dx*a,z) for a,z in [(.183,4.98),(.332,4.999),(.409,4.623),(.391,4.417),(.277,4.471),(.21,4.71)]],-.308,.312,'Y',.03)
    for k in range(4):
        a=(k-1.5)*.404
        box(q,'Grip knuckle','black',(x+.326*sin(a),0,4.561-.326*cos(a)),(.145,.683,.154),.018,rot=(0,-degrees(a),0))

    for child in q.children:child.location.z-=.577

def foreleg(p,s):
    # Roll the shield outward, leaving the silver vents at the rear of the paw.
    q=joint(p,'Lion • Paw '+str(s),(s*2.288,0,6.202),rot=(180,0,-90*s),shift=(.169*s,.049,1.411),interval=(.16,.72))
    shape=[(1.684,6.416),(1.712,7.263),(1.91,7.418),(1.956,7.939),(1.907,8.153),(2.177,8.445),(2.311,8.496),(2.528,8.293),(2.695,8.071),(2.789,7.815),(2.839,7.533),(2.896,6.944),(2.919,6.837),(3.089,6.811),(3.172,6.738),(3.232,6.077),(3.066,5.995),(2.766,6.002),(2.45,5.861),(2.273,5.822),(2.097,5.877),(1.969,6.002),(1.876,6.257)]
    def plate(n,m,pts,a,b,bevel=0):
        return prism(q,n,m,[(s*x,z) for x,z in pts],a,b,'Y',bevel)
    # The outer etched plate retracts as the silver flank panel comes up.
    housing=q
    for t in [-1,1]:
        q=housing
        def face(n,m,pts,d,b=0):
            d=d+(.043 if 'Gilt panel' in q.name else .029 if 'Flank' in q.name else 0)
            plate(n,m,pts,t*(d-.021),t*d,min(b,.005))
        plate('Pauldron wall','black',shape,t*.665,t*.721,0)
        if t<0:
            q=joint(housing,'Lion • Gilt panel '+str(s),(s*2.281,-.65,7.152),shift=(0,-.046,0),interval=(.19,.36))
        face('Gold tracery','gold',[(2.118,8.258),(2.327,8.409),(2.532,8.221),(2.675,7.993),(2.785,7.694),(2.871,6.814),(2.744,6.847),(2.621,6.96),(2.418,7.253),(2.229,7.348)],.74,0)
        for cell in [[(2.31,8.308),(2.517,8.139),(2.581,8.03),(2.348,7.976)],[(2.363,7.919),(2.609,7.988),(2.699,7.634),(2.402,7.532)],[(2.424,7.467),(2.715,7.581),(2.756,7.279),(2.547,7.178)],[(2.586,7.125),(2.763,7.218),(2.798,6.913),(2.708,6.972)],[(2.177,8.24),(2.241,8.301),(2.336,7.5),(2.29,7.505)]]:
            face('Lacquer cell','black',cell,.753)
        face('Sash','gold',[(1.964,8.106),(2.153,8.284),(2.232,7.34),(2.027,7.391),(2.043,7.972)],.74,.009)
        face('Sash keyline','black',[(2.016,8.11),(2.119,8.199),(2.187,7.427),(2.162,7.441),(2.096,8.13),(2.041,8.078)],.751)
        main=[(1.761,7.249),(1.954,7.28),(2.166,7.215),(2.301,7.111),(2.539,6.856),(2.669,6.766),(2.812,6.723),(2.979,6.775),(3.022,6.531),(2.624,6.425),(2.458,6.524),(2.319,6.563),(2.177,6.537),(2.007,6.426),(1.798,6.403)]
        face('Elbow gold border','gold',main,.741,0)
        face('Elbow marquetry','black',[(2.051+(x-2.051)*.947,6.823+(z-6.823)*.931) for x,z in main],.752)
        face('Elbow plate','gold',[(2.051+(x-2.051)*.902,6.823+(z-6.823)*.868) for x,z in main],.76)
        face('Arm piping','black',[(1.801,6.831),(1.977,6.858),(2.071,6.541),(2.045,6.526),(1.956,6.828),(1.801,6.802)],.769)
        face('Arm piping','black',[(2.112,7.212),(2.027,7.044),(2.052,7.031),(2.146,7.191)],.769)
        face('Elbow silver','silver',[(2.616,6.133),(2.607,6.389),(3.069,6.485),(3.105,6.178),(2.668,6.047)],.741,.009)
        for j in [0,1]:
            xx=2.823+j*.073;zz=6.244-j*.031
            face('Elbow vent','void',[(xx,zz),(xx+.038,zz),(xx+.027,zz+.132),(xx-.011,zz+.132)],.753)
        if t<0:
            q=joint(housing,'Lion • Flank '+str(s),(s*2.283,-.613,7.152),shift=(0,-.018,0),interval=(.39,.52))
            flank=[(1.76,6.347),(1.773,7.362),(1.94,7.362),(2.28,6.938),(2.483,6.756),(2.814,6.741),(2.749,6.242),(2.309,6.208),(2.044,6.261),(1.801,6.3)]
            face('Paw sidewall','silver',flank,.61,.015)
            face('Paw channel','dark',[(1.792,7.269),(1.956,7.269),(2.15,6.48),(2.124,6.472),(1.931,7.238),(1.792,7.238)],.618)
            for j in range(10):
                x=6.383+j*.072
                face('Paw vent','void',[(1.799,x),(1.87,x),(1.87,x+.033),(1.799,x+.033)],.623)
            for j in range(2):
                x=2.60+j*.061
                face('Paw vent','void',[(x,6.363),(x+.031,6.363),(x+.031,6.513),(x,6.513)],.623)
            flank=[(1.981,7.333),(2.176,7.102),(2.163,8.255),(2.086,8.33),(1.971,8.139)]
            face('Side flash','gold',flank,.609,.006)
            face('Side enamel','green',[(2.079+(x-2.079)*.862,7.705+(z-7.705)*.936) for x,z in flank],.623)
            frame=[(2.227,7.149),(2.777,6.847),(2.717,7.707),(2.622,8.012),(2.346,8.351),(2.219,8.265)]
            face('Clerestory','gold',frame,.607)
            for cell in [[(2.265,7.18),(2.737,6.929),(2.708,7.273),(2.261,7.273)],[(2.261,7.305),(2.708,7.305),(2.665,7.651),(2.261,7.682)],[(2.26,7.718),(2.666,7.685),(2.588,7.987),(2.26,8.041)],[(2.26,8.079),(2.555,8.032),(2.341,8.302),(2.258,8.252)]]:
                face('Window','black',cell,.622)
        q=housing
        for rad,depth,m,b in [(.413,.767,'black',.022),(.326,.797,'gold',.012),(.283,.82,'black',0),(.245,.836,'red',.009)]:
            cyl(q,'Circular hinge',m,(s*2.286,t*(depth-.035),6.172),rad,.07,'Y',16,b if rad>.40 else 0)
        face('Crest seat','wine',[(2.107,6.211),(2.235,6.247),(2.443,6.299),(2.394,6.188),(2.271,6.099),(2.198,6.056)],.843)
        face('Phoenix seal','orange',[(2.126,6.199),(2.232,6.22),(2.409,6.27),(2.367,6.191),(2.298,6.124),(2.212,6.073)],.851)
    # Shell bridge over the outside edge, inner side open for the Dragon arm.
    plate('Pauldron spine','black',shape[4:17]+[(2.914,6.643),(2.71,6.71),(2.615,7.53),(2.534,7.865),(2.474,8.125),(2.132,8.15)],-.527,.667,.027)
    plate('Paw sole','rubber',[(1.7,6.497),(1.734,7.128),(1.779,7.139),(1.786,6.49)],-.584,.584,.014)
    plate('Toe bed','black',[(1.841,8.143),(2.477,8.143),(2.436,8.254),(2.142,8.464),(1.811,8.37)],-.559,.559,.036)
    for j in range(-1,2):
        plate('Claw','gold',[(1.784,8.078),(1.86,8.134),(2.135,8.361),(2.036,8.534),(1.866,8.721),(1.711,8.76)],j*.36-.169,j*.36+.169,.033)
    for k in [0,1,2]:
        box(q,'Paw insignia',['silver','black','red'][k],(s*(2.737+.019*k),0,7.965),(.046,.81-.1*k,.421-.087*k),.004,rot=(0,-s*21,0))
    box(q,'Inner paw step','silver',(s*3.188,0,6.379),(.125,1.04,.841),.025,rot=(0,-s*5,0))
    box(q,'Step stop','red',(s*3.272,0,6.098),(.054,.897,.177),.007)
    for t in [-1,1]:
        for j in range(5):
            box(q,'Paw tread','black',(s*(3.279-.0087*j),t*.257,6.263+j*.1),(.037,.246,.053),rot=(0,-s*5,0))

def build():
    root=joint(None,'Lion',(0,0,7.21),rot=(-90,0,0))
    carapace(root)
    # The cuirass sockets sit outside the core on a deepened return.
    # Only the front surface moves, leaving the open shoulders in their seats.
    for ob in root.children:
        if ob.type!='MESH':continue
        for v in ob.data.vertices:
            pos=ob.location+v.co+V(root['pivot'])
            w=max(0,min(1,(-pos.y+.02)/.848))
            # leave a shallow throat under the crown.
            factor=.57
            v.co.y-=factor*w
            # Interlocking flange clears the stepped belly and shoulder cap.
            y=max(0,min(1,1.5+pos.y*1.3))
            if ob.name.startswith(('Black breastplate','Red deltoid','Fluted cuirass','Shoulder scarlet','Swept breast stripe','Lion cooling slit','Sunburst flute')):
                d=.093 if pos.z>6.91 else .259
                v.co.x+=copysign(d*y*min(1,abs(pos.x)/1.05),pos.x)
    crest(root);lionhead(root)
    for s in [-1,1]:
        foreleg(root,s);hand(root,s)
        # At dock the two shields and hollow gauntlets follow the red
        # shoulders' slight outward angle, leaving the belt wings clear.
        center=V((s*2.012,0,7.64))
        bank=Matrix.Rotation(radians(-s*11.6),3,'Y')
        for stem in ('Gauntlet','Paw'):
            o=bpy.data.objects['Lion • '+stem+' '+str(s)]
            pivot=V(o['pivot']);delta=bank@(pivot-center)+center-pivot
            o.location+=delta
            o.rotation_euler=bank.to_euler()
            o['bind_pose']=list(o.rotation_euler)
            o['rest']=list(o.location)
            o['slide']=list(V(o['slide'])-delta)
            o['animal_rotation']=list(V(o['animal_rotation'])-V(o['bind_pose']))

    return root

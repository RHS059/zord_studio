"""Rebuild White Tiger's rigid-part toy and machine variants in Blender 4.3.2."""
from pathlib import Path
exec((Path(__file__).with_name('kit.py')).read_text())
base=pivot('Tiger',(0,0,5.02),None)
spine=pivot('Waist_hinge',(0,0,5.02),base)
chest=pivot('Thorax',(0,.47,7.26),spine)
bridge=pivot('DorsalBridge',(0,.977,5.188),spine)
def numtris():
    return sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH')
def breakcount(label):
    current=numtris()
    print('BUDGET',label,current-breakcount.last,current,flush=True)
    breakcount.last=current
breakcount.last=0

def frame():
    # Slim articulated waist shoe. The black ribs meet the upper edge of
    # the pelvic turntable. A smaller spine keys into the central open bay.
    rod(spine,steel,(0,0,5.190),(0,0,5.208),.417,n=14)
    octo(spine,black,(0,.03,5.368),(1.925,.882,.344),.022,.21)
    for z in (5.246,5.373,5.489):
        octo(spine,dark,(0,.03,z),(1.963,.923,.044),.005,.23)
    octo(spine,black,(0,.101,5.824),(.848,.627,.604),.015)
    rod(spine,steel,(-.57,.106,6.03),(.57,.106,6.03),.147,n=16,b=.01)
    # Sliding dorsal bridge. Two struts support the sliding shell. It tucks
    # over the belt in Warrior and bridges the shoulder well in tiger stance.
    for sideSign in [-1,1]:
        x=sideSign*.693
        box(spine,dark,(x,.592,5.365),(.298,.206,.292),.021)
        box(spine,steel,(x,.753,5.365),(.197,.115,.231),.012)
        box(spine,black,(x,.828,5.365),(.214,.032,.277),.006)
        # Sliding bridge struts wrap around the two fixed rails.
        box(spine,steel,(sideSign*.519,.724,5.356),(.033,.446,.201),.005)
        box(bridge,dark,(sideSign*.551,.892,5.693),(.027,.125,.956),.005)
        sweep(bridge,black,[[(sideSign*d,y,z) for y,z in
             [(.934,5.556),(.682,5.887),(.695,5.937),(.794,6.087),(.924,6.074)]]
              for d in [.845,.892]],.012)
        sweep(bridge,steel,[[(sideSign*d,y,z) for y,z in
             [(.865,5.617),(.741,5.891),(.741,5.921),(.835,6.021)]]
              for d in [.892,.913]],.006)
        box(bridge,dark,(x,.905,5.695),(.243,.119,.967),.019)
        box(bridge,ivory,(sideSign*.461,.998,5.695),(.913,.079,1.012),.018)
        box(bridge,white,(sideSign*.455,1.045,5.715),(.855,.026,.929),.012)
        box(bridge,steel,(sideSign*.885,.913,5.693),(.044,.113,.923),.009)
        box(bridge,black,(sideSign*.366,1.062,5.688),(.495,.018,.518),.008)
        for j in range(5):
            box(bridge,silver,(sideSign*.366,1.073,5.497+j*.094),(.418,.011,.041),.004)
        for z in (5.331,6.043):
            rod(bridge,steel,(sideSign*.728,1.059,z),(sideSign*.728,1.071,z),.049,n=12,b=.003)
            rod(bridge,black,(sideSign*.728,1.071,z),(sideSign*.728,1.075,z),.024,n=6)
    # Separated shoulder girdles leave a real central recess for the tiger
    # head, folding mask and waist hinge. Narrow raised reveals face forward.
    def half(m,s,z0,z1,lo,hi,leading,back,cut=.096):
        x=(lo+hi)*.5*s
        return octo(chest,m,(x,(leading+back)*.5,(z0+z1)*.5),(hi-lo,back-leading,z1-z0),.012,cut)
    for s,_ in both():
        half(white,s,5.91,8.079,.672,1.563,-.574,.759,.23)
        half(white,s,5.923,8.087,1.123,1.56,-.968,-.53,.27)
        half(white,s,5.58,5.929,.646,1.277,-.721,.584,.14)
        half(white,s,8.065,8.172,.673,1.466,-.913,.568,.19)
        half(dark,s,6.11,8.101,.651,.672,-.737,.667,.035)
        half(steel,s,5.751,6.485,.576,.651,-.294,.346,.16)
        # Returned ring around the open centre of the visible trunnion.
        rod(chest,steel,(s*.576,.11,6.04),(s*.714,.11,6.04),.207,n=12)
    # Side tracks for the waist trunnion. Sample the same forward
    # kinematics used during playback. The open throat in the middle
    # accepts the pin ends throughout the quarter-turn.
    def station(f):
        def e(start,stop):
            u=max(0,min(1,(f-start)/(stop-start)))
            return u*u*(3-2*u)
        h=e(31,112);theta=pi/2*(1-e(34,103))
        dy=.106-(.47-.369*(1-h)+.104*sin(pi*h))
        dz=1.01-(2.24-.506*(1-h)+.019*h+.589*sin(pi*h))
        return Vector((.47+dy*cos(theta)-dz*sin(theta),
                       7.26+dy*sin(theta)+dz*cos(theta)))
    knots=[station(f) for f in range(31,113,3)]
    def track(s,m,w,x1,x2):
        rings=[]
        for j,a in enumerate(knots):
            t=(knots[min(j+1,len(knots)-1)]-knots[max(j-1,0)]).normalized()
            v=Vector((-t.y,t.x))*w
            rings.append([(s*x,*(a+u*v)) for x,u in
                          [(x1,-1),(x1,1),(x2,1),(x2,-1)]])
        sweep(chest,m,rings,b=0)
    for s,_ in both():
        track(s,black,.069,.573,.643)
        track(s,steel,.045,.643,.658)
        track(s,dark,.025,.658,.664)
        for y,z in [(1.194,7.265),(.106,6.011)]:
            rod(chest,steel,(s*.574,y,z),(s*.656,y,z),.122,n=12,b=.004)
            rod(chest,black,(s*.656,y,z),(s*.667,y,z),.062,n=6)
    # Fully walled 1.302-wide pilot well. The closed roof is a pair of rigid
    # sliding plates and the front wall is behind the detachable-looking pelt.
    box(chest,black,(0,-.755,7.173),(1.331,.065,1.758),.009)
    box(chest,dark,(0,-.034,6.481),(1.301,1.358,.069),.008)
    box(chest,black,(0,.631,7.333),(1.305,.036,1.618),.007)
    box(chest,black,(0,-.778,8.083),(1.326,.052,.097),.007)
    box(chest,black,(0,-.82,5.791),(1.564,.287,.421),.016)
    box(chest,gold,(0,-.977,5.699),(1.28,.024,.043),.004)
    # Segmented black bands turn across the octagonal front corners.
    for z in (7.724,7.306,6.893):
        for s,_ in both():
            half(black,s,z-.125,z+.121,1.138,1.609,-1.031,.817,.19)
    # Rear housing, inset sockets and wrap-around service grilles.
    shell(chest,white,0,[(5.858,.872,.128,.848),(6.16,.994,.156,.848),(7.073,1.057,.167,.855),(7.348,1.246,.156,.852),(8.099,1.223,.137,.779)],.034,.146)
    box(chest,silver,(0,1.029,6.94),(.411,.014,.337),.005)
    box(chest,ivory,(0,1.016,7.369),(.812,.033,.378),.009)
    box(chest,steel,(0,.988,6.355),(1.246,.126,.165),.021)
    box(chest,black,(0,1.056,6.356),(.477,.033,.086),.006)
    for s,sideid in both():
        badge(chest,s,red,[(.585,6.209),(.963,6.167),(1.255,6.863),(1.255,7.724),(.499,7.752)],-1.048,.161,.016)
        badge(chest,s,black,[(.908,6.123),(1.008,6.133),(1.284,6.805),(1.271,7.796),(1.194,7.744),(1.19,6.84)],-1.056,.051)
        for z in (6.953,7.67):
            rod(chest,steel,(s*1.568,-.52,z),(s*1.634,-.52,z),.118,n=14,b=.012)
            rod(chest,dark,(s*1.634,-.52,z),(s*1.641,-.52,z),.065,n=6)
        box(chest,steel,(s*.798,1.074,7.296),(.386,.174,.489),.029)
        box(chest,void,(s*.798,1.173,7.306),(.285,.046,.366),.019)
        for i in (0,1):
            box(chest,black,(s*(.63+i*.109),1.058,6.721),(.044,.044,.257),.004)
        rod(chest,black,(s*.087,1.034,6.931),(s*.087,1.084,6.931),.054,n=12)
        for i in range(3):
            box(chest,void,(s*.406,1.016,6.192+i*.151),(.692,.039,.079),.009)
        # Slanted silver grilles with a thin black keyline under the mouth.
        def plate(m,v,dy):
            q=[(s*x,-1.033+(.10*(6.057-z))+dy,z) for x,z in v]
            tapered(chest,m,q,.059,b=.008)
        plate(white,[(.638,6.096),(1.545,6.096),(1.16,5.566),(.595,5.566)],-.009)
        plate(dark,[(.704,6.058),(1.505,6.058),(1.167,5.626),(.683,5.626)],-.028)
        plate(silver,[(.721,6.034),(1.439,6.034),(1.154,5.648),(.714,5.648)],-.046)
        for i in range(3):
            z=5.754+.096*i
            plate(black,[(.805,z),(.995,z),(1.05,z+.024),(1.249+i*.072,z+.024),(1.25+i*.072,z+.05),(1.05,z+.05),(.99,z+.027),(.808,z+.027)],-.062)
        plate(black,[(.774,5.734),(.809,5.734),(.809,6.036),(.774,6.036)],-.062)
        # Hinge plates visible below the three black side stripes.
        side(chest,white,[(-.728,6.096),(-.211,5.809),(.258,5.941),(.654,6.419),(.642,7.193),(-.575,7.104)],s*1.537,.386,.023)
        for y,z in [(-.317,6.201),(.221,6.42),(.49,6.674)]:
            rod(chest,silver,(s*1.492,y,z),(s*1.592,y,z),.067,n=10)
        if modern:
            for z in [6.06,7.52,7.906]:
                for x in (.968,.71):
                    rod(chest,steel,(x*s, .93,z),(x*s,1.211 if z<7 else 1.082,z),.034,n=6)
            for i in range(3):
                box(chest,steel,(s*.798,1.193,7.193+i*.103),(.21,.042,.038),.008)
            for i in (-1,1):
                x=s*(1.183+.137*i)
                box(chest,ivory,(x,.119,8.164),(.053,1.064,.052),.009)
    for i in range(7):
        box(chest,dark,(0,1.034,7.273+.064*i),(.334,.016,.028),0)
frame()
breakcount('chassis')

def screw(p,x,y,z,s,diameter=.056):
    rod(p,steel,(x-.041*s,y,z),(x+.01*s,y,z),diameter,n=10)
    rod(p,black,(x+.01*s,y,z),(x+.014*s,y,z),diameter*.53,n=6)
def shoulder(s,a):
    x=2.102*s
    joint=pivot('Shoulder'+a,(x,0,7.539),chest)
    mantle=pivot('Pauldron'+a,(x,0,7.568),joint)
    rod(joint,black,(s*1.454,0,7.539),(s*2.45,0,7.539),.242,n=16,b=.014)
    rod(joint,steel,(s*1.60,0,7.539),(s*1.71,0,7.539),.282,n=14,b=.009)
    # Back-raked upper arm above the forward-offset elbow bearing.
    extr(joint,black,[(-.205,7.655),(.215,7.622),(.22,6.879),(.061,6.691),(-.203,6.573),(-.341,6.714),(-.164,6.992)],x-.279,x+.279,0,.024)
    for i in range(3):
        octo(joint,dark,(x,.018,7.037+i*.096),(.597,.406,.061),.006)
    rod(joint,black,(x-.344,-.219,6.653),(x+.344,-.219,6.653),.211,n=14,b=.011)
    rod(joint,steel,(x-.346,-.219,6.653),(x+.346,-.219,6.653),.123,n=16)
    rod(joint,dark,(s*2.31,0,7.539),(s*2.571,0,7.539),.202,n=16)
    screw(joint,s*2.576,0,7.539,s,.107)
    # Hollow-backed shoulder tower. Front and rear shells bridge two white drums.
    octo(mantle,black,(x,.021,8.685),(.789,.584,1.071),.03)
    for i in range(2):
        z=8.621+i*.918; x0=1.553 if i else 1.73
        rod(mantle,white,(s*x0,0,z),(s*2.69,0,z),.469,n=20,b=.021)
        rod(mantle,red,(s*2.685,0,z),(s*2.783,0,z),.431,n=16,b=.009)
        # Smooth, shallow red caps and rim catches.
        sweep(mantle,red,[[(s*(2.748+r),w*cos(j*pi/10),z+w*sin(j*pi/10)) for j in range(20)] for r,w in [(0,.413),(.07,.379),(.138,.297),(.19,.19),(.206,.068)]],smooth=True)
        rod(mantle,dark,(s*(x0-.024),0,z),(s*x0,0,z),.297,n=16)
        rod(mantle,black,(s*(x0-.041),0,z),(s*(x0-.018),0,z),.179,n=12)
        if modern:
            rod(mantle,silver,(s*2.642,0,z),(s*2.692,0,z),.476,n=18,b=.008)
            for j in range(8):
                t=j*pi*.25
                screw(mantle,s*2.695,.452*cos(t),z+.452*sin(t),s,.018)
    # Recessed runners support the shaft at both ends of its vertical travel.
    # The front shoe takes the load in Tiger, the rear shoe in Warrior.
    extr(mantle,steel,[(.244,7.445),(.244,7.531),(.269,7.606),(.269,7.773),(.244,7.877),(.242,7.964),(.347,8.051),(.356,8.051),(.356,7.445)],s*1.738,s*1.814,0,.002)
    extr(mantle,dark,[(-.368,7.564),(-.302,7.606),(-.291,7.774),(-.291,7.999),(-.368,8.078)],s*1.738,s*1.814,0,.004)
    # Raised, hollow border around emblem.
    outline=[(1.638,7.294),(1.738,7.113),(2.292,7.113),(2.671,7.556),(2.595,8.423),(2.413,9.482),(1.802,9.474),(1.727,8.801)]
    badge(mantle,s,white,outline,-.663,.295,.035)
    badge(mantle,s,white,outline,.356,.255,.029)
    badge(mantle,s,black,[(1.783,7.351),(2.221,7.351),(2.506,7.641),(2.426,8.54),(2.299,9.161),(1.911,9.16)],-.686,.051,.013)
    def mark(m,v):badge(mantle,s,m,v,-.702,.047,.004)
    mark(red,[(1.952,8.83),(2.313,8.83),(2.262,9.098),(1.977,9.098)])
    mark(red,[(1.879,8.213),(2.399,8.213),(2.338,8.596),(1.911,8.596)])
    for j in range(2):
        z=8.642+j*.091
        mark(white,[(1.91+.012*j,z),(2.33-.014*j,z),(2.322-.013*j,z+.056),(1.916+.014*j,z+.056)])
    mark(white,[(1.842,7.396),(2.096,7.396),(2.139,8.01),(2.371,8.01),(2.386,7.844),(2.274,7.692),(2.254,7.881),(2.309,7.882),(2.305,7.946),(2.195,7.946),(2.155,7.399),(2.119,7.373),(1.842,7.373)])
    mark(white,[(1.842,7.393),(1.902,7.419),(1.94,7.817),(2.112,7.994),(2.12,8.14),(1.881,8.146),(1.877,8.069),(2.051,8.069),(2.051,8.024),(1.874,7.842)])
    for j in range(2):
        mark(white,[(2.187+j*.115,8.08),(2.268+j*.115,8.08),(2.262+j*.115,8.136),(2.182+j*.115,8.136)])
    for i in range(3):
        z=7.357+.075*i
        badge(mantle,s,black,[(2.282+.054*i,z),(2.397+.061*i,z),(2.42+.061*i,z+.028),(2.3+.054*i,z+.028)],-.676,.04,.004)
    # Rear access hatch, four fine panel ribs and pivot seat.
    for i in range(4):
        z=8.068+i*.092
        box(mantle,steel,(x,.614,z),(.827,.036,.034),.005)
        for u in (-1,1):
            box(mantle,ivory,(x+.361*s*u,-.678,z+.091),(.104,.028,.043),.004)
    badge(mantle,s,ivory,[(1.797,7.398),(2.243,7.398),(2.498,7.682),(2.485,7.908),(1.797,7.905)],.603,.061,.017)
    rod(mantle,dark,(x,.657,7.622),(x,.697,7.622),.072,n=8)
    if modern:
        for z in (7.557,7.885,8.48):
            fastener(mantle,x-s*.336,-.668,z,.028)
        for z in (7.684,7.898):
            for k in (-1,1):
                box(mantle,silver,(2.538*s,k*.368,z),(.099,.093,.051),.006)
    return joint

exec((folder/'digits.py').read_text(),globals())
def arm(s,a,joint):
    x=2.103*s
    joint2=pivot('Elbow'+a,(x,-.219,6.653),joint)
    # The trunnion clevis stays on the elbow while the guard turns about
    # the second axis. There is space between the hinge cheeks for the stem.
    for k in (-1,1):
        rod(joint2,dark,(x+.348*k,-.219,6.653),(x+.52*k,-.219,6.653),.216,n=16,b=.007)
        rod(joint2,steel,(x+.515*k,-.219,6.653),(x+.537*k,-.219,6.653),.162,n=16)
        extr(joint2,black,[(-.424,6.627),(-.006,6.623),(.139,6.274),(-.395,6.271)],x+.349*k,x+.507*k,0,.011)
    octo(joint2,black,(x,-.158,6.258),(.985,.591,.128),.017)
    rod(joint2,steel,(x,-.171,6.27),(x,-.171,5.993),.296,n=16)
    # The outer guard and the paw share a quarter-turn swivel.
    guard=pivot('Forearm'+a,(x,0,6.15),joint2)
    rotor=pivot('Fist'+a,(x,0,5.177),guard)
    knuckle=pivot('Wrist'+a,(x,0,5.177),rotor)
    foot=pivot('Front_paw'+a,(x,-.104,5.19),guard)
    # Tapered cuff sidewalls with open arch for the hand.
    for k in (-1,1):
        edge=x+k*.519
        def wall(p,m,v,edge,width=.162,b=.016):
            if p is foot:edge+=k*.131
            return extr(p,m,v,edge-k*(width if p is not foot else min(width,.082)),edge,0,b)
        wall(guard,white,[(-.596,6.341),(-.32,6.618),(.34,6.618),(.608,6.371),(.56,5.37),(.33,5.323),(.11,5.479),(-.384,5.533),(-.64,5.927)],edge,.174,.024)
        wall(guard,black,[(-.351,5.923),(.394,5.923),(.364,5.462),(.177,5.518),(-.338,5.721)],edge+.012*k,.033)
        wall(guard,white,[(-.501,6.048),(.501,6.048),(.501,6.389),(.327,6.57),(-.32,6.57),(-.493,6.397)],edge+.012*k,.087)
        screw(guard,edge+.019*k,.147,6.327,k,.075)
        # The medial cheek is scalloped to accept the carrier roundel.
        # The return on the other cheek keeps its deep bearing.
        cheek=[(.093,5.309),(.223,5.038)] if k==s else [(-.021,5.312),(-.05,5.235),(-.053,5.151),(-.042,5.064),(-.02,4.969),(.069,4.887),(.185,4.817)]
        wall(foot,black,[(-.209,5.341),(-.07,5.383),*cheek,(.204,3.862),(-.136,3.852),(-.33,4.039),(-.779,4.047),(-.921,4.513)],edge+.024*k,.143,.018)
        wall(foot,dark,[(-.118,5.28),(.119 if k==s else -.058,5.13),(.079,4.452),(-.204,4.236),(-.802,4.331),(-.817,4.52)],edge+.041*k,.088)
        wall(foot,silver,[(-.893,4.426),(-.815,4.044),(-1.285,4.047),(-1.498,4.117),(-1.371,4.335)],edge+.029*k,.124)
        if modern:
            for j in range(3):
                box(foot,steel,(edge+.165*k,-.022,3.944+j*.056),(.074,.155,.024),.004)
            for y,z in [(-.408,6.372),(.317,6.362),(.221,5.551)]:
                screw(guard,edge+.021*k,y,z,k,.032)
            wall(foot,steel,[(-.704,4.46),(-.277,4.998),(-.144,4.832),(-.138,4.734),(-.319,4.521)],edge+.051*k,.066)
        land=.207 if k==s else .065
        rod(foot,black,(edge+k*(.027 if k==s else .063),-.104,5.19),(edge+k*.183,-.104,5.19),land,n=14,b=.011)
        rod(foot,dark,(edge+k*.183,-.104,5.19),(edge+k*.193,-.104,5.19),land*.702,n=16)
        rod(foot,void,(edge+k*.196,-.104,5.19),(edge+k*.201,-.104,5.19),land*.39,n=10)
    octo(guard,white,(x,0,6.278),(.804,.905,.351),.034)
    # Hollow bevelled wrist collar, open below the heel, with separated
    # outer ribs for the rotating wrist and tucked front paw.
    octo(guard,white,(x,.478,5.916),(.805,.079,.809),.012)
    octo(guard,dark,(x,.416,5.896),(.675,.044,.761),.009)
    for i in (-1,1):
        for m,r,h in [(black,.273,.618),(steel,.287,.055)]:
            pts=[(x+i*u*cos(.153*j),u*sin(.153*j))
              for u in (.134,r) for j in (range(-10,11) if u==r else range(10,-11,-1))]
            extr(guard,m,pts,5.469,5.469+h,2,.004)
    for j in range(3):
        z=5.435+j*.257
        front(guard,white,[(x-.352,z),(x+.353,z),(x+.402,z+.249),(x-.4,z+.249)],-.429-j*.061,.068,.021)
        if modern:
            box(guard,steel,(x,-.433-.061*j,z+.072),(.492,.022,.032),.005)
    # Silver pad flanked by the cheeks, over a fully hollow black sole.
    octo(foot,black,(x,-.401,4.033),(1.226,1.234,.351),.034)
    octo(foot,dark,(x,-.749,4.292),(.751,.692,.403),.047)
    for k in (-1,1):
        rod(foot,steel,(x+k*.123,-1.051,4.298),(x+k*.123,-.739,4.526),.054,n=10)
    for j in range(4):
        q=x+(j-1.5)*.243
        extr(foot,silver,[(-1.461,3.872),(-1.407,4.133),(-1.193,4.307),(-.849,4.347),(-.672,3.898)],q-.115,q+.115,0,.022)
        extr(foot,steel if j in (0,3) else silver,[(-1.703,3.842),(-1.653,3.941),(-1.549,4.076),(-1.369,4.161),(-1.288,3.877)],q-.086,q+.086,0,.01)
    box(foot,black,(x,-.534,3.86),(.944,.947,.059),.018)
    box(foot,dark,(x,-.063,3.817),(.619,.471,.043),.013)
    box(foot,gold,(x,-.063,3.784),(.478,.412,.036),.009)
    for i in range(4):
        for k in (-1,1):
            rod(foot,white,(x+k*.316,-1.084+i*.168,3.9),(x+k*.316,-1.084+i*.168,3.815),.046,n=10)
        for k in (-1,1):
            lat(foot,black,[(x+.029*k,-.218+.083*i,3.767),(x+.188*k,-.133+.083*i,3.767),(x+.151*k,-.118+.083*i,3.767),(x+.039*k,-.162+.083*i,3.767)],-.005)
    rod(knuckle,steel,(x,0,5.206),(x,0,5.467),.121,n=14,b=.005)
    if modern:
        make_digits(knuckle,s,a,x)
        return
    # Classic keeps the sculpted, rigid toy socket.
    rod(knuckle,steel,(x,0,5.228),(x,0,4.951),.249,n=14)
    octo(knuckle,black,(x,0,5.008),(.754,.639,.192),.026)
    for k in (-1,1):
        octo(knuckle,black,(x+k*.279,0,4.725),(.193,.591,.561),.026)
    for i in range(4):
        y=-.247+i*.169
        box(knuckle,dark,(x+s*.281,y,4.623),(.218,.159,.392),.022)
        box(knuckle,black,(x+s*.104,y,4.444),(.513,.159,.148),.021)
    box(knuckle,black,(x-s*.342,-.231,4.747),(.216,.313,.324),.041)
for s,a in both():
    j=shoulder(s,a)
    arm(s,a,j)
breakcount('arms')
for module in ('hind','tigerhead','warriorhead'):
    exec((folder/(module+'.py')).read_text(),globals())
hind=make_hind(base)
breakcount('hind')
tigerhead=make_tigerhead(chest)
breakcount('animal')
warriorhead=make_warriorhead(chest)
breakcount('pilot')
exec((folder/'tail.py').read_text(),globals())
tail=make_tail(base)
breakcount('tail')
def merge(p):
    obs=[o for o in p.children if o.type=='MESH']
    if not obs:return
    if len(obs)>1:
        with bpy.context.temp_override(active_object=obs[0],selected_editable_objects=obs):
            bpy.ops.object.join()
    o=obs[0];o.name=p.name+' metalwork';o.data.name=o.name
    old=o.matrix_local.copy();o.data.transform(old);o.matrix_parent_inverse.identity();o.matrix_basis=Matrix.Identity(4)
    return o
bpy.context.view_layer.update()
draft='draft' in args
if not draft:
    import patina
    for key,m in mats.items():
        m.name=key
        if modern and not enamel:patina.shader(m,key)
        if enamel:
            bs=m.node_tree.nodes.get('Principled BSDF')
            basecol=bs.inputs['Base Color'].default_value
            patina.PALETTE[key]=(bytes([round(c**(1/2.2)*255) for c in basecol[:3]]).hex(),bs.inputs['Metallic'].default_value,bs.inputs['Roughness'].default_value)
    armor=[]
    for o in scene.objects:
        if o.type!='MESH':continue
        m=o.data.materials[0].name
        patina.uv(o.data,m)
        d=sorted(o.dimensions)
        if m in ['ivory','white','gold','steel','silver','brass','red'] and d[1]>.152 and d[2]>.255:armor.append(o)
    if modern:
        patina.draw('Armor',armor,1280,enamel)
for p in nodes.values():merge(p)
bpy.context.view_layer.update()
count=sum(len(o.data.loop_triangles) for o in scene.objects if o.type=='MESH')
print('BUDGET',count,len(nodes),'articulations',flush=True)
assert count<=100000
# Preserve the tail's flight in root space before docking. Parenting
# its final, local trajectory to the wrist keeps the grip on posed exports.
tail.parent=nodes['Wrist_R']
tail.matrix_parent_inverse.identity()
home={p:p.location.copy() for p in nodes.values()}
def pose(f):
    for p in nodes.values():p.rotation_euler=(0,0,0);p.location=home[p]
    def step(a,b):
        t=max(0,min(1,(f-a)/(b-a)));return t*t*(3-2*t)
    legs=step(34,103)
    hinge=step(31,112)
    shoulders=step(71,131)
    paws=step(65,101)
    fists=step(88,124)
    present=step(136,163)-step(163,185)
    hind(legs,f)
    tigerhead(step(48,119),f)
    nodes['Tiger_Head'].location.y-=.238
    warriorhead(step(77,157),f)
    spine.location=nodes['Pelvis'].location
    spine.rotation_euler=nodes['Pelvis'].rotation_euler
    chest.rotation_euler.x=-spine.rotation_euler.x
    bridge.location.z-=.702*step(54,89)
    bridge.location.y+=.187*step(44,63)
    chest.location.y-=.369*(1-hinge)-.104*sin(pi*hinge)
    chest.location.z-=.506*(1-hinge)-.019*hinge-.589*sin(pi*hinge)
    for s,a in both():
        def rx(nn,deg):nodes[nn+a].rotation_euler.x=radians(deg)
        def rz(nn,deg):nodes[nn+a].rotation_euler.z=radians(deg)
        upper=6*(1-shoulders)-22*sin(pi*shoulders)
        lower=-10*(1-shoulders)-(16-7*s)*shoulders-37*sin(pi*shoulders)-17*present
        if modern:palm_pose(s,a,step)
        rx('Shoulder',upper)
        rx('Pauldron',-2*(1-shoulders)-upper)
        nodes['Pauldron'+a].location.z-=.367*(1-shoulders)-.183*sin(pi*step(68,114))
        nodes['Shoulder'+a].location.x+=s*(.159+.079*sin(pi*shoulders))
        rx('Elbow',lower-upper)
        rz('Forearm',90*s*fists)
        rx('Front_paw',10*(1-paws)-90*paws)
        rz('Fist',-90*s*fists)
        nodes['Front_paw'+a].location.y+=.076*paws
        nodes['Forearm'+a].location.z-=.463
        nodes['Forearm'+a].location.y-=.179
        nodes['Fist'+a].location.z+=.22*(1-fists)
    bpy.context.view_layer.update()
    def low(o):
        m=np.array(o.matrix_world)
        return (sole[o]@m[2,:3]).min()+m[2,3]
    fore=min(low(o) for o in sole if o.parent.name.startswith('Front_paw'))
    rear=min(low(o) for o in sole if not o.parent.name.startswith('Front_paw'))
    if f in (1,193):print('sole height',f,fore,rear)
    base.location.z-=min(fore,rear)
    animate_tail(tail,f,step)
sole={o:np.array([v.co[:] for v in o.data.vertices]) for o in scene.objects if o.type=='MESH' and o.parent.name.startswith(('Front_paw','Shin','Ankle','HindPad','HockSlide'))}
scene.frame_start=1;scene.frame_end=193;scene.render.fps=24
for f,label in [(1,'White Tiger'),(26,"Tail release"),(55,'Haunches'),(79,'Claws fold'),(115,"Fist rotation"),(147,'Head reveal'),(173,"Tail docks"),(193,"Warrior")]:
    scene.timeline_markers.new(label,frame=f)
for f in range(1,194,2):
    pose(f)
    for p in nodes.values():
        p.keyframe_insert('rotation_quaternion' if p.rotation_mode=='QUATERNION' else 'rotation_euler',frame=f)
        p.keyframe_insert('location',frame=f)
scene.frame_set(1)
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
scene.world=bpy.data.worlds.new('Hangar')
scene.world.use_nodes=True
scene.world.node_tree.nodes['Background'].inputs[0].default_value=(.62,.69,.80,1)
scene.world.node_tree.nodes['Background'].inputs[1].default_value=.74
for s in bpy.context.screen.areas:
    if s.type=='VIEW_3D':
        v=s.spaces.active
        v.overlay.show_overlays=False;v.shading.color_type='MATERIAL'
        v.region_3d.view_rotation=Vector((.84,-1,.44)).to_track_quat('Z','Y')
        v.region_3d.view_location=(0,-.7,3.0);v.region_3d.view_distance=16.9
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(dest/'Tiger.blend'),compress=True)
if 'draft' not in args:
    for o in list(scene.objects):
        if o.type=='MESH':
            mod=o.modifiers.new('Export triangulation', 'TRIANGULATE')
            mod.min_vertices=5
    scene.name='White Tiger to Warrior'
    for name,frame,animation in [('Tiger',1,True),('Tiger-Animal',1,False),('Tiger-Warrior',193,False)]:
        scene.frame_set(frame)
        bpy.context.view_layer.update()
        bpy.ops.export_scene.gltf(filepath=str(dest/(name+'.glb')),export_animations=animation,export_extras=True,export_yup=True,export_tangents=modern,export_keep_originals=False,export_apply=True,export_cameras=False,export_lights=False,export_animation_mode='SCENE',export_anim_scene_split_object=False,export_anim_slide_to_zero=True,export_current_frame=True,export_nla_strips_merged_animation_name=scene.name)
def tangents(path):
    """At collapsed UVs only, construct an orthogonal unit tangent."""
    import numpy as np,json
    b=bytearray(path.read_bytes())
    end=20+int.from_bytes(b[12:16],'little')
    doc=json.loads(b[20:end])
    def view(k,n):
        a=doc['accessors'][k]
        v=doc['bufferViews'][a['bufferView']]
        return np.ndarray((a['count'],n),'<f4',b,end+8+v.get('byteOffset',0)+a.get('byteOffset',0),(v.get('byteStride',n*4),4))
    for m in doc['meshes']:
        for p in m['primitives']:
            att=p['attributes']
            if 'TANGENT' not in att:continue
            t=view(att['TANGENT'],4)
            n=view(att['NORMAL'],3)
            for k in np.flatnonzero(np.linalg.norm(t[:,:3],axis=1)<1.e-6):
                v=np.cross(n[k],np.eye(3)[abs(n[k]).argmin()])
                t[k,:3]=v/np.linalg.norm(v)
    path.write_bytes(b)

if modern and not draft:
    for name in ('Tiger','Tiger-Animal','Tiger-Warrior'):
        tangents(dest/(name+'.glb'))

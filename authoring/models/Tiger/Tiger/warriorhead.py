def make_warriorhead(chest):
    """White Tiger Warrior • revolving face drum and independent over-crown.
    Offsets on the mask are (lateral, row, forward) in the helmet elevation.
    The face is one continuous loft through alar, lip and chin sections.
    """
    pitch = .003
    yc, zc = -.20, 8.756
    sled = pivot('WarriorLift',(0,yc,zc),chest)
    face = pivot('WarriorMask',(0,yc,zc),sled)
    hood = pivot('WarriorCrown',(0,yc,zc),sled)
    up=sled.location.copy()
    def point(x,row,d):
        return (pitch*x,yc-pitch*d,zc+pitch*(378-row))
    def strip(p,m,sections,name,b=0,sm=True):
        return sweep(p,m,[[point(*v) for v in ring] for ring in sections], b*pitch,name,sm)
    def reflect(v):
        return [(-x,j,d) for x,j,d in v[1:][::-1]]+v
    # Sculpted cheek, philtrum and mouth. The front edge narrows under the nose
    # and fans back out at the lip. Closed back walls seat into the black mask.
    rows=[
     (409,[(0,209),(18,210),(26,205),(42,202),(73,186),(94,170),(105,156)]),
     (424,[(0,217),(16,216),(27,193),(44,193),(71,181),(94,163),(99,158)]),
     (434,[(0,221),(15,220),(26,195),(39,193),(70,182),(92,164),(97,158)]),
     (469,[(0,235),(12,234),(23,197),(38,194),(64,183),(81,166),(87,161)]),
     (474,[(0,236),(12,235),(22,199),(38,194),(63,183),(79,166),(85,161)]),
     (484,[(0,221),(11,220),(21,200),(34,195),(58,184),(75,166),(81,161)]),
     (488,[(0,204),(13,204),(20,202),(32,195),(57,184),(74,166),(79,161)]),
     (501,[(0,208),(15,207),(24,203),(35,197),(52,185),(66,169),(72,164)]),
     (508,[(0,213),(14,212),(26,207),(36,198),(48,186),(62,171),(68,165)]),
     (512,[(0,216),(14,215),(24,211),(34,202),(46,187),(60,171),(66,165)]),
     (516,[(0,214),(13,213),(23,210),(34,202),(44,189),(57,172),(64,165)]),
     (519,[(0,208),(12,208),(23,206),(33,201),(44,189),(55,173),(62,166)]),
     (522,[(0,212),(11,211),(22,208),(32,202),(43,189),(53,174),(60,166)]),
     (527,[(0,215),(10,214),(21,212),(30,205),(41,190),(50,175),(57,167)]),
     (533,[(0,207),(10,206),(20,204),(30,200),(39,188),(47,176),(53,168)]),
     (541,[(0,208),(10,207),(19,206),(27,201),(36,190),(41,181),(45,171)]),
     (551,[(0,203),(9,203),(17,202),(24,198),(30,189),(32,182),(35,174)]),
     (556,[(0,195),(8,195),(15,194),(19,192),(22,188),(24,181),(26,175)])]
    rings=[]
    for j,pts in rows:
        v=reflect([(x,j,d) for x,d in pts])
        w=pts[-1][0]
        rings.append(v+[(w*.86,j,114),(-w*.86,j,114)])
    mask=strip(face,silver,rings,'Silver | malar planes, bridge and chin',1.45,True)
    # Angular brows, cheek rails and cutout
    strip(face,black,[reflect([(0,j,d),(.70*x,j,d-10),(.89*x,j,d-36),(x,j,49)])+
          [(x*.84,j,-82),(x*.60,j,-136),(-x*.60,j,-136),(-x*.84,j,-82)]
          for j,x,d in [(306,124,119),(380,128,142),(425,132,153),(472,113,149),(505,95,150),(540,74,153),(562,59,157),(581,40,142)]],
          'Warrior | occiput and sockets',2,False)
    for s,sfx in both():
        def pal(m,coords,d=12,b=1,name='Inlay'):
            return strip(face,m,[[(s*x,j,k-o) for x,j,k in coords] for o in [0,d]],name+sfx,b,False)
        # The split is a narrow concave seam with lowered corners.
        pal(void,[(0,515,215),(14,515.5,214),(26,518,209),(36,524,199),
                  (27,522,207),(13,520,213),(0,520,214)],6,.12,'Lip split')
        pal(steel,[(92,426,168),(119,398,147),(128,401,123),(105,463,148),
                   (80,503,164),(53,540,169),(71,503,171)],36,1.8,'Cheek blade')
        pal(dark,[(103,425,173),(115,408,154),(90,475,164),(69,512,176)],14,1,'Zygomatic rail')
        # Lens sits behind a black seal and below the stepped gold brow.
        pal(void,[(8,381,220),(107,378,166),(122,380,145),(95,428,171),
                  (24,431,206),(13,416,214)],50,2.1,'Optic socket')
        pal(red,[(21,401,218),(34,394,213),(107,380,168),(105,392,170),
                 (89,421,180),(29,424,209),(21,417,215)],17,2.8,'Carnelian lens')
        pal(black,[(11,380,227),(103,372,171),(110,382,163),(35,395,218),
                   (24,407,223),(7,406,230)],15,1.4,'Upper lid')
    # Superelliptical white shell, stepped circumferential gold brow
    def banding(m,spec,name,n=32):
        rs=[]
        for j,w,d,off in spec:
            def f(v):
                return math.copysign(abs(v)**.78,v)
            rs.append([(w*f(sin(a*2*pi/n)),j,off+d*f(cos(a*2*pi/n))) for a in range(n)])
        strip(face,m,rs,name)
    banding(white,[(342,130,181,23),(308,127,178,23),(270,119,162,23),
        (234,102,139,21),(204,77,99,19),(188,50,72,15),(179,21,39,14),(178,8,12,14)],
        'Ceramic | helmet')
    banding(inset,[(382,127,190,28),(378,133,192,28),(314,133,192,28),
            (309,126,186,28)],'Brow | recess')
    # A shallow forehead ridge catches the light within each gold lip.
    for j in [311,345]:
        banding(gold,[(j,132,192,27),(j+3,135,196,27),(j+24,135,196,27),
            (j+28,132,192,27)],'Gilt | temple band')
    # Each row wraps in depth over the parietal arch and ends in the central keystone.
    def crest(m,profile,name,b):
        rings=[]
        for j,w,d in profile:
            rings.append(reflect([(0,j,d),(.73*w,j,d-2),(w,j,d-6)])+
                         [(w,j,d-36),(-w,j,d-36)])
        strip(face,m,rings,name,b)
    crest(gold,[(175,42,19),(177,53,54),(188,53,91),(202,51,126),
                (229,47,161),(267,42,196),(299,40,216),(315,39,226),
                (348,39,230),(372,39,231),(402,22,232),(406,17,230)],
                'Gilt | coronal plate',1.6)
    crest(brass,[(177,3,54),(188,3,92),(202,3,127),(229,3,162),
                (267,3,197),(290,3,212),(307,3,222)],'Crown | parting',.3)
    crest(gold,[(285,15,210),(294,15,222),(320,14,234),(371,13,243),
                (398,10,244),(402,8,240)],'Gilt | central spine',1.2)
    # Over-crown. Arced open sections span ear to ear round the brow axis.
    # Their first stage is a graphite rim, then the inner sheen, red edge and rear band.
    def arc(m,steps,label,b=0):
        rings=[]
        for a,r,w,th in steps:
            aa=radians(a)
            half=[(0.,1.),(.32,.99),(.44,.96),(.53,.908),(.66,.772),
                   (.81,.553),(.95,.28),(1.,.17),(1.,.05)]
            front=reflect([(x*w,378-r*k*cos(aa),r*k*sin(aa)) for x,k in half])
            back=reflect([(x*(w-th),378-(r-th)*k*cos(aa),(r-th)*k*sin(aa)) for x,k in half])
            rings.append(front+back[::-1])
        strip(hood,m,rings,label,b,True)
    arc(black,[(0,224,179,18),(-2,229,180,21),(-8,229,180,21),
               (-18,227,180,20),(-29,226,180,19),(-34,223,180,19)],'Crown | forward rim')
    arc(steel,[(-31,226,178,17),(-42,225,178,16),(-53,224,178,16),
               (-65,224,178,15),(-79,223,178,15)],'Crown | reverse shell')
    arc(red,[(-32,227,179,19),(-34,229,180,19),(-39,229,180,19),
              (-41,226,179,19)],'Crown | ruby piping')
    arc(white,[(-65,224,179,19),(-67,229,181,22),(-75,230,181,22),
               (-82,230,181,22),(-93,229,181,22),(-101,227,179,20)],'Crown | collar')
    arc(gold,[(-99,229,181,20),(-105,230,181,20),(-107,228,181,20)],'Crown | trim')
    rod(hood,brass,point(0,335,-212),point(0,335,-229),.116,.109,n=20,b=.005)
    globe(hood,red,point(0,335,-227),(.088,.04,.088))
    rod(hood,inset,point(0,335,-238),point(0,335,-241),.028,n=8)
    # A split annular yoke leaves the lower hinge clear for the mask.
    for s,sfx in both():
        def axis(m,x1,x2,r,rr=None,n=20,b=1.75):
            rod(hood,m,point(s*x1,378,0),point(s*x2,378,0),r*pitch,
                (r if rr==None else rr)*pitch,n=n,b=pitch*b)
        axis(white,144,154,50,48)
        side(face,white,[(-.535,8.956),(-.548,8.897),(-.513,8.767),
                         (-.386,8.632),(-.195,8.652),(-.130,8.883),(-.264,8.966)],s*.429,.111,.013)
        side(face,dark,[(-.475,8.693),(-.483,8.610),(-.398,8.448),
                       (-.29,8.463),(-.25,8.602)],s*.396,.078,.009)
        side(face,steel,[(-.46,8.601),(-.426,8.547),(-.352,8.553),
                         (-.347,8.587)],s*.402,.019,.003)
        axis(black,145,190,66,58)
        axis(dark,189,199,50,46)
        axis(black,198,205,38,30)
        axis(steel,205,208,13,13,n=10,b=.4)
        axis(black,208,209,7,n=6,b=0)
    # A collar riding in a dovetailed well. The entire mask and over-crown
    # pivot as one on the lateral axis; neither component shrinks or vanishes.
    # Flat dark face seal overlaps the return of each cover, leaving
    # 0.0005 model units for the lateral slide. No line of sight to
    # the folded crown through the seam between the cover and balcony.
    box(chest,dark,(0,-.748,8.137),(1.496,.073,.123),0)
    box(chest,dark,(0,.669,8.137),(1.496,.095,.123),0)
    covers=[]
    for s,label in both():
        box(chest,dark,(s*.712,-.032,8.127),(.118,1.471,.143),0)
        hatch=pivot('Deck'+label,(s*.336,-.027,8.234),chest)
        covers.append((s,hatch,hatch.location.copy()))
        x=s*.337
        box(hatch,dark,(x,-.027,8.225),(.674,1.531,.052),0)
        box(hatch,ivory,(x,-.027,8.278),(.666,1.525,.057),.018)
        box(hatch,white,(x,-.033,8.309),(.607,1.451,.020),.008)
        box(hatch,gold,(s*.105,-.021,8.322),(.049,1.319,.012),.004)
        for y in [-.61,.573]:
            rod(hatch,steel,(s*.538,y,8.317),(s*.538,y,8.334),.041,n=12,b=.003)
            rod(hatch,black,(s*.538,y,8.334),(s*.538,y,8.337),.021,n=6)
        for j in range(4):
            box(hatch,black,(s*.386,.118+.085*j,8.320),(.323,.049,.012),.005)
            box(hatch,steel,(s*.386,.109+.085*j,8.326),(.299,.016,.008),.002)
        # Rear and front edge rails, placed around the path of each cover.
        box(chest,dark,(s*.687,.769,8.155),(1.362,.054,.186),.009)
        box(chest,silver,(s*.687,.773,8.253),(1.352,.047,.024),.004)
        box(chest,gold,(s*.686,-.826,8.149),(1.353,.049,.076),.008)
        # Split stirrup. Keep the rotating barrel outside the helmet shell.
        rod(sled,steel,(s*.629,yc,zc),(s*.643,yc,zc),.069,n=16,b=.004)
        side(sled,steel,[(yc-.067,8.751),(yc-.076,8.295),
             (yc+.178,8.153),(yc+.264,8.194),(yc+.264,8.376),(yc+.065,8.76)],s*.642,.012,.003)
        side(sled,black,[(yc+.193,8.285),(yc+.294,8.285),
              (yc+.294,8.025),(yc+.167,8.025)],s*.642,.068,.007)
        box(chest,steel,(s*.648,.107,7.289),(.006,.459,1.611),.001)
        box(chest,black,(s*.585,.368,7.294),(.125,.078,1.575),.007)
    def pose(t,f):
        def ease(a,b):
            u=max(0,min(1,(t-a)/(b-a)))
            return u*u*(3-2*u)
        opening=ease(.0,.177)
        lift=ease(.185,.585)
        tilt=ease(.593,.942)
        for s,hatch,loc in covers:
            hatch.location=loc+Vector((s*.687*opening,0,0))
        sled.location=up+Vector((0,.185*(1-tilt),-1.443*(1-lift)+.291*math.sqrt(tilt*(1-tilt))))
        face.rotation_euler.x=hood.rotation_euler.x=radians(90)*(1-tilt)
    return pose

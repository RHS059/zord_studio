"""Animal mask, mouth and crown.  Local stations are right, forward, down.
The contour is set from the white 1994 shell and the swept three-quarter view.
"""
def make_tigerhead(chest):
    def pt(x,d,h):
        # Lengthen the facial bridge, muzzle and mandible, preserving
        # the ear centres, hinge station, and original transverse breadth.
        # Relief on the rear collar keeps the head ahead of the body shell.
        if d<60:d=60+.547*(d-60)
        return (x*.00535,-.79-(d+.587*max(0,d-83))*.00545,8.28-(h-300)*.00455)
    head=pivot('Tiger_Head',pt(0,0,523),chest)
    jaw=pivot('Tiger_Mandible',pt(0,91,660),head)
    def skins(m,rings,b=.0,name='Plate',p=head,smooth=False):
        if name in {'Gorge','GorgeRing','Gasket','RedDome'}:
            # The insert stays round in its fixed throat cup.
            rings=[[(x*.973,83+(d-83)/1.587 if d>83 else d,674+.929*(h-674)) for x,d,h in ring] for ring in rings]
        return sweep(p,m,[[pt(*v) for v in r] for r in rings],b*.0049,'Tiger_'+name,smooth)
    def cross(d,w,top,bottom,cut=4):
        return [(x,d,h) for x,h in [
            (w-cut,top),(w,top+cut),(w,bottom-cut),(w-cut,bottom),
            (cut-w,bottom),(-w,bottom-cut),(-w,top+cut),(cut-w,top)]]
    def hull(m,st,b=2,name='Casing',p=head):
        return skins(m,[cross(*row) for row in st],b,name,p)
    def spindle(p,m,a,e,r,rr=None,n=16,b=0):
        return rod(p,m,pt(*a),pt(*e),r*.005,rr*.005 if rr else None,n,b*.005)
    def facing(m,q,offset,b=0,name='Inlay',p=head):
        return skins(m,[q,[(x+offset[0],d+offset[1],h+offset[2]) for x,d,h in q]],b,name,p)
    def ring(d,h,w,hh,n=32):
        return [(w*cos(i*2*pi/n),d,h+hh*sin(i*2*pi/n)) for i in range(n)]

    # Occipital shell and the deep, black throat behind the round red jewel.
    box(head,dark,(0,-.704,7.025),(.925,.295,1.384),.032)
    hull(steel,[(-31,149,384,749,63),(12,178,377,764,66),(56,164,399,771,64)],4,'Cranium')
    hull(void,[(28,139,492,779,38),(65,131,499,783,35),
               (77,114,525,776,34)],2,'Throat')
    ch=674
    skins(black,[ring(65,ch,106,97),ring(95,ch,100,94),ring(112,ch,91,87)],2,'Gorge',smooth=True)
    skins(steel,[ring(110,ch,90,87),ring(118,ch,87,84),ring(119,ch,78,81)],1,'GorgeRing',smooth=True)
    skins(void,[ring(118,ch,79,82),ring(122,ch,77,77)],0,'Gasket',smooth=True)
    # Lenticular insert, with the illuminated core recessed behind a stepped rim.
    skins(red,[ring(d,ch,r*.905,r*.893) for d,r in
               [(112,81),(124,81),(136,78),(148,72),(159,63),(166,54),
                (171,44),(176,31),(179,16),(180,4)]],0,'RedDome',smooth=True)
    # The upper maxilla is undercut. At its leading edge the nose overhangs
    # a pair of distinct angled white muzzle pads.
    hull(dark,[(-9,132,360,641,48),(52,142,355,624,45),
               (97,132,362,624,32),(148,128,389,612,31),
               (175,109,420,606,29),(210,90,452,605,26),
               (245,44,488,592,21)],3,'Bridge')
    hull(black,[(79,96,571,629,20),(224,98,571,632,15),(262,84,579,628,10)],3,'Palate')
    # pair of muzzle halves. gap is the fine meridian on the white plastic.
    for s,tag in both():
        def half(m,rings,b=0,name='Fairing',p=head,smooth=False):
            return skins(m,[[(s*x,d,h) for x,d,h in r] for r in rings],b,name+tag,p,smooth)
        def plate(m,path,offset,b=0,name='Inlay',p=head):
            return facing(m,[(s*x,d,h) for x,d,h in path],(s*offset[0],offset[1],offset[2]),b,name+tag,p)
        def lateral(m,path,x0,x1,b=1,name='Flank',p=head):
            return plate(m,[(x0,d,h) for d,h in path],(x1-x0,0,0),b,name,p)
        half(white,[[(1,d,t),(w-c,d,t),(w,d,t+c*.55),(w,d,h-11),
                      (w-11,d,h),(.7,d,h)] for d,w,t,h,c in
                     [(120,115,448,609,12),(167,119,450,614,12),
                      (205,115,478,617,11),(231,109,500,622,12),
                      (264,101,526,626,12),(280,88,542,624,11),(286,71,550,621,8)]],
              2.7,'Muzzle')
        # White eyebrow support sits behind an inset red crystal.
        half(white,[[(w-4,d,t),(w,d,t+5),(w-1,d,h),(45,d,h),(42,d,t)] for d,w,t,h in
                    [(153,123,428,499),(173,121,440,509),(184,115,446,510),
                     (192,108,450,511),(198,97,451,513)]],1.9,'Socket')
        # Zygomatic arch. Top, middle, and bottom silver sections have
        # independent planes and a small joint line between them.
        def zygoma(h,x,d,r):
            d=d*.735;r*=.79
            return [(91,-13,h),(x-20,-13,h),(x,10,h),(x,d-r,h),
                    (x-r,d,h),(99,d+4,h),(90,d-23,h)]
        arc=[(386,151,51,20),(439,209,84,28),(482,211,96,32),
             (505,211,99,32),(609,205,101,30),(637,199,99,30),
             (724,174,98,28),(778,133,87,22),(788,125,84,21)]
        half(dark,[zygoma(h,x-3,d-2,r) for h,x,d,r in arc],0,'ManeUnderlay')
        half(steel,[zygoma(*r) for r in [arc[0],arc[1],arc[2],(493,211,97,32)]],2.6,'ManeTop')
        half(steel,[zygoma(*r) for r in [(497,211,98,32),arc[3],arc[4],(622,203,100,30)]],2.3,'ManeRim')
        half(steel,[zygoma(*r) for r in [(626,202,99,30),*arc[5:]]],2.3,'ManeChin')
        # Ear inset in a dark armature tapering to an outward white wing.
        half(dark,[[(111,39,398),(151,38,398),(159,48,426),(157,95,501),(105,115,475)],
                   [(101,141,397),(130,147,404),(138,155,430),(144,167,483),(99,184,467)]],
             3,'EarSocket')
        # Swept ear tip, seen against the silver collar in profile.
        half(white,[[(107,43,401),(185,31,399),(194,45,423),(159,90,488),(131,96,478)],
                    [(116,74,390),(198,52,393),(200,76,407),(159,127,498),(135,140,482)],
                    [(124,113,397),(197,84,402),(194,96,414),(151,145,495),(138,146,472)]],
             2.8,'Ear')
        # Shaped cheek guard and three vertical ruby vanes in individual channels.
        side_shape=[(62,439),(96,425),(152,456),(170,491),(170,616),(147,686),
                    (111,703),(75,692),(57,638)]
        lateral(dark,side_shape,129,154,4.4,'Cheek')
        half(dark,[[(154,d,h) for d,h in side_shape],
                   [(162,d*.92+7,(h-565)*.826+566) for d,h in side_shape]],1.6,'CheekFillet')
        # Three channels are slightly swept, and shorten toward the muzzle.
        for i in range(3):
            d=83+i*23;h=470+8*i;end=652-9*i
            lateral(void,[(d,h+6),(d+11,h-5),(d+17,h+19),(d+17,end-12),
                          (d+9,end+3),(d,end-13)],158,164,1.3,'GillWell')
            lateral(red,[(d+3,h+9),(d+9,h),(d+13,h+18),(d+13,end-15),
                         (d+8,end-3),(d+4,end-16)],163,165.2,.65,'Gill')
        # The whisker shroud is a black wedge with two actual stepped gaps
        # between its three gunmetal fins. Each tapers in depth and in height.
        half(black,[[(107,d,t),(w,d,t),(w,d,h),(103,d,h)] for d,w,t,h in
                    [(143,157,481,628),(178,146,507,617),(230,118,542,606),(248,111,550,602)]],1,'WhiskerCore')
        for i in range(3):
            def vane(d,w,t,h):
                t,h=t+(h-t)*(i/3),t+(h-t)*((i+1)/3)
                return [(97,d,t+1.8),(w-3,d,t+1.8),(w,d,t+4.7),(w,d,h-1.8),
                        (w-4,d,h-.8),(96,d,h-.8)]
            half(dark,[vane(*r) for r in [(146,161,478,629),(174,153,506,620),
                                          (230,124,536,613),(251,111,543,609)]],.8,'Whisker')
        # Attack angle of the lens follows the taper of the upper snout.
        edge=[(98,186,431,470),(94,193,434,476),(90,199,438,480),
              (78,215,455,493),(62,232,471,503),(44,242,482,512),(36,244,487,514)]
        half(black,[[(x+3,d,t-3),(x+4,d,h-3),(x-19,d,h-4),(x-20,d,t-4)] for x,d,t,h in edge],1.1,'Orbit')
        half(red,[[(x+3,d,t),(x+6,d,t+3),(x+6,d,h-1),(x-13,d,h),(x-13,d,t)] for x,d,t,h in edge[1:]],.9,'Lens')
        if modern:
            half(ruby,[[(x+5,d,h-9),(x+7,d,h-8),(x+7,d,h-4),(x+5,d,h-3)] for x,d,t,h in edge[2:-1]],0,'LightRibbon')
        # The canopy rails rise and spread where they meet the warrior collar.
        rail=[(-7,116,88,300,354),(19,116,83,301,377),
              (51,115,79,324,380),(66,114,79,329,383),
              (103,113,77,338,388),(141,110,74,355,402),
              (174,104,66,379,424),(201,95,57,406,446),
              (227,75,48,439,474),(245,53,42,468,493),(251,44,37,471,495)]
        def rail_section(d,o,i,t,h):
            q=o-i
            return [(i,d,t+4),(i+min(q*.3,5),d,t),(o-3,d,t+2),
                    (o,d,t+8),(o,d,h-4),(o-4,d,h),(i-3,d,h),(i-4,d,t+11)]
        half(gold,[rail_section(*k) for k in rail],1.65,'CrownRail',smooth=True)
        # upper and lower fangs have independent conical cross sections.
        def fang(p,stations):
            half(silver,[[(x+r*cos(j*pi/6),d+.9*r*sin(j*pi/6),h)
                         for j in range(12)] for x,d,h,r in stations],0,'Fang',p,True)
        fang(head,[(66,253,612,15),(66,253,631,13),(65,254,655,8.5),(64,255,662,5)])
        fang(jaw,[(45,225,849,12),(45,228,840,11),(45,233,822,7),(45,234,818,5)])
        # A continuous U shell wraps around the throat. The chin lip is
        # shallow at the front, then widens into the pivot behind the orb.
        half(white,[[(w,d,t),(w+2,d,h-8),(w-4,d,h),(w-th,d,h),(w-th,d,t+6),(w-th+4,d,t)]
                    for d,w,t,h,th in [(82,116,638,752,14),(99,118,643,788,14),
                             (124,115,662,814,14),(145,105,746,831,15),
                             (187,85,796,856,19),(221,72,822,868,15),(237,66,839,869,14)]],2.3,'JawRamus',jaw)
        spindle(jaw,steel,(102*s,91,660),(123*s,91,660),19,n=16,b=2)
        spindle(jaw,dark,(123*s,91,660),(128*s,91,660),14,n=16,b=1)
    hull(white,[(100,105,784,808,7),(139,99,801,836,10),(181,83,812,865,14),
                (214,73,833,873,12),(238,65,837,872,9)],2.4,'Mandible',jaw)
    hull(dark,[(102,89,779,794,4),(136,80,792,812,7),(184,68,805,826,6),
               (222,53,828,839,4)],1.3,'MouthLining',jaw)

    # The nose is a chine along the upper jaw, with a narrow center seam
    # and a downward-pointing shield at the tip.
    skins(black,[[(-w+6,d,t),(0,d,t-5),(w-6,d,t),(w,d,t+9),
                  (w-4,d,h-10),(0,d,h),(-w+4,d,h-10),(-w,d,t+9)] for d,w,t,h in
                 [(221,54,470,579),(251,47,488,588),(272,44,509,592),
                  (290,41,527,594),(301,38,536,594)]],2.3,'Nose')
    skins(black,[[(-w,d,t),(0,d,t-1),(w,d,t),(w-2,d,h-8),(0,d,h),(-w+2,d,h-8)] for d,w,t,h in
                 [(298,38,536,593),(302,36,539,594),(308,31,544,586)]],1.6,'NoseTip')
    # Crown trough runs back under the articulated helmet.
    deck=[(8,96,335,383),(45,90,339,387),(76,87,344,394),(112,83,355,405),
          (146,79,374,422),(177,72,397,442),(195,68,414,454),
          (224,60,445,479),(244,49,464,494),(252,43,470,496)]
    hull(gold,deck,2.4,'Forehead')
    def crest(d):
        for (a,w,t,h),(b,v,u,j) in zip(deck,deck[1:]):
            if a<=d<=b:
                return t+(u-t)*(d-a)/(b-a)
    def accent(m,d1,d2,x1,x2,delta=0):
        facing(m,[(-x1,d1,crest(d1)-delta),(x1,d1,crest(d1)-delta),
                  (x2,d2,crest(d2)-delta),(-x2,d2,crest(d2)-delta)],(0,0,5),.5,'CrownDetails')
    for d in [46,71]:
        accent(brass,d,d+23,62,59,1.5)
        accent(inset,d+2,d+20,59,56,2.6)
    for i in range(3):
        for s,tag in both():
            d=119+i*7
            facing(brass,[(s*x,y,crest(y)-2) for x,y in [(22,d),(49,d),(48,d+3),(22,d+3)]],
                   (0,0,4),.4,'BrowIntake')
    spindle(head,brass,(0,168,405),(0,176,392),33,n=24,b=1.7)
    skins(red,[[(r*cos(a*pi/12),d+r*.9*sin(a*pi/12),h+r*.62*sin(a*pi/12)) for a in range(24)]
               for d,h,r in [(170,400,29),(176,390,29),(179,385,25),(181,382,17),(182,381,8)]],
          .7,'BrowButton',smooth=True)
    for i in range(4):
        w=29-3.5*i;d=198+9*i
        accent(brass,d,d+6,w,w-1,2)
        accent(gold,d+1,d+5,w-1,w-2,4)

    if modern:
        # Engraved centerline, small amber ridges over the brow intakes,
        # and polished side fasteners keep the profile legible in closeups.
        facing(dark,[(-1.4,255,486),(1.4,255,486),(1.4,291,523),(-1.4,291,523)],(0,0,5),.0,'NasalSeam')
        for s,tag in both():
            for d in (55,80):
                for i in range(3):
                    x=s*(13+16*i)
                    facing(steel,[(x+u,y,crest(y)-4) for u,y in [(-2,d-2),(2,d-2),(2,d+9),(-2,d+9)]],
                           (0,0,5),.4,'CrownLouver'+tag)
            for d,h in ((94,672),(142,462)):
                spindle(head,black,(153*s,d,h),(162*s,d,h),8,n=12,b=.6)
                spindle(head,steel,(162*s,d,h),(163*s,d,h),5.6,n=8,b=.18)
                spindle(head,dark,(163*s,d,h),(163.5*s,d,h),3,n=6)
            for d,h,x in ((38,463,210),(38,529,211),(38,592,207)):
                spindle(head,dark,((x-6)*s,d,h),((x+2)*s,d,h),6,n=12,b=.6)
                spindle(head,steel,((x+2)*s,d,h),((x+3)*s,d,h),4,n=8)
                spindle(head,black,((x+3)*s,d,h),((x+4)*s,d,h),2,n=6)
        for i in range(5):
            d=154+12*i
            a=780+.66*(d-154)
            w=41-2*i
            facing(black,[(-w,d,a),(w,d,a),(w-2,d+5,a+3),(-w+2,d+5,a+3)],(0,0,8),.4,'ThroatRidge',jaw)
    def pose(t,f):
        jaw.rotation_euler.x=radians(-13.5*(1-t))
    return pose

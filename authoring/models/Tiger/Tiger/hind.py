"""White Tigerzord. Folding hip cradle, shin casings and mobile rear feet."""
def make_hind(base):
    cradle = pivot('Pelvis', (0,0,5.02), base)
    # Locking ring and tapered belt shroud.
    band(cradle,black,0,5.126,1.224,.125,.814)
    shell(cradle,white,0,[(4.57,1.096,.657,0),(4.79,1.20,.765,0),(5.05,1.24,.832,0)],.022,.215)
    shell(cradle,ivory,0,[(4.763,1.201,.770,0),(4.785,1.205,.773,0)],.005,.215)
    band(cradle,dark,0,5.06,1.221,.047,.817)
    front(cradle,white,[(-.19,5.09),(.19,5.09),(.19,4.29),(.15,4.24),(-.15,4.24),(-.19,4.29)],-.905,.41,.023)
    box(cradle,ivory,(0,-.938,4.47),(.358,.115,.387),.039)
    box(cradle,black,(0,-.998,4.47),(.264,.024,.279),.008)
    box(cradle,red,(0,-1.013,4.47),(.24,.022,.255),.009)
    box(cradle,silver,(0,-.924,4.936),(.286,.04,.268),.011)
    box(cradle,red,(0,-.946,4.94),(.247,.02,.232),.005)
    box(cradle,white,(0,.79,4.78),(.402,.143,.53),.023)
    for s,_ in both():
        badge(cradle,s,gold,[(.004,5.045),(.064,5.045),(.042,4.995),(.086,5.011),(.089,4.943),(.048,4.925),(.077,4.916),(.007,4.835),(.01,4.91),(.032,4.934),(.009,4.943)],-.967,.022,.002)
        for a in (-1,1):
            rod(cradle,ivory,(s*.578,.77*a,4.935),(s*.578,.837*a,4.935),.078,n=12,b=.007)
            rod(cradle,inset,(s*.578,.837*a,4.935),(s*.578,.842*a,4.935),.058,n=10)
            rod(cradle,black,(s*.578,.842*a,4.935),(s*.578,.845*a,4.935),.037,n=6)
            octo(cradle,ivory,(s*.895,.807*a,4.951),(.26,.067,.085),.009)
            rod(cradle,white,(s*.81,.807*a,4.951),(s*.81,.857*a,4.951),.067,n=12,b=.006)
    # Dorsal cap over the hip turntable and the twin knee rails.
    for k in (-1,1):
        box(cradle,white,(k*.592,.923,4.816),(1.163,.134,.454),.021)
        box(cradle,ivory,(k*.623,.836,4.732),(.762,.067,.307),.013)
        box(cradle,dark,(k*.599,.993,4.848),(.788,.011,.062),.005)
        for j in range(3):
            box(cradle,steel,(k*(.386+j*.195),1.002,4.848),(.121,.013,.032),.005)
    members=[]
    for s,S in both():
        X=.742
        x=s*X
        leg=pivot('Femur'+S,(x,0,4.58),cradle)
        boot=pivot('Shin'+S,(x,0,3.675),leg)
        ankle=pivot('Ankle'+S,(x,-.58,.691),boot)
        stage=pivot('HockSleeve'+S,(x,-.58,.691),ankle)
        slide=pivot('HockSlide'+S,(x,-.86,.57),stage)
        pad=pivot('HindPad'+S,(x,-.86,.57),slide)
        claws=pivot('HindPadClaws'+S,(x,-1.082,.161),pad)
        members.append((leg,boot,stage,slide,pad,claws))
        # The shallow split collar opens with the calves as the blade leaves.
        for height in (1.129,1.398):
            profile=[(x+s*(r*cos(ang)-.885),.433+r*sin(ang))
              for r in (.160,.239) for ang in [(-.373+i*.0746)*(1 if r==.160 else -1) for i in range(11)]]
            extr(boot,steel,profile,height-.074,height+.074,2,.003)
        box(boot,dark,(x-s*.677,.433,1.266),(.056,.146,.379),.006)
        # Rear thigh panel stands clear of the translating calf sleeve.
        # Its facet lines continue the dorsal seam while walking on four feet.
        box(leg,black,(x,.496,4.201),(.601,.463,.374),.037)
        box(leg,ivory,(x,.783,4.203),(.922,.151,.626),.029)
        box(leg,white,(x,.915,4.205),(1.104,.157,.651),.028)
        box(leg,dark,(x,.997,4.197),(.806,.024,.248),.011)
        for j in range(3):
            box(leg,steel,(x,1.013,4.117+.08*j),(.754,.025,.042),.006)
        # Rounded hip and knee bearings. Reduced rear overhang in the
        # lower thigh lets the greave rotate into the knee recess.
        rod(leg,black,(x-.315,0,4.476),(x+.315,0,4.476),.09,n=14,b=.011)
        extr(leg,white,[(-.408,4.403),(.291,4.355),(.362,4.13),(.141,3.878),(-.305,3.861),(-.43,3.998)],x-.395,x+.395,0,.027)
        for k in [-1,1]:
            extr(leg,black,[(-.314,3.945),(.102,3.93),(.164,3.71),(.028,3.529),(-.173,3.585)],x+k*.308,x+k*.147,0,.01)
        rod(leg,black,(x-.406,0,3.675),(x+.406,0,3.675),.19,n=16,b=.009)
        rod(leg,steel,(x-.451,0,3.675),(x+.451,0,3.675),.111,n=14)
        for s1 in (-1,1):
            # Black rails continue into the slot of the open boot. The
            # sliding bearing can travel along the entire machined channel.
            box(boot,black,(x+.535*s1,0,3.293),(.121,.415,.859),.015)
            box(boot,steel,(x+.468*s1,0,3.372),(.026,.263,.704),.004)
            rod(boot,steel,(x+.526*s1,0,3.675),(x+.648*s1,0,3.675),.151,n=12,b=.007)
            rod(boot,dark,(x+.643*s1,0,3.675),(x+.659*s1,0,3.675),.094,n=12)
        # Molded octagonal gaiter. Side relief strips wrap around the corner bevels.
        def cuff(m,z0,z1,r=0):
            def line(z):
                t=(z-2.55)/1.04
                d=1.024-.13*t
                return oc(x,-.012+.032*t,.692+.012*t+r,d+r,z,.168)
            # Sleeve with distinct outer and inner faces. A shallow
            # U-shaped rear window leaves room for calf compression.
            a,b=line(z0),line(z1)
            for j in range(8):
                l=(j+1)%8
                if j in (3,4,5) and z0>3.15:continue
                def strip(k):
                    def pt(v,s):
                        X,Y,Z=v
                        if k in (4,5):Z-=.445*max(0.,(Z-2.55)/1.04)
                        return (x+(X-x)*s,Y*s,Z)
                    return [pt(a[k],1),pt(b[k],1),pt(b[k],.832),pt(a[k],.832)]
                sweep(boot,m,[strip(j),strip(l)])
        cuff(white,2.55,2.63)
        cuff(black,2.63,3.158)
        cuff(white,3.158,3.193)
        cuff(black,3.193,3.321)
        cuff(red,3.216,3.301,.006)
        cuff(white,3.321,3.59)
        shell(boot,white,x,[(3.574,.319,.116,-.666),(3.69,.223,.096,-.611)],.013)
        # Proud louvered knee cassette.
        box(boot,ivory,(x,-1.025,2.773),(.671,.306,.633),.042)
        box(boot,white,(x,-1.137,2.773),(.608,.148,.583),.028)
        box(boot,black,(x,-1.211,2.721),(.466,.04,.424),.011)
        for a in (-1,1):
            box(boot,red,(x+.208*a,-1.232,2.721),(.04,.021,.413),.004)
        for j in range(4):
            z=2.565+j*.087
            extr(boot,silver if modern else white,[(-1.233,z+.033),(-1.263,z+.006),(-1.26,z-.006),(-1.225,z+.011)],x-.177,x+.177,0,0)
        # Rear split calf treatment. Main volume and projecting cover with a
        # crease over the center of each shin, plus a serious hollow toe box.
        shell(boot,white,x,[(1.036,.589,.732,-.211),(1.372,.653,.94,-.153),(2.376,.659,.951,-.058),(2.56,.676,.933,-.011)],.018,.196)
        def apron(z,y,w):
            return [(x+w*j,y+d,z) for j,d in [(-1,.093),(-.872,.031),(-.037,0),(0,.008),(.037,0),(.872,.031),(1,.093),(1,.18),(-1,.18)]]
        sweep(boot,white,[apron(1.045,-1.32,.636),apron(1.28,-1.256,.658),apron(2.05,-1.078,.674),apron(2.54,-1.063,.684)],.012)
        for a in [-1,1]:
            box(boot,ivory,(x+a*.309,.909,2.27),(.596,.209,.512),.022)
            box(boot,ivory,(x+a*.309,.837,1.751),(.59,.19,.128),.011)
            box(boot,ivory,(x+a*.309,.758,1.487),(.59,.209,.127),.011)
        box(boot,black,(x,.84,1.936),(1.095,.13,.156),.011)
        box(boot,dark,(x,.751,1.639),(1.102,.151,.116),.011)
        # Octagonal side flank sculpted around axle. Lower spur doubles
        # as the hock's external armor plate in animal mode.
        def flank(poly,depth,m=white,d=.045,k=.007):
            side(boot,m,poly,s*(X+depth),d,k)
        sh=[(-.98,2.575),(.992,2.575),(1.049,1.882),(1.032,1.109),(.644,.482),(-.311,.314),(-.367,.566),(-.698,.903),(-.925,1.273),(-1.171,1.251),(-1.018,1.933)]
        for a in [-1,1]:
            extr(boot,white,sh,x+a*.692,x+a*.544,0,.017)
            digit=[(-.754,.873),(-.913,.995),(-1.048,1.022),(-1.198,1.01),(-1.465,.479),(-1.52,.137),(-1.471,.001),(-.655,.001),(-.397,.541)]
            extr(ankle,white,digit,x+a*.53,x+a*.696,0,.023)
            shape=[(-1.062,.89),(-1.379,.437),(-1.399,.129),(-.749,.112),(-.634,.683)]
            extr(ankle,dark if modern else black,shape,x+a*.691,x+a*.699,0,0)
        raised=[(-.668,1.976),(.495,2.153),(.904,1.598),(.844,.919),(.513,.493),(-.311,.434),(-.85,.78),(-.908,1.421)]
        def reduced(q):
            return [(.017+(y-.017)*q,1.32+(z-1.32)*q) for y,z in raised]
        flank(raised,.718,ivory,.018,.008)
        flank(reduced(.947),.73,white,.012,.006)
        # Three vertical slots and two lateral vents like the side profile.
        for z in [2.205,2.294,2.383]:
            flank([(.074,z),(.291,z+.039),(.293,z+.087),(.074,z+.05)],.698,black,.011,.002)
        for y in [-.218,-.453]:
            flank([(y,2.132),(y+.115,2.13),(y+.114,2.426),(y+.001,2.426)],.702,black,.022,.004)
        # Fluted silver hub and separate glossy domed red lens.
        def lathe(m,levels,n=18):
            sweep(boot,m,[[(x+s*d,.009+r*cos(i*2*pi/n),1.322+r*sin(i*2*pi/n)) for i in range(n)] for d,r in levels],smooth=True)
        lathe(steel,[(.71,.688),(.736,.688),(.779,.655),(.819,.574),(.825,.459)])
        lathe(silver,[(.737,.685),(.758,.684),(.808,.626),(.844,.526),(.844,.47)])
        lathe(dark,[(.824,.488),(.855,.488),(.861,.455)])
        lathe(red,[(.856,.451),(.881,.451),(.892,.439),(.891,.418),(.94,.391),(1.013,.309),(1.077,.19),(1.104,.095),(1.112,.025)])
        for j in range(20):
            phi=j*pi/10
            def pat(R,a,u):
                return (x+s*u,.009+R*cos(phi+a),1.322+R*sin(phi+a))
            v=[pat(.661,-.031,.783),pat(.661,.031,.783),pat(.594,.031,.827),pat(.594,-.031,.827)]
            tapered(boot,steel,v,-s*.019,0,0)
        # Side fastener seats and vent undercut along the knee rim.
        for y,z in [(-.392,.615),(.619,1.719)]:
            rod(boot,ivory,(x+s*.719,y,z),(x+s*.733,y,z),.06,n=10)
            rod(boot,steel,(x+s*.732,y,z),(x+s*.735,y,z),.044,n=10)
            rod(boot,inset,(x+s*.735,y,z),(x+s*.737,y,z),.026,n=6)
        # The light alloy heel return extends inside the shell while leaving
        # the toe channel completely open for the foot to rotate.
        for a in (-1,1):
            extr(boot,ivory,[(.522,1.081),(.613,.535),(.371,.449),(.352,.713),(.374,1.123)],x+a*.501,x+a*.598,0,.013)
            box(boot,white,(x+a*.308,.797,1.225),(.593,.167,.288),.014)
            box(boot,dark,(x+a*.308,.878,1.381),(.599,.042,.052),.006)
        if modern:
            # Raised, chamfered center panels run over the compound shin taper.
            for a in (-1,1):
                def crest(m,P,h):
                    pts=[(x+a*u,-1.32+.231*(z-1.045)+.051*u+h,z) for u,z in P]
                    tapered(boot,m,pts,.057,1,.004 if m!=dark else 0)
                crest(steel,[(.031,1.106),(.439,1.106),(.566,1.274),(.557,1.603),(.492,1.666),(.492,2.048),(.401,2.115),(.031,2.115)],-.021)
                crest(white,[(.052,1.137),(.426,1.137),(.534,1.291),(.534,1.589),(.468,1.653),(.468,2.033),(.386,2.084),(.052,2.084)],-.038)
                for z in [1.196,1.251]:
                    crest(dark,[(.121,z),(.279,z),(.301,z+.024),(.121,z+.024)],-.043)
                for z in [3.411,3.489]:
                    box(boot,ivory,(x+a*.36,-.924,z),(.348,.073,.021),0)
                for z in [3.99,4.211]:
                    box(leg,ivory,(x+a*.267,-.418,z),(.051,.058,.167),0)
            for y,z in [(-.568,.874),(.441,.776),(.103,2.028)]:
                rod(boot,steel,(x+s*.716,y,z),(x+s*.739,y,z),.055,n=10)
                rod(boot,dark,(x+s*.739,y,z),(x+s*.744,y,z),.028,n=6)
            for j in range(4):
                y=-1.242+.046*j
                side(ankle,steel,[(y,.289),(y+.019,.289),(y+.265,.561),(y+.24,.559)],s*(X+.703),.018,.002)
        # Retracting radius. The slider moves along Y in the stowed foot,
        # corresponding to vertical motion once the waist has hinged back.
        # Three nested stages. Outer ankle cheeks begin at 0.530 from the
        # centre. The white sleeve runs at 0.438–0.521, on either side of
        # the dark fluted slide; the paw and hinge stay in the centre lane.
        for a in [-1,1]:
            def panel(p,m,profile,i,j,b=.009):
                extr(p,m,profile,x+a*i,x+a*j,0,b)
            profile=[(-1.284,.431),(-1.104,.192),(-.814,.147),
                  (-.397,.197),(.286,.344),(.296,.883),(.157,.954),
                  (-1.223,.957),(-1.284,.861)]
            panel(stage,steel,profile,.438,.517,.013)
            panel(stage,white,[(-1.269,.457),(-1.106,.236),(-.877,.179),
                      (-.157,.328),(.231,.441),(.231,.842),(.121,.921),
                      (-1.175,.92),(-1.269,.81)],.513,.522,.002)
            panel(stage,dark,[(-1.196,.501),(-1.017,.305),(-.867,.296),
                       (-.314,.431),(-.411,.791),(-1.167,.791)],.522,.525,.001)
            panel(stage,steel,[(-1.107,.519),(-1.009,.398),(-.576,.489),
                        (-.62,.689),(-1.091,.689)],.525,.527,0)
            for j in range(3):
                y=-1.041+.117*j
                panel(stage,black,[(y,.519),(y+.044,.501),(y+.116,.635),(y+.072,.642)],.527,.529,0)
            for y,z in [(-1.119,.847),(-.501,.847)]:
                rod(stage,steel,(x+a*.522,y,z),(x+a*.526,y,z),.034,n=12)
                rod(stage,black,(x+a*.526,y,z),(x+a*.529,y,z),.018,n=6)
            panel(slide,black,[(-1.058,.443),(-.884,.311),(-.517,.215),
                    (-.248,.241),(.611,.374),(.652,.803),(.312,.915),
                    (-.679,.984),(-1.058,.696)],.355,.416,.015)
            panel(slide,dark,[(-.72,.434),(-.502,.304),(-.214,.348),
                    (-.093,.861),(-.593,.897),(-.748,.735)],.416,.426,.003)
            for i in range(3):
                xx=-.448+.11*i
                panel(slide,steel,[(xx,.486),(xx+.041,.486),(xx+.183,.738),(xx+.142,.738)],.426,.432,.001)
            panel(slide,ivory,[(-.721,.815),(-.519,.913),(-.051,.885),
                    (-.089,.842),(-.496,.863)],.426,.431,.001)
            panel(slide,silver,[(-.649,.384),(-.516,.308),(-.224,.358),
                    (-.211,.4),(-.495,.362)],.426,.431,.001)
            rod(slide,dark,(x+a*.351,-.86,.57),(x+a*.425,-.86,.57),.221,n=16,b=.007)
            rod(slide,steel,(x+a*.425,-.86,.57),(x+a*.431,-.86,.57),.148,n=16,b=.003)
            rod(slide,black,(x+a*.431,-.86,.57),(x+a*.434,-.86,.57),.076,n=8)
        # Bridge at the back of the carriage, outside the paw's swept sector.
        box(slide,dark,(x,.513,.583),(.704,.226,.335),.019)
        box(slide,steel,(x,.451,.743),(.683,.124,.084),.009)
        box(stage,steel,(x,.16,.984),(.993,.211,.049),.009)
        profile=[(-.261,.092),(-.219,.219),(-.387,.534),(-.675,.763),(-1.111,.713),(-1.268,.501),(-1.261,.399),(-.771,.399),(-.771,.077),(-.44,.073)]
        extr(pad,black,profile,x-.349,x+.349,0,.006)
        octo(pad,rubber,(x,-.787,.054),(.689,.99,.030),.009)
        for a in [-1,1]:
            rod(pad,black,(x+a*.349,-.553,.292),(x+a*.352,-.553,.292),.171,n=14,b=.013)
            rod(pad,dark,(x+a*.352,-.553,.292),(x+a*.354,-.553,.292),.118,n=10)
        # Four real slots under the toe caps. The claws retract above
        # the rubber sole and between the five individual guide walls.
        for i in range(5):
            xx=x+.171*(i-2)
            extr(pad,black,[(-1.371,.424),(-1.371,.132),(-1.322,.078),
                (-.761,.078),(-.761,.416)],xx-.006,xx+.006,0,.004)
        for i in range(4):
            xx=x+.172*(i-1.5)
            profile=[(-1.013,.432),(-1.242,.506),(-1.362,.449),(-1.395,.386),(-1.075,.386)]
            extr(pad,dark if modern else black,profile,xx-.085,xx+.085,0,.017)
            claw=[(-1.283,.264),(-1.409,.284),(-1.504,.181),(-1.534,.087),(-1.521,.055),(-1.347,.059)]
            extr(claws,silver,claw,xx-.073,xx+.073,0,.012)
            extr(claws,steel if modern else silver,[(-1.438,.264),(-1.473,.245),(-1.55,.159),(-1.58,.109),(-1.581,.053),(-1.428,.056),(-1.332,.169)],xx-.066,xx+.066,0,.01)
    def animate(t,f):
        def ease(v):
            u=max(0,min(1,v))
            return u*u*(3-2*u)
        # Unclip and extend, then rotate the pads and lock the telescoping hocks.
        c=1-t
        cradle.rotation_euler.x=pi/2*c
        cradle.location=(0,-1.44*c,-1.60*c)
        q=1-ease(t/.69)
        u=1-ease((t-.14)/.76)
        v=1-ease((t-.38)/.61)
        for i,(leg,boot,stage,slide,pad,claws) in enumerate(members):
            leg.location=(0,0,-.44-.053*q)
            leg.location.x=(2*i-1)*(.742+.156*sin(pi*q)+.143*q)
            boot.location=(0,-.004*q,-.905+.662*q)
            pad.rotation_euler.x=-pi/2*u
            stage.location=(0,-1.196*v,-.020*v)
            slide.location=(0,-.28-1.246664*v,-.121-.023*v)
            claws.location=(0,-.222+.454*ease((t-.095)/.262),-.409+.083*ease((t-.095)/.262))
    return animate

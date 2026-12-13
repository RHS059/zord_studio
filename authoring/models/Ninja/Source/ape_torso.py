"""Ape suit plates shared by the fixed-cover and articulated right arms.

The transformation uses the original pin, seven sliding leaves and dorsal
hatch. Coordinates are in the upright figure's u (right), v (rear), w (up).
"""
from kit import *
from ape import xyz, q, drum, stamp, profile


def coin(p, which, u, v, w, r, ax='X', s=1):
    """Turn the rim and cut the two opposing keyways through one face."""
    def pos(d):
        return (u+s*d, v, w) if ax=='X' else (u, v-s*d, w)

    n=40 if ax=='Y' else 32
    drum(p,which+' • seat','brass',pos(.009),r,.046,ax,n)
    profile(p,which+' • rolled edge','gold',u,v,w,
            [(r*.886,.016),(r,.016),(r,.032),(r*.974,.050),
             (r*.925,.055),(r*.900,.052),(r*.886,.041)],ax,n,s if ax=='X' else -s)
    drum(p,which+' • channel bed','void',pos(.030),r*.896,.011,ax,n)

    # Each arc runs to the other side before returning around a round stop.
    # A black underlay remains visible through the two cut-through slots.
    outer=.872
    stop=.127
    half=.047
    lat=.255
    start=asin((lat+half)/outer)
    end=pi+asin((lat-half)/outer)
    a=asin(half/stop)
    path=[]
    for k in (1,-1):
        for i in range(n//2+1):
            t=start+(end-start)*2*i/n
            path.append((k*r*outer*cos(t),k*r*outer*sin(t)))
        for i in range(15):
            t=pi-a-i*(2*pi-2*a)/14
            path.append((k*r*(.023+stop*cos(t)),k*r*(-lat+stop*sin(t))))
    contour=[(v+s*x,w+y) if ax=='X' else (u+s*x,w+y) for x,y in path]
    i=0 if ax=='X' else 1
    stamp(p,which+' • slotted face','gold',contour,
          *sorted((pos(.034)[i],pos(.051)[i])),ax,b=.0028)


def _upper(w):
    # Undo the shortening of the upper arm prescribed in mechanical.arm.
    return w+max(0,w-1.564)*(.311/.689)


def _lower(w):
    # This is the other side of that joint, on the moving forearm.
    return w-max(0,2.405-w)*(.205/.795)


def _sym(side):
    return [(-u,w) for u,w in reversed(side[1:])]+side


def _belt(p,modern):
    def strip(name,m,top,bottom,front,back,bevel=.010):
        outline=_sym(top)+list(reversed(_sym(bottom)))
        stamp(p,name,m,[(u,_upper(w)) for u,w in outline],front,back,b=bevel,seg=2)

    from ape_hips import pelvic_shell
    pelvic_shell(p)

    # Sash parts are named for the real cut made for the telescoping mantle.
    # The two edge bands and the buckle run proud of the steel housing.
    for w0,w1,m in [(1.803,1.879,'white'),(1.878,2.047,'gold'),(2.047,2.073,'brass')]:
        q(p,'Sash',m,(0,0,_upper((w0+w1)/2)),(1.164,.846,_upper(w1)-_upper(w0)),.014,2)
    gold_edge=[(0,1.794),(.126,1.854),(.225,1.880),(.568,1.880)]
    strip('Sash • lower chevron','white',gold_edge,
          [(0,1.717),(.126,1.779),(.235,1.802),(.580,1.802)],-.492,-.394)
    strip('Sash • gilt front','gold',[(0,2.081),(.149,2.048),(.570,2.048)],
          gold_edge,-.499,-.414)
    q(p,'Sash • channel','brass',(0,-.502,_upper(1.967)),(1.127,.013,.024),.004)
    # The rear skin runs along the outside of the lamella pocket.
    for lo,hi,paint in ((1.806,1.878,'white'),(1.878,2.046,'gold'),(1.954,1.976,'brass')):
        pos=.477 if paint=='brass' else .438
        depth=.009 if paint=='brass' else .073
        q(p,'Sash • rear wrap',paint,(0,pos,_upper((lo+hi)/2)),
          (1.129,depth,_upper(hi)-_upper(lo)),.004)
    # A circular boss is centered between the two chevrons.
    radius=.111 if modern else .108
    height=1.956+.112
    for name,m,v,r,d in [('socket','brass',-.510,radius+.014,.042),
                         ('lip','gold',-.534,radius,.021),
                         ('gasket','black',-.548,radius-.012,.016),
                         ('inlay','silver',-.560,radius-.039,.016)]:
        drum(p,'Sash • circular '+name,m,(0,v,height),r,d,'Y',24,.005)

    # Continuous armored pelvic return, cut up over the silver legs.
    strip('Skirt • rear casting','red',[(0,1.804),(.569,1.804)],
          [(0,1.467),(.083,1.481),(.244,1.560),(.402,1.589),(.579,1.597)],.322,.491,.017)
    strip('Skirt • rear waist','white',[(0,1.828),(.568,1.828)],
          [(0,1.756),(.227,1.792),(.569,1.792)],.418,.497,.008)


def _cuirass(p,modern):
    # The open back retains the sliding shoulder passage. The helmet pocket
    # is bored through the inner shell and lintel by mechanical.arm.
    # The fixed-cover shoulder domes follow a wider forward arc. Thin
    # the shell on the inside only, retaining identical visible surfaces.
    wall=-.049 if modern else -.251
    q(p,'Pectoral shell','red',(0,(wall-.595)/2,2.698),(1.367,.595+wall,.964),.087,3)
    q(p,'Hatch • lintel','red',(0,(wall+.352)/2,3.165),(1.374,.446-wall,.031),.011,2)
    q(p,'Hatch • sill','red',(0,.157,_lower(2.130)),(1.218,.480,.073),.015)
    q(p,'Hatch • interior','wine',(0,wall+.007,2.674),(1.213,.035,.872),.010)
    # Two distinct plates with rolled corners and a notch under the seal.
    # The exterior face lies beyond the full stroke of the helmet carrier.
    side=[(.004,2.355),(.092,2.253),(.194,2.206),(.491,2.204),
          (.592,2.228),(.669,2.310),(.684,2.431),(.684,3.015),
          (.658,3.097),(.593,3.151),(.472,3.176),(.004,3.176)]
    for s in (-1,1):
        stamp(p,'Breastplate • face','red',[(s*u,_lower(w)) for u,w in side],
              -.623,-.557,b=.031,seg=3)
    # The bright trim is carried on the moving side of the joint. Its
    # bottom edge stops just above the fixed gold and white belt assembly.
    top=[(0,2.338),(.086,2.231),(.192,2.185),(.529,2.182),(.570,2.195)]
    base=[(0,2.167),(.117,2.101),(.206,2.094),(.523,2.094),(.570,2.107)]
    outline=_sym(top)+list(reversed(_sym(base)))
    stamp(p,'Upper sash','white',[(u*(.896 if u<0 else 1),_lower(w)) for u,w in outline],
          -.598,-.327,b=.014,seg=2)
    # Return the white band around the outer edge of the forearm.
    # Keep the inner bearing and the central folding channel unobstructed.
    for s in (-1,1):
        q(p,'Upper sash • wrap','white',(-.464 if s<0 else .542,0,_lower(2.130)),
          (.093,.895,_lower(2.166)-_lower(2.094)),.017,2)
    q(p,'Upper sash • rear','white',(0,.446,_lower(2.130)),
      (1.138,.069,_lower(2.166)-_lower(2.094)),.013)
    stamp(p,'Upper sash • peak','gold',[(-.153,_lower(2.091)),(0,_lower(2.18)),
          (.153,_lower(2.091))],-.547,-.386,b=.006)
    drum(p,'Chest medallion • socket','wine',(0,-.601,2.666),.351,.082,'Y',40,.009)
    coin(p,'Chest medallion',0,-.640,2.666,.339,'Y')


def _hinges(p,hatch,modern):
    """Each fixed clevis straddles a moving knuckle on a common through pin."""
    # Build turned profiles in final space. The bearing ID must stay circular
    # even where shape_armor tapers the width and depth of the Modern casting.
    k=.814 if modern else 1.
    axis=.551
    w=3.172
    def sleeve(parent,name,mat,section):
        n=22
        pts=[xyz(sign*u,(axis+r*cos(i*tau/n))/k,w+r*sin(i*tau/n))
             for u,r in section for i in range(n)]
        faces=[]
        for j in range(len(section)):
            a,b=j*n,((j+1)%len(section))*n
            for i in range(n):
                t=(i+1)%n
                faces.append((a+i,b+i,b+t,a+t))
        mesh(parent,'Dorsal hinge • '+name,mat,pts,faces,smooth=True)
    def roll(parent,key,m,a,b,r):
        sleeve(parent,key,m,[(a,.021),(a,r-.005),(a+.005,r),
                             (b-.005,r),(b,r-.005),(b,.021)])
    for sign in (-1,1):
        # The pin stays fixed to the bridge. Split knuckles leave space for
        # the centre lug and two narrow bronze thrust washers at either end.
        sleeve(p,'spindle','steel',[(.165,.001),(.165,.016),(.170,.019),
                                     (.494,.019),(.499,.016),(.499,.001)])
        for a,b in ((.182,.252),(.409,.479)):
            roll(p,'fixed cheek','dark',a,b,.046)
            q(p,'Dorsal hinge • saddle','red',(sign*(a+b)/2,.465/k,w-.007),
              (b-a,.098/k,.061),.008,2)
        for a in (.255,.397):
            roll(p,'thrust washer','brass',a,a+.009,.040)
        roll(hatch,'rotating knuckle','steel',.267,.394,.048)
        for a in (.169,.480):
            sleeve(p,'retainer','silver',[(a,.020),(a,.027),(a+.003,.033),
                                           (a+.009,.033),(a+.012,.027),(a+.012,.020)])
        # Stepped lug links the rolling centre barrel to the rear skin.
        q(hatch,'Dorsal hinge • gusset','red',(sign*.331,.558/k,3.090),
          (.121,.039/k,.109),.009,2)
        q(hatch,'Dorsal hinge • tongue','steel',(sign*.331,.577/k,3.076),
          (.070,.013/k,.051),.005)
        # Short upper and lower returns keep the joint shadow continuous.
        q(p,'Dorsal hinge • seal','rubber',(sign*.32,.477/k,3.127),
          (.595,.030/k,.046),.006)


def _props(hatch,modern):
    """Two separate display pieces, mounted only in the upright inspection."""
    center=hatch['pivot']
    props=joint(hatch,'Ape / display props',center)
    for s,side in ((-1,'L'),(1,'R')):
        prop=joint(props,'Ape / red prop '+side,center)
        k=.88 if modern else 1.
        def plate(n,m,points,a,b,bev=.005):
            stamp(prop,'Display • '+n,m,[(s*x*k,z) for x,z in points],a,b,b=bev,seg=2)
        # The raised silver enamel runs continuously from the flared cross
        # piece to the inside tip. Nothing is painted on the back panel.
        plate('scarlet silhouette','red',[(.013,1.463),(.111,1.555),(.497,2.729),
              (.708,2.785),(.730,2.832),(.639,2.941),(.621,3.020),(.772,3.542),
              (.684,3.564),(.502,3.067),(.450,3.005),(.254,2.971),(.244,2.916),
              (.342,2.755),(.033,1.655)],.627,.674,.010)
        plate('silver border','silver',[(.026,1.526),(.088,1.626),(.472,2.763),
              (.681,2.817),(.592,2.922),(.554,3.054),(.461,2.966),(.287,2.932),
              (.377,2.754)],.671,.681,.003)
        plate('white enamel','white',[(.040,1.572),(.079,1.659),(.458,2.777),
              (.649,2.824),(.578,2.916),(.542,3.009),(.453,2.949),(.315,2.921),
              (.394,2.755)],.678,.689,.003)
        for m,y,r,d in [('brass',.690,.088,.016),('gold',.699,.076,.018)]:
            drum(prop,'Display • sunburst',m,(s*.475*k,y,2.877),r,d,'Y',22,.004)
        for a in (-1,1):
            q(prop,'Display • crest','brass',(s*(.475+.028*a)*k,.711,2.878+.021*a),
              (.062,.008,.010),.002)
            drum(prop,'Display • stop','brass',(s*.475*k,.712,2.878+.021*a),
                 .011,.008,'Y',10)
        plate('edge reflector','wine',[(.555,3.092),(.705,3.520),(.736,3.512),
              (.594,3.077)],.671,.679,.002)


def _hatch(p,modern):
    hatch=joint(p,'Ape / dorsal hatch',xyz(0,.551,3.172))
    hatch['swing']=[0,110,0]
    k=.814 if modern else 1.
    back=.563
    inside=.543 if modern else .517
    # Recess the top landing behind the bearing axis. The two angled lower
    # corners clear the elbow cheeks when the spine opens.
    q(p,'Hatch • lintel return','red',(0,(.498/k+.380)/2,3.166),
      (1.371,.498/k-.380,.044),.010)
    _hinges(p,hatch,modern)
    def plate(name,m,points,a,b,bevel=.006):
        return stamp(hatch,'Hatch • '+name,m,[(x,_lower(h)) for x,h in points],
                     a/k,b/k,b=min(bevel,(b-a)*.38),seg=2)
    def mirrored(outline):
        return [(-x,z) for x,z in reversed(outline)]+outline
    casing=mirrored([(.540,3.113),(.615,3.091),(.671,3.027),(.671,2.282),
                     (.628,2.220),(.517,2.174),(.428,2.111)])
    plate('double skin','red',casing,inside,back,.008)
    # A stiff, stepped inner frame follows the panel's pressed perimeter.
    # Make room for the fully stowed actuator bells at both sides.
    for s in (-1,1):
        def side(name,m,pts,a,b,bev=.006):
            return plate(name,m,[(s*x,z) for x,z in pts],a,b,bev)
        side('inner web','wine',[(.474,3.075),(.606,3.041),(.637,2.996),
             (.637,2.284),(.530,2.200),(.458,2.200),(.573,2.364),
             (.573,2.930)],inside-.016,inside+.003)
        side('inner flange','steel',[(.079,2.180),(.090,2.874),(.146,3.038),
             (.203,3.038),(.128,2.853),(.123,2.179)],inside-.010,inside+.001,.004)
        # Rolled red side returns close the actuator cavity either side of
        # the belts. They swing as one with the rear skin.
        wing=.664 if modern else .650
        width=.057 if modern else .064
        wall=-.037 if modern else -.218
        # Radius the left return around the shortened cross-pin, including
        # its end cover, through the complete arc of the opening hatch.
        bottom=[(wall,2.234)]
        if s<0:
            limit=.968 if modern else .977
            bottom=[(v,3.172-sqrt(limit**2-(.551-v)**2))
                    for v in (wall,.015,.116,.235,.333)]
        # Close the shoulders with the hatch. The upper hem runs below
        # the diagonal trolley and follows the casting's corner radii.
        sections=bottom+[(back,2.224),(back,3.045),(.483,3.095),
                  (.331,3.098),(.254,3.105),(wall+.036,3.105),
                  (wall,3.074)]
        if not modern:
            sections=bottom+[(back,2.224),(back,3.042),(.371,3.062),
                      (.297,2.985),(.245,2.668),(.181,2.610),(wall,2.595)]
            apron=[(wall,2.580),(.207,2.587),(.318,2.806),(.358,3.076),
                    (.301,3.103),(.002,3.098),(-.072,3.073),
                    (wall+.012,3.069),(wall,3.048)]
            # In the wider fixed-glove edition the shoulder retracts
            # along a shallower diagonal. Tuck the shutter into a
            # guide behind the outer return during the opening stroke.
            shutter=joint(hatch,'Ape / bell shutter '+('L' if s<0 else 'R'),
                          xyz(s*.601,.187,2.865),shift=(-.165,-s*.030,0),
                          interval=(.08,.24))
            stamp(shutter,'Hatch • upper apron','red',[(v+.165,z) for v,z in apron],
                  *sorted((s*.594,s*.608)),'X',.005)
        stamp(hatch,'Hatch • flared return','red',[(v/k,_lower(z)) for v,z in sections],
              *sorted((s*(wing-width/2),s*(wing+width/2))),'X',.013,2)
        # Raised edge on the underside of the moving shutter.
        q(hatch,'Hatch • rail','dark',(s*(wing-width*.52),.427/k,2.700),
          (.021,.079/k,.559),.008)
        side('outer reveal','wine',[(.355,3.054),(.568,3.048),(.625,2.994),
             (.626,2.351),(.573,2.267),(.407,2.197),(.317,2.250),
             (.411,2.598),(.416,2.926)],.560,.571,.003)
        side('outer return','red',[(.367,3.041),(.562,3.035),(.611,2.986),
             (.610,2.359),(.561,2.281),(.405,2.218),(.334,2.258),
             (.425,2.600),(.429,2.926)],.567,.585,.006)
        # Two short rectangular fairings accept the detached display pieces.
        side('display pad','wine',[(.426,2.811),(.556,2.776),(.583,2.865),(.456,2.900)],
              .579,.607,.005)
        side('display face','red',[(.437,2.819),(.547,2.789),(.570,2.855),(.462,2.886)],
              .604,.629,.006)
    # The central panel seals the old toy-style bore.
    arch=mirrored([(.160,3.031),(.269,3.007),(.330,2.958),(.353,2.900),
                   (.346,2.635),(.236,2.285),(.162,2.211)])
    plate('service gasket','wine',arch,.562,.576,.004)
    plate('access panel','red',[(x*.946,2.65+(z-2.65)*.948) for x,z in arch],
          .572,.597,.009)
    q(hatch,'Hatch • latch sill','wine',(0,.598/k,2.450),(.413,.014/k,.056),.006)
    q(hatch,'Hatch • flush latch','silver',(0,.607/k,2.450),(.371,.013/k,.025),.004)
    q(hatch,'Hatch • locking bar','dark',(0,(inside+.001)/k,2.409),(.265,.012/k,.050),.006)
    _props(hatch,modern)
    return hatch


def _carriage(p,s,modern):
    """Follow the dome on the existing diagonal slide, independent of its swing."""
    side='L' if s<0 else 'R'
    bell=bpy.data.objects['Ape / shoulder '+side]
    u=.272 if modern else .296
    v=.342 if modern else .263
    w=2.878
    x=.806 if modern else 1.
    y=.814 if modern else 1.
    runner=joint(p,'Ape / shoulder carriage '+side,xyz(s*u,v,w),
                 shift=bell['slide'],interval=bell['range'])
    axis=.045 if modern else .025
    out=axis+abs(bell['slide'][1])
    # The top rail is a channel on the underside of the body, above the
    # shoulder sweep. The shoe travels to the outside lip when extended.
    def rail(a,b,c,d,h):
        return [(s*r/x,t/y) for r,t in ((a,c-h),(b,d-h),(b,d+h),(a,c+h))]
    stamp(p,'Carrier • paired guide','dark',rail(axis,out,v,.002,.035),3.136,3.155,'Z',.004)
    stamp(p,'Carrier • sliding face','steel',rail(axis,out,v,.002,.018),3.130,3.138,'Z',.002)
    q(runner,'Carrier • trolley','steel',(s*axis,v,3.120),(.044,.075,.022),.004)
    q(runner,'Carrier • hanger','dark',(s*axis,v,3.014),(.037,.078,.215),.007)
    drum(runner,'Carrier • trunnion','black',(s*axis,v,w),.079,.037,'X',18,.006)
    drum(runner,'Carrier • end plate','steel',(s*(axis-.019),v,w),.045,.009,'X',16,.004)


def trunk(p,elbow,arm):
    modern=abs(elbow['pivot'][1])<.4
    _belt(p,modern)
    _cuirass(elbow,modern)
    _hatch(elbow,modern)
    _seal(elbow,modern)
    _sills(p,elbow,modern)
    for s in (-1,1):
        arm(elbow,s)
        _carriage(elbow,s,modern)


def _seal(p,modern):
    """Lapped shoulder sills and a guided twin-axis helmet bed."""
    k=.814 if modern else 1.
    x=.806 if modern else 1.
    for s in (-1,1):
        # Bridge to the outside face of the diagonal shoulder rail.
        a=.591 if modern else .656
        wall=-.037 if modern else -.218
        edge=.551 if modern else .675
        outline=[(edge-.069,wall-.060),(edge-.017,wall-.060),
                 (a+.008,wall+.020),(a+.008,.056),(edge,.19),(edge-.069,.206)]
        stamp(p,'Bridge • rail cover','red',[(s*u/x,v/k) for u,v in outline],
              3.155,3.182,'Z',.007,2)
        q(p,'Bridge • rear seal','wine',(s*.657,.296/k,3.136 if modern else 3.149),
          (.049,.326/k,.032 if modern else .016),.005)
        q(p,'Bridge • forward post','red',(s*(.654 if modern else .633),
          (wall-.064)/k,2.694),(.048,.040/k,.866),.006,2)
        q(p,'Bridge • forward sill','red',(s*(.654 if modern else .633),
          (wall-.044)/k,2.457),(.048,.068/k,.371),.006,2)
    if not modern:
        # On the fixed-cover version the spherical shoe rests on the
        # deck itself. Its crown leaves the pitch bearing free to tilt.
        drum(p,'Bridge • neck pedestal','red',(0,0,3.188),.290,.018,'Z',28,.004,2,.112)
        drum(p,'Bridge • neck race','wine',(0,0,3.196),.082,.006,'Z',28,.002)
        return
    # The overhang fits around the trailing half of the helmet. The
    # fixed part bears on the lintel, just clear of the rising carriage.
    for s in (-1,1):
        points=[(0,.243),(.104,.226),(.194,.190),(.262,.147),
                (.292,.117),(.360,.117),(.390,.162),(.389,.354),(0,.351)]
        stamp(p,'Bridge • neck return','red',[(s*u/x,v/k) for u,v in points],
              3.158,3.183,'Z',.006,2)
    # The head rises on a broad lift plate and moves aft on a captured
    # dovetail.  The guide travels the full vertical stroke, while the
    # saddle above it takes up the smaller longitudinal stroke.
    w=3.170-.507
    deck=joint(p,'Ape / helmet lift',xyz(0,0,w),shift=(0,0,-.507),interval=(.57,.97))
    saddle=joint(deck,'Ape / helmet saddle',xyz(0,-.095,w),shift=(.095,0,0),interval=(.57,.97))
    def symmetric(half):
        return [(-u,v) for u,v in reversed(half)]+half
    def half(node,key,m,pts,lo,hi,b=.005):
        v0=-.095 if node==saddle else 0
        stamp(node,'Gorget • '+key,m,[(u,v+v0) for u,v in symmetric(pts)],
              w+lo,w+hi,'Z',b,2)
    half(deck,'elevator','wine',[(.226,-.439),(.302,-.410),(.348,-.335),(.348,.065),
         (.274,.109)],-.062,-.048,.004)
    half(deck,'leading shield','red',[(.227,-.439),(.306,-.409),(.349,-.334),
         (.349,-.262),(.309,-.263),(.237,-.327),(.151,-.374)],
         -.058,.011,.006)
    for s in (-1,1):
        plate=[(.296,-.265),(.329,-.248),(.350,-.266),(.350,.095),
               (.332,.113),(.298,.113)]
        stamp(deck,'Gorget • elevator runner','red',[(s*u,v) for u,v in plate],
              w-.057,w+.011,'Z',.008,2)
    half(saddle,'lower table','red',[(.139,-.262),(.220,-.217),(.291,-.142),
         (.291,.074),(.232,.111),(.099,.170),(.038,.190)],-.047,-.032)
    drum(saddle,'Gorget • turntable','dark',(0,-.095,w-.030),.156,.017,'Z',32,.004)
    for s in (-1,1):
        outline=[(.095,-.267),(.214,-.218),(.291,-.140),
                 (.291,.077),(.219,.123),(.113,.170),(.043,.197),
                 (.040,.149),(.136,.086),(.173,.011),(.172,-.097),
                 (.132,-.170),(.079,-.232)]
        stamp(saddle,'Gorget • crest','red',[(s*u,v-.095) for u,v in outline],
              w-.032,w-.014,'Z',.006,2)
    drum(saddle,'Gorget • yoke','dark',(0,-.095,w),.021,.157,'X',24,.004)
    for s in (-1,1):
        q(saddle,'Gorget • pillow','steel',(s*.090,-.095,w-.012),(.021,.043,.041),.007)


def _sills(root,p,modern):
    # Shoulder mode turns the waist into the elbow of the larger arm.
    # Fit the two shells to the same bearing as the original joint.
    x=.806 if modern else 1.
    y=.814 if modern else 1.
    h=.439 if modern else .528
    v0=-.201 if modern else -.277
    v1=.028 if modern else .005
    for s in (-1,1):
        q(p,'Bridge • lower return','red',(s*.599,-.334 if modern else -.36,_lower(2.253)),
          (.148,.325 if modern else .245,_lower(2.325)-_lower(2.181)),.018,2)
        q(p,'Bridge • flashing','white',(s*.531,-.414,_lower(2.150)),
          (.106,.167,_lower(2.203)-_lower(2.097)),.010,2)
    q(p,'Bridge • pectoral bed','wine',(0,-.407,_lower(2.191)),
      (1.164,.245,_lower(2.250)-_lower(2.132)),.013,2)
    # Form a second shell around the upper half of the rotating eye.
    trim=[(-.459,2.110),(-.418,2.103),(-.250,2.103),
          (-.231,2.178),(-.231,2.318),(-.415,2.339),(-.459,2.280)]
    stamp(p,'Bridge • inboard bearing cowl','white',[(v,_lower(w)) for v,w in trim],
          -.629,-.377,'X',.017,2)
    # Carry the belt along each side with the bushing enclosed.
    for s in (-1,1):
        q(root,'Sash • underlay','gold',(s*.504,.025,_upper(1.963)),
          (.188,.794,_upper(2.069)-_upper(1.857)),.010,2)
    # The half drum remains attached to the lower belt and stops just
    # short of the rolled bearing lips above and below the gold band.
    half=[((-h-r*cos(i*pi/30))/x, _upper(2.088+r*sin(i*pi/30)))
          for r,steps in [(.191,range(-15,16)),(.169,range(15,-16,-1))] for i in steps]
    stamp(root,'Sash • journal guard','gold',half,(v0+.024)/y,(v1-.024)/y,b=.003)
    # The rear panel and front cap fall inside the radial bearing sweep.
    for v,sgn in [(v0-.091,-1),(v1+.092,1)]:
        side=[(-h-.045,1.845),(-h+.156,1.845),(-h+.156,2.108)]
        side+=[(-h+.088*cos(i*pi/12),2.105+.088*sin(i*pi/12)) for i in range(13)]
        stamp(root,'Sash • cheek','gold',[(u/x,_upper(w)) for u,w in side],
            *sorted((v/y,(v+.045*sgn)/y)),b=.009,seg=2)
    # The heel of the upper shell keys into a curved lip behind the bearing.
    for s in (-1,1):
        q(root,'Sash • rear gasket','brass',(s*.502,.346,_upper(2.058)),
          (.157,.212,_upper(2.086)-_upper(2.024)),.008)
    q(root,'Sash • rear support','gold',(-.473,.283,_upper(1.946)),
      (.189,.316,_upper(2.080)-_upper(1.812)),.012)
    q(root,'Sash • rear fill','brass',(-.372,.374,_upper(1.955)),
      (.346,.147,_upper(2.087)-_upper(1.823)),.008)
    # The rear seal overlaps the edge of the rising shutter as a
    # continuous gasket, terminating inside the white sash.
    q(p,'Bridge • rear curb','white',(0,.487 if modern else .454,_lower(2.134)),
      (.826,.086,_lower(2.176)-_lower(2.098)),.009,2)

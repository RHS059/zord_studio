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

    # A raised, arched skirt sits over the two thigh bearings. The inboard
    # point is longer than the two sides so the thighs remain free to swing.
    q(p,'Hip core','red',(0,0,_upper(1.705)),(1.242,.841,.382),.076,3)
    skirt=[(0,1.439),(.070,1.452),(.161,1.513),(.289,1.555),
           (.425,1.571),(.545,1.562),(.622,1.560)]
    strip('Pelvis • arch','wine',[(0,1.805),(.598,1.805)],skirt,-.451,-.312,.017)
    strip('Pelvis • plate','red',[(0,1.824),(.596,1.824)],
          [(x,y+.018) for x,y in skirt],-.470,-.371,.020)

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

    # The long white harness on the back has a separate tip below the elbow.
    # It is split at the bend, with no rigid plate bridging moving groups.
    for s in (-1,1):
        stamp(p,'Sash • rear fin','red',
              [(s*u,_upper(w)) for u,w in [(0,1.487),(.073,1.500),(.249,2.068),
                                            (.110,2.068),(0,1.779)]],.390,.529,b=.012)
        stamp(p,'Sash • rear piping','white',
              [(s*u,_upper(w)) for u,w in [(0,1.525),(.047,1.547),(.208,2.067),
                                            (.135,2.067),(0,1.708)]],.525,.545,b=.006)


def _cuirass(p,modern):
    # The open back retains the sliding shoulder passage. The helmet pocket
    # is bored through the inner shell and lintel by mechanical.arm.
    # The fixed-cover shoulder domes follow a wider forward arc. Thin
    # the shell on the inside only, retaining identical visible surfaces.
    wall=-.049 if modern else -.251
    q(p,'Pectoral shell','red',(0,(wall-.595)/2,2.698),(1.367,.595+wall,.964),.087,3)
    q(p,'Hatch • lintel','red',(0,(wall+.352)/2,3.165),(1.252,.446-wall,.031),.011,2)
    q(p,'Hatch • sill','red',(0,.157,_lower(2.143)),(1.302,.480,.103),.015)
    q(p,'Hatch • interior','wine',(0,wall+.007,2.674),(1.213,.035,.872),.010)
    if not modern:
        # The deeper cavity leaves the fixed shoulder sockets ahead of the
        # lining. Seat each one on a short rail along the outer return.
        for s in (-1,1):
            q(p,'Pectoral rail','black',(s*.501,-.169,2.810),(.040,.210,.066),.007)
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
        q(p,'Upper sash • wrap','white',(-.464 if s<0 else .542,0,_lower(2.140)),
          (.093,.895,_lower(2.186)-_lower(2.094)),.017,2)
    q(p,'Upper sash • rear','white',(0,.446,_lower(2.140)),
      (1.138,.069,_lower(2.186)-_lower(2.094)),.013)
    stamp(p,'Upper sash • peak','gold',[(-.153,_lower(2.091)),(0,_lower(2.18)),
          (.153,_lower(2.091))],-.547,-.386,b=.006)
    drum(p,'Chest medallion • socket','wine',(0,-.601,2.666),.351,.082,'Y',40,.009)
    coin(p,'Chest medallion',0,-.640,2.666,.339,'Y')


def _hatch(p,modern):
    hatch=joint(p,'Ape / dorsal hatch',xyz(0,.551,3.172))
    hatch['swing']=[0,110,0]
    # Real room for the two bells and the nested head. Leave their entire
    # stroke open under the thin back panel, including between the hinges.
    def depth(v):
        return (.560+.36*(v-.552))/.814 if modern else v
    face=depth(.552)
    inside=.543/.814 if modern else .517
    wing=.664 if modern else .622
    width=.057 if modern else .072
    q(hatch,'Back hatch','red',(0,(face+inside)/2,2.651),
      (1.361,face-inside,1.030),.008,2)
    # An overhead bridge supports the hinge above the full shoulder stroke.
    offset=.551/.814 if modern else .551
    q(p,'Hatch • lintel return','red',(0,(offset+.377)/2,3.166),
      (1.292,offset-.377,.034),.008)
    for s in (-1,1):
        q(hatch,'Hatch • lower skirt','red',(wing*s,(face-.034)/2,2.4),
          (width,face+.034,.390),.015)
        q(hatch,'Hatch • stile','red',(wing*s,(face+.278)/2,2.663),
          (width,face-.278,.579),.011)
        drum(hatch,'Hatch • hinge','red',(wing*s,offset,3.172),
             .048,width+.009,'X',16,.006)

    def plate(name,m,points,a,b,bevel=.006):
        stamp(hatch,'Hatch • '+name,m,[(x,_lower(h)) for x,h in points],
              depth(a),depth(b),b=min(bevel,(depth(b)-depth(a))*.36))
    # Lower end of the red shield, a separate raised white return and an
    # arched service door beneath the transverse head bearing.
    plate('tail','red',_sym([(0,2.40),(.358,2.40)])+[(.252,2.094),(-.252,2.094)],
          .546,.555,.003)
    hatch_arch=[(0,3.095),(.140,3.081),(.238,3.030),(.289,2.939),
                (.290,2.853),(.202,2.418)]
    for name,m,k,a,b in [('reveal','wine',1,.547,.564),('door','red',.932,.563,.574)]:
        pts=_sym(hatch_arch)
        plate(name,m,[(x*k,2.748+(y-2.748)*k) for x,y in pts],a,b)
    q(hatch,'Hatch • wicket','white',(0,depth(.578),2.598),(.428,.009,.039),.003)
    drum(hatch,'Hatch • key ferrule','brass',(0,depth(.583),2.856),.058,.010,'Y',16,.002)
    drum(hatch,'Hatch • keyhole','void',(0,depth(.583)+.006,2.856),.038,.007,'Y',16)
    for s in (-1,1):
        def side(name,m,pts,a,b,bev=.006):
            plate(name,m,[(s*x,z) for x,z in pts],a,b,bev)
        side('dorsal horn','red',[(.106,2.093),(.251,2.093),(.466,2.814),(.629,2.902),
             (.762,3.150),(.885,3.426),(.798,3.442),(.674,3.162),(.549,3.087),
             (.342,3.056)],.532,.576,.011)
        side('fork','white',[(.133,2.094),(.212,2.094),(.416,2.786),(.483,2.893),
             (.598,2.925),(.777,3.263),(.657,3.134),(.568,3.067),(.361,3.023)],.571,.599,.006)
        side('strut','gold',[(.351,2.908),(.441,2.923),(.487,3.031),(.406,3.053)],
             .595,.611,.004)
        drum(hatch,'Hatch • catch','black',(s*.415,depth(.611),2.978),.036,.010,'Y',12)
        drum(hatch,'Hatch • screw','gold',(s*.415,depth(.611)+.006,2.978),.019,.007,'Y',8)


def trunk(p,elbow,arm):
    modern=abs(elbow['pivot'][1])<.4
    _belt(p,modern)
    _cuirass(elbow,modern)
    _hatch(elbow,modern)
    for s in (-1,1):
        arm(elbow,s)

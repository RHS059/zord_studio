"""Red Ape's kabuto and forged face in standing coordinates.

The cap and its band ride the rotating crown spindle. The cheek guards,
jaw and face stay on the telescoping head, below the spindle parting line.
"""
from kit import *
from ape import xyz, drum, orb, stamp


def _loft(h, name, material, rows, smooth=False):
    n = len(rows[0])
    end = n * (len(rows) - 1)
    faces = [tuple(range(n-1, -1, -1)), tuple(range(end, end+n))]
    for i in range(end):
        j = i+1 if (i+1) % n else i+1-n
        faces.append((i, j, j+n, i+n))
    mesh(h, name, material, [xyz(*p) for row in rows for p in row], faces, smooth=smooth)


def _helmet(h):
    # The taper at the back clears the narrowing wall of the gloved palm.
    # The splayed tips of the crest stop just shy of the pair of crown pads.
    def turn(name, material, rows):
        _loft(h, name, material, [
            [(r*sin(a), cy-d*cos(a), w) for a in (tau*i/28 for i in range(28))]
            for w, r, cy, d in rows], True)

    turn('Crown • lacquer bowl', 'red', [
        (3.747, .306, -.009, .306), (3.787, .292, -.010, .293),
        (3.836, .260, -.014, .263), (3.882, .208, -.021, .216),
        (3.907, .137, -.029, .147), (3.921, .056, -.036, .058)])
    turn('Band • brow', 'black', [(3.619,.329,-.006,.320), (3.753,.326,-.006,.317)])
    turn('Band • lower piping', 'gold', [
        (3.606,.322,-.006,.314), (3.612,.336,-.006,.327),
        (3.625,.334,-.006,.326), (3.628,.327,-.006,.320)])
    turn('Band • upper piping', 'gold', [
        (3.732,.325,-.006,.316), (3.739,.332,-.006,.322),
        (3.754,.331,-.006,.321), (3.761,.313,-.006,.309)])
    drum(h, 'Band • boss', 'brass', (0,-.320,3.686), .066,.038,'Y',20,.005)
    drum(h, 'Band • gilt boss', 'gold', (0,-.341,3.686), .055,.016,'Y',20,.007)
    for s in (-1, 1):
        # Broad tips with clipped inner corners and flush black studs.
        outline = [(.003,3.748), (.023,3.802), (.153,3.951), (.190,3.966),
                   (.294,3.863), (.242,3.848), (.104,3.745)]
        stamp(h,'Crown • crest','gold',[(s*u,z) for u,z in outline],
              -.310,-.235,b=.009,seg=2)
        stamp(h,'Crown • root','brass',[(s*u,z) for u,z in
              [(.027,3.755),(.107,3.865),(.202,3.842),(.102,3.755)]],
              -.268,-.181,b=.006)
        drum(h,'Crown • rivet seat','brass',(.189*s,-.311,3.886),.041,.009,'Y',14)
        drum(h,'Crown • rivet','black',(.189*s,-.318,3.886),.033,.012,'Y',14,.004)


def _mantle(h, sliding):
    # The sliding version passes through a lobed rubber seal. Cut the lower
    # rim back at the rear and taper the side flanges to clear its throat.
    seat = -.031 if sliding else 0
    rim = .304 if sliding else .346
    # The fixed cover uses a flat, seated collar on top of the lintel.
    base = 3.144 if sliding else 3.1815
    drum(h,'Collar','wine',(0,seat,(base+3.228)/2),
         rim-.027 if sliding else rim,3.228-base,'Z',24,.009)
    drum(h,'Collar • armor','red',(0,seat,3.222),rim+.003,.042,'Z',24,.008,1,rim-.024)
    drum(h,'Head • neck','dark',(0,0,3.30),.245,.17,'Z',16)
    drum(h,'Head • temple seal','rubber',(0,-.012,3.581),.275,.049,'Z',24)

    # Lacquered, flaring nape. Its inset lower return continues to the ears.
    rows = [(3.212,.360,.318),(3.255,.350,.312),(3.442,.299,.276),
            (3.471,.299,.276),(3.485,.295,.271),(3.601,.300,.279)]
    if sliding:
        rows = [(w,min(r,.299),min(d,.268)) for w,r,d in rows]
    _loft(h,'Guard • nape','red',[
        [(r*sin(a), d*cos(a), z) for a in (-pi/2+i*pi/14 for i in range(15))]
        for z,r,d in rows], True)
    drum(h,'Rear access','wine',(0,.278,3.456),.068,.032,'Y',16,.006)
    drum(h,'Rear access • lock','dark',(0,.295,3.456),.041,.013,'Y',6,.003)

    for s in (-1,1):
        # The leading arris sweeps back around the ridged mandible.
        def cheek(w, outer, inner, v):
            if sliding:
                outer = .316 if w<=3.24 else .288
                v += .024
            outline = [(inner,v), (outer-.020,v+.012), (outer,v+.041),
                       (outer,.104), (outer-.044,.169), (inner,.149)]
            return [(s*u,y,w) for u,y in outline]
        _loft(h,'Guard • cheek','red',[
            cheek(3.211,.375,.135,-.208), cheek(3.240,.374,.142,-.217),
            cheek(3.434,.311,.197,-.232), cheek(3.472,.308,.202,-.227),
            cheek(3.602,.308,.202,-.218)])
        stamp(h,'Guard • cheek return','wine',[(s*u,w) for u,w in
            [(.180,3.237),(.244,3.410),(.246,3.597),(.214,3.597),
             (.181,3.433),(.146,3.240)]],-.236,-.149,b=.005)
        stamp(h,'Guard • temple','red',[(s*u,w) for u,w in
            [(.250,3.428),(.308,3.446),(.315,3.598),(.252,3.598)]],
            -.245,-.045,b=.012)
        # Embossed flutes follow the flare of the side guard.
        a,b = (.311,.289) if sliding else (.367,.313)
        for y in (-.105,-.044,.017,.078):
            rod(h,'Guard • flute','red',xyz(s*a,y,3.251),
                xyz(s*b,y-.023,3.411),.011,8)


def _jaw(h):
    # A continuous gold channel. Narrow flutes between the ribs create real
    # grooves and highlight breaks even with a plain, untextured material.
    half = [(0,-.284,3.242),(.032,-.284,3.242),(.064,-.284,3.244),
            (.093,-.283,3.254),(.116,-.282,3.276),(.134,-.281,3.305),
            (.148,-.277,3.335),(.162,-.271,3.366),(.179,-.263,3.395),
            (.198,-.253,3.423),(.211,-.244,3.453),(.219,-.236,3.486),
            (.223,-.231,3.518)]
    path = [V((-u,v,w)) for u,v,w in reversed(half[1:])] + list(map(V,half))
    rows = []
    for i,p in enumerate(path):
        t = path[min(i+1,len(path)-1)] - path[max(0,i-1)]
        normal = V((t.z,0,-t.x)).normalized()
        for f,r in [(-.37,.033),(.37,.033),(.50,.026)]:
            if (not i and f<0) or (i==len(path)-1 and f>0):
                continue
            center = p+t*(f*.5)
            rows.append([center + r*(normal*cos(a)+V((0,1,0))*sin(a))
                         for a in (tau*j/8 for j in range(8))])
    _loft(h,'Jaw • rolled gilt trim','gold',rows,True)


def _mask(h):
    # A shallow wrap with cut-back temples. The nose, cheeks and mouth have
    # individual facet normals so each plane catches the key independently.
    sections = [(3.247,.084,-.273),(3.287,.115,-.303),(3.338,.134,-.315),
                (3.408,.160,-.307),(3.473,.191,-.291),(3.530,.210,-.275),
                (3.604,.220,-.273)]
    _loft(h,'Face • forged mask','silver',[
        [(k*r,v+dy,w) for k,dy in [(-1,.126),(-.930,.065),(-.68,.028),
            (-.36,.006),(0,0),(.36,.006),(.68,.028),(.930,.065),(1,.126)]]
        for w,r,v in sections])

    def facet(name, material, front, back=-.200, s=1):
        pts = [(s*u,v,w) for u,v,w in front]
        _loft(h,name,material,[pts,[(u,back,w) for u,v,w in pts]])

    for s in (-1,1):
        # The eye is round under the long hood. Its top is hidden by the brow.
        facet('Eye • recess','void',[
            (.013,-.289,3.562),(.074,-.292,3.591),(.204,-.253,3.586),
            (.192,-.250,3.532),(.140,-.274,3.497),(.057,-.296,3.499),
            (.024,-.296,3.514)],s=s)
        orb(h,'Eye • lens','ruby',(.106*s,-.286,3.542),(.045,.018,.043),14,6)
        facet('Eye • lower lid','silver',[
            (.020,-.315,3.531),(.073,-.306,3.515),(.142,-.289,3.518),
            (.201,-.257,3.540),(.180,-.266,3.492),(.074,-.309,3.477),
            (.032,-.315,3.491)],s=s)
        facet('Brow • upper ridge','silver',[
            (0,-.321,3.606),(.186,-.271,3.606),(.220,-.247,3.580),
            (.137,-.299,3.564),(.057,-.320,3.551),(0,-.325,3.532)],s=s)
        facet('Brow • temple','steel',[
            (.157,-.283,3.576),(.213,-.249,3.579),(.220,-.242,3.496),
            (.202,-.251,3.508),(.194,-.260,3.552)],s=s)
        facet('Cheek • malar plane','silver',[
            (.034,-.311,3.491),(.083,-.301,3.474),(.178,-.266,3.490),
            (.192,-.254,3.448),(.152,-.280,3.401),(.061,-.313,3.453)],s=s)
        facet('Cheek • lower plane','silver',[
            (.059,-.311,3.444),(.153,-.280,3.394),(.135,-.286,3.355),
            (.077,-.315,3.399)],s=s)
        facet('Nose • bridge','silver',[
            (0,-.326,3.553),(.022,-.317,3.560),(.035,-.321,3.462),
            (.083,-.319,3.395),(.052,-.344,3.410),(0,-.348,3.438)],s=s)
        facet('Nose • flare','steel',[
            (.020,-.317,3.518),(.034,-.313,3.493),(.085,-.319,3.392),
            (.050,-.340,3.416),(.030,-.326,3.470)],s=s)
        facet('Nose • vent','void',[
            (.014,-.346,3.407),(.030,-.345,3.415),(.052,-.338,3.397),
            (.021,-.346,3.396)],back=-.302,s=s)
    facet('Nose • tip','silver',[
        (0,-.348,3.440),(.026,-.348,3.427),(.014,-.346,3.393),
        (-.014,-.346,3.393),(-.026,-.348,3.427)])
    facet('Muzzle','silver',[
        (-.083,-.320,3.396),(.083,-.320,3.396),(.115,-.306,3.362),
        (.083,-.317,3.336),(-.083,-.317,3.336),(-.115,-.306,3.362)])
    facet('Mouth','void',[
        (-.068,-.322,3.336),(-.034,-.327,3.347),(.034,-.327,3.347),
        (.068,-.322,3.336),(.031,-.326,3.328),(-.031,-.326,3.328)])
    facet('Chin','silver',[
        (-.083,-.316,3.325),(-.038,-.332,3.329),(.038,-.332,3.329),
        (.083,-.316,3.325),(.065,-.320,3.280),(-.065,-.320,3.280)])


def head(p):
    h = joint(p,'Ape / head',xyz(0,0,3.17))
    _helmet(h)
    _mantle(h, abs(p['pivot'][1]) < .4)
    _mask(h)
    _jaw(h)

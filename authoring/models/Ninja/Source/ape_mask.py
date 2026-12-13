"""Red Ape's kabuto and forged face in standing coordinates.

The cap and its band ride the rotating crown spindle. The cheek guards,
jaw and face stay on the telescoping head, below the spindle parting line.
"""
from kit import *
from ape import xyz, drum, stamp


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
            [(r*sin(a), cy-d*cos(a), w) for a in (tau*i/36 for i in range(36))]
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
    base = 3.183 if sliding else 3.201
    drum(h,'Collar','wine',(0,seat,(base+3.228)/2),
         rim-.178 if sliding else rim-.294,3.228-base,'Z',24,.009,2,
         rim-.015 if sliding else rim-.143)
    armor = drum(h,'Collar • armor','red',(0,seat,3.222 if sliding else 3.256),
         rim+.003 if sliding else .192,.042,'Z',24,.008,1,rim-.024 if sliding else rim+.004)
    drum(h,'Head • neck','dark',(0,0,3.318),.219,.134,'Z',20)
    drum(h,'Head • temple seal','rubber',(0,0,3.581),.210,.049,'Z',24)

    if not sliding:
        # The Classic rim flares into the side guards. Turn the forward
        # lip down below the gold jaw instead of crossing the face.
        origin = V(h['pivot']) + armor.location
        for point in armor.data.vertices:
            offset = (point.co + origin).x + 1.98
            if offset < -.176:
                point.co.x += (-.176 - offset)*.93
        drum(h,'Collar • chin rest','red',(0,-.141,3.204),.142,.024,'Z',28,.005,2,.183)
        drum(h,'Collar • seat','wine',(0,0,3.211),.070,.024,'Z',20,.003)
    # Lacquered, flaring nape. Its inset lower return continues to the ears.
    rows = [(3.254,.360,.318),(3.278,.350,.312),(3.442,.299,.276),
            (3.471,.299,.276),(3.485,.295,.271),(3.601,.300,.279)]
    if sliding:
        rows[:2]=[(3.212,.360,.318),(3.255,.350,.312)]
        rows = [(w,min(r,.299),min(d,.268)) for w,r,d in rows]
    _loft(h,'Guard • nape','red',[
        [(r*sin(a), d*cos(a), z) for a in (-pi/2+i*pi/14 for i in range(15))]
        for z,r,d in rows], True)

    for s in (-1,1):
        # The leading arris sweeps back around the ridged mandible.
        def cheek(w, outer, inner, v):
            if sliding:
                outer = .316 if w<=3.24 else .288
                v += .054
            else:
                v += .030
            outline = [(inner,v), (outer-.020,v+.012), (outer,v+.041),
                       (outer,.104), (outer-.044,.169), (inner,.149)]
            return [(s*u,y,w) for u,y in outline]
        _loft(h,'Guard • cheek','red',[
            cheek(3.211 if sliding else 3.231,.375,.135,-.208), cheek(3.240 if sliding else 3.264,.374,.142,-.217),
            cheek(3.434,.311,.197,-.232), cheek(3.472,.308,.202,-.227),
            cheek(3.602,.308,.202,-.218)])
        stamp(h,'Guard • cheek return','wine',[(s*u,w) for u,w in
            [(.180,3.237),(.244,3.410),(.246,3.597),(.214,3.597),
             (.181,3.433),(.146,3.240)]],-.190,-.126,b=.005)
        stamp(h,'Guard • temple','red',[(s*u,w) for u,w in
            [(.250,3.428),(.308,3.446),(.315,3.598),(.252,3.598)]],
            -.208,-.045,b=.012)
        # Embossed flutes follow the flare of the side guard.
        a,b = (.311,.289) if sliding else (.367,.313)
        for y in (-.093,-.037,.019,.075):
            rod(h,'Guard • flute','red',xyz(s*a,y,3.251),
                xyz(s*b,y-.023,3.411),.011,8)


def _jaw(h):
    # Draw a compound curve beneath the chin, then up and back to the ears.
    # Each stepped ring has its own local frame perpendicular to the curve.
    half = [(0,-.267,3.251),(.031,-.265,3.251),(.062,-.260,3.254),
            (.088,-.250,3.263),(.112,-.241,3.281),(.131,-.235,3.305),
            (.147,-.230,3.334),(.163,-.222,3.362),(.179,-.212,3.391),
            (.195,-.199,3.420),(.207,-.186,3.450),(.215,-.178,3.480),
            (.220,-.173,3.512)]
    path = [V((-u,v,w)) for u,v,w in reversed(half[1:])] + list(map(V,half))
    rows = []
    tangents=[(path[min(i+1,len(path)-1)] - path[max(0,i-1)]).normalized() for i in range(len(path))]
    for i,p in enumerate(path):
        for f,r in [(-.48,.024),(-.37,.030),(-.24,.032),(.24,.032),(.37,.030),(.48,.024)]:
            if (not i and f<0) or (i==len(path)-1 and f>0):
                continue
            j=i+(1 if f>0 else -1)
            center=p.lerp(path[j],abs(f))
            # Continuous frames prevent neighboring raised rings from
            # passing through each other near the turns of the chin.
            t=tangents[i].lerp(tangents[j],abs(f)).normalized()
            normal=V((t.z,0,-t.x)).normalized()
            radial=t.cross(normal)
            rows.append([center + r*(normal*cos(a)+radial*sin(a))
                         for a in (tau*j/12 for j in range(12))])
    _loft(h,'Jaw • rolled gilt trim','gold',rows,True)


def _section(w,r,depths):
    # Cross sections wrap the mask around the cheekbones. Positive depth
    # runs towards the nose, with the outer stations returning to the ear.
    half=[(r*u,-d,w) for u,d in zip((0,.19,.40,.61,.78,.91,1),depths)]
    return [(-u,v,z) for u,v,z in reversed(half[1:])]+half


def _cheeks(h):
    # Convex chin, indented temples, and the undercut below the eye socket
    # share one continuous surface. Two tight courses form the cheek crease.
    sections = [
        (3.253,.079,[.258,.257,.254,.249,.238,.214,.138]),
        (3.275,.101,[.282,.281,.277,.266,.243,.210,.126]),
        (3.308,.125,[.294,.291,.281,.266,.239,.198,.124]),
        (3.339,.142,[.297,.295,.282,.256,.222,.191,.116]),
        (3.374,.157,[.294,.287,.271,.235,.214,.193,.117]),
        (3.405,.172,[.271,.262,.252,.235,.219,.187,.117]),
        (3.448,.193,[.263,.259,.258,.252,.232,.196,.119]),
        (3.465,.202,[.256,.257,.262,.260,.242,.202,.119]),
        (3.483,.210,[.247,.248,.255,.255,.238,.196,.119]),
        (3.492,.213,[.236,.239,.246,.242,.229,.192,.119]),
        (3.502,.214,[.211,.215,.221,.220,.213,.184,.119]),
        (3.511,.215,[.188,.187,.186,.181,.174,.162,.118]),
        (3.593,.226,[.182,.181,.180,.174,.168,.159,.117])]
    rows=[]
    for i,(w,r,depths) in enumerate(sections):
        row=_section(w,r,depths)
        if i in (4,5,6):
            # Oblique folds radiate out from the flared nasal wings.
            row=[(u,v,z + (.033-.065*abs(u)/r) * (.62 if i!=5 else 1))
                 for u,v,z in row]
        if i in (8,9,10,11):
            row=[(u,v,z+.022*(abs(u)/r)**3) for u,v,z in row]
        if i==5:
            # The chamfered cheek ridge dies out near the temples.
            for dz,d in [(-.006,.002),(-.003,.006),(.001,-.010),(.006,-.012),(.012,-.006)]:
                rows.append([(u,v+d*max(0,1-((abs(u)/r-.56)/.48)**2),z+dz)
                             for u,v,z in row])
        else:
            rows.append(row)
    _loft(h,'Face • cheeks','silver',rows,True)

    # The brow has a hollow underside and a rolled forward edge that casts
    # a shadow across both optical wells. The roots meet over the nasal keel.
    rail=[(0,.308,3.530),(.019,.306,3.534),(.049,.296,3.549),
          (.079,.286,3.559),(.109,.277,3.566),(.146,.261,3.569),
          (.176,.241,3.565),(.199,.218,3.556),(.211,.193,3.544),
          (.229,.156,3.529)]
    rail=[(-u,d,w) for u,d,w in reversed(rail[1:])]+rail
    _loft(h,'Brow • casting','silver',[
        [(u,-.134,w+.005),(u,-d+.033,w-.006),(u,-d+.013,w-.005),
         (u,-d+.003,w),(u,-d,w+.008),(u,-d+.006,w+.021),
         (u,-d+.015,3.600),(u,-d+.021,3.605),(u,-.132,3.605)]
        for u,d,w in rail],True)


def _optics(h):
    for s in (-1,1):
        # Recess the interior behind a curved, metallic orbital lip.
        path=[(.030,.243,3.516),(.048,.249,3.503),(.083,.255,3.496),
              (.111,.254,3.496),(.137,.248,3.501),(.166,.231,3.509),
              (.189,.210,3.521),(.202,.191,3.537),(.207,.175,3.559)]
        _loft(h,'Eye • cowl','silver',[
            [(s*u,-.137,w-.027),(s*u,-d+.013,w-.021),
             (s*u,-d,w-.007),(s*u,-d,w-.003),(s*u,-d+.005,w+.001),
             (s*u,-d+.020,w+.002),(s*u,-.136,w-.004)]
            for u,d,w in path],True)
        socket=[(.012,.217,3.549),(.030,.220,3.510),(.069,.223,3.482),
                (.135,.220,3.482),(.182,.202,3.492),(.216,.172,3.533),
                (.221,.160,3.583),(.113,.210,3.596),(.021,.216,3.578)]
        _loft(h,'Eye • well','void',[
            [(s*u,-d+off,w) for u,d,w in socket] for off in (0,.041)])
        # Concentric, parallel optical axes. The red lens is seated inside
        # the turned ferrule, behind both the brow and the lower eyelid.
        def turn(name,mat,contour):
            _loft(h,name,mat,[
                [(.102*s+r*cos(a),-d,3.531+r*sin(a))
                 for a in (tau*i/20 for i in range(20))]
                for r,d in contour], True)
        turn('Eye • bezel','black',[(.034,.202),(.034,.226),
             (.030,.233),(.026,.235),(.022,.232)])
        turn('Eye • optic','ruby',[(.021,.228),(.021,.234),
             (.018,.238),(.014,.241),(.008,.243),(.003,.244)])


def _nose(h):
    # Double ridge with a rising tip and inset triangular vents. The full
    # depth is confined to the center of the tapered wrist pocket.
    _loft(h,'Nose • bridge','silver',[
        _section(w,r,d) for w,r,d in [
        (3.387,.058,[.303,.302,.300,.297,.294,.277,.213]),
        (3.397,.077,[.326,.325,.321,.312,.302,.285,.212]),
        (3.409,.079,[.342,.341,.334,.326,.316,.300,.217]),
        (3.419,.070,[.348,.347,.341,.329,.312,.282,.216]),
        (3.433,.058,[.343,.342,.334,.313,.288,.261,.214]),
        (3.455,.044,[.329,.328,.318,.294,.266,.241,.210]),
        (3.494,.033,[.306,.304,.292,.271,.252,.231,.193]),
        (3.526,.032,[.294,.293,.288,.269,.247,.223,.180]),
        (3.549,.036,[.291,.291,.283,.270,.249,.226,.181]),
        (3.576,.032,[.278,.277,.271,.264,.247,.229,.181])]],True)
    for s in (-1,1):
        def vent(k,d):
            outline=[(.020,3.398),(.055,3.395),(.060,3.398),(.050,3.408),
                     (.032,3.418),(.027,3.417),(.018,3.404)]
            return [(s*(.038+(u-.038)*k),-d+.51*(u-.038)-.77*(w-3.404),
                     3.404+(w-3.404)*k) for u,w in outline]
        _loft(h,'Nose • rim','steel',[vent(1.32,.314),vent(1.18,.332),
               vent(1.07,.334),vent(.97,.334),vent(.87,.331)],True)
        _loft(h,'Nose • vent','void',[vent(.91,.327),vent(.91,.333)])


def _mouth(h):
    # Project the muzzle beyond the cheek fold and return both lips to
    # the corners. The dark opening is set in the gap between the rolls.
    _loft(h,'Muzzle • upper','silver',[
        _section(w,r,d) for w,r,d in [
        (3.341,.083,[.309,.310,.308,.301,.288,.272,.226]),
        (3.348,.087,[.321,.322,.320,.308,.289,.270,.222]),
        (3.356,.091,[.319,.322,.316,.304,.286,.264,.218]),
        (3.367,.092,[.306,.315,.311,.293,.271,.254,.224]),
        (3.389,.084,[.298,.308,.300,.289,.272,.257,.215]),
        (3.403,.068,[.295,.296,.291,.280,.268,.251,.217])]],True)
    corners=[(-.070,3.332),(-.050,3.341),(-.021,3.344),
             (.021,3.344),(.050,3.341),(.070,3.332),
             (.056,3.328),(.024,3.330),(-.024,3.330),(-.056,3.328)]
    _loft(h,'Mouth • opening','void',[
        [(u,-d+3.35*u*u,w) for u,w in corners] for d in (.307,.250)])
    _loft(h,'Chin • lower','silver',[
        _section(w,r,d) for w,r,d in [
        (3.269,.065,[.266,.264,.262,.257,.252,.242,.217]),
        (3.285,.075,[.302,.302,.296,.288,.278,.263,.202]),
        (3.296,.084,[.316,.315,.309,.295,.279,.255,.216]),
        (3.311,.080,[.306,.306,.301,.290,.271,.250,.212]),
        (3.322,.078,[.316,.316,.311,.299,.283,.259,.215]),
        (3.328,.079,[.319,.317,.313,.301,.282,.268,.224]),
        (3.332,.076,[.311,.311,.307,.301,.284,.270,.214])]],True)


def head(p):
    h = joint(p,'Ape / head',xyz(0,0,3.17))
    _helmet(h)
    _mantle(h, abs(p['pivot'][1]) < .4)
    _cheeks(h)
    _optics(h)
    _nose(h)
    _mouth(h)
    _jaw(h)

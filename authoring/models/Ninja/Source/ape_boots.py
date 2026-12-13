"""Ape greaves. The Achilles plates close around the Bear's shoulder stud."""
from kit import *
from ape import xyz, q, drum, stamp, profile
import edition

STANCE = 8.0
KNEE = 1.380


def _shin_height(w):
    # Inverse of the greave-only stock taper. Hinge parts use actual units.
    return w/.844 if edition.modern else w


def _axis(s):
    return .346*s*(.846 if edition.modern else 1.)


def shield(p, s):
    from ape_torso import coin

    # A rolled silver return surrounds the recessed horizontal fins. The
    # two ends of the casting follow the lower seal and the small top boss.
    outline = [
        (-.608,.419),(-.584,.284),(-.516,.166),(-.406,.071),
        (-.264,.026),(-.143,.021),(-.014,.048),(.101,.112),
        (.208,.232),(.287,.387),(.391,.704),(.485,1.080),
        (.505,1.222),(.478,1.348),(.432,1.418),(.347,1.484),
        (.240,1.517),(.123,1.501),(.017,1.444),(-.057,1.348),
        (-.202,1.143),(-.386,.892),(-.544,.672),(-.590,.576)]
    def panel(name, material, k, back, front, bevel=0):
        pts = [((v+.028)*k-.028, (w-.763)*k+.763) for v,w in outline]
        stamp(p, name, material, pts, *sorted((s*back,s*front)), 'X', bevel)
    panel('Epaulet • gasket','wine',1.021,.625,.673,.010)
    panel('Epaulet • flange','steel',1.003,.658,.704,.014)
    panel('Epaulet • rolled fairing','silver',.979,.689,.759,.026)
    louvre = [(-.436,.640),(.260,.630),(.387,1.145),(-.059,1.145)]
    stamp(p,'Flute bed','black',louvre,*sorted((s*.753,s*.766)),'X',.005)
    for i in range(8):
        z = .671 + .061*i
        # Slight rake to each vane catches light when inverted on the arm.
        a, b = -.431 + (z-.640)*.746, .257 + (z-.630)*.246
        stamp(p,'Pressed vane','silver',[(s*u,w+z) for u,w in (
            (.761,-.016),(.785,-.009),(.785,.007),(.761,.017))],a,b,'Y')
    for v,w,r in ((.212,1.288,.166), (.094,1.017,.089), (-.168,.461,.375)):
        drum(p,'Boss • seat','steel',(s*.774,v,w),r,.057,'X',24,.008)
        profile(p,'Boss • bead','silver',s*.789,v,w,
                [(r*.83,0),(r,0),(r,.010),(r*.96,.027),(r*.855,.027),(r*.83,.018)],
                'X',24,s)
        if r < .2:
            drum(p,'Boss • center','silver',(s*.809,v,w),r*.76,.028,'X',20,.008)
    coin(p,'Ape seal',s*.799,-.168,.461,.312,'X',s)


def heel(p, s):
    # The race is independent of the modern shell taper. Leave the bearing
    # radius, seam and recess depth identical in all three finishes.
    def arch(r):
        return [(s*(.009+r*sin(i*pi/10)),.620+r*cos(i*pi/10)) for i in range(11)]
    outline = arch(.174)+[(.009*s,.021),(.578*s,.021),(.648*s,.095),
                          (.648*s,1.002),(.578*s,1.071),(.009*s,1.071)]
    stamp(p,'Split socket','red',outline,.395,.567,b=.018)
    stamp(p,'Socket sleeve','dark',arch(.155)+arch(.207)[::-1],.418,.566)

    # The two flush half-doors run outboard along opposed guides. Behind
    # them the original fitted sleeve still accepts the full Bear pin.
    side = 'L' if s<0 else 'R'
    door = joint(p,'Ape / socket shutter '+side,xyz(s*.210,.570,.620),
                 shift=(0,-s*.210,0),interval=(.36,.70))
    def half(radius):
        return [(x+s*.210,w) for x,w in arch(radius)]
    stamp(door,'Rear gate • shoe','steel',half(.169),.568,.574,b=.002)
    stamp(door,'Rear gate • lid','red',half(.157),.573,.578,b=.002)
    for d in (-1,1):
        q(door,'Rear gate • runner','wine',(s*.247,.571,.620+d*.166),(.064,.006,.010))
        q(p,'Socket sleeve • rail','wine',(s*.159,.570,.620+d*.182),(.282,.014,.018),.003)
        q(p,'Socket sleeve • lip','red',(s*.159,.579,.620+d*.177),(.282,.006,.026),.001)
    q(door,'Rear gate • pull','wine',(s*.322,.579,.620),(.012,.004,.101),.002)

    # The tapered rear return clears the thigh at full flexion.
    for name, w, width, height in [('lamps',.933,.428,.212),('port',.258,.436,.281)]:
        q(p,'Split socket • '+name,'black',(s*.341,.565,w),(width,.010,height),.004)
    for a in (-1,1):
        x = (.343+a*.097) if not edition.modern else (.223 if a<0 else .426)
        for mat, name, radius, v in [('brass','bezel',.077,.571),('gold','lens',.063,.574)]:
            lens = drum(p,'Split socket • lamp '+name,mat,(s*x,v,.933),radius,.004,'Y',16)
            if edition.modern:
                for vert in lens.data.vertices:
                    vert.co.y *= .89 if a<0 else .89/.755
                    vert.co.z *= .89
    q(p,'Split socket • sill','steel',(s*.341,.570,.258),(.382,.004,.228))
    for a in (-1,1):
        q(p,'Split socket • ivory panel','white',(s*(.341+.091*a),.573,.258),(.161,.004,.193))
    q(p,'Split socket • lock','gold',(s*.341,.574,.258),(.039,.004,.211))


def greave(p,s,u):
    # The front face slopes back from the toe. Each layer of the inset
    # follows that angle so edging stays even all the way to the kneecap.
    # Return the top lip behind the point of the belt when the two boots
    # close to form the shoulder. The seal stays concentric with the bore.
    h = _shin_height
    edge = 1.085 if edition.modern else 1.060
    wall = [(-.587,.019),(.413,.019),(.413,h(edge-.071)),(.340,h(edge)),
            (0,h(edge)),(-.344,h(edge)),(-.587,.437)]
    stamp(p,'Scarlet greave','red',wall,*sorted((s*.014,s*.655)),'X',.038,2)
    q(p,'Greave • lip','red',(u,.015,h(edge-.009)),(.623,.731,h(.060)),.022,2)
    profile(p,'Travel seal','rubber',u,0,h(edge+.015),
            [(.263,h(-.012)),(.302,h(-.012)),(.302,h(.004)),(.294,h(.020)),
             (.271,h(.020)),(.263,h(.014))],'Z',24)

    def sloping(name,material,half,low,high,depth,thick,bev):
        def at(w):
            return -.587+.243*(w-.437)/(h(edge)-.437)-depth
        pts=[(at(low),low),(at(high),high),(at(high)+thick,high),(at(low)+thick,low)]
        stamp(p,'Shin • '+name,material,pts,u-half,u+half,'X',bev)
    sloping('recess','black',.224,.447,h(edge-.012),.021,.033,.012)
    sloping('gilt frame','gold',.151,.502,h(edge-.023),.031,.017,.006)
    sloping('reflector','white',.133,.522,h(edge-.030),.038,.012,.004)

    # The black toe has a short upright front edge and a long upper facet.
    toe = [(-.763,.014),(-.759,.196),(-.613,.394),(-.401,.394),(-.401,.014)]
    stamp(p,'Toe block','black',toe,u-.221,u+.221,'X',.022,2)
    q(p,'Toe • reveal','void',(u,-.586,.217),(.492,.024,.423),.011)
    q(p,'Toe • sole','rubber',(u,-.404,.019),(.456,.709,.056),.010)
    for j in range(3):
        q(p,'Tread','rubber',(u,.02+.16*j,.011),(.493,.079,.040),.006)
    drum(p,'Heel • inspection ring','wine',(s*.021,-.259,.293),.152,.036,'X',20,.005)
    drum(p,'Heel • service cover','steel',(s*.010,-.259,.293),.134,.016,'X',20,.006)

    # A rounded, raised patella sits on the mouth of the reflector. Keep
    # its swept heel forward of the thigh cylinder when the leg telescopes.
    def capsule(name, material, r, a, b, front, back, bevel):
        pts = [(u+r*cos(t),w+r*sin(t)) for w,j in ((b,0),(a,8))
               for t in [i*pi/8 for i in range(j,j+9)]]
        obj = stamp(p,'Shin • '+name,material,pts,front,back,b=bevel,seg=2)
        if name == 'kneecap':
            # Relieve the back of the cap to pass the skirt on retraction.
            for vertex,(_,w) in zip(list(obj.data.vertices)[len(pts):],pts):
                vertex.co.x -= .176*min(1,max(0,(w-1.186)/.298))
    # Rigid apron and front patella stay with the shin. Only the two
    # outer returns flank the descending hinge during compaction.
    capsule('kneecap','red',.193,1.059,1.488,-.642,-.326,.027)
    stamp(p,'Shin • patellar saddle','red',[(-.550,.952),(-.550,h(edge+.115)),
           (-.373,h(edge+.045)),(-.322,h(edge-.031)),(-.334,.934)],u-.112,u+.112,'X',.013)
    capsule('rolled rim','gold',.143,1.094,1.491,-.658,-.631,.008)
    capsule('slot','black',.124,1.094,1.491,-.664,-.653,.004)
    drum(p,'Shin • pin seat','brass',(u,-.670,1.095),.140,.023,'Y',24,.007)
    drum(p,'Shin • pin','gold',(u,-.688,1.095),.129,.034,'Y',24,.010,2)
    drum(p,'Shin • button','gold',(u,-.707,1.095),.103,.014,'Y',24,.006)


def sole(boot,s):
    # Cut the boot and the tread in bind space. Their landing planes become
    # horizontal as the angled hip opens. The bore and drum stay untouched.
    factor = tan(radians(STANCE))
    for ob in boot.children:
        if not ob.name.startswith(('Toe','Tread','Scarlet','Split socket')): continue
        center = Vector(boot['pivot'])+ob.location
        split = ob.name.startswith('Split socket')
        for point in ob.data.vertices:
            _,y,z = center+point.co
            w = 8.30-z
            if w >= .425: continue
            x = s*y
            span = .5925-x
            if edition.modern:
                if split:
                    x = x if x<=.31 else .31+.755*(x-.31)
                    span = .5925*.835-x
                else:
                    span *= .835/.844
            point.co.z -= factor*span*min(1,(.425-w)/.37)


def hinge(hip,knee,s,axis):
    """Cross-pin, fixed central eye and two cheeks on the sliding boot post."""
    from mechanical import ring
    u = _axis(s)
    unit = .895 if edition.modern else 1.
    # Compensate for the thigh stock dimensions in the Modern cut.
    def fixed(name,mat,v,w,r,length,ax='X'):
        if name=='eye':
            piece=ring(hip,'Femur • eye',mat,xyz(u,v,w),.065*unit,r,length,'Y',28)
        else:
            piece=drum(hip,'Femur • '+name,mat,(u,v,w),r,length,ax,28,.005)
        if edition.modern:
            origin=Vector(hip['pivot'])+piece.location
            for point in piece.data.vertices:
                x,y,z=point.co+origin
                point.co=Vector(((x+1.98)/.855-1.98,y/.846,z))-origin
        return piece

    # The upper pivot and silver leg share the thigh casting. Its
    # narrow neck stops above the slot swept out by the calf at 90°.
    fixed('eye','black',0,axis,.166*unit,.162*unit)
    fixed('throat','steel',0,axis+.204*unit,.124*unit,.096*unit,'Z')
    fixed('ferrule','dark',0,axis+.233*unit,.205*unit,.038*unit,'Z')
    r=.062*unit
    drum(knee,'Knee • spindle','steel',(u,0,axis),r,.339*unit,'X',24,.004)
    for a in (-1,1):
        def pos(d):
            return (u+a*d*unit,0,axis)
        # The two webs take the axle load straight into the sliding shoe.
        profile(knee,'Knee • trunnion','dark',*pos(.126),
                [(x*unit,y*unit)for x,y in ((.063,-.039),(.141,-.039),(.151,-.028),
                 (.151,.024),(.138,.037),(.063,.037))],'X',24,a)
        q(knee,'Knee • clevis','dark',(u+a*.121*unit,0,axis-.151*unit),
          (.068*unit,.176*unit,.164*unit),.016,2)
        drum(knee,'Knee • axle seat','brass',pos(.163),.105*unit,.013*unit,'X',24,.003)
        drum(knee,'Knee • cap','gold',pos(.172),.091*unit,.013*unit,'X',24,.004)
        drum(knee,'Knee • lock','dark',pos(.180),.055*unit,.009*unit,'X',8,.002)
        drum(knee,'Knee • bolt','steel',pos(.186),.039*unit,.008*unit,'X',6,.002)
    # A constant-section post remains engaged as the ankle retracts.
    lower = axis-.404
    upper = axis-.201*unit
    drum(knee,'Knee • post','rubber',(u,0,(lower+upper)/2),.210*unit,upper-lower,'Z',24,.010)
    for i in range(3):
        drum(knee,'Knee • gaiter','black',(u,0,upper-.028-.030*i),.228*unit,.021,'Z',24,.006)


def leg(root,s):
    side = 'L' if s<0 else 'R'
    shift = .502 if edition.modern else .675
    axis = KNEE-shift
    u = s*.346
    hip = joint(root,'Ape / hip '+side,xyz(.35*s,0,1.79),
                rot=(-s*STANCE,0,0),interval=(.04,.46))
    knee = joint(hip,'Ape / knee '+side,xyz(.35*s,0,axis))
    boot = joint(knee,'Ape / shin '+side,xyz(.35*s,0,KNEE),
                 shift=(0,0,shift),interval=(.31,.81))
    greave(boot,s,u)
    heel(boot,s)
    sole(boot,s)
    shield(boot,s)
    hinge(hip,knee,s,axis)

    # The lower silver sleeve terminates at the upper eye of the new knee.
    base = axis + (.208 if edition.modern else .228)
    drum(hip,'Satin piston','silver',(u,0,(base+1.300)/2),.326,1.300-base,'Z',24,.009)
    drum(hip,'Shrouded piston • joint','steel',(u,0,1.291),.333,.022,'Z',24)
    drum(hip,'Shrouded piston • upper','silver',(u,0,1.496),.337,.388,'Z',24,.007)
    drum(hip,'Upper leg collar','black',(u,-.013,1.695),.249,.138,'Z',24,.015,2)
    drum(hip,'Hip • bearing','rubber',(u,-.013,1.786),.197,.169,'Z',16,.010)
    drum(hip,'Hip pivot','dark',(u,.085,1.868),.064,.721,'Y',12)

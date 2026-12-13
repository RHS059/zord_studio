"""Ape greaves. The Achilles plates close around the Bear's shoulder stud."""
from kit import *
from ape import xyz, q, drum, stamp, profile
import edition

STANCE = 8.0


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
                          (.648*s,1.348),(.558*s,1.499),(.102*s,1.499),(.009*s,1.452)]
    stamp(p,'Split socket','red',outline,.395,.567,b=.018)
    stamp(p,'Socket sleeve','dark',arch(.155)+arch(.207)[::-1],.418,.576)

    # Flush paired lamps and split ivory access panels on the rear of the
    # suit. Both sit wholly outside the machined ring and below its lip.
    for name, w, width, height in [('lamps',1.190,.469,.304),('port',.258,.436,.281)]:
        q(p,'Split socket • '+name,'black',(s*.341,.565,w),(width,.010,height),.004)
    for a in (-1,1):
        # Pre-compensate for the tapered casting to keep the two lenses round.
        x = (.343 + a*.108) if not edition.modern else (.213 if a<0 else .440)
        for mat, name, radius, v in [('brass','bezel',.097,.571),('gold','lens',.080,.574)]:
            lens = drum(p,'Split socket • lamp '+name,mat,(s*x,v,1.190),radius,.004,'Y',16)
            if edition.modern:
                for vert in lens.data.vertices:
                    vert.co.y *= .74 if a<0 else .74/.755
                    vert.co.z *= .74/.59
    q(p,'Split socket • sill','steel',(s*.341,.570,.258),(.382,.004,.228))
    for a in (-1,1):
        q(p,'Split socket • ivory panel','white',(s*(.341+.091*a),.573,.258),(.161,.004,.193))
    q(p,'Split socket • lock','gold',(s*.341,.574,.258),(.039,.004,.211))


def greave(p,s,u):
    # The front face slopes back from the toe. Each layer of the inset
    # follows that angle so edging stays even all the way to the kneecap.
    # Return the top lip behind the point of the belt when the two boots
    # close to form the shoulder. The seal stays concentric with the bore.
    wall = [(-.587,.019),(.413,.019),(.413,1.468),(.329,1.492),
            (-.229,1.492),(-.363,1.402),(-.587,.437)]
    stamp(p,'Scarlet greave','red',wall,*sorted((s*.014,s*.655)),'X',.043,2)
    front = -.364 if edition.modern else -.291
    q(p,'Greave • lip','red',(u,(.392+front)/2,1.471),(.623,.392-front,.079),.026,2)
    profile(p,'Travel seal','rubber',u,-.013,1.505,
            [(.264,-.012),(.306,-.012),(.306,.004),(.294,.022),(.271,.022),(.264,.014)],
            'Z',24)

    def sloping(name,material,half,low,high,depth,thick,bev):
        def at(w):
            return -.587+.232*(w-.437)-depth
        pts=[(at(low),low),(at(high),high),(at(high)+thick,high),(at(low)+thick,low)]
        stamp(p,'Shin • '+name,material,pts,u-half,u+half,'X',bev)
    sloping('recess','black',.224,.447,1.228,.021,.033,.012)
    sloping('gilt frame','gold',.151,.502,1.101,.031,.017,.006)
    sloping('reflector','white',.133,.522,1.088,.038,.012,.004)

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
    capsule('kneecap','red',.193,1.119,1.488,-.642,-.338,.027)
    capsule('rolled rim','gold',.143,1.138,1.491,-.658,-.631,.008)
    capsule('slot','black',.124,1.138,1.491,-.664,-.653,.004)
    drum(p,'Shin • pin seat','brass',(u,-.670,1.141),.140,.023,'Y',24,.007)
    drum(p,'Shin • pin','gold',(u,-.688,1.141),.129,.034,'Y',24,.010,2)
    drum(p,'Shin • button','gold',(u,-.707,1.141),.103,.014,'Y',24,.006)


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


def leg(root,s):
    side = 'L' if s<0 else 'R'
    p = joint(root,'Ape / hip '+side,xyz(.35*s,0,1.79),rot=(-s*STANCE,0,0),interval=(.04,.46))
    boot = joint(p,'Ape / shin '+side,xyz(s*.35,0,1.38),
                 shift=(0,0,.502 if edition.modern else .675),interval=(.31,.81))
    u = s*.346
    greave(boot,s,u)
    heel(boot,s)
    sole(boot,s)
    shield(boot,s)

    # mechanical.arm turns these lands to final diameter and bores their
    # mating socket in the greave. Keep the guide inside even at full reach.
    base = .556 if edition.modern else .415
    drum(p,'Satin piston','silver',(u,-.013,(base+1.300)/2),.326,1.300-base,'Z',24,.009)
    drum(p,'Shrouded piston • joint','steel',(u,-.013,1.291),.333,.022,'Z',24)
    drum(p,'Shrouded piston • upper','silver',(u,-.013,1.496),.337,.388,'Z',24,.007)
    drum(p,'Upper leg collar','black',(u,-.013,1.695),.249,.138,'Z',24,.015,2)
    drum(p,'Hip • bearing','rubber',(u,-.013,1.786),.197,.169,'Z',16,.010)
    drum(p,'Hip pivot','dark',(u,.085,1.868),.064,.721,'Y',12)

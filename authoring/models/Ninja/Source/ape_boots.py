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
    crown=1.691 if edition.modern else 1.488
    capsule('kneecap','red',.193,1.059,crown,-.642,-.326,.027)
    # A curved saddle returns the patella over the hinge. Its inner face
    # clears the silver cylinder, even when the upper leg is fully nested.
    edge_rows = [(.954,.129,-.510,-.284), (1.087,.167,-.528,-.281),
                 (1.198,.164,-.534,-.285), (1.302,.155,-.541,-.298),
                 (1.368,.123,-.562,-.341)]
    vertices=[]
    for height,width,front,back in edge_rows:
        z=h(height)
        lip=front if edition.modern else front-.046
        for x in (-1.,-.75,0.,.75,1.):
            vertices.append(xyz(u+x*width,lip+.029*x*x,z))
        for x in (1.,.75,0.,-.75,-1.):
            r=back-.022 if not edition.modern else back/.716
            vertices.append(xyz(u+x*width,r+.041*x*x,z))
    faces=[tuple(range(9,-1,-1)),tuple(range(len(vertices)-10,len(vertices)))]
    for j in range(0,len(vertices)-10,10):
        for i in range(10):
            a=j+i;b=j+(i+1)%10
            faces.append((a,b,b+10,a+10))
    mesh(p,'Shin • patellar saddle','red',vertices,faces,.014,2)
    capsule('rolled rim','gold',.143,1.094,crown+.003,-.658,-.631,.008)
    capsule('slot','black',.124,1.094,crown+.003,-.664,-.653,.004)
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


# The Master elbow's .160 link is enlarged around its centre to .216.
# Turn it around the leg's vertical axis. The knee now folds toward
# the heel and the slotted faces still sit on the two transverse cheeks.
KNEE_SCALE = 1.35


def hinge(hip,s,axis):
    from master_elbow import cartridge, HALF_SPAN
    from ape_sockets import shells
    side = 'L' if s<0 else 'R'
    u = _axis(s)
    k = .883 if edition.modern else .985
    before = set(hip.children_recursive)
    knee, lower = cartridge(hip,u,0,axis,k,'Ape / knee '+side,
                            'Ape / knee lower '+side)
    shells(hip,lower,u,0,k,axis+HALF_SPAN,axis-HALF_SPAN)
    # A solid shank seats each white key in its dark socket. The upper
    # locking shoe meets the silver thigh. The lower one carries the ram.
    for joint_part,sign,depth in [(hip,1,.209),(lower,-1,.191)]:
        drum(joint_part,'Knee • arbor','steel',(u,0,axis+sign*(.144+depth)*.5),
             .036*k,depth-.144,'Z',16)
        for wall in (-1,1):
            shape=[(u+wall*x*k,y*k) for x,y in [
                (.052,-.010),(.067,-.020),(.109,-.020),
                (.109,.020),(.067,.020),(.052,.010)]]
            stamp(joint_part,'Knee • key','black',shape,
                  *sorted((axis+sign*.149,axis+sign*.166)),'Z')

    # Bake the installation into vertices and pin positions, never into
    # animated scales. The same rigid frame is used in Blender and the GLB.
    center=V(xyz(u,0,axis))
    scale=Matrix.Diagonal(V((-KNEE_SCALE,-KNEE_SCALE,KNEE_SCALE)))
    def installed(p):
        return center+scale@(p-center)
    members=[o for o in hip.children_recursive if o not in before and o.type=='MESH']
    origins={part:V(part.parent['pivot'])+part.location for part in members}
    for pin in (knee,lower):
        pin['pivot']=list(installed(V(pin['pivot'])))
        pin.location=V(pin['pivot'])-V(pin.parent['pivot'])
        pin['rest']=list(pin.location)
    for part in members:
        part.location=installed(origins[part])-V(part.parent['pivot'])
        for vertex in part.data.vertices:
            vertex.co=scale@vertex.co
        for modifier in part.modifiers:
            if modifier.type=='BEVEL':modifier.width*=KNEE_SCALE
        if part.name.startswith('Master • keyed insert'):
            part.data.materials[0]=material('dark')
        if part.name.startswith(('Bicep socket','Bracer socket')):
            part.name='Knee • socket'

    # A two-step rolled return covers the joint and seals the leg sleeve.
    # It is smaller than the through-bore of the sliding boot.
    unit=.89 if edition.modern else 1.
    # This front apron travels with the double hinge. It shields both
    # keyways while leaving the side service caps and the bend unobstructed.
    apron=[(-.187,0),(-.177,.070),(-.146,.119),(-.088,.145),
           (-.070,.096),(-.067,.034)]
    path=apron+[ (x,-z) for x,z in reversed(apron[1:]) ]
    stamp(knee,'Knee • shield','black',[(x*unit,axis+z) for x,z in path],
          u-.119*unit,u+.119*unit,'X',.014,2)
    # Side cheeks meet the rolled sockets and overlap the end of the
    # double link. Their scalloped inner edges expose the service caps.
    for mount,sign in ((hip,1),(lower,-1)):
        cheek=[(-.126,.182),(-.102,.212),(-.042,.231),(.046,.224),
               (.084,.196),(.110,.119),(.084,.074),(.023,.070),
               (-.019,.062),(-.062,.037),(-.102,.034),(-.126,.077)]
        for face in (-1,1):
            stamp(mount,'Knee • cheek','black',
                  [(v*unit,axis+sign*h) for v,h in cheek],
                  *sorted((u+face*.167*unit,u+face*.188*unit)),'X',.007)

    def ring(parent,name,mat,sign,section):
        profile(parent,'Knee • '+name,mat,u,0,axis,
                [(r*unit,d) for r,d in section],'Z',24,sign)
    ring(hip,'thigh socket','dark',1,[
        (.136,.238),(.173,.238),(.186,.249),(.200,.276),(.218,.286),
        (.218,.316),(.004,.316),(.004,.282),(.136,.282)])
    ring(hip,'sleeve band','steel',1,[
        (.203,.287),(.221,.287),(.229,.294),(.229,.314),(.202,.314)])
    ring(lower,'lower socket','dark',-1,[
        (.137,.214),(.173,.214),(.191,.224),(.210,.251),(.210,.273),
        (.004,.273),(.004,.258),(.137,.258)])
    drum(lower,'Knee • piston','black',(u,0,axis-.338),.219*unit,.159,'Z',24,.007)
    for i in range(3):
        ring(lower,'gaiter','rubber',-1,[
            (.205,.271+i*.030),(.229,.271+i*.030),(.231,.275+i*.030),
            (.231,.289+i*.030),(.228,.292+i*.030),(.205,.292+i*.030)])

    # These pre-fitted parts already match the receiving piston.
    for part in hip.children:
        if part not in before and part.type=='MESH':part['hip_stock']=True
    return lower


def leg(root,s):
    from ape_hips import hip_joint, upper_thigh
    side = 'L' if s<0 else 'R'
    shift = .502 if edition.modern else .675
    axis = KNEE-shift
    u = s*.346
    hip = hip_joint(root,s,STANCE)
    lower = hinge(hip,s,axis)
    boot = joint(lower,'Ape / shin '+side,xyz(_axis(s),0,KNEE),
                 shift=(0,0,shift),interval=(.31,.81))
    greave(boot,s,u)
    heel(boot,s)
    sole(boot,s)
    shield(boot,s)
    base = axis+.303
    drum(hip,'Satin piston','silver',(u,0,(base+1.300)/2),.326,1.300-base,'Z',24,.009)
    drum(hip,'Shrouded piston • joint','steel',(u,0,1.291),.333,.022,'Z',24)
    upper_thigh(hip,s)

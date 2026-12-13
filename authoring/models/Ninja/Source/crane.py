"""Crane • articulated flight deck and crown.

Dimensions derived from the frontal 081450 and the 082011 hinge study.
+Z is height above the Bear's dorsal seating surface.
"""
from kit import *
import neck as head_mount

def build(premium=False):
    datum=head_mount.RIM
    def xyz(p):return (p[0],p[1],datum+p[2])
    root=joint(None,'Crane',xyz((0,0,0)))
    def hull(p,name,m,sections,b=.003,seg=1,smooth=False):
        """Bridge successive planar wire contours in authoring space."""
        k=len(sections[0]); L=k*(len(sections)-1)
        assert all(len(s)==k for s in sections)
        faces=[tuple(reversed(range(k))),tuple(range(L,L+k))]
        for i in range(L):
            j=i+1 if (i+1)%k else i+1-k
            faces.append((i,j,j+k,i+k))
        return mesh(p,name,m,[xyz(v) for s in sections for v in s],faces,b,seg,smooth)
    def plate(p,n,m,pts,vec,b=0,seg=1):
        return hull(p,n,m,[pts,[tuple(Vector(q)+Vector(vec)) for q in pts]],b,seg)
    def body(p,n,m,pts,x0,x1,b=0,seg=1):
        return prism(p,n,m,[(y,datum+z) for y,z in pts],x0,x1,'X',b,seg)
    def box3(p,n,m,c,s,b=.004,seg=1,rot=(0,0,0)):
        return box(p,n,m,xyz(c),s,b,seg,rot)
    def pin(p,n,m,c,r,d,axis='Y',v=16,b=0,seg=1,r2=None):
        return cyl(p,n,m,xyz(c),r,d,axis,v,b,seg,r2)
    # The front face retracts under the flight helmet as the bill swings out.
    face=joint(root,'Visor slide',xyz((0,-.57,.445)), shift=(0,.55,0),interval=(.78,.995))
    neck=joint(root,'Neck cam',xyz((0,-.539,.584)),rot=(146,0,0),interval=(.16,.80))
    bill=joint(neck,'Bill swivel',xyz((0,-.015,1.25)),rot=(-132,0,0),interval=(.05,.707))
    # The lower shell is an open skirt. A narrow aft rib carries the latch.
    box3(root,'Crown clasp','black',(0,.572,.078),(.234,.173,.144),.015)
    box3(root,'Latch guard','rubber',(0,.621,.145),(.126,.087,.067),.009)
    body(root,'Rear shell','white',[(.419,.057),(.272,.245),(.228,.456),(.242,.553),(.582,.553),(.588,.098),(.555,.057)],-.323,.323,.014,2)
    # Skull below the crest. Center channel leaves room for neck and face.
    body(root,'Dorsal chassis','white',[(-.259,.55),(-.12,.61),(.235,.768),(.573,.61),(.588,.203),(.392,.195),(.274,.248),(.229,.55)],-.275,.275,.014,2)

    # The moving plate keeps a slim rear edge on the guides. Its upper
    # corners recline below the crown as the gold chin turns out in front.
    def rim(back,mid):
        lip=[(.238,.511,-.485),(.226,.429,-.51),(.219,.296,-.588),
             (.18,.183,-.606),(.139,.102,-.625),(.085,.055,-.628)]
        def point(x,z,y):
            if back:return (x*.965,-.411,.30+(z-.30)*.966)
            if mid:return (x*1.022,y+.068,.30+(z-.30)*1.037)
            return (x,y,z)
        half=[point(*row) for row in lip]
        return half+[(-x,y,z) for x,y,z in reversed(half)]
    hull(face,'Mask frame','gold',[rim(True,False),rim(False,True),rim(False,False)],.007,2)
    # Swept visor, cast silver brow and recessed ruby lenses. The inner
    # corners of the lenses sit in the shadow of a raised nasal ridge.
    def lensY(x):return -.587+.288*abs(x)
    apertures=[(-.239,.508),(0,.515),(.239,.508),(.225,.394),
               (.175,.354),(0,.371),(-.175,.354),(-.225,.394)]
    hull(face,'Visor gasket','void',[[(x,-.447,z) for x,z in apertures],
         [(x,lensY(x)+.031,z) for x,z in apertures]],.005,1)
    def nose(z,width,edge,tip):
        return [(-width,-.485,z),(-width,edge,z),(0,tip,z),(width,edge,z),(width,-.485,z)]
    hull(face,'Nose bridge','silver',[nose(.513,.087,-.551,-.588),nose(.463,.041,-.568,-.61),nose(.407,.012,-.585,-.646)],.002)
    for hand in (-1,1):
        def lensloop(d):
            return [(hand*x,lensY(x)+d,z) for x,z in [(.022,.458),(.113,.503),(.237,.49),(.191,.433),(.14,.417),(.052,.43)]]
        hull(face,'Ruby lens frame','wine',[lensloop(.037),lensloop(0)],.006,1)
        if not premium:ball(face,'Optic','ruby',xyz((hand*.128,lensY(.128)-.004,.461)),(.173,.038,.054),14,7,(0,-hand*3,hand*16))
    # A central keel and two inclined cheek planes break the silhouette
    # from three-quarter view. The lower jaw tucks in below the second V.
    rows=[(.417,.026,-.58,-.655),(.401,.146,-.667,-.744),
          (.37,.209,-.678,-.754),(.285,.191,-.683,-.751),
          (.203,.151,-.666,-.748),(.134,.104,-.659,-.734),(.098,.064,-.645,-.726)]
    def section(row):
        z,x,y,w=row
        return [(-x,-.498,z),(-x,y,z),(-.65*x,w+(y-w)*.555,z),(0,w,z),
                (.65*x,w+(y-w)*.555,z),(x,y,z),(x,-.498,z)]
    hull(face,'Porcelain guard','white',[section(r) for r in rows],.004,1)
    def maskY(x,z):
        for r,t in zip(rows,rows[1:]):
            if r[0]>=z>=t[0]:
                a=(r[0]-z)/(r[0]-t[0])
                _,width,y,w=[u+(v-u)*a for u,v in zip(r,t)]
                ratio=abs(x)/width
                k=ratio*.555/.65 if ratio<=.65 else .555+(ratio-.65)*.445/.35
                return w+(y-w)*k
        return -.68
    # Twin V inlays share the jaw's two facets. Each arm wraps around
    # the change of plane and sinks through the surface at its outer tips.
    for i,(z0,L) in enumerate([(.384,.146),(.283,.129)]):
        for hand in (-1,1):
            def row(t):
                xt=L*t;zt=z0-.055+.057*t
                xb=L*t*.737;zb=z0-.117+.079*t
                return [(hand*xt,maskY(xt,zt)+.025,zt),(hand*xt,maskY(xt,zt)-.014,zt),
                        (hand*xb,maskY(xb,zb)-.014,zb),(hand*xb,maskY(xb,zb)+.025,zb)]
            hull(face,'Chevron '+str(i+1),'gold',[row(t) for t in (0,.62,.84,1)],.002)
    def chin(z,x,b,fall):
        return [(-x,-.507,z),(-x,b+fall,z),(0,b,z),(x,b+fall,z),(x,-.507,z)]
    hull(face,'Chin guard','gold',[chin(.053,.073,-.635,.023),chin(.082,.091,-.723,.052),chin(.117,.106,-.745,.088)],.005)
    # Fixed flanking helmet shells. A split along each swept section is the
    # clearance slot for the retractable wing.
    for s,name in [(-1,'Port'),(1,'Starboard')]:
        def xz(p,n,m,pts,y0,y1,b=.003,seg=1):
            return prism(p,n,m,[(s*x,datum+z) for x,z in pts],y0,y1,'Y',b,seg)
        def xy(p,n,m,pts,z0,z1,b=.003,seg=1):
            return prism(p,n,m,[(s*x,y) for x,y in pts],datum+z0,datum+z1,'Z',b,seg)
        def octet(ys):return [(s*x,y,z) for x,y,z in ys]
        def span(rows):return [[(s*x,y,z) for x,z in loop] for y,loop in rows]
        # Lower spar bevels run continuously along the bird's body.
        hull(root,name+' keel','white',span([
            (-.475,[(.282,.292),(.752,.292),(.726,.127),(.421,.052),(.362,.063)]),
            (-.355,[(.282,.292),(.783,.292),(.738,.112),(.434,.044),(.366,.044)]),
            (.494,[(.282,.292),(.783,.292),(.73,.102),(.424,.049),(.359,.052)]),
            (.623,[(.282,.292),(.723,.292),(.659,.131),(.408,.053),(.326,.06)])
        ]),.009,2)
        # Brow rises to a central white ridge, stepped behind it into the louvre panel.
        hull(root,name+' swept mantle','white',span([
            (-.469,[(.302,.389),(.781,.389),(.781,.46),(.417,.606),(.126,.638),(.126,.535),(.302,.535)]),
            (-.293,[(.302,.389),(.781,.389),(.781,.46),(.417,.61),(.126,.791),(.126,.535),(.302,.535)]),
            (-.036,[(.302,.389),(.781,.389),(.781,.46),(.417,.61),(.126,.949),(.126,.535),(.302,.535)]),
            (.245,[(.302,.389),(.781,.389),(.781,.46),(.417,.61),(.126,.949),(.126,.535),(.302,.535)]),
            (.595,[(.302,.389),(.781,.389),(.781,.46),(.417,.61),(.126,.69),(.126,.535),(.302,.535)])
        ]),.009,2)
        # Rear shoulder vent ribbing follows the slope of the top panel.
        plate(root,'Vent well','black',octet([(.422,.286,.612),(.778,.286,.465),(.778,.588,.465),(.422,.588,.612)]),(0,0,-.021),.005)
        for t in range(7):
            box3(root,'Vent vane','dark',(s*.598,.308+.043*t,.542),(.375,.026,.023),0,1,(0,s*22.4,0))
        # White leading edge block and silver/charcoal inlays.
        p=[(.272,.141),(.312,.521),(.448,.59),(.777,.456),(.777,.21),(.412,.103)]
        xz(root,'Wing root', 'white',p,-.536,-.445,.008,2)
        upper=[(.47,.548),(.735,.436),(.735,.374),(.575,.385)]
        lower=[(.461,.174),(.735,.255),(.735,.341),(.575,.348)]
        for i,profile in enumerate([upper,lower]):
            cx=sum(q[0] for q in profile)*.25;cz=sum(q[1] for q in profile)*.25
            larger=[(cx+(x-cx)*1.105,cz+(z-cz)*1.13) for x,z in profile]
            xz(root,'Vent escutcheon','silver',larger,-.548,-.52,.005)
            xz(root,'Wing inlet','dark',profile,-.553,-.539,.002)
            xz(root,'Inlet shadow','rubber',[(cx+(x-cx)*.885,cz+(z-cz)*.87) for x,z in profile],-.555,-.548,.002)
        # Faceted cheek shell, paired circular sockets.
        hull(root,'Cheek fairing','white',[
          octet([(.255,-.48,.038),(.388,-.48,.038),(.551,-.48,.358),(.446,-.48,.499),(.255,-.48,.49)]),
          octet([(.26,-.683,.048),(.392,-.683,.048),(.505,-.592,.353),(.432,-.615,.466),(.255,-.67,.451)])],.009,2)
        xz(root,'Receiver collar','white',[(.255,.042),(.276,.357),(.329,.38),(.41,.203),(.414,.087),(.383,.032),(.302,.017)],-.706,-.392,.013,2)
        xz(root,'Receiver insert','dark',[(.281,.086),(.287,.355),(.321,.355),(.395,.163),(.395,.083)],-.713,-.677,.006)
        xz(root,'Receiver silver wedge','silver',[(.301,.222),(.302,.336),(.312,.336),(.362,.222)],-.717,-.706,.002)
        xz(root,'Receiver lower wedge','steel',[(.296,.173),(.297,.206),(.365,.206),(.385,.173)],-.718,-.706,.002)
        pin(root,'Concentric housing','steel',(s*.337,-.71,.112),.073,.028,'Y',16,.006)
        pin(root,'Silver socket','silver',(s*.337,-.727,.112),.064,.018,'Y',16,.005)
        pin(root,'Socket recess','rubber',(s*.337,-.737,.112),.045,.008,'Y',14,0)
        pin(root,'Socket floor','dark',(s*.337,-.74,.112),.026,.006,'Y',12,0)
        # Airfoil pivots in the horizontal slot.
        wing=joint(root,name+' sweep',xyz((s*.615,-.293,.34)),rot=(0,0,-s*90),interval=(.00,.49))
        pin(wing,name+' pivot','silver',(s*.615,-.293,.34), .072,.083,'Z',12,0)
        pin(wing,name+' hinge','steel',(s*.615,-.293,.34),.088,.082,'Z',14,.003)
        def vane(vs):
            # points provided as deployed planform, then wrapped about the hinge
            return [(.615-(y+.293),-.293+x-.615) for x,y in vs]
        foil=vane([(.538,-.347),(.603,-.387),(.936,-.387),(1.537,-.063),(1.541,-.013),(.593,-.127),(.535,-.176)])
        xy(wing,name+' feather','white',foil,.305,.375,.009,2)
        # Embossed edge in pearl white along the leading spar.
        xy(wing,'Leading spar','white',vane([(.765,-.371),(.939,-.371),(1.475,-.08),(1.431,-.085),(.935,-.349),(.765,-.349)]),.365,.38,.002)
        # Shaft pillars in the internal armature, clear of the folded feathers.
        box3(root,'Wing stay','white',(s*.306,.122,.39),(.043,.925,.48),.014,2)
        # Mask carriage runs in guides beneath each wing.
        box3(face,'Carriage shoe','steel',(s*.202,-.52,.235),(.082,.078,.017),.004)
        for h in [.199,.271]:
            box3(root,'Slide rail','dark',(s*.269,-.17,h),(.066,.815,.029),.003)
        def browpanel(d):
            return octet([(.13,-.756+d,.555+(.011 if premium else 0)),(.428,-.583+d,.48+(.011 if premium else 0)),(.428,-.583+d,.619),(.13,-.756+d,.704)])
        hull(root,'Brow recess','brass',[browpanel(-.011),browpanel(.172)],.008)
        hull(root,'Gilt frieze','gold',[browpanel(-.028),browpanel(.015)],.007,2)
        for x in [.209,.345]:
            y=-.756+.581*(x-.13)-.029
            z=.629-.276*(x-.13)
            rod(root,'Gold mount','brass',xyz((s*x,y+.044,z)),xyz((s*(x+.014),y-.024,z)),.055,14,.003)
            rod(root,'Crown boss','gold',xyz((s*(x+.009),y-.018,z)),xyz((s*(x+.023),y-.043,z)),.05,14,.003,.034)
        # Aft shoulder seam and latch keeper
        box3(root,'Exhaust strap','white',(s*.249,.609,.463),(.121,.029,.302),.009)
        pin(root,'Service port','steel',(s*.249,.629,.56),.041,.012,'Y',12)
        pin(root,'Flush plug','dark',(s*.249,.638,.56),.025,.008,'Y',10)
    # Stern rises into the white half of the bird head.
    body(root,'Aft superstructure','white',[(-.053,.855),(-.042,.949),(.282,.949),(.617,.706),(.617,.467),(.474,.438)],-.179,.179,.009)
    body(root,'Red tail fin','red',[(-.05,.931),(.077,1.186),(.278,1.186),(.278,.93)],-.101,.101,.006,2)
    body(root,'Tail blade','white',[(.069,1.178),(.194,1.413),(.565,1.413),(.565,1.295),(.369,1.178)],-.191,.191,.017,2)
    box3(root,'Tail lacquer','red',(0,.38,1.415),(.327,.307,.012),.005)
    # Solar inlays exposed on the fin when the beak is deployed
    plate(root,'Cockpit pane','dark',[(-.16,.068,1.201),(.16,.068,1.201),(.16,.168,1.385),(-.16,.168,1.385)],(0,.019,0),.004)
    plate(root,'Tail flash','white',[(-.076,-.047,.958),(.076,-.047,.958),(.076,.061,1.171),(-.076,.061,1.171)],(0,.01,0),.003)
    for u in [.112,.727]:
        box3(root,'Tail register','dark',(0,-.049+.108*u,.957+.213*u),(.15,.012,.022),.002,1,(-27,0,0))
    # Aft grille is flush with the central chamfer
    body(root,'Rear grille','white',[(.29,.94),(.62,.706),(.62,.33),(.54,.33)],-.173,.173,.008)
    for i in range(3):
        box3(root,'Duct','rubber',(0,.624,.41+i*.108),(.279,.016,.053),.006)
    # A second color key in the runway under the stowed neck.
    body(root,'Runway','white',[(-.409,.649),(-.407,.699),(-.187,.877),(-.038,.944),(.066,.942),(.013,.64)],-.13,.13,.009)
    plate(root,'Dorsal stripe','red',[(-.086,-.394,.718),(.086,-.394,.718),(.086,-.184,.89),(-.086,-.184,.89)],(0,.018,-.013),.002)
    plate(root,'Dorsal pinstripe','white',[(-.062,-.36,.752),(.062,-.36,.752),(.062,-.214,.871),(-.062,-.214,.871)],(0,.01,-.009))
    plate(root,'Dorsal inlay','red',[(-.043,-.339,.773),(.043,-.339,.773),(.043,-.234,.858),(-.043,-.234,.858)],(0,.008,-.009))
    for x in [-.062,-.031,0,.031,.062]:
        box3(root,'Intake slot','steel',(x,-.409,.678),(.012,.018,.027),0)
    # Sloping red neck and center brow travel as one unit.
    body(neck,'Throat','red',[(-.749,.6),(-.222,1.172),(-.087,1.315),(.03,1.288),(.04,1.195),(-.089,.964),(-.207,.912),(-.42,.743),(-.525,.547),(-.646,.554)],-.104,.104,.009,2)
    # Pins are captive inside their cheek recesses.
    pin(neck,'Neck axle','steel',(0,-.539,.584),.036,.258,'X',14,0)
    pin(neck,'Bill axle','steel',(0,-.015,1.25),.049,.218,'X',14,0)
    box3(neck,'Diadem seat','brass',(0,-.708,.63),(.243,.155,.145),.008)
    box3(neck,'Diadem','gold',(0,-.782,.63),(.247,.045,.142),.009,2)
    pin(neck,'Seal bezel','brass',(0,-.807,.631),.057,.013,'Y',16,.002)
    pin(neck,'Solar seal','gold',(0,-.82,.631),.039,.022,'Y',16,.003,1,.053)
    # Tapered bill with faceted lower keel and split ruby inlays.
    def profile(y,w,zl,zu,cut):
        return [(-w,y,zu),(w,y,zu),(w,y,zl+cut),(.67*w,y,zl),(-.67*w,y,zl),(-w,y,zl+cut)]
    # Underside U-channel lets the neck pass between the bill's two cheeks.
    outline=profile(-.599,.03,1.352,1.401,.009)
    for y,w,zl,zu,cut in [(-.218,.144,1.224,1.407,.04),(-.087,.182,1.181,1.409,.05),(.047,.186,1.181,1.409,.051)]:
        section=[(-w,zu),(w,zu),(w,zl+cut),(.832*w,zl),(.111,zl),(.111,1.379),(-.111,1.379),(-.111,zl),(-.832*w,zl),(-w,zl+cut)]
        outline.extend([(x,y+(.483*(z-1.181) if y>0 else 0),z) for x,z in section])
    links=[tuple(range(6)),tuple(range(26,36)),(10,11,12,13),(3,9,10,13,14,4)]
    for j in [0,1,2,4,5]:
        i=(j+1)%6
        links.append((j,i,6+i+(4 if i>3 else 0),6+j+(4 if j>3 else 0)))
    for row in [6,16]:
        for j in range(10):
            i=(j+1)%10
            links.append((row+j,row+i,row+i+10,row+j+10))
    mesh(bill,'Bill','white',[xyz(q) for q in outline],links,.005,2)

    plate(bill,'Red crown','red',[(-.021,-.546,1.404),(.021,-.546,1.404),(.148,.127,1.414),(-.148,.127,1.414)],(0,0,-.013),.003)
    for s in (-1,1):
        def eye(profile,depth,m,n):
            def span(y):return s*(min(.182,.03+.297*(y+.599))+depth)
            plate(bill,n,m,[(span(y),y,z) for y,z in profile],(-s*.014,0,0),.002)
        eye([(-.258,1.366),(-.028,1.394),(-.058,1.342),(-.118,1.302),(-.19,1.317)],.009,'void','Gaze')
        eye([(-.222,1.358),(-.055,1.379),(-.076,1.348),(-.12,1.319),(-.182,1.333)],.013,'ruby','Scarlet iris')
        pin(bill,'Bill collar','steel',(s*.185,-.015,1.25),.046,.012,'X',14,.003)
        pin(bill,'Hinge cap','silver',(s*.192,-.015,1.25),.036,.012,'X',14,.003)
    # The porcelain mask was lengthened through the cheeks, with a shorter
    # rear overhang. A relieved bevel on the underside clears the bearing.
    if premium:
        for s in (-1,1):
            # Fine brushed nickel edging on the white wing, parallel to the airfoil.
            def inset(title,profile,y0,y1,mat):
                prism(root,title,mat,[(s*x,datum+z) for x,z in profile],y0,y1,'Y',.002)
            inset('Leading reveal',[(.458,.588),(.762,.462),(.777,.437),(.739,.446),(.448,.564)],-.55,-.535,'steel')
            inset('Wingtip fillet',[(.445,.14),(.763,.223),(.752,.203),(.474,.119)],-.549,-.535,'gold')
            for h in range(3):
                x=.578+h*.048
                inset('Recess fin',[(x,.323),(x+.014,.322),(x+.014,.243+h*.014),(x,.241+h*.014)],-.56,-.549,'dark')
            # Narrow red optics seated in a sharply cut bezel.
            for material,fac,offset in [('void',1.12,.005),('ruby',1,.013),('red',.69,.016)]:
                line=[(.023,.46),(.117,.495),(.233,.502),(.202,.449),(.132,.422),(.055,.434)]
                pts=[(s*(.129+(x-.129)*fac),lensY(.129+(x-.129)*fac)-offset,.459+(z-.459)*fac) for x,z in line]
                plate(face,'Cut lens',material,pts,(0,.017,0),.002)
            plate(neck,'Lacquer line','wine',[(s*.073,-.609,.751),(s*.083,-.593,.77),(s*.082,-.251,1.138),(s*.065,-.263,1.117)],(0,.022,0),.001)
            inset('Chasing',[(.309,.355),(.324,.365),(.366,.236),(.353,.236)],-.722,-.689,'gold')
            pin(root,'Axle stud','gold',(s*.337,-.743,.112),.015,.012,'Y',10)
    def shell(co):
        x,y,z=co
        z-=datum
        h= .176 if premium else .152
        # The moving visor and bill have their pivots registered to this profile.
        z2=z+h*min(1,max(0,z/.517))
        if z>.584:z2-=(z-.584)*(.060 if premium else .035)
        if abs(x)>.257:
            xx=.257+(abs(x)-.257)*(.807 if premium else .916)
            x=copysign(xx,x)
        y*=.88
        if z<.29:
            z2+=max(0,1-z/.29)*min(.084,.17*max(0,hypot(x,y)-.41)+.08*max(0,y))*min(1,.36+abs(x)*1.02)
        return V((x,y,z2+datum))
    # Crown slide and hinge centres, transformed once in asset space. The
    # animation uses rigid meshes at both ends of the fold.
    js=[root]+[o for o in root.children_recursive if o.type=='EMPTY']
    for p in js:
        base=V(p['pivot']);updated=shell(base)
        for o in p.children:
            if o.type!='MESH':continue
            org=base+o.location
            ctr=shell(org)
            for v in o.data.vertices:
                src=org+v.co
                if o.name.startswith(('Diadem','Seal bezel','Solar seal')):
                    src.y-=.132 if o.name!='Diadem seat' or src.y<-.70 else -.012
                elif o.name.startswith(('Brow recess','Gilt frieze','Gold mount','Crown boss')):
                    dx=abs(src.x)-.13
                    if o.name.startswith('Brow recess') and src.y>-.656+.581*dx:
                        src.y=-.56+.535*dx
                        if src.z-datum>.587:src.z-=.082
                    else:src.y-=.132-.45*dx
                elif o.name.startswith(('Cheek fairing','Receiver','Concentric housing','Silver socket','Socket recess','Socket floor','Chasing','Axle stud')):
                    src.y+=.177*min(1,max(0,(-src.y-.34)/.38))
                elif o.name.startswith('Slide rail'):src.y+=.155 if src.y<0 else 0
                dest=shell(src)
                if o.name.startswith('Carriage shoe'):dest.z-=.008;dest.y+=.088
                if o.name in ('Port pivot','Starboard pivot'):dest.z+=.004
                v.co=dest-ctr
            o.location=ctr-updated
            o.data.update()
        p['slide']=list(shell(base+V(p['slide']))-updated)
        p['pivot']=list(updated)
    for p in js:
        p.location=V(p['pivot'])-(V(p.parent['pivot']) if p.parent else V())
        p['rest']=list(p.location)
    head_mount.interior(root)
    return root

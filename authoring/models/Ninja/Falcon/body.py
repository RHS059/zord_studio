"""Faceted white breast, fitted shoulder mantle and hinged, stepped fan."""


def build(a):
    root,tail=a.root,a.tail
    rod,sw,pin,body=a.rod,a.sweep,a.pin,a.body
    white,ivory,steel,silver,gold,brass,dark,black=(a.mats[k] for k in 'white ivory steel silver gold brass dark black'.split())
    # Keep the gold throat inset below the neck's upper shell.
    # Only the centerline of the gold fairing meets the dark crest.
    for part in a.neck.children:
        if part.type=='MESH' and part.data.materials[0]==gold and part.data.name.startswith('Hull'):
            for v in part.data.vertices:
                if v.co.z>0:
                    v.co.z*=.77
    # White breast. The breast bands conform to the same curvature; the top
    # is flattened beneath the gold saddle, leaving convex forward cheeks.
    profile=[(-1.71,.06,.399,.394),(-1.48,.053,.502,.462),(-1.13,.025,.579,.535),(-.80,.008,.633,.581),(-.63,0,.658,.615),(-.1,0,.66,.648),(.37,.005,.65,.609),(.65,.002,.617,.561),(.814,-.026,.55,.487),(1.1,-.033,.431,.372)]
    body(root,white,profile,32,.82,'Breast fairing')
    body(root,black,[(.604,.003,.627,.575),(.682,0,.619,.564)],32,.82,'Waist trim')
    body(root,white,[(.68,-.038,.611,.55),(.809,-.044,.608,.512),(1.02,-.082,.553,.474),(1.235,-.106,.461,.362),(1.407,-.112,.378,.289),(1.524,-.096,.32,.21)],24,.74,'Tail stock')
    for i in range(3):
        y=-.56+i*.144
        body(root,black,[(y,0,.669,.628+i*.009),(y+.074,0,.67,.632+i*.009)],32,.82,'Breast band')
    for m,z,r in [(brass,-.667,.3),(gold,-.7,.279),(brass,-.707,.239),(gold,-.727,.226),(gold,-.734,.16)]:
        rod(root,m,(0,-.387,z+.061),(0,-.387,z),r,n=32,b=.007)
    # Shoulder covers break at the stripe. The upper pair slope toward the
    # neck; each aft cover has a longer forward edge and a swept rear edge.
    for s,_ in a.both():
        rod(root,ivory,(s*.463,-.33,.15),(s*.869,-.33,.15),.189,n=24,b=.009)
        rod(root,steel,(s*.763,-.33,.15),(s*.818,-.33,.15),.201,n=24)
        rod(root,ivory,(s*.474,.864,-.236),(s*.63,.864,-.236),.232,n=20)
        def panel(mat,stations,b=.016,name='Shoulder'):
            rings=[]
            for x,left,right,zt,zb in stations:
                rings.append([(s*x,left+.011,zb),(s*x,left,zt-.052),(s*x,left+.05,zt),(s*x,right-.036,zt),(s*x,right,zt-.035),(s*x,right,zb)])
            sw(root,mat,rings,b,name)
        panel(white,[(.251,-1.6,-.659,.511,-.145),(.424,-1.401,-.658,.524,-.25),(.566,-1.127,-.648,.493,-.282),(.75,-.962,-.651,.393,-.223),(.84,-.933,-.669,.366,-.196)])
        panel(white,[(.24,-.329,1.122,.476,-.238),(.361,-.328,1.097,.513,-.302),(.508,-.333,.746,.519,-.376),(.547,-.334,.596,.514,-.381),(.737,-.335,.383,.42,-.297),(.839,-.334,.302,.365,-.236)],.013,'Swept flank')
        panel(white,[(.523,-.757,-.238,.334,.005),(.699,-.757,-.241,.321,.009),(.823,-.753,-.242,.295,.012)],.008,'Shoulder bed')
        panel(black,[(.499,-.747,-.255,.504,.172),(.624,-.747,-.255,.452,.167),(.851,-.747,-.255,.364,.165)],.004,'Wing root outline')
        panel(gold,[(.508,-.717,-.278,.52,.312),(.628,-.717,-.278,.467,.288),(.857,-.717,-.278,.375,.283)],.004,'Wing root inlay')
        for j in range(3):
            y=.092+j*.048
            rod(root,dark,(s*.717,y,.436),(s*.81,y,.383),.016,n=8)
    # Raised gilt saddle. A center crease divides two convex arrowheads.
    # Two darker facets along each side turn the high spine into a wide V.
    deck=[(-1.916,.037,.508,.559),(-1.627,.117,.529,.611),(-1.37,.237,.536,.68),(-1.117,.405,.531,.739),(-.908,.576,.482,.783),(-.708,.602,.479,.812),(-.306,.602,.511,.823),(-.188,.522,.52,.804),(.046,.335,.617,.768),(.171,.318,.609,.742),(.653,.365,.553,.648),(.973,.397,.442,.561),(1.07,.397,.428,.525)]
    for s,_ in a.both():
        def mantle(row,low,high):
            y,w,z,h=row
            def point(t,d):
                f=t**1.22
                return (s*w*t,y,h+(z-h)*f+d)
            return [point(low,-.171),point(low,0),point(high,0),point(high,-.171)]
        for l,r in [(0,.32),(.32,.72),(.72,1.)]:
            sw(root,gold,[mantle(row,l,r) for row in deck],.003,'Folded mantle')
        for i,row in enumerate(deck[:-1]):
            y,w,z,h=row
            v,x,k,e=deck[i+1]
            rod(root,brass,(s*w,y,z-.009),(s*x,v,k-.009),.018,n=8)
        for curve in [[(0,-1.775,.557),(.11,-1.374,.624),(.221,-1.055,.657),(.418,-.796,.602),(.59,-.699,.49)],[(.02,-1.534,.631),(.094,-1.189,.699),(.182,-.854,.728),(.324,-.588,.665),(.6,-.324,.52)]]:
            for (x,y,z),(u,v,w) in zip(curve,curve[1:]):
                rod(root,brass,(s*x,y,z),(s*u,v,w),.014,n=8)
        # A polished keel rises from the flatter rear facet.
        sw(root,brass,[[(0,y,.42),(s*x,y,.407),(s*x,y,z),(0,y,h)] for y,x,z,h in [(.046,.009,.771,.775),(.171,.041,.742,.765),(.653,.115,.647,.681),(.973,.315,.505,.593),(1.068,.391,.442,.558)]],.004,'Keel facets')
    # Visible joint knuckles and cut-out bed under the fan.
    rod(root,steel,(-.424,1.14,.02),(.424,1.14,.02),.132,n=24,b=.009)
    for x in (-.31,0,.31):
        rod(root,white,(x-.076,1.14,.02),(x+.076,1.14,.02),.209,n=24,b=.012)
    for x in (-.155,.155):
        rod(tail,ivory,(x-.066,1.14,.02),(x+.066,1.14,.02),.284,n=24,b=.012)
        # Both leaves remain inside their individual hinge cheeks.
        a.extr(tail,ivory,[(1.254,.151),(1.354,.227),(1.483,.207),(1.498,.148),(1.335,.092)],x-.061,x+.061,0,.009)
    for s,_ in a.both():
        pin(root,s,1.14,.02,.508,.103)
    # Six lapped transverse plates broaden into the thin gold tip binding.
    def width(y):return .409+.316*(y-1.21)
    def ztop(y):return .326-.102*(y-1.21)
    def section(y,w,z,d=.146):
        return [(-w,y,z-d+.02),(-w,y,z-.038),(-w+.052,y,z-.01),(-w*.53,y,z), (0,y,z+.007),(w*.53,y,z),(w-.052,y,z-.01),(w,y,z-.038),(w,y,z-d+.02),(w-.036,y,z-d),(-w+.036,y,z-d)]
    sw(tail,ivory,[section(y,width(y)-.033,ztop(y)-.046) for y in [1.375,1.449,2.763]],.008,'Fan underside')
    breaks=[1.370,1.528,1.715,1.918,2.162,2.423,2.671]
    for l,r in zip(breaks,breaks[1:]):
        if l>1.3:
            sw(tail,steel,[section(y,width(y)-.007,ztop(y)-.021,.11) for y in [l-.018,l+.008]],.002,'Covert reveal')
        sw(tail,white,[section(y,width(y),ztop(y)+k) for y,k in [(l,-.022),(l+.043,0),(r-.009,.01)]],.009,'Overlapping tail covert')
    sw(tail,gold,[section(y,width(y)+.008,ztop(y)+.003,.19) for y in [2.647,2.763]],.011,'Tail binding')
    for s,_ in a.both():
        sw(tail,gold,[[(s*(width(y)+d),y,ztop(y)+h) for d,h in [(-.04,-.165),(.009,-.165),(.009,-.119),(-.04,-.119)]] for y in (1.38,2.698)],.006,'Gold edge')
    # Separate tapered vanes with a cambered rib, stepped corners and a
    # continuous central point. Each vane has a narrower root than tip.
    widths=[-.999,-.875,-.727,-.533,-.296,0,.296,.533,.727,.875,.999]
    def tip(x):return 3.598-.446*abs(x)-.157*x*x
    for x in widths[1:-1]:
        rod(tail,steel,(x*.887,2.751,.126-.013*x*x),(x*1.022,tip(x)-.025,.08-.013*x*x),.011,.007,n=7)
    for l,r in zip(widths,widths[1:]):
        def vane(f):
            ring=[]
            for t,z in [(0,-.053),(0,.047),(.099,.101),(.206,.129),(.89,.109),(1,.051),(1,-.053),(.91,-.085),(.08,-.085)]:
                x=l+(r-l)*t
                y=2.733+f*(tip(x)-2.733+.052*(t if r>0 else 1-t))
                ring.append((x*(.887+f*.136),y,z+.047*(1-f)-.013*x*x))
            return ring
        sw(tail,white,[vane(0),vane(.889),vane(1)],.009,'Fluted rectrix')

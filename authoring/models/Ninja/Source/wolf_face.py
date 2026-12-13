"""Blue Wolf. Contours in the wolf's (dorsal, rostral, transverse) frame.

The cheeks reach the mouth of the hand socket. Farther along the snout
the silver wedge and chin narrow together to clear its internal draw.
"""
from kit import cyl, joint, mesh
from wolf_body import hull


def _p(x,t,y=0):
    return ((x-292)*.01,y*.01,(980-t)*.01)


def _loft(node,name,mat,rings,bevel=0,smooth=True,side=1):
    n=len(rings[0])
    assert all(len(row)==n for row in rings)
    z=n*(len(rings)-1)
    faces=[tuple(reversed(range(n))),tuple(range(z,z+n))]
    for i in range(z):
        j=i+1 if (i+1)%n else i+1-n
        faces.append((i,j,j+n,i+n))
    verts=[_p(x,t,y*side) for row in rings for x,t,y in row]
    return mesh(node,name,mat,verts,faces,bevel*.01,2,smooth)


def _mirror(half):
    return half+[(x,t,-y) for x,t,y in half[-2:0:-1]]


def _lerp(row,end,u):
    return tuple(a+(b-a)*u for a,b in zip(row,end))


def _plates(node,name,mat,rows,b,cuts):
    """Separate castings with inside bevels and a recessed gasket.

    The gaps follow a stepped path around the outer wall. Each cut is
    keyed by its preceding station and by the setback at every arris.
    """
    chunk=[]
    for i,row in enumerate(rows):
        chunk.append(row)
        if i not in cuts:
            continue
        offsets=cuts[i]
        delta=rows[i+1][0][1]-row[0][1]
        def ring(gap,depth=0):
            pts=[_lerp(p,q,(t+gap)/delta)
                 for p,q,t in zip(row,rows[i+1],offsets+offsets[-2:0:-1])]
            mid=(max(x for x,_,_ in pts)+min(x for x,_,_ in pts))*.5
            return [(x-depth*(x-mid)/11,t,y-depth*y/21) for x,t,y in pts]
        chunk.append(ring(-.4))
        _loft(node,name,mat,chunk,b)
        _loft(node,name+' • joint','dark' if mat=='silver' else 'navy',
              [ring(-.8,.65),ring(.8,.65)])
        chunk=[ring(.4)]
    _loft(node,name,mat,chunk,b)


def _bar(node,name,mat,rows,b=.42,cuts=None):
    # Stations are measured across the plate, flat in the center and
    # continuously curved at the two outer returns.
    shape=[(0,0),(0,.80),(.055,.94),(.18,1),(.76,1),(.92,.94),(1,.75),(1,0)]
    _plates(node,name,mat,[_mirror([(a+(c-a)*u,t,w*v) for u,v in shape])
                            for t,a,c,w in rows],b,cuts or {})


def _lock(node,x,t,y,s,slope):
    # Recessed hex socket. Skew both seats with the rake of the casting.
    from math import cos,sin,tau
    def arc(n,r,z):
        return [(x+r*cos(i*tau/n),t+r*sin(i*tau/n),y+z+r*slope*sin(i*tau/n))
                for i in range(n)]
    _loft(node,'Flush retainer','dark',[arc(12,1.18,-.48),arc(12,1.18,.09),
                                        arc(12,1.04,.23),arc(12,.56,.23),arc(12,.51,.08)],side=s)
    _loft(node,'Retainer keyway','void',[arc(6,.55,-.14),arc(6,.53,.12)],side=s)


def _cowl(root):
    # Radial stations through the blue dome terminate at a diagonal visor
    # edge. The high, swept outer point flows directly into the pinna root.
    shell=[]
    channels=[]
    for t,peak,w,fall,sweep in [
        (474,541.5,39.5,15.5,0),(480,542,40,15,3),(489,541.6,40.5,13,9),
        (499,539.1,40.7,12,15),(510,534.2,40.8,8,24),(521,529.5,41,3,34),
        (527,527.6,42,.9,39),(529,526.5,41.7,.3,40),
    ]:
        # Twin routed returns follow the raised central crown, then kink
        # inward to meet the outer shoulders of the nasal crest.
        q=16 if t<=499 else 11
        def dome(y,d=0):
            u=y/w
            return (peak-fall*u*u-d,t-sweep*u**1.78,y)
        line=[dome(0),dome(6),dome(q-.69),dome(q-.38,.19),
              dome(q-.29,.72),dome(q+.29,.72),dome(q+.38,.19),
              dome(q+.69),*[dome(w*u) for u in (.49,.63,.75,.85,.93,1)]]
        channels.append([dome(q-.33,.43),dome(q+.33,.43),
                         dome(q+.33,1.24),dome(q-.33,1.24)])
        x,a,y=line[-1]
        line.extend([(x-2,a-.6,y-.8),(x-5,a-2.5,y-3),(peak-6,t-5,0)])
        shell.append(_mirror(line))
    _loft(root,'Brow • canopy','blue',shell,.08)
    for s in (-1,1):
        _loft(root,'Brow • return','navy',channels,side=s)
    _bar(root,'Cranial housing','blue',[
        (474,490,536,38),(484,495,535,40.5),(494,499,532,39.5),
        (504,501,529,34),(517,505,526,24),(526,508,524,15)],.5)
    # The center rib doubles as the blue nose. Its return is a shallow
    # tapered shield with a bright arris on each end.
    rows=[]
    for t,lo,hi,w in [
        (516,516,531,10),(526,513,527.6,10),(531,512,525,9.6),
        (533,512,520.6,9.4),(544,508,517.8,9),(557,502,515.5,8.1),
        (564,498,512.7,7.9),(568,495.4,511,7.7),(570,496,510.2,7.5),
        (571,497,509.5,7)]:
        rows.append(_mirror([(lo,t,0),(lo+.48,t,w*.46),(lo+(hi-lo)*.51,t,w),
                             (hi-1.5,t,w),(hi-.5,t,w*.88),(hi,t,0)]))
    _plates(root,'Nasal crest','blue',rows,.32,{5:[3.5,3.5,4.2,4.2,4.2,4.2]})


def _optic(root,s):
    # Compound optic. The bevel and the lens share the same arc. The dark
    # seat continues into the cheek rather than stopping in free space.
    arc=[(11,528,527.7,516.4),(14,526.8,527.8,517.2),
         (20,523,528.1,518.5),(27,517,528.4,520),
         (33,509.5,528.5,522.2),(38,500,528.1,524.5),(41,490.2,527.3,527.1)]
    def blade(name,mat,curve,offset,top_inset,bot_inset):
        ribs=[]
        for y,t,hi,lo in curve:
            hi-=top_inset+.95
            lo+=bot_inset-.25
            # Maintain positive stock even at the acute outer return.
            lo=min(lo,hi-.60)
            ribs.append([(hi,t+offset,y),(lo,t+offset+2,y),
                         (lo-.9,t-6,y-.9),(hi+.8,t-6,y-.9)])
        _loft(root,name,mat,ribs,.12,True,s)
    blade('Eye liner','void',arc,0,0,0)
    blade('Eye slit','ruby',[(12,527.7,527.7,516.6),*arc[1:-1],
                              (39,497,528,525.6)],.58,1.05,.94)


def _pinna(root,s,modern):
    ear=root
    if modern:
        # Preserve each original running-pose attachment. The glove has
        # two scallops for the ears, so neither one retracts to fit.
        ear=joint(root,'Pinna slide',_p(518,478,s*30),interval=(.11,.45))
    # An open cast rim with an inset, triangular acoustic baffle. Thick
    # along the trailing edge, tapering into the rounded crest.
    rim=[(525,490,41.5),(531,488,40.8),(550,481,37.8),(559,478,36.8),
         (561,476.5,35.6),(560.2,476.3,34.3),(554,477.5,31.8),
         (535,485,24),(529,488,22.5),(527,489,30)]
    rim=[(x+(x-525)*.10,t-(7 if not modern else 1),y) for x,t,y in rim]
    def wall(k,d):
        return [(537+(x-537)*k,t-d,33+(y-33)*k) for x,t,y in rim]
    def back(k,d):
        return [(537+(x-537)*k,t-d-(561-x)*.36,33+(y-33)*k) for x,t,y in rim]
    rings=[back(.8,5.5),back(.96,4.5),wall(1.01,1.5),wall(1,0),wall(.7,0),wall(.64,2.8)]
    _loft(ear,'Pinna','blue',rings,.20,True,s)
    _loft(ear,'Ear inset','navy',[wall(.64,3.6),wall(.655,2.3)],.16,True,s)
    # Two plated acoustic ribs lie below the forward lip of the ear.
    for x in (535,538.2):
        def rib(y):
            t=483.8-(x-535)*.52+(y-31)*.12-(1 if modern else 7)
            return [(x-.6,t-.8,y),(x-.62,t+1.67,y),(x+.26,t+1.15,y),
                    (x+.57,t+.68,y),(x+.57,t-.88,y)]
        _loft(ear,'Pinna • baffle','blue',[rib(26.5+(x-535)*.4),rib(38)],.14,True,s)


def _mask(root):
    # Cupped nickel muzzle. Its bottom edge rises at the rear to form
    # the round mouth corner, then sweeps down to the front incisors.
    rows=[]
    for t,lo,hi,w in [
        (489.5,502,505,44.2),(490,499.6,507.5,44.9),(492,496,511,45.4),
        (495,493.6,513.2,45.1),(498,492.6,514.7,44.5),(501,492.6,515.5,43.5),
        (505,493.6,516,41.5),(510,497,516.5,39),(514,500,517,37),
        (518,501.3,517.3,35),(521,501.2,517.6,33.3),(525,499.4,517.5,31.3),
        (529,495,516.7,29.8),(531,492,516.2,28.7),
        (537,491.6,515,26.6),(550,491.4,512.7,22.4),
        (561,491.4,510,19.3),(565,491.4,508.5,18.1),
        (567.8,492,507.7,17.8),(568.6,493,506.8,17)]:
        h=hi-lo
        rows.append(_mirror([(lo,t,0),(lo,t,.68*w),(lo+.4,t,w-1.7),
                              (lo+.95,t,w-.5),(lo+.3*h,t,w-.14),
                              (lo+.56*h,t,w),(hi-.165*h,t,w-.8),(hi-.065*h,t,w-2.3),
                              (hi,t,w*.58),(hi,t,0)]))
    _plates(root,'Upper muzzle','silver',rows,.25,{
        8:[1.5,1.5,1.5,1.5,1.5,2.5,2.5,2.5,2.5,2.5],
        14:[6,6,6,6,6,3,3,3,3,3],
        15:[5,5,5,5,5,8,8,8,8,8]})
    for s in (-1,1):
        for x,t,w,rake in [(504,498,44.5,-.21),(501,537,26.6,-.34),(500,552,21.84,-.3)]:
            _lock(root,x,t,w-.06,s,rake)
    _bar(root,'Palate','void',[(532,491,493,23),(548,490,493,17),
                               (559,490.1,493,14.6),(566,490.4,493,13)],.3)


def _temple(root,s):
    # Swage a vent into each temple panel. The blades use the same curved
    # wall coordinates as the stamped opening and terminate in its lip.
    cheek=[]
    seat=[]
    vanes=[[],[],[]]
    for t,lo,hi,w,depth,d in [
        (464.5,489,497,46.7,14,0),(470,490,513,47.8,15,0),
        (472,490.6,515.6,47.37,15,0),(472.55,490.8,516.3,47.25,15,.38),
        (473,490.9,516.9,47.16,15,1.9),(477,492,522,46.3,16,1.9),
        (484,493,524,44.9,15,1.9),(487,495.4,524.6,44,14,1.9),
        (487.45,495.8,524.7,43.87,14,.38),(488,496.2,524.8,43.7,14,0),
        (489,497,525,43.4,12,0),(494,505,524,41.7,12,0),
        (500,511,522,39.7,12,0),(509,514,519,37,9,0),
        (515,514.8,517.6,35.5,10,0)]:
        def wall(u,r=0):
            return (lo+(hi-lo)*u,t,w+.42-3.63*(u-.32)**2-r)
        cheek.append([(lo,t,w-depth),(lo,t,w-1.8),(lo+min(.9,.16*(hi-lo)),t,w),wall(.29),
                      wall(.40),wall(.42,d*.23),wall(.436,d),wall(.825,d),
                      wall(.84,d*.23),wall(.86),(hi,t,w-2.5),(hi,t,w-depth)])
        if d>1:
            seat.append([wall(.43,2.2),wall(.43,1.55),wall(.83,1.55),wall(.83,2.2)])
            for k,strip in enumerate(vanes):
                a=.49+k*.109
                strip.append([wall(a-.012,1.96),wall(a-.018,.31),wall(a-.008,.15),
                              wall(a+.014,.16),wall(a+.029,.67),wall(a+.029,1.94)])
    _loft(root,'Cheek • temple','blue',cheek,.08,True,s)
    _loft(root,'Temple • air duct','rubber',seat,side=s)
    for strip in vanes:
        _loft(root,'Temple • louver','steel',strip,.08,True,s)


def _fan(root,s,modern):
    # Overlapping ruff plates, from the jaw hinge up to the temporal ridge.
    # Use section curves along their length so the outer surface rounds
    # continuously onto the neck.
    def blade(name,stations):
        rows=[]
        for t,lo,hi,w,depth in stations:
            h=hi-lo
            rows.append([(lo,t,w-depth),(lo,t,w-1.8),(lo+.9,t,w),
                         (lo+.32*h,t,w+.42),(lo+.68*h,t,w-.3),
                         (hi,t,w-(5.5 if hi>500 else 2.5)),(hi,t,w-depth)])
        _loft(root,name,'blue',rows,.5,True,s)
    # Classic has a deeper retaining hook under the cheek.
    lip=0 if modern else 4
    blade('Cheek • bearing plate',[
        (472.5,464,491,37,8),(479,464,498,41.5,11),
        (490,466,501,43,11),(501,470+lip,496,41.5,11),
        (507,475+lip*1.75,495,40,11),(509,480+lip*1.5,495,39,11),
        (510,489,495,38,10)])
    blade('Cheek • middle vane',[
        (469,476,492,44,12),(475,477,504,46.4,13),
        (485,481,512,46.2,13),(493,486,514,44.7,13),
        (500,490,511,40,11),(504,492,506,37,8)])
    _temple(root,s)
    for n,mat,r,y,d in [('Jaw • bezel','navy',6.25,42.95,2.1),
                        ('Jaw • seat','rubber',5.1,44,.48),
                        ('Jaw • knuckle','steel',4.05,44.2,1.1),
                        ('Jaw • lock','dark',2.8,44.8,.5),
                        ('Jaw • key','void',1.45,45.1,.33)]:
        cyl(root,n,mat,_p(481,491,y*s),r*.01,d*.01,'Y',6 if n.endswith('key') else 20,min(.003,d*.003),1)


def _tooth(root,name,t,y,x,d,s):
    # Flat-cut teeth with two distinct chamfers, interleaved at closure.
    shape=[(-.86,-1),(.86,-1),(1,-.68),(1,.68),(.86,1),
           (-.86,1),(-1,.68),(-1,-.68)]
    rings=[]
    for h,w in [(0,1),(.69,.74),(1,.44)]:
        rings.append([(x+d*h,t+2.84*u*w,y+2.12*v*w) for u,v in shape])
    _loft(root,name,'silver',rings,0,True,s)


def _jaw(root,modern):
    jaw=joint(root,'Mandible',_p(481,491),rot=(0,18,0),interval=(0,.42))
    _bar(jaw,'Mandible core','silver',[
        (480,471,488,20),(488,466,491,27),(497,465,491,28),
        (506,465,487,27),(515,467,482,25),(524,469,481,24),
        (531,469,481,22.6),(540,469.7,482.4,20.8),(553,471.5,484.4,18),
        (562,473,485.2,16),(564,474,485.6,15.5),(565,475,485.6,14.8)],.48,{
            4:[5,5,5,5,2,2,2,2],7:[8,8,8,8,5,5,5,5]})
    for s in (-1,1):
        for x,t,w in [(475,524,24),(477,540,20.8),(479,553,18)]:
            _lock(jaw,x,t,w,s,-.2)
    _bar(jaw,'Gum','void',[(505,482,488,21),(517,480,484,20),
                           (535,478,483,17),(553,479,485,13),
                           (563,480,486.1,12)],.28)
    _bar(root,'Jaw • throat','void',[(482,494.2,510,24),(497,493,507,28),
          (505,490,505,28.4),(512,486.8,505,27),(517,487.4,504,25),
          (520,489,504,23),(522,493,502,21),(523,498,501,18)],.4)
    # The cheek shield extends past the opening of the return plate.
    # This stationary guard conceals the ends of the moving jaw barrel.
    if modern:
        for s in (-1,1):
            _loft(root,'Jaw • side guard','navy',[
                [(466,492,30.5),(467,492,36),(499,492,36),(499,492,30.5)],
                [(467,499,30.5),(469,499,36),(498,499,36),(498,499,30.5)],
                [(471,505,30.5),(472,505,35),(498,505,35),(498,505,30.5)],
                [(479,509,30.5),(481,509,34),(496,509,34),(496,509,30.5)]
            ],.3,True,s)
    cyl(jaw,'Jaw • barrel','dark',_p(481,491),.105,.488,'Y',28,.005,2)
    for s in (-1,1):
        cyl(jaw,'Jaw bushing','steel',_p(481,491,27.6*s),.086,.041,'Y',24,.004,2)
        for i in range(5):
            _tooth(root,'Upper canine',534+7.1*i,23.2-1.93*i,492.6,-6.15+i*.17,s)
            _tooth(jaw,'Lower canine',530.45+7.1*i,20.2-1.75*i,480.3+i,6.2-i*.42,s)



def head(root,modern=True):
    hull(root.parent,'Cranial collar','blue',[
        (435,456,520,29),(444,451,537,38),(464,453,542,43),
        (474 if modern else 477,460,541,42)],.8)
    _cowl(root)
    _mask(root)
    for side in (-1,1):
        _pinna(root,side,modern)
        _optic(root,side)
        _fan(root,side,modern)
    _jaw(root,modern)

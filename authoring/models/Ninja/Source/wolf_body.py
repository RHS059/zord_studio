"""Cobalt wolf. Orthographic tracing plane is x (dorsal) / t (rostral).
All transformations are rigid. The folded shoulder plates and shins share the original arm pivots."""
from kit import *

def P(x,t,y=0):
    return ((x-292)*.01,y*.01,(980-t)*.01)
def plate(j,n,m,pts,lo,hi,b=0,s=1):
    return prism(j,n,m,[((x-292)*.01,(980-t)*.01) for x,t in pts],min(lo,hi)*.01,max(lo,hi)*.01,'Y',b*.01,s)
def disk(j,n,m,x,t,y,r,d,b=0,v=16):
    return cyl(j,n,m,P(x,t,y),r*.01,d*.01,'Y',v,b*.01 if n in ('Shoulder rim','Piston face','Signet rim','Wolf crest','Piston rim','Hub','Carpal hub','Glove shield') else 0)
def loft(j,n,m,rings,b=0,smooth=True):
    N=len(rings[0]);K=len(rings)
    f=[tuple(range(N-1,-1,-1)),tuple(range((K-1)*N,K*N))]
    for k in range(K-1):
        for i in range(N):
            a=k*N+i;c=k*N+(i+1)%N
            f.append((a,c,c+N,a+N))
    return mesh(j,n,m,[P(*a) for row in rings for a in row],f,b*.01,1,smooth)
def hull(j,n,m,rows,b=0,smooth=True):
    # widthwise bevels surrounding sculpted cross sections
    shape=[(0,-.57),(0,.57),(.09,.85),(.24,1),(.65,1),(.83,.94),(.945,.68),(1,.30),(1,-.30),(.945,-.68),(.83,-.94),(.65,-1),(.24,-1),(.09,-.85)]
    return loft(j,n,m,[[(a+(c-a)*u,t,w*v) for u,v in shape] for t,a,c,w in rows],b,smooth)
def ringX(j,name,m,x1,x2,t,ri,ro,n=18):
    v=[P(x,t+r*sin(i*tau/n),r*cos(i*tau/n)) for x,r in [(x1,ri),(x1,ro),(x2,ro),(x2,ri)] for i in range(n)]
    f=[(s*n+i,s*n+(i+1)%n,((s+1)%4)*n+(i+1)%n,((s+1)%4)*n+i) for s in range(4) for i in range(n)]
    return mesh(j,name,m,v,f,.009 if x1==432 else 0,1,True)
def turn(pt,c,degrees):
    x,t=pt;a,b=c;r=radians(degrees)
    return a+(x-a)*cos(r)-(t-b)*sin(r),b+(x-a)*sin(r)+(t-b)*cos(r)

def _bearing(j,name,m,x,t,y,r,d,b=0,v=32):
    return cyl(j,name,m,P(x,t,y),r*.01,d*.01,'Y',v,b*.01,2)


def _sill(j,name,mat,rows):
    """Swept closed rim. Each row circles an aperture, not a filled face."""
    m,n=len(rows),len(rows[0])
    faces=[]
    for a in range(m):
        lo,hi=a*n,((a+1)%m)*n
        for b in range(n):
            c=(b+1)%n
            faces.append((lo+b,lo+c,hi+c,hi+b))
    return mesh(j,name,mat,[P(*v) for row in rows for v in row],faces,smooth=True)


def _grille(j,s,name,y,x,t,h,w,count,shear=0):
    """Chamfered opening above a recessed back wall and individual tilted fins."""
    def point(dx,dt,dy):
        return (x+dx,t+dt+dx*shear,(y+dy)*s)
    def octagon(border,depth):
        a,b=h*.5-border,w*.5-border
        c=min(a*.45,1.9-.32*border)
        return [point(i,k,depth) for i,k in (
            (-a,-b+c),(-a,b-c),(-a+c,b),(a-c,b),(a,b-c),(a,-b+c),(a-c,-b),(-a+c,-b))]
    loft(j,name+' • cavity','void',[octagon(.4,-.7),octagon(1,.32)],0,False)
    _sill(j,name+' • chamfer','blue',[octagon(b,d) for b,d in
         [(.25,-.4),(0,.3),(0,1.85),(.55,2.35),(1.4,2.35),(1.9,1.75),(1.9,.18)]])
    _sill(j,name+' • liner','navy',[octagon(b,d) for b,d in
         [(1.85,.18),(1.85,1.6),(2.18,1.56),(2.34,.9),(2.34,.18)]])
    pitch=(w-4.2)/count
    for i in range(count):
        c=-.5*(count-1)*pitch+i*pitch
        length=h*.5-1.8
        # Distinct tapered blades leave a real slit between adjacent edges.
        profile=[(-.36,.30),(.35,.30),(1.02,1.70),(.84,1.98),(.31,1.98),(-.55,.59)]
        loft(j,name+' • vane','steel' if i==0 else 'dark',
             [[point(a,c+dt,d) for dt,d in profile] for a in (-length,length)],0,False)


def _fastener(j,s,name,x,t,y):
    # The socket and hexagon are separate from the panel bevel.
    cyl(j,name+' • counterbore','void',P(x,t,s*(y-.08)),.014,.0045,'Y',12)
    cyl(j,name+' • lock','steel',P(x,t,s*(y+.13)),.0097,.0041,'Y',6,.0009)
    cyl(j,name+' • key','dark',P(x,t,s*(y+.33)),.0049,.001,'Y',6)


def _hatch(j,s,name,y,path,locks=()):
    # A thin return behind each removable skin forms the panel gap.
    x=sum(u for u,v in path)/len(path)
    t=sum(v for u,v in path)/len(path)
    def outline(r,d):
        return [(a+(a-x)*r,b+(b-t)*r,(y+d)*s) for a,b in path]
    loft(j,name+' • gasket','navy',[outline(.075,-.72),outline(.075,.35)],0,False)
    loft(j,name,'blue',[outline(0,.18),outline(0,1.03),outline(-.055,1.68)],0,False)
    for a,b in locks:_fastener(j,s,name,a,b,y+1.68)


def _grooved(j,name,rows,cuts):
    # Section rings remain connected through both eased lips and the
    # bottom of each narrow groove. The seam turns as it rounds the chine.
    out=[]
    for a,b in zip(rows,rows[1:]):
        out.append(a)
        ta,tb=a[0][1],b[0][1]
        for center,lean in cuts:
            if not ta<center<tb:continue
            for dt,depth in [(-1.15,0),(-.53,.75),(.53,.75),(1.15,0)]:
                section=[]
                for i,(u,v) in enumerate(zip(a,b)):
                    turn=lean*max(0,min(1,(i-5)/3))
                    k=(center+dt+turn-ta)/(tb-ta)
                    x,t,y=(p+(q-p)*k for p,q in zip(u,v))
                    if i>6:x-=depth
                    elif i<4:x+=depth
                    if 3<=i<=7:y-=copysign(depth,y)
                    section.append((x,t,y))
                out.append(section)
    out.append(rows[-1])
    o=loft(j,name,'blue',out)
    for e in o.data.edges:
        a,b=e.vertices
        if a//12==b//12 and out[a//12] not in rows:
            e.use_edge_sharp=True
    return o


def _dorsal_strip(j,s,name,rows,begin,end):
    # Follow the crown with a stepped cover and one recessed air inlet.
    # Radial bias acts only on the outside. Keep the folded tail well free.
    def surface(t,q,d):
        a,b=next((a,b) for a,b in zip(rows,rows[1:]) if a[0][1]<=t<=b[0][1])
        k=(t-a[0][1])/(b[0][1]-a[0][1])
        m=int(q)
        def section(r):
            return Vector(r[m]).lerp(Vector(r[m+1]),q-m)
        x,z,y=section(a).lerp(section(b),k)
        return (x+d,z,y+copysign(.23*d,y))
    def ring(t,shrink,depth):
        q0,q1=7.37+shrink,9.56-shrink
        return [surface(t,q,d) for q,d in (
            (q0,-.74),(q0,depth*.46),(q0+.075,depth),(8,depth),(9,depth),
            (q1-.08,depth),(q1,depth*.5),(q1,-.74),(9,-.74),(8,-.74))]
    stations=[(begin,.22,.44),(begin+1,.15,1.06),(begin+4,0,1.18)]
    stations.extend((row[0][1],0,1.2) for row in rows if begin+4<row[0][1]<end-4)
    stations.extend([(end-4,0,1.16),(end-1,.15,1.02),(end,.22,.42)])
    loft(j,name+' • hatch','blue',[ring(*station) for station in stations])
    # Short oblique slots sink into the rising side of the cover.
    for i in range(4):
        t=begin+6+i*3.85
        def slot(v,d):
            return [surface(t+v+1.5*(q-8),q,d) for q in (7.86,8,8.97)]
        loft(j,name+' • slit','navy',[slot(v,.7)+slot(v,1.37)[::-1] for v in (-.86,.86)],0,False)
        loft(j,name+' • ramp','blue',[slot(v,1.23)+slot(v,d)[::-1] for v,d in ((.70,1.84),(1.80,1.36))],0,False)

def _keel(root,elbow,modern):
    # Preserve the underside of the tail well; a short ventral lip projects
    # from the hip shell below the cartridge. Neither end crosses the center.
    belly=451 if modern else 448
    hull(root,'Thoracic keel','blue',[(159,455,474,16),(171,belly,482,17),(239,belly,480,17),
        (262,439,476,17),(277,432,474,17),(289,434,468,17),
        (297,437,454,13),(305,439,448,11),(307,440,447,10)],.7)
    hull(elbow,'Wrist keel','blue',[(396 if modern else 370,452,468,14),(406,446,482,16),
        (425,442 if modern else 449,490,22),(443,438 if modern else 444,494,27),(453,436,506,32),(463,448,510,33),(468,455,513,30)],.8)
    # Solid keyed-insert seats. The rear end finishes before the tail tip,
    # the front end carries the fixed shoulder bridge under the moving cuff.
    x=510
    cuff_radius=29.5
    for part,name,t,depth in [(root,'Bicep clevis',294,16),(elbow,'Carpal seat',370,10)]:
        cyl(part,name,'blue',P(x,t),cuff_radius*.01,depth*.01,'Z',32,.013,2)
    if modern:
        box(elbow,'Spine liner','navy',P(541,444),(.12,.21,.24),.027)
    else:
        box(elbow,'Spine liner','navy',P(533,423),(.30,.21,.84),.025)
        # Narrow neck core between the ear wells and behind the brow.
        hull(elbow,'Collar return','blue',[(462,458,535,12),(469,456,536,12),
             (477,457,535,11)],.8)
    ringX(root,'Shoulder receiver','dark',435,451,212,15.55,22.4)
    ringX(root,'Shoulder ferrule','steel',432,437,212,15.7,24.3)
    cyl(root,'Receiver base','void',P(449,212),.161,.011,'X',24)

def _back(root,elbow,s,modern):
    # t, underside, crown, maximum beam, outer edge of the swept ridge
    # Two shallow S curves meet at the waist. The ridge above each hip is
    # a projecting fender, cut back to let the broad haunch swing underneath.
    hips=[
        (153,493,536,45,522),(155,489,546,49,531),(160,485,553,54,540),
        (175,483,559,58,546),(192,483,561,59,548),(213,483,559,58,545),
        (228,483,555,55,540),(245,481,548,50,533),(260,479,550 if modern else 544,44,532),
        (271,480,555 if modern else 544,41,536),(278,481,557 if modern else 544,40,537),
        (283,482,558 if modern else 544,39,537),(286,484,558 if modern else 543,37,537)]
    # The upper ridge moves on the hand carrier, over the seated shoulder
    # bridge. The fixed casting beneath it bears the load of the front axle.
    cuff=[
        (396,531,563,49,540),(400,531,566,55,540),(411,531,568,59,542),
        (414,531,568,59,542),(422,531,566,60,541),(435,533,560,58,539),(448,531,555,55,535),
        (458,530,548,48,533),(464,527,543,43,530),(468,524,537,40,527)]
    if not modern:
        cuff=[(368,477,554,34,534),(375,475,560,44,536),(386,468,564,53,540),
              (401,464,566,60,541),(415,458,565,60,540),(432,455,561,58,535),
              (448,456,555,54,530),(459,466,547,49,524),(468,476,536,42,518)]
    def section(t,low,high,width,lip):
        # Twelve points per station are also used by detail._score in Modern.
        w=width
        if modern and t>350:
            # Overhanging rolled armor arches above the keyed socket
            # while the cuff slides 30.3 units under the hand carrier.
            def arch(u,y):
                x=low+u*(high-low)
                if t>435:return x
                r=max(0,32.4**2-(y*.785-11)**2)**.5
                crown=min(high-.7,516+r/.77)
                return max(x,crown+u*(high-crown))
            return [(arch(u,y),t,s*y) for u,y in (
                (.08,8.8),(0,14),(0,w*.68),(.04,w*.86),(.12,w*.97),
                (.24,w),(.39,w*.99),(.62,w*.92),(.85,w*.74),
                (.98,w*.47),(1,10.6),(.94,8.8))]
        inner=min(46,w-6) if t<256 else w-8
        return [(x,t,s*y) for x,y in (
            (low+8,8.8),(low,14),(low,inner*.67),(low+4,inner),
            (max(low+5,lip-4),inner),(max(low+6,lip-1),w-.6),(max(low+7,lip+1),w),(min(high-5,lip+7),w-2),
            (high-4,w*.75),(high-.8,w*.47),(high,10.6),(high-1.1,8.8))]
    rear=[section(*r) for r in hips]
    front=[section(*r) for r in cuff]
    _grooved(root,'Dorsal carapace',rear,[(168,-2.1),(221,-3.1),(251,3.6)])
    _grooved(elbow,'Lower cuff',front,[(442,-2.9)] if modern else [(393,3.6),(440,-2.8)])
    _dorsal_strip(root,s,'Lumbar',rear,172,216)
    _dorsal_strip(elbow,s,'Forearm • dorsal',front,401,438)
    if modern and s==1:
        # The skirt below the moving dorsal shell remains on the elbow.
        hull(elbow,'Shoulder bridge','blue',[(367,491,555,24),(371,495,554,29),
             (376,506,554,30),(383,509,554,30),(389,510,552,28),(395,516,551,26),(397.2,526,549,22)],.7)
    # Shoulder cap over the fixed keyed sleeve. Keep its underside above
    # the bore even when it overlaps the rear housing in profile.
    loft(root,'Dorsal return','blue',[
        [(x,t,s*y) for x,y in ((x0,9),(x0,w-6),(x0+1,w-2),(x0+3,w),
            (x0+6,w-1),(hi-2,w*.72),(hi,w*.48),(hi,11),(hi-1,9))]
        for t,x0,w,hi in [(284,523,37,558 if modern else 543),(287,523,36,558 if modern else 543),
                           (294,524,31,558 if modern else 542),(298,525,26,557 if modern else 541),(299,525,25,556 if modern else 540)]])
    if s==1:
        hull(root,'Rear shoulder backing','blue',[(235,453,479,18),(252,451,477,17),
             (266,446,477,17),(280,450,476,17),(289,456,473,17)],.6)
    # The tucked end of the haunch is a cast return, clear of the stowed
    # knee. A pair of air slots opens into the recessed side of the shell.
    bevel=[(448,272),(451,255),(465,241),(499,244),(523,268),
           (522,285),(510,292),(477,292),(460,285)]
    plate(root,'Bicep inset','blue',bevel,s*11,s*18,1.9,2)
    plate(root,'Bicep inset • lip','blue',[(481,250),(499,248),(523,268),
          (521,285),(510,292),(481,292)],s*16,s*31,1.6,2)
    _grille(root,s,'Flank radiator',18,470,269.8,17.8,24,5,.28)
    _fastener(root,s,'Flank',455,266,18)
    _fastener(root,s,'Flank',474.5,285,18)
    # A thin swept return follows the lower fairing below the open joint.
    def lip(a,d):
        return [(x+a,t,s*(y+d)) for x,t,y in
              [(440,283,17),(440.5,290,16.72),(441.7,297,13.12),(442,303,11.6)]]
    loft(root,'Throat channel','navy',[lip(a,d)+lip(a,-1)[::-1] for a,d in
                                  ((-.4,.25),(.7,.5))],0,False)
    loft(root,'Throat ridge','blue',[lip(a,d)+lip(a,-.55)[::-1] for a,d in
                                  ((.61,.85),(1.55,.2))],0,False)
    edge=[(489,366),(512,368),(526,375),(532,390),(531,414),(527,430),
          (521,444),(510,455),(494,461),(479,462),(464,458),(452,452),
          (452,449),(463,444),(475,440)]
    for i in range(14):
        a=radians(i*12)
        edge.append((476+35*sin(a),400+35*cos(a)))

    # Keep the front shells broad above the drum, tucking both cheeks
    # into the bearing seat on the back. The two sides share one profile.
    def rim(k,y):
        row=[]
        for x,t in edge:
            scale=.93+.07*min(1,max(0,(t-368)/29))
            row.append((512+(x-512)*k,406+(t-406)*k,s*max(y*scale,45.7)))
        return row
    name='Shoulder casting' if modern else 'Wrist fairing'
    loft(elbow,name,'blue',[rim(1,36),rim(1,52),rim(.985,55),rim(.962,56.8)])
    _grille(elbow,s,'Scapular intake',56.8,515.8,430.5,14.9,20.4,5,-.32)
    _hatch(elbow,s,'Shoulder access',56.8,[(514,398),(525,398),(528,404),
           (526,418),(521,423),(514,420)],[(521,402),(519.1,416)])
    _fastener(elbow,s,'Intake',507.8,444.2,56.8)
    # Sweep a short dog-leg panel break from the hub toward the shoulder.
    def trace(dx,dy):
        return [(x+dx,t,s*((.93+.07*(t-368)/29)*56.8+dy))
            for x,t in ((516,394),(519,388),(519,384),(511,377))]
    # Give each bend a real section. End plates over the entire bent
    # channel were non-planar, with opposing triangles crossing inside.
    loft(elbow,'Bearing key','navy',list(zip(trace(-.7,.69),trace(.7,.69),
                         trace(.7,-1.1),trace(-.7,-1.1))),0,False)
    loft(elbow,'Bearing key • edge','blue',list(zip(trace(.60,1.13),trace(1.73,.3),
                         trace(1.73,-1),trace(.60,-1))),0,False)
    # A short secondary skirt shields the hip wiring under the overhang.
    _hatch(root,s,'Hip service',45.1,[(493,242),(506,235),(529,241),
           (529,253),(520,262),(506,270),(495,260)],[(522,248),(506,263)])
    _bearing(root,'Hip axle','dark',499,195,s*47,25,11,.9)
    _bearing(elbow,'Shoulder axle','navy',476,400,s*29,34,34,.9)
    # Fill the underside behind the jaw, following the stock runway and
    # neck bores. The lower shell travels with the cuff and keeps its seam.
    edge=[(435,414),(430,433),(433,447),(441,460),(445,469),(454,473),
          (472,472),(489,460),(498,446),(471,437),(454,421)]
    if not modern:edge[0:4]=[(443,414),(443,433),(445,447),(451,460)]
    loft(elbow,'Wrist keel • cheek','blue',[
        [(455+(x-455)*k,447+(t-447)*k,s*y) for x,t in edge]
        for k,y in [(1,12),(1,30),(.96,37),(.84,40)]])

def _tail(root):
    tail=joint(root,'Tail  /  dorsal slot',P(532,183),rot=(0,-184,0),interval=(.05,.89))
    _bearing(tail,'Tail hinge','steel',532,183,0,12,21,1)
    # One uninterrupted metal plume. Two rolled ridges separate the three
    # sockets in its swept profile without adding a loose moving part.
    rows=[(178,520,541,7.8),(186,517,542,7.9),(197,510,539,7.9),(210,500,532,7.9),
          (222,492,524,7.9),(231,487,518,7.8),(235,486,515,7.8),
          (235.8,486.6,514.6,7.1),(236.8,485,514,7.8),
          (247,482,511,7.8),(258,481,511,7.8),(270,483,514,7.8),
          (274,484,516,7.8),(275,485.5,516,7.1),(276,485,517,7.8),
          (287,490,521,7.7),(298,495,522,7.5),(307,498,521,7.2),
          (315,500,518,6.7),(323,500,514,5.9),(333,499,509,5.1),
          (345,497.5,504,4),(357,495,498,3.5),(364,493,494.5,1.8)]
    # The tail stows entirely inside the rear half, behind the keyed insert.
    rows=[(183+(t-183)*.495,a,b,w) for t,a,b,w in rows]
    hull(tail,'Tail fin','silver',rows)

def build_body(root,elbow,modern=False):
    from wolf_limbs import _fore, _hind
    _keel(root,elbow,modern)
    for s in (-1,1):
        _back(root,elbow,s,modern)
    _tail(root)
    for s in (-1,1):
        _hind(root,s,modern)
        _fore(elbow,s)

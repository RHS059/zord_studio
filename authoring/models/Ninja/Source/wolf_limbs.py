"""Serviceable limb castings. Coordinates use the body tracing plane.
One unit represents approximately 30 mm at the seven-metre crown."""
from kit import *
from wolf_body import P, plate, loft, turn, _bearing

def _roll(j,s,name,m,center,section,N=32,datum=None):
    # Turn the complete section including its back wall. Flat lands between
    # chamfers leave readable highlights around the separate bearing races.
    x,t=center
    pts=[P(x+r*cos(i*tau/N),t+r*sin(i*tau/N),s*y)
         for r,y in section for i in range(N)]
    faces=[(a*N+i,a*N+(i+1)%N,b*N+(i+1)%N,b*N+i)
           for a in range(len(section)) for b in [(a+1)%len(section)] for i in range(N)]
    o=mesh(j,name,m,pts,faces,smooth=True)
    if datum:o['limb_center']=list(datum)
    return o

def _bolts(j,s,points,level,r=1.4,datum=None):
    # A dark countersink and a hexagonal head below its lip. Batch the
    # fasteners on each access cover so that they share a material chart.
    for name,m,N,profile in [
            ('Socket • countersink','dark',12,[(1.12,-.3),(1.12,.16),(.91,.4),(.7,.4),(.61,.10),(.61,-.3)]),
            ('Socket • hex','steel',6,[(.62,-.14),(.62,.21),(.51,.31)])]:
        verts=[];faces=[]
        for x,t in points:
            base=len(verts)
            verts.extend(P(x+r*rad*cos(i*tau/N),t+r*rad*sin(i*tau/N),s*(level+y))
                         for rad,y in profile for i in range(N))
            close=N!=6
            for a in range(len(profile)-int(not close)):
                b=(a+1)%len(profile)
                for i in range(N):
                    q=(i+1)%N
                    faces.append(tuple(base+k for k in (a*N+i,a*N+q,b*N+q,b*N+i)))
            if not close:
                faces.extend([tuple(base+i for i in reversed(range(N))),
                              tuple(base+2*N+i for i in range(N))])
        o=mesh(j,name,m,verts,faces)
        if datum:o['limb_center']=list(datum)

def _around(a,r,count,phase=0):
    return [(a[0]+r*cos(i*tau/count+phase),a[1]+r*sin(i*tau/count+phase)) for i in range(count)]

def _reveal(j,s,name,perimeter,opening,back,top,metal='silver'):
    # Form a return on both edges of an open plate. The floor is carried
    # by the backing shell below, so the cutout has a real shadow wall.
    def mix(f,y):
        return [(a+(c-a)*f,b+(d-b)*f,s*y) for (a,b),(c,d) in zip(perimeter,opening)]
    rows=[mix(0,back),mix(0,top-.42),mix(.14,top),mix(.84,top),mix(1,top-.48),mix(1,back)]
    n=len(perimeter)
    mesh(j,name,metal,sum([[P(*p) for p in row] for row in rows],[]),
         [(a*n+i,a*n+q,b*n+q,b*n+i) for a in range(len(rows))
          for b in [(a+1)%len(rows)] for i in range(n) for q in [(i+1)%n]])

def _paws(shin,s,off,ext,B,total,rear):
    # Cast each cuff in standing coordinates, then wind it back onto
    # the original carpal or hock pin. Preserve the common sole datum.
    cx,cy=ext
    def p(x,t):
        u,v=turn((x,t),ext,-total)
        return (u-cx+B[0],v-cy+B[1])
    def fragment(n,m,pts,lo,hi,b=1):
        return plate(shin,n,m,[p(x,t) for x,t in pts],s*(off+lo),s*(off+hi),b,2)
    f=192 if rear else 432
    def along(x):
        return f+(cy-f)*(x-333)/(cx-333)
    def contour(path):
        return [(a,along(a)+b) for a,b in path]
    fragment('Tapered metacarpal','silver',contour([
        (cx+1,-11),(cx+1,11),(cx-13,15),(cx-23,15),(352,10),(340,10),(328,8),
        (325,-9),(344,-10),(cx-22,-14),(cx-12,-14)]),-9.35 if rear else -10,10,1.9)
    # An open service panel reveals the end of the linear actuator.
    window=[(cx-19,-7),(cx-19,7),(cx-26,9),(353,6.8),(348,2),
            (348,-2),(353,-6.8),(cx-26,-9)]
    slot=[(cx-24,-3),(cx-24,3),(cx-27,4.8),(356,3.8),(353,1.1),
          (353,-1.1),(356,-3.8),(cx-27,-4.8)]
    fragment('Shin • service recess','dark',contour(window),9.3,10.24,.25)
    def line(path):return [p(*q) for q in contour(path)]
    _reveal(shin,s,'Shin • return flange',line(window),line(slot),off+10,off+11.65)
    fragment('Shin • actuator','steel',contour([
         (cx-23,-2.1),(cx-23,2.1),(370,2.1),(370,-2.1)]),10,10.98,.39)
    fragment('Shin • piston shaft','silver',contour([
         (370,-1.08),(370,1.08),(353,1.08),(353,-1.08)]),10,10.81,.32)
    fragment('Shin • shaft wiper','navy',contour([
         (373,-3.9),(373,3.9),(369,3.9),(369,-3.9)]),10,11.3,.44)
    _bolts(shin,s,line([(cx-21.45,0),(350.5,0)]),off+11.65,1.15)
    fragment('Ankle cuff','steel',contour([(346,-10),(346,10),(339,12),(331,10),
            (331,-10),(339,-12)]),-11,11,1.4)
    fragment('Ankle ring','silver',contour([(339,-12),(339,12),(335,12),(335,-12)]),-11.7,11.7,.7)
    fragment('Ankle • isolator','dark',contour([(335,-10),(335,10),(332,10),(332,-10)]),-11,11,.45)
    fragment('Articulated paw','silver',[(311,f-9),(318,f-12),(331,f-10),(334,f+7),
             (326,f+13),(322,f+21),(314,f+22),(310,f+18)],-12,12,1.3)
    fragment('Toe seat','dark',[(310,f+9),(321,f+13),(320,f+20),
            (312,f+27),(310,f+27)],-11.8,11.8,.65)
    for q in (-8.4,0,8.4):
        reach=f+(32 if q==0 else 30)
        fragment('Toe • pad','steel',[(310,f+12),(318,f+12),(320,f+17),
                (318.5,reach-6),(315,reach),(310,reach)],q-3.7,q+3.7,.78)
        fragment('Toe • claw','silver',[(317,f+13),(319,f+13),(322.5,f+17),
                (320,reach-6.8),(315,reach-.5),(314,reach-3),(317,f+19)],q-3.4,q+3.4,.65)
    fragment('Paw underlay','dark',[(309,f-7),(311,f-9),(312,f+25),(309,f+25)],-10,10,.25)
    x,t=p(324,f+1)
    _bearing(shin,'Ankle pin','steel',x,t,s*(off+12),6.5,2.4,.5,16)
    _roll(shin,s,'Ankle • bearing','silver',(x,t),
          [(3.1,off+12.8),(5.4,off+12.8),(5.4,off+13.48),
           (4.95,off+13.92),(3.5,off+13.92),(3.1,off+13.43)],16)
    _bearing(shin,'Ankle • plug','dark',x,t,s*(off+13.16),2.7,.84,.12,6)

def _hind(root,s,modern):
    A=(499,195);B=(460,276);r=48
    femur=joint(root,'Haunch '+('L' if s==1 else 'R'),P(*A,s*58),rot=(0,r,0),interval=(.18,.96))
    shin=joint(femur,'Rear hock',P(*B,s*34),rot=(0,-102-r,0),shift=(0,s*.24,0),interval=(0,.69))
    _paws(shin,s,34,turn(B,A,r),B,-102,True)
    perimeter=[(430,267),(431,246),(435,224),(442,203),(450,184),(460,168),(473,156),
               (489,150),(504,149),(520,153),(533,162),(542,174),(547,187),(548,203),
               (545,218),(537,234),(527,248),(511,268),(492,287),(477,299),(464,304),
               (451,303),(440,297),(433,286)]
    def rim(k,y):
        return [(486+(x-486)*k,229+(t-229)*k,s*y) for x,t in perimeter]
    # The return at the leading end of the shield passes over the new
    # cheek of the elbow during the tucked portion of the gallop.
    def bed(k,y):
        return [(x,t,z+s*max(0,(59-y)*.82)*max(0,min(1,(t-272)/18))) for x,t,z in rim(k,y)]
    loft(femur,'Haunch bed','steel',[bed(.91,48),bed(.98,50),bed(1,54),rim(1,60),rim(.99,64)])
    # A turned return below the edge of the shield holds the vent floor.
    _reveal(femur,s,'Haunch rim',[q[:2] for q in rim(1,0)],
            [q[:2] for q in rim(.91,0)],62.9,71.6)
    loft(femur,'Haunch recess','dark',[rim(.93,63),rim(.91,69.4)])
    # Compensate for the narrower die so the louver vanes are horizontal
    # in standing coordinates. Their trailing edges sit down inside the rim.
    def face(x,t):
        u,v=turn((x,t),A,-r)
        return (A[0]+(u-A[0])/(.886 if modern else 1),v)
    aperture=[(474,174),(474,230),(468,237),(435,237),
              (427,229),(427,197),(435,189),(455,179)]
    field=[(478,171),(478,232),(470,240),(433,240),
           (423,231),(423,195),(433,186),(453,176)]
    def project(path):return [face(*q) for q in path]
    panel=loft(femur,'Inlaid shield','silver',[rim(.887,69),rim(.884,72.25),
          rim(.870,72.75)],smooth=False)
    from mechanical import bore
    cutter=plate(femur,'Vent die','void',project(aperture),s*67,s*75)
    bore(cutter,[panel])
    _reveal(femur,s,'Vent • folded flange',project(field),project(aperture),71.5,73.22,'steel')
    for i in range(8):
        x=471.2-i*5.68
        # Sloped, overlapping returns shield the dark intake from above.
        left=174.25+.27*(474-x)+.27*max(0,455-x)
        right=min(236.5,230.5+(474-x)*.94,230+(x-427)*.92)
        row=[(x+2.02,69.15),(x+2.02,71.2),(x-.95,73.36),
             (x-2.08,73.36),(x-2.08,72.6),(x+.86,70.43),(x+.86,69.15)]
        loft(femur,'Vent • turned vane','silver',
             [[(*face(u,t),s*y) for u,y in row] for t in (left-.6,right+.7)],.18,False)
    # Seat the gold crest in a dark gasket. The brushed rim and recessed
    # six fasteners stop just below the highest plane of the gold stamping.
    _bearing(femur,'Socket','dark',*A,s*72,39.8,5.5,1.1,40)
    _roll(femur,s,'Crest • retaining ring','steel',A,
          [(34.6,73),(39.95,73),(39.95,74.6),(39.2,75.35),
           (35.7,75.35),(34.6,74.3)],40,A)
    _bolts(femur,s,_around(A,37.63,6,pi/6),75.35,1.1,A)
    _bearing(femur,'Signet rim','gold',*A,s*75.32,35.38,4.8,1.16,40)
    _bearing(femur,'Signet well','brass',*A,s*77.05,33.1,3,.67,40)
    _bearing(femur,'Wolf crest','gold',*A,s*78.5,31.6,3.2,1.3,40)
    def crest(u,v):return turn((499+u,195-v),A,-r)
    for name,m,w,z,h,b in [('Sigil keyline','brass',21,79,81.1,.5),('Sigil frame','gold',19.5,81,82.6,.5),
                             ('Sigil field','brass',16,82,83.1,.28)]:
        plate(femur,name,m,[crest(u*w,v*w) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],s*z,s*h,b)
    plate(femur,'Wolf glyph','gold',[crest(*q) for q in
          [(-15,-15),(15,-15),(15,14),(0,-1),(-15,14)]],s*83,s*84.7,.45)
    plate(femur,'Reflected field','gold',[crest(*q) for q in
          [(13,15),(-13,15),(0,2)]],s*83,s*85,.55)
    _bearing(femur,'Shield rivet base','dark',471,244,s*72,7.5,5,.5,20)
    _bearing(femur,'Shield rivet','silver',471,244,s*74,5.5,2.8,.8,20)
    _bolts(femur,s,[(471,244)],75.4,2.2,(471,244))
    for name,m,rad,z,d,b in [
        ('Patella','steel',22.5,72,6,1.1),('Piston rim','silver',20.8,75,5,1.3),
        ('Piston well','dark',17.4,77,4,.8),('Hub','silver',15.35,79,3.5,1.1)]:
        _bearing(femur,name,m,*B,s*z,rad,d,b)
    _roll(femur,s,'Hock • cap return','steel',B,
          [(5.5,80.42),(8.9,80.42),(8.9,80.95),(8.45,81.35),
           (6,81.35),(5.5,80.96)],24,B)
    _bolts(femur,s,_around(B,12.0,3),80.75,1.22,B)
    _bearing(femur,'Hub','steel',*B,s*80.75,4.45,.65,.18,6)

def _fore(root,s):
    A=(476,400);B=(440,341);r=-59
    upper=joint(root,'Foreleg '+('L' if s==1 else 'R'),P(*A,s*31),rot=(0,r,0),interval=(.22,.93))
    shin=joint(upper,'Carpal hinge',P(*B,s*18),rot=(0,98-r,0),shift=(0,s*.13,0),interval=(.02,.69))
    _paws(shin,s,18,turn(B,A,r),B,98,False)
    def cast(name,m,path,a,b,roll):
        plate(upper,name,m,[turn(q,A,-r) for q in path],s*a,s*b,roll,2)
    cast('Upper foreleg','silver',[(470,380),(450,386),(433,388),(415,388),
         (403,389),(397,397),(398,406),(408,414),(430,419),(445,420),
         (462,423),(478,418),(491,406),(491,394),(484,383)],27,42,2.5)
    cast('Elbow guard','steel',[(443,389),(447,396),(446,417),(451,419),
         (454,394),(450,388)],41,43.5,.6)
    cast('Elbow guard inset','silver',[(445,390),(449,394),(448,418),(450,418),
         (452,394),(448,389)],42,44,.3)
    # Routed inspection slot below the upper rotary housing.
    plate_outer=[(443,393),(443,406),(438,411),(421,411),
                 (417,407),(417,395),(420,392),(440,391)]
    opening=[(439,396),(439,405),(437,407),(422,407),
             (421,405),(421,397),(422,396),(437,395)]
    cast('Upper channel','dark',plate_outer,41.5,42.34,.23)
    _reveal(upper,s,'Upper • opening',[turn(q,A,-r) for q in plate_outer],
            [turn(q,A,-r) for q in opening],42,43.2)
    for x in (423,428.8,434.6):
        cast('Upper • air return','steel',[(x+1,395),(x+3.5,395),(x+1.7,408),
             (x-.8,408)],42,43,.32)
    for nm,m,rad,y,d,b in [('Carpal joint','steel',16,32,25,1.1),
       ('Carpal bearing','silver',14,43,5,1.2),('Carpal hub','steel',10,46,3,.9)]:
        _bearing(upper,nm,m,*B,s*y,rad,d,b,24)
    _bearing(upper,'Carpal insert','silver',*B,s*47.6,8.7,2,.5,6)
    _bolts(upper,s,[B],48.6,3.8,B)
    _bolts(upper,s,_around(B,11.75,4,pi*.25),45.5,1.03,B)
    for nm,m,rad,y,d,b in [('Shoulder coupler','navy',31,46,12,1.45),
       ('Shoulder drum','steel',30.2,52,14,1.8),('Shoulder rim','silver',28.5,59,8,1.7),
       ('Piston seal','dark',23.5,63,3,.7),('Piston face','silver',21.8,64.7,4.7,1.26)]:
        _bearing(upper,nm,m,*A,s*y,rad,d,b,36)
    _bolts(upper,s,_around(A,25.34,6,pi/6),63,1.21,A)
    _roll(upper,s,'Shoulder • witness groove','steel',A,
          [(13.1,66.5),(14.6,66.5),(14.6,67.22),(14.27,67.38),
           (13.4,67.38),(13.1,67.21)],36,A)
    _bolts(upper,s,_around(A,17.64,3),67.05,1.24,A)

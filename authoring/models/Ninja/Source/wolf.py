"""Cobalt wolf. Orthographic tracing plane is x (dorsal) / t (rostral).
All transformations are rigid. Wrist accessory has its own mount."""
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

def fuselage(root,elbow):
    # A slotted dorsal shell leaves the metal plume visible through the back.
    hull(root,'Thoracic keel','navy',[(159,455,482,16),(170,448,488,17),(251,448,487,17),(277,435,487,17),(315,437,494,23),(351,439,494,21)],1.2)
    hull(elbow,'Wrist keel','navy',[(355,434,496,19),(393,427,496,18),(415,428,497,17),(458,452,505,22)],.8)
    cyl(root,'Elbow spool','navy',P(508,353),.473,.842,'X',24,.015)
    cyl(elbow,'Outboard yoke','blue',P(546,353),.452,.26,'X',24,.021)
    cyl(elbow,'Inboard yoke','navy',P(449,353),.405,.13,'X',24,.022)
    cyl(elbow,'Pivot seat','navy',P(559,353),.306,.042,'X',20,.009)
    cyl(elbow,'Flexion cap','steel',P(561,353),.202,.03,'X',20,.008)
    cyl(elbow,'Hex key','dark',P(562.5,353),.102,.017,'X',6)
    # Dorsal insert below the stowed tail
    box(elbow,'Spine liner','navy',P(533,423),(.36,.212,.90),.045)

    for side in (-1,1):
        plate(root,'Bicep clevis','steel',[(445,280),(490,261),(478,338),(437,344)],23*side,42*side,2.1)
        plate(root,'Bicep inset','silver',[(449,283),(486,266),(474,334),(442,340)],39*side,44*side,1.6)
    ringX(root,'Shoulder receiver','dark',435,451,212,15.55,22.4)
    ringX(root,'Shoulder ferrule','steel',432,437,212,15.7,24.3)
    cyl(root,'Receiver base','void',P(449,212),.161,.011,'X',24)
    for side in (-1,1):
        # progress along dorsal halves, from rump down to the ear wells
        rows=[(155,466,520,35),(159,453,539,42),(170,449,551,45),(196,447,555,47),(228,445,551,46),(249,441,544,44),(271,442,537,41),(286,446,538,42),(311,455,543,43),(351,464,548,49),(355,464,548,51),(365,458,552,55),(389,453,556,58),(414,464,557,58),(441,453,555,55),(465,466,547,47),(480,478,531,39)]
        rings=[]
        for t,lo,hi,w in rows:
            # separate two shell halves with a narrow tail slot between
            if t<=249:lo=484
            elif t<=317:lo=478
            elif t<=386:lo=477
            rings.append([(min(487,lo+13),t,8.8*side),(lo,t,14*side),(lo,t,19*side),(lo+.18*(hi-lo),t,.56*w*side),(max(hi-45,lo+.25*(hi-lo)),t,.79*w*side),(hi-35,t,.93*w*side),(hi-20,t,w*side),(hi-10,t,.92*w*side),(hi-3,t,.70*w*side),(hi,t,.40*w*side),(hi,t,10*side),(hi-1.2,t,8.8*side)])
        loft(root,'Dorsal carapace','blue',rings[:10])
        loft(elbow,'Lower cuff','blue',rings[10:])
        # rounded flanks raised above shoulders, arced underside cut around axle
        def scale(pts,s):
            return [(503+(x-503)*s,392+(t-392)*s) for x,t in pts]
        fl=[(468,360),(470,341),(475,325),(483,312),(498,299),(514,289),(526,285),(524,305),(524,331),(527,352),(533,381),(534,403),(530,421),(519,439),(493,465),(467,467),(456,460),(474,451),(491,432),(506,414),(509,399),(506,385),(499,373),(486,364),(477,361)]
        up=[(469,351)]+fl[1:9]+[(526,351)]
        dn=[(469,355),(527,355)]+fl[10:] + [fl[0]]
        for p,name,edge in [(root,'Swept shoulder fairing',up),(elbow,'Wrist fairing',dn)]:
            loft(p,name,'blue',[[(x,t,side*k) for x,t in scale(edge,s)] for s,k in [(1,41),(1,52),(.985,55),(.93,57)]])
        for x,t in [(488,311),(497,303)]:
            plate(root,'Gill recess','navy',[(x-1,t+4),(x+2,t),(x+4,t+30),(x,t+31)],56*side,57.6*side)
        for i in range(3):
            t=(382,391,406)[i]
            plate(elbow,'Shoulder louver','navy',[(515,t),(526,t-2),(525,t+3),(514,t+5)],56*side,58*side)
        # broad aft fairing behind hind leg
        plate(root,'Rump armor','blue',[(478,168),(487,158),(522,159),(548,166),(552,194),(551,219),(539,266),(506,285),(484,256)],side*32,side*47.8,2.8,1)
        disk(root,'Hip axle','dark',499,195,side*47,25,11,1.5)
        disk(elbow,'Shoulder axle','navy',476,400,side*29,34,34,2)
    # transverse tail pivot, curved sword-like profile
    tail=joint(root,'Tail  /  dorsal slot',P(532,183),rot=(0,-184,0),interval=(.05,.89))
    disk(tail,'Tail hinge','steel',532,183,0,12,21,1)
    data=[(178,520,541,7.9),(198,512,540,7.8),(223,497,532,7.8),(246,490,520,7.8),(265,489,512,7.8),(280,490,512,7.8),(295,495,517,7.6),(326,516,531,7.4),(346,528,537,6.4),(364,534,537,2.6)]
    hull(tail,'Tail fin','silver',data)
    for s in (-1,1):
        plate(tail,'Tail blade accent','steel',[(521,193),(504,223),(495,248),(494,270),(497,288),(499,269),(503,247),(512,222)],s*7.5,s*8.1)

def paws(shin,sign,off,ext,B,total,rear):
    # plot in the fully extended pose, inverse-rotate about the hinge
    cx,cy=ext
    def p(x,t):
        q=turn((x,t),ext,-total)
        return (q[0]-cx+B[0],q[1]-cy+B[1])
    def fragment(n,m,pts,lo,hi,b=1):
        return plate(shin,n,m,[p(x,t) for x,t in pts],sign*(off+lo),sign*(off+hi),b)
    f=192 if rear else 432
    fragment('Tapered metacarpal','silver',[(cx+1,cy-12),(cx+1,cy+11),(cx-14,cy+16),(336,f+9),(324,f+8),(323,f-10),(343,f-10),(cx-16,cy-13)],-10,10,1.6)
    fragment('Shin inset','steel',[(cx-18,cy-9),(cx-17,cy+9),(340,f+6),(340,f-6)],9,10.8,0)
    fragment('Shin ridge','silver',[(cx-20,cy-5),(cx-20,cy+4),(345,f+2),(345,f-4)],10,12,0)
    fragment('Ankle cuff','steel',[(343,f-11),(343,f+10),(333,f+12),(327,f+10),(326,f-10),(331,f-12)],-10.8,10.8,1.4)
    fragment('Articulated paw','silver',[(311,f-8),(321,f-11),(333,f-8),(335,f+6),(322,f+18),(316,f+20),(310,f+19)],-11.2,11.2,1.2)
    for q in (-7.6,0,7.6):
        fragment('Toe','silver',[(310,f+12),(319,f+12),(322,f+16),(318,f+25),(311,f+30),(310,f+29)],q-3.4,q+3.4,0)
    fragment('Paw underlay','dark',[(309,f-7),(311,f-9),(312,f+25),(309,f+25)],-10,10,0)
    x,t=p(323,f+1)
    disk(shin,'Ankle pin','steel',x,t,sign*(off+11.5),5,2,0,12)

def hind(root,s):
    A=(499,195);B=(460,276);r=48
    femur=joint(root,'Haunch '+('L' if s==1 else 'R'),P(*A,s*58),rot=(0,r,0),interval=(.18,.96))
    shin=joint(femur,'Rear hock',P(*B,s*34),rot=(0,-102-r,0),shift=(0,s*.24,0),interval=(0,.69))
    paws(shin,s,34,turn(B,A,r),B,-102,True)
    for name,m,k,a,b,rad in [
        ('Haunch bed','steel',1,48,67,0),
        ('Haunch rim','silver',.977,64,71,2.0),
        ('Haunch recess','dark',.91,69,71.6,0),
        ('Inlaid shield','silver',.868,70,72.3,0)]:
        f=[(430,267),(431,246),(435,224),(442,203),(450,184),(460,168),(473,156),(489,150),(504,149),(520,153),(533,162),(542,174),(547,187),(548,203),(545,218),(537,234),(527,248),(511,268),(492,287),(477,299),(464,304),(451,303),(440,297),(433,286)]
        pts=[(486+(x-486)*k,229+(t-229)*k) for x,t in f]
        plate(femur,name,m,pts,a*s,b*s,rad,1)
    for i,(x1,x2) in enumerate([(446,532),(444,529),(443,524),(442,519),(441,514),(443,507),(461,501),(473,495),(479,488)]):
        t=221+i*6
        plate(femur,'Grille slit','steel',[(x1,t),(x2,t),(x2-2,t+2.5),(x1,t+2.5)],s*72.05,s*72.75)
    for name,m,r,z,d,b in [('Socket','dark',37,72,6,1.65),('Signet rim','gold',34,75,5,1.9),('Signet well','brass',30.5,77,3,1),('Wolf crest','gold',29,78.5,3.2,1.5)]:
        disk(femur,name,m,499,195,s*z,r,d,b,24)
    for name,m,w,z,h,b in [('Sigil keyline','brass',21,79,82,1.2),('Sigil frame','gold',19,81,83,.68),('Sigil field','brass',16,82,83.4,.5)]:
        plate(femur,name,m,[(499+u*w,195+v*w) for u,v in [(-1,-1),(1,-1),(1,1),(-1,1)]],s*z,s*h,b)
    plate(femur,'Wolf glyph','gold',[(484,180),(514,180),(499,195),(514,210),(484,210)],s*83,s*85,.85)
    mesh(femur,'Triangular boss','gold',[P(x,t,y*s) for x,t,y in [(484,180,84.8),(514,180,84.8),(499,195,84.8),(514,210,84.8),(484,210,84.8),(495,195,89)]],[(0,1,2,3,4),(0,1,5),(1,2,5),(2,3,5),(3,4,5),(4,0,5)])
    plate(femur,'Reflected field','gold',[(513,184),(513,206),(502,195)],s*83,s*84,.4)
    disk(femur,'Shield rivet base','steel',471,244,s*73,8,2,.5,12)
    disk(femur,'Shield rivet','silver',471,244,s*74,5.7,3,1,12)
    for name,m,x,r,z,d,b in [('Patella','dark',460,22,72,6,1.4),('Piston rim','silver',460,20.4,75,5,1.4),('Piston well','steel',460,17.3,77,4,.8),('Hub','silver',460,15.8,79,5,2)]:
        disk(femur,name,m,x,276,s*z,r,d,b)

def fore(root,s):
    A=(476,400);B=(440,341);r=-59
    upper=joint(root,'Foreleg '+('L' if s==1 else 'R'),P(*A,s*31),rot=(0,r,0),interval=(.22,.93))
    shin=joint(upper,'Carpal hinge',P(*B,s*18),rot=(0,98-r,0),shift=(0,s*.13,0),interval=(.02,.69))
    paws(shin,s,18,turn(B,A,r),B,98,False)
    plate(upper,'Upper foreleg','silver',[(455,412),(432,366),(427,346),(432,335),(442,331),(450,341),(475,369),(496,389),(494,416),(477,422)],s*20,s*42,2.2,1)
    plate(upper,'Elbow guard','steel',[(438,377),(433,346),(444,339),(464,365),(458,377)],s*41,s*44,1.2)
    plate(upper,'Elbow guard inset','silver',[(443,370),(437,347),(446,345),(458,367)],s*43,s*45,.6)
    for nm,m,r,y,d,b in [('Carpal joint','dark',16,32,25,1),('Carpal bearing','steel',13,43,5,1.4),('Carpal hub','silver',10,46,3,1)]:
        disk(upper,nm,m,*B,s*y,r,d,b,14)
    for nm,m,r,y,d,b in [('Shoulder coupler','navy',32,46,12,1.5),('Shoulder drum','steel',27,52,14,1.8),('Shoulder rim','silver',24.5,59,8,1.7),('Piston seal','steel',21,63,3,1),('Piston face','silver',19.5,65,5,1.6)]:
        disk(upper,nm,m,*A,s*y,r,d,b,20)

def head(root):
    # neck, split cowl and raked brow
    hull(root.parent,'Cranial collar','blue',[(435,456,520,29),(444,451,537,38),(464,453,542,43),(477,460,541,42)],.8)
    hull(root,'Cranial housing','blue',[(477,460,541,42),(490,474,536,38),(504,486,530,32),(517,488,519,27)],.45)
    hull(root,'Upper muzzle','silver',[(481,487,523,35),(504,486,526,36),(517,488,523,27),(541,489,518,18),(563,491,512,13),(577,491,508,10)],.55)
    hull(root,'Nasal crest','blue',[(484,520,535,15),(498,509,533,14),(519,505,527,11),(559,500,515,8),(578,498,509,7),(581,499,506,5)])
    hull(root,'Nose','navy',[(567,491,503,12),(574,490,504,11),(580,492,500,8)],.7)
    for s in (-1,1):
        # ear shell tapered on both axes
        loft(root,'Pinna','blue',[
            [(514,457,18*s),(522,480,19*s),(527,488,34*s),(510,476,40*s),(503,461,36*s)],
            [(535,462,21*s),(538,476,23*s),(539,482,33*s),(529,475,39*s),(527,463,37*s)],
            [(555,470,34*s),(556,471,34*s),(557,472,35*s),(556,471,36*s),(555,470,36*s)]],.45,False)
        mesh(root,'Ear inset','navy',[P(537,481,26*s),P(552,474,34*s),P(531,481,37*s),P(529,475,29*s)],[(0,1,2),(0,2,3),(1,3,2),(0,3,1)])
        # Recessed eye blade follows the silver cheek line
        def lens(n,m,coords):
            out=[(x,t,y*s) for x,t,y in coords]
            back=[(x-6,t-2,(y-5)*s) for x,t,y in coords]
            loft(root,n,m,[back,out],.3,False)
        lens('Eye liner','void',[(532,490,40.2),(516,503,37.4),(505,543,16.2),(519,524,23.1)])
        lens('Eye slit','ruby',[(529,495,38.9),(517.5,504.5,36.94),(508,538,18.83),(518,523,24.7)])
        lens('Cheek blade','silver',[(516,500,36),(495,490,43),(490,515,32),(502,552,18),(509,523,26)])
        lens('Cheek flare','blue',[(488,477,46),(463,466,47),(471,486,45),(487,508,40),(500,483,44)])
        for i in range(4):
            t=531+i*11
            y=s*(16-i*2.55)
            mesh(root,'Upper canine','ivory',[P(491,t-5,y),P(492,t+5,y),P(493,t,y-5*s),P(480 if i<3 else 478,t+1,y)],[(0,1,2),(0,2,3),(1,3,2),(0,3,1)])
    # Mandible rotates up into the sleeve
    jaw=joint(root,'Mandible',P(481,491),rot=(0,18,0),interval=(0,.42))
    hull(jaw,'Mandible core','steel',[(479,455,486,26),(493,453,486,32),(503,458,481,27),(517,466,481,19),(556,471,482,13),(572,475,483,9)],.8)
    hull(jaw,'Gum','void',[(495,474,485,25),(515,476,483,18),(562,476,482,11)],0)
    for s in (-1,1):
        for i in range(4):
            t=526+i*11
            y=s*(16-i*2.55)
            mesh(jaw,'Lower canine','ivory',[P(478,t-4,y),P(478,t+5,y),P(477,t,y-4*s),P(487,t+1,y)],[(0,1,2),(0,2,3),(1,3,2),(0,3,1)])
        disk(jaw,'Jaw bushing','navy',481,491,s*33,12,8)
        disk(jaw,'Jaw bearing','steel',481,491,s*37,8,3,0,12)

def glove(root):
    shell=joint(root,'Wolf glove',P(499,502),interval=(.84,1))
    # formed hollow shell, chamfered cheeks with angled proximal cuff
    # x,t,y in portrait projection, yz tilt is built into section stations
    contour=[(0,-.54),(0,.54),(.06,.88),(.18,1),(.76,1),(.94,.76),(1,.39),(1,-.39),(.94,-.76),(.76,-1),(.18,-1),(.06,-.88)]
    rows=[(496,483,486,442,546,50),(498,485,488,442,550,52),(507,495,498,445,549,53),(537,521,516,452,539,45),(558,544,548,460,532,32),(563,549,552,466,527,26),(590,594,594,482,521,18),(594,598,598,485,517,16)]
    def ring(row,th=0):
        a,b,c,x,X,w=row
        return [(x+th+(X-x-th*2)*u, a+(b-a)*(u/.54) if u<.54 else b+(c-b)*((u-.54)/.46),v*(w-th)) for u,v in contour]
    rings=[ring(r) for r in rows]
    rings.extend(ring(r,3) for r in reversed(rows[:-1]))
    # Reverse the inner end and bridge around the cuff. Outer nose is closed.
    N=len(contour); L=len(rings)
    fs=[]
    for i in range(L):
        if i==len(rows)-1:continue
        for k in range(N):
            h=(i+1)%L
            fs.append((i*N+k,i*N+(k+1)%N,h*N+(k+1)%N,h*N+k))
    fs += [tuple(range(N*g,N*(g+1))) for g in (len(rows)-1,len(rows))]
    mesh(shell,'Gauntlet shell','silver',[P(*v) for row in rings for v in row],fs,0,1,True)
    for s in (-1,1):
        f=[(462,486),(499,443),(511,444),(539,459),(547,470),(545,503),(528,546),(493,543),(482,507)]
        loft(shell,'Gauntlet cheek','silver',[[(x,t,(sg+max(0,485-t)*.45)*s) for x,t in f] for sg in [47.5,53]],1.75,False)
        disk(shell,'Gauntlet socket','navy',502,500,s*53,21.5,4,0,18)
        disk(shell,'Glove shield','blue',502,500,s*55,20.3,4,1.7,22)
        ball(shell,'Ion cap','blue',P(502,500,s*56),(.395,.395,.118),16,5,(90,0,0))
        plate(shell,'Glove jaw','steel',[(446,494),(457,486),(465,490),(479,509),(492,563),(469,554)],s*34,s*43,1.7)
        plate(shell,'Glove plate seam','dark',[(461,487),(465,483),(487,507),(493,543),(528,546),(527,548),(490,546),(484,509)],s*51,s*53.2,0)
        plate(shell,'Glove jaw bevel','silver',[(450,499),(458,496),(475,512),(485,557),(472,552)],s*39,s*44,1)
        plate(shell,'Glove jaw relief','dark',[(457,501),(469,505),(477,533),(465,528)],s*43,s*44.75,0)
    return shell

def build():
    root=joint(None,'Wolf',P(431,212),rot=(-90,-90,0))
    elbow=joint(root,'Wolf elbow',P(488,353))
    fuselage(root,elbow)
    for s in (-1,1):
        hind(root,s)
        fore(elbow,s)
    head(joint(elbow,'Wolf head',(2.08,0,5.02)))
    glove(elbow)
    return root

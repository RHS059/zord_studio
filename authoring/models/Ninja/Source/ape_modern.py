"""Ape / right arm • light armor. Local u, v, w model the standing figure.
Legs are the shoulder. The short nested actuators sit behind a hinged red hatch.
"""
from kit import *

def xyz(u,v,w):
    return v-1.98, u, 8.30-w
def q(p,n,m,pos,size,b=0,seg=1,rot=(0,0,0)):
    return box(p,n,m,xyz(*pos),(size[1],size[0],size[2]),b,seg,rot)
def drum(p,n,m,pos,r,d,axis='Y',v=16,b=0,seg=1,r2=None):
    if axis=='Z' and r2 is not None: r,r2=r2,r
    return cyl(p,n,m,xyz(*pos),r,d,dict(Y='X',X='Y',Z='Z')[axis],v,b,seg,r2)
def orb(p,n,m,pos,size,v=16,rings=8):
    return ball(p,n,m,xyz(*pos),(size[1],size[0],size[2]),v,rings)
def stamp(p,n,m,pts,lo,hi,axis='Y',b=0,seg=1):
    if axis=='Y':
        return prism(p,n,m,[(u,8.30-w) for u,w in pts],lo-1.98,hi-1.98,'X',b,seg)
    if axis=='Z':
        return prism(p,n,m,[(v-1.98,u) for u,v in pts],8.30-hi,8.30-lo,'Z',b,seg)
    return prism(p,n,m,[(v-1.98,8.30-w) for v,w in pts],lo,hi,'Y',b,seg)
def profile(p,n,m,u,v,w,contour,ax='Y',steps=24,sign=1):
    # Closed, turned profile, radius and offset from center
    verts=[];faces=[]
    for r,d in contour:
        for i in range(steps):
            a=tau*i/steps
            uvw=(u+r*cos(a),v+sign*d,w+r*sin(a)) if ax=='Y' else (u+sign*d,v+r*cos(a),w+r*sin(a)) if ax=='X' else (u+r*cos(a),v+r*sin(a),w+sign*d)
            verts.append(xyz(*uvw))
    for j in range(len(contour)):
        a=j*steps;c=(j+1)%len(contour)*steps
        for i in range(steps):
            nxt=(i+1)%steps
            faces.append((a+i,a+nxt,c+nxt,c+i))
    return mesh(p,n,m,verts,faces,smooth=True)

def coin(p,which,u,v,w,r,ax='X',s=1):
    # Recessed double-ended S seal, raised circular tips.
    def surface(U,V,off=0):
        return (u+s*off,v+U,w+V) if ax=='X' else (u+U,v-s*off,w+V)
    profile(p,which+' • burnished bezel','gold',u,v,w,[(r*.80,0),(r,0),(r,.028),(r*.93,.055),(r*.84,.055),(r*.80,.04)],ax,18,s if ax=='X' else -s)
    drum(p,which+' • coin','brass',surface(0,0,.016),r*.835,.048,ax,16)
    drum(p,which+' • face','gold',surface(0,0,.041),r*.755,.008,ax,16)
    for a in [-1,1]:
        lo,hi=sorted((-.03*a*r,.79*r*a))
        mid=.30*a*r
        q(p,which+' • glyph','brass',surface((lo+hi)/2,mid,.049),(.014,hi-lo,.052*r) if ax=='X' else (hi-lo,.014,.052*r))
        drum(p,which+' • stop','brass',surface(-.065*a*r,mid,.05),r*.112,.017,ax,8)

def shield(p,s):
    def slabs(name,m,pts,a,b,bevel=0):
        return stamp(p,name,m,pts,*sorted((s*a,s*b)),'X',bevel)
    # Teardrop, following outer radii of two cheek bearings
    outline=[(-.642,.517),(-.618,.344),(-.555,.211),(-.440,.090),(-.286,.024),(-.153,.004),(-.014,.024),(.094,.078),(.204,.173),(.302,.316),(.421,.565),(.544,.946),(.586,1.170),(.576,1.330),(.495,1.467),(.388,1.526),(.258,1.563),(.13,1.534),(-.041,1.409),(-.313,1.138),(-.503,.909),(-.591,.731)]
    def inset(k):
        return [((v+.02)*k-.02,(w-.765)*k+.765)for v,w in outline]
    slabs('Undercut • teardrop','black',inset(1.037),.620,.682)
    slabs('Rolled seat','steel',inset(1.012),.668,.714)
    slabs('Polished teardrop','silver',outline,.668,.745,.025)
    slabs('Flute bed','dark',inset(.87),.744,.751)
    # Louvered pressed-metal inset
    for i in range(11):
        z=.567+i*.054
        L=-.472+max(0,z-.803)*.97; R=.221+min(.272,(z-.436)*.375)
        q(p,'Stamped flute','silver',(s*.761,(L+R)/2,z),(.026,R-L,.031))
    for offset,hh,r,mat in [(-.164,.513,.421,'dark'),(.251,1.271,.202,'steel'),(.12,.955,.061,'silver')]:
        drum(p,'Riser',mat,(s*.774,offset,hh),r,.068,'X',16 if r>.2 else 8)
        if r>.10: profile(p,'Rolled edge','silver',s*.798,offset,hh,[(r*.86,0),(r*1.085,0),(r*1.085,.015),(r,.04),(r*.86,.033)],'X',16 if r>.3 else 12,s)
        if r<.3: drum(p,'Satin center','silver' if r>.1 else 'dark',(s*.829,offset,hh),r*.75,.045,'X',12 if r>.1 else 8)
    coin(p,'Ape seal',s*.808,-.164,.513,.389,'X',s)

def leg(root,s):
    side='L' if s<0 else 'R'
    # Telescoping into the red boot. Parallel black soles at the bear socket.
    p=joint(root,'Ape / hip '+side,xyz(.35*s,0,1.79),rot=(-s*4,0,0),interval=(.04,.46))
    boot=joint(p,'Ape / shin '+side,xyz(s*.35,0,1.38),shift=(0,0,.502),interval=(.31,.81))
    u=s*.346
    # Shin, front socket and boot sole
    stamp(boot,'Scarlet greave','red',[(-.55,.017),(.414,.017),(.353,1.532),(.122,1.621),(-.208,1.559),(-.431,1.379),(-.581,.941),(-.628,.493),(-.610,.166)],*sorted([.012*s,.655*s]),'X',.045)
    q(boot,'Greave • lip','red',(u,-.022,1.590),(.620,.684,.092),.034)
    q(boot,'Greave • collar inset','wine',(u,0,1.64),(.524,.607,.034))
    stamp(boot,'Toe block','black',[(-.745,.112),(-.667,.021),(-.291,.021),(-.291,.413),(-.561,.412),(-.690,.31)],u-.251,u+.251,'X',.041)
    stamp(boot,'Toe thrust','rubber',[(-.764,.02),(-.764,.199),(-.704,.25),(-.182,.051),(-.205,.007)],*sorted([u-.24,u+.24]),'X',.014)
    for j in (0,1,2):
        q(boot,'Tread','rubber',(u,.02+.16*j,.011),(.493,.079,.040))
    q(boot,'Knee recess','void',(u,-.580,.889),(.452,.108,.924),.027)
    q(boot,'Shin underplate','steel',(u,-.636,.749),(.309,.026,.460))
    q(boot,'Reflector','silver',(u,-.652,.759),(.269,.016,.407))
    obl=[(-.222,1.071),(-.211,1.475),(-.144,1.584),(-.036,1.629),(.070,1.622),(.170,1.562),(.213,1.454),(.213,1.09),(.170,.986),(.072,.924),(-.055,.921),(-.163,.98)]
    stamp(boot,'Patellar rim','red',[(x+u,z)for x,z in obl],-.693,-.483,b=.026)
    stamp(boot,'Patellar slot','black',[(.703*x+u,1.247+.762*(z-1.247))for x,z in obl],-.71,-.687)
    drum(boot,'Knee button','gold',(u,-.726,1.095),.134,.081,'Y',12)
    drum(boot,'Knee button • center','brass',(u,-.763,1.095),.103,.01,'Y',8)
    drum(boot,'Knee button • cap','gold',(u,-.771,1.095),.088,.012,'Y',8)
    # assembled arm socket, facing world +X
    # Bore in the two boot halves captures the r=.15 shoulder stud.
    def arch(r):
        return [(s*(.009+r*sin(i*pi/10)),.620+r*cos(i*pi/10)) for i in range(11)]
    stamp(boot,'Split socket','red',arch(.174)+[(.009*s,.021),(.578*s,.021),(.648*s,.095),(.648*s,1.348),(.558*s,1.499),(.009*s,1.499)],.395,.567,b=.018)
    stamp(boot,'Socket sleeve','dark',arch(.155)+arch(.207)[::-1],.418,.576)
    shield(boot,s)
    drum(p,'Satin piston','steel',(u,-.013,1.252),.21,1.017,'Z',14)
    drum(p,'Shrouded piston','silver',(u,-.021,1.54),.240,.416,'Z',14,.016)
    stamp(p,'Calf • slide','dark',[(-.313,1.328),(-.25,1.662),(-.155,1.742),(.237,1.732),(.322,1.342)],*sorted((s*.474,s*.537)),'X',.011)
    stamp(p,'Calf • inset','silver',[(-.261,1.364),(-.173,1.646),(.162,1.651),(.221,1.364)],*sorted((s*.530,s*.556)),'X',.008)
    drum(p,'Upper leg collar','steel',(u,-.013,1.745),.242,.061,'Z',14)
    q(p,'Piston guide','steel',(u+.105*s,-.209,1.38),(.026,.018,.52))
    drum(p,'Hip pivot','dark',(u,.085,1.868),.064,.721,'Y',10)

def build():
    # Rotate upside down, then turn the face towards the front.
    root=joint(None,'Ape',xyz(0,0,1.82),rot=(180,0,90))
    for s in (-1,1): leg(root,s)
    elbow=joint(root,'Ape elbow',xyz(-.335,0,2.03))
    trunk(root,elbow)
    head(elbow)
    shape_armor(root)
    import edition as ed
    ed.gauntlet(elbow, "Ape", xyz(0,0,3.64))
    return root

def arm(p,s):
    side='L' if s<0 else 'R'
    # Paired actuators slide out through the flanks, extending the forearms.
    u=.296*s; v=.212; w=2.878
    a=joint(p,'Ape / shoulder '+side,xyz(u,v,w),rot=(-s*3.5,10,0),shift=(-.161,s*.674,0),interval=(.28,.77))
    a['swing']=[0,52,0]
    q(a,'Sliding trunnion','brass',(u-s*.181,v,w-.058),(.449,.228,.233),.036)
    q(a,'Shoulder','black',(u,v,w+.052),(.531,.489,.362),.069)
    q(a,'Shoulder • gold band','gold',(u,v,w-.066),(.546,.512,.14),.047)
    drum(a,'Temple stud','silver',(u-.122*s,v-.266,w-.024),.104,.047,'Y',12)
    drum(a,'Temple stud • seat','brass',(u-.122*s,v-.236,w-.024),.138,.053,'Y',14)
    drum(a,'Upper piston','black',(u,v,w-.316),.154,.429,'Z',14)
    b=joint(a,'Ape / forearm '+side,xyz(u,v,w-.425),shift=(-.018,0,.483),rot=(0,13,0),interval=(.04,.36))
    drum(b,'Vambrace','red',(u,v,w-.326),.191,.617,'Z',12,.025,1,.245)
    drum(b,'Bracelet','red',(u,v,w-.126),.254,.174,'Z',12,.017)
    drum(b,'Bracelet • rim','gold',(u,v,w-.052),.251,.048,'Z',12)
    drum(b,'Cuff','gold',(u,v,w-.64),.210,.087,'Z',12,.016)
    # Retract the small red grips into the shell before bending the elbow
    # so the forearm heel remains flush as the waist opens.
    b=joint(b,'Ape / hand '+side,xyz(u,v,w-.558),shift=(-.06974,0,.30205),interval=(.01,.22))
    # Red eyelet on each hand
    profile(b,'Grasp','red',u,v,w-.486,[(.080,-.112),(.146,-.112),(.171,-.082),(.171,.082),(.145,.112),(.08,.112)],'Y',10)
    q(b,'Thumb','red',(u+s*.018,v-.091,w-.438),(.270,.097,.083))

def trunk(p,elbow):
    # Waist tapers and the V buckle.
    q(p,'Hip core','red',(0,0,1.775),(1.248,.843,.246),.061)
    stamp(p,'Pelvis','red',[(-.627,1.855),(.627,1.855),(.592,1.678),(.358,1.642),(0,1.508),(-.358,1.642),(-.592,1.678)],-.443,-.321,b=.026)
    for ht,th,m in [(1.884,.122,'white'),(2.013,.160,'gold')]:
        q(p,'Sash',m,(0,0,ht),(1.174,.838,th),.035)
    stamp(p,'Sash • lower chevron','white',[(-.59,1.937),(-.306,1.937),(0,1.807),(.306,1.937),(.59,1.937),(.59,1.823),(.306,1.823),(0,1.689),(-.306,1.823),(-.59,1.823)],-.469,-.377,'Y',.014)
    stamp(p,'Sash • center','gold',[(0,2.253),(.31,2.018),(0,1.780),(-.31,2.018)],-.502,-.379,b=.018)
    drum(p,'Sash • circular socket','dark',(0,-.510,2.012),.14,.04,'Y',16)
    drum(p,'Sash • circular inlay','silver',(0,-.542,2.012),.101,.038,'Y',16,.01)
    # Offset transverse bearing. Lower sash, red chest and folded hatch turn
    # forward together. The exposed side plate stays with the shoulder.
    drum(p,'Elbow • barrel','gold',(-.335,0,2.03),.176,.824,'Y',16,.012)
    drum(p,'Elbow • bezel','gold',(-.335,-.401,2.03),.158,.052,'Y',16,.008)
    drum(elbow,'Elbow • pivot','steel',(-.335,-.428,2.03),.123,.021,'Y',16)
    drum(elbow,'Elbow • cap','dark',(-.335,-.449,2.03),.070,.024,'Y',6)
    # The rounded return guard is concealed by the folded-up arm in the
    # neutral position. It shields the gap that opens up in the bent position.
    drum(p,'Elbow • return guard','rubber',(.052,0,2.103),.328,.692,'Y',16,.017)
    drum(p,'Elbow • side guard','steel',(.052,-.35,2.103),.264,.048,'Y',14,.009)
    drum(p,'Elbow • insert','dark',(.052,-.383,2.103),.223,.024,'Y',16)
    drum(p,'Elbow • lock','gold',(.052,-.395,2.103),.081,.017,'Y',10)
    q(p,'Lower sash','white',(0,0,2.135),(1.174,.838,.101),.035)
    p=elbow
    # Round-front breastplate with opening back hatch
    # A continuous double-curved shell beneath the crescent-shaped side guards.
    sections=[(2.124,.567,-.429),(2.186,.619,-.511),(2.413,.679,-.594),(2.69,.668,-.598),(2.927,.634,-.507),(3.111,.589,-.447),(3.17,.521,-.379)]
    layers=[]
    for w,r,d in sections:
        layers.append([xyz(x*r,a*d,w)for x,a in [(-1,-.076),(-1,.685),(-.928,.909),(-.741,1),(.741,1),(.928,.909),(1,.685),(1,-.076)]])
    shellfaces=[tuple(range(7,-1,-1)),tuple(range(48,56))]
    for i in range(6):
        for k in range(8):
            a=8*i+k; b=8*i+(k+1)%8
            shellfaces.append((a,b,b+8,a+8))
    mesh(p,'Pectoral shell','red',sum(layers,[]),shellfaces,smooth=True)
    q(p,'Hatch • lintel','red',(0,.185,3.139),(1.161,.477,.098),.031)
    q(p,'Hatch • sill','red',(0,.184,2.19),(1.338,.513,.118),.025)
    q(p,'Hatch • interior','wine',(0,.005,2.675),(1.245,.112,.874),.033)
    hatch=joint(p,'Ape / dorsal hatch',xyz(0,.472,3.073))
    hatch['swing']=[0,110,0]
    q(hatch,'Back hatch','red',(0,.423,2.66),(1.293,.189,.973),.043,2)
    q(hatch,'Back inset','wine',(0,.517,2.674),(1.014,.034,.689),.011)
    q(hatch,'Back plate','red',(0,.531,2.674),(.965,.031,.643),.008)
    for s in (-1,1):
        # Cutaway of the back cover shows the corresponding dark & brass actuator
        q(hatch,'Hatch • lower skirt','red',(.634*s,.198,2.4),(.103,.464,.390),.019)
        q(hatch,'Hatch • upper skirt','red',(.634*s,.200,3.021),(.103,.443,.252),.018)
        q(hatch,'Hatch • stile','red',(.634*s,.353,2.663),(.116,.202,.579),.031)
        drum(hatch,'Hatch • hinge','red',(.422*s,.428,3.038),.089,.321,'X',10)
        drum(hatch,'Hatch • hinge cap','wine',(.427*s,.478,3.051),.041,.087,'Y',8)
        drum(hatch,'Hatch • lock','wine',(.478*s,.472,2.294),.033,.073,'Y',9)
        arm(p,s)
        def overlay(n,m,pts,a,b,bev=0):
            stamp(p,n,m,pts,*sorted((s*a,s*b)),'X',bev)
        # These swept panels pick up the curved lower arc of the shoulder seal.
        overlay('Gauntlet • undercut','wine',[(-.183,2.118),(-.417,2.156),(-.568,2.352),(-.603,2.594),(-.501,2.846),(-.252,3.074),(.074,3.125),(.128,2.993),(-.119,2.696),(-.104,2.372)],.496,.686,.016)
        overlay('Gauntlet • carapace','red',[(-.179,2.150),(-.407,2.205),(-.544,2.398),(-.562,2.571),(-.487,2.806),(-.237,3.037),(.075,3.091),(.108,3.007),(-.152,2.698),(-.144,2.401)],.669,.720,.022)
        overlay('Gauntlet • leading edge','silver',[(-.539,2.464),(-.483,2.761),(-.244,2.987),(-.111,3.029),(-.418,2.738)],.717,.731)
        overlay('Cuff • seam','dark',[(-.147,3.006),(.286,2.995),(.374,3.115),(-.057,3.133)],.606,.685,.008)
        overlay('Cuff • slide','silver',[(-.092,3.034),(.244,3.027),(.283,3.067),(-.04,3.079)],.680,.693)
        overlay('Inset • rail','wine',[(.047,2.489),(.091,2.459),(.191,2.574),(.142,2.593)],.543,.698)

    drum(p,'Chest medallion • cup','wine',(0,-.513,2.666),.38,.186,'Y',18)
    coin(p,'Chest medallion',0,-.590,2.666,.377,'Y')
    stamp(p,'Upper sash','white',[(-.54,2.195),(-.213,2.195),(0,2.308),(.213,2.195),(.54,2.195),(.54,2.108),(.218,2.083),(0,2.204),(-.218,2.083),(-.54,2.108)],-.627,-.421,b=.012)

def head(p):
    h=joint(p,'Ape / head',xyz(0,0,3.17))
    drum(h,'Collar','wine',(0,0,3.213),.355,.138,'Z',16,.016)
    drum(h,'Collar • armor','red',(0,0,3.249),.374,.147,'Z',16,.021,1,.313)
    drum(h,'Head • neck','dark',(0,0,3.36),.255,.218,'Z',16)
    # Flared cheek guards, crown and band
    orb(h,'Crown','red',(0,.023,3.652),(.648,.64,.572),16,7)
    drum(h,'Band • gilt edge','gold',(0,.01,3.71),.335,.073,'Z',16,.012,1,.301)
    drum(h,'Band • visor','black',(0,.0,3.642),.329,.096,'Z',16,.012)
    drum(h,'Band • rivet','gold',(0,-.332,3.679),.066,.048,'Y',12,.009)
    q(h,'Guard • back','red',(0,.121,3.455),(.585,.374,.411),.063)
    drum(h,'Rear access','wine',(0,.303,3.492),.086,.042,'Y',12,.009)
    drum(h,'Rear access • hole','void',(0,.326,3.492),.055,.019,'Y',12)
    for s in (-1,1):
        stamp(h,'Guard • ear','red',[(s*u,w)for u,w in [(.154,3.231),(.39,3.217),(.316,3.449),(.316,3.663),(.201,3.641),(.175,3.473)]],-.217,.198,b=.024,seg=1)
        drum(h,'Auditory pickup','gold',(.317*s,-.02,3.557),.077,.038,'X',10)
        stamp(h,'Crown • V','gold',[(s*u,w)for u,w in [(.0,3.737),(.194,3.987),(.294,3.884),(.103,3.702)]],-.302,-.182,b=.013)
        stamp(h,'Crown • inlay','brass',[(s*u,w)for u,w in [(.087,3.748),(.193,3.946),(.251,3.896),(.146,3.740)]],-.311,-.301)
        drum(h,'Crown • stud','red',(.195*s,-.316,3.887),.038,.022,'Y',9)
    # Sculpted faceted primate mask with low brow, high cheekbones, angular muzzle.
    face=[(3.258,.087,-.280),(3.303,.133,-.31),(3.364,.142,-.337),(3.416,.136,-.337),(3.475,.169,-.293),(3.503,.172,-.300),(3.551,.189,-.305),(3.605,.199,-.305)]
    vs=[]; fs=[]
    for w,r,y in face:
        vs.extend(xyz(a*r,v,w) for a,v in [(-1,-.137),(-.831,y+.066),(-.60,y+.016),(0,y),(.60,y+.016),(.831,y+.066),(1,-.137)])
    for row in range(len(face)-1):
        j=row*7
        for i in range(7): fs.append((j+i,j+(i+1)%7,j+(i+1)%7+7,j+i+7))
    fs.extend([tuple(range(7)),tuple(range(len(vs)-7,len(vs)))])
    mesh(h,'Face • forged mask','silver',vs,fs)
    for s in (-1,1):
        stamp(h,'Eye surround','dark',[(s*u,w)for u,w in [(.028,3.524),(.163,3.570),(.144,3.497),(.059,3.487)]],-.311,-.223,b=.004)
        stamp(h,'Eye','ruby',[(s*u,w)for u,w in [(.047,3.519),(.137,3.546),(.117,3.504),(.063,3.504)]],-.317,-.306)
        stamp(h,'High brow','silver',[(s*u,w)for u,w in [(0,3.515),(.185,3.561),(.191,3.593),(.0,3.581)]],-.33,-.21,b=.009)
    stamp(h,'Nose bridge','steel',[(-.033,3.56),(.033,3.56),(.071,3.417),(.034,3.401),(-.035,3.401),(-.071,3.417)],-.348,-.281,b=.012)
    for s in (-1,1):
        drum(h,'Nostril','dark',(.035*s,-.349,3.432),.012,.005,'Y',8)
    q(h,'Mouth','dark',(0,-.331,3.358),(.162,.012,.015),.004)
    q(h,'Chin','silver',(0,-.313,3.313),(.139,.027,.047),.009)

def shape_armor(root):
    # Machine the neutral solids into a slimmer taper while preserving the
    # bearing surfaces on the cross-pin and the throat of the glove socket.
    def curve(w,points):
        for (a,x),(b,y) in zip(points,points[1:]):
            if w<=b:return x+(y-x)*max(0,min(1,(w-a)/(b-a)))
        return points[-1][1]
    for o in root.children_recursive:
        if o.type!='MESH': continue
        name=o.name
        parent=o.parent.name
        center=Vector(o.parent['pivot'])+o.location
        for vert in o.data.vertices:
            x,y,z=vert.co+center
            u,v,w=y,x+1.98,8.30-z
            if parent.startswith('Ape / shin'):
                if name.startswith('Socket sleeve'):continue
                if name.startswith('Split socket'):
                    if w>.937:w=.937+.59*(w-.937)
                    if abs(u)>.31:u=copysign(.31+.755*(abs(u)-.31),u)
                else:
                    k=.844
                    if name.startswith(('Patellar','Knee button')):v+=.057
                    if name.startswith(('Scarlet','Greave','Toe','Patellar','Knee','Shin','Reflector')):
                        v=v*.716 if v<0 else v
                    else:v=v*k
                    w*=k
                    u*=.835
            elif parent.startswith('Ape / hip'):
                v*=.855
                u*=.846
            elif parent=='Ape':
                v*=.814
                u*=.806
            elif parent in ('Ape elbow','Ape / dorsal hatch'):
                if name.startswith('Elbow'):
                    v*=.814
                    u*=.806
                elif name.startswith('Chest medallion'):
                    v=v*.872
                    u*=.885
                    w=2.666+.885*(w-2.666)
                else:
                    k=curve(w,[(2.102,.647),(2.384,.861),(2.554,.892),(3.010,.824),(3.17,.788)])
                    v*=k
                    u*=curve(w,[(2.12,.763),(2.38,.84),(2.61,.86),(3.17,.804)])
            elif parent.startswith(('Ape / shoulder','Ape / forearm','Ape / hand')):
                u*=.811
                v*=.769
            elif parent=='Ape / head':
                u*=.858
                v*=.844
            else: continue
            vert.co=Vector(xyz(u,v,w))-center

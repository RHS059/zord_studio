"""Parametric, rigid, shared hand assembly. Run with Blender 4.3 in background."""
from pathlib import Path
from math import *
import bpy,bmesh,sys,json,os
from mathutils import Vector as V,Quaternion as Q,Matrix
from mathutils.bvhtree import BVHTree
import numpy as np
from collections import defaultdict
ROOT=Path(__file__).resolve().parent
sys.path.insert(0,str(ROOT))
from formats import write_glb
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
COLORS={'Carbon':('21262b',.34,.33),'Onyx':('0e1117',.16,.36),'Face':('30373a',.35,.295),'Core':('171e22',.55,.27),
        'Pin':('6a757c',.77,.231),'Steel':('909ca8',.76,.24),'White':('f0f0eb',.15,.228),'Silver':('dcdfe3',.71,.255),
        'Gold':('f8ab1e',.69,.203),'Red':('d51020',.3,.23),'Cherry':('860d1f',.43,.32),'Blue':('143897',.48,.23),
        'Bore':('06080d',.08,.47),'Emerald':('009457',.52,.197),'Navy':('19254b',.27,.197),'Ice':('b5bfca',.27,.271)}
def linear(v):return (v/255/12.92 if v<=10 else ((v/255+.055)/1.055)**2.4)
def material(m):
    if m in bpy.data.materials:return bpy.data.materials[m]
    c,metal,rough=COLORS[m]
    mat=bpy.data.materials.new(m);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF')
    mat.diffuse_color=bs.inputs['Base Color'].default_value=tuple(map(linear,bytes.fromhex(c)))+(1.,)
    mat.metallic=bs.inputs['Metallic'].default_value=metal
    mat.roughness=bs.inputs['Roughness'].default_value=rough
    bs.inputs['Coat Weight'].default_value=.19
    return mat
def joint(name,parent,center):
    o=bpy.data.objects.new(name,None);collection.objects.link(o)
    o.empty_display_type='SPHERE';o.empty_display_size=.02;o.parent=parent
    o.location=V((s*center[0],*center[1:]));o.rotation_mode='QUATERNION'
    pivots[name]=o
    return o
def mesh(p,n,m,verts,faces,b=0,smooth=False,seg=1):
    if 'proxy' in args:
        if n in {'Locking head','Tip lock','Socket floor','Well','Bridge mark','Nail','Hinge seat','Pad notch','Socket lips','Key socket','Heel rib','Lifeline','Wing bevel'}:return None
        b=0
    vv=[V((s*x,y,z))for x,y,z in verts]
    o=bpy.data.objects.new(p.name+'   '+n,bpy.data.meshes.new(n));collection.objects.link(o)
    o.parent=p
    co=sum(vv,V())/len(vv);o.location=co
    me=o.data;me.from_pydata([v-co for v in vv],[],faces);me.materials.append(material(m))
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    for f in bm.faces:f.smooth=True
    for e in bm.edges:e.smooth=e.calc_face_angle(0)<radians(36) if b or smooth else False
    bm.to_mesh(me);bm.free()
    if b:
        bv=o.modifiers.new('Edge radius','BEVEL');bv.width=b;bv.segments=seg;bv.limit_method='ANGLE';bv.angle_limit=radians(30);bv.harden_normals=True
        if not smooth:
            w=o.modifiers.new('Flat faces','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=63
    return o
def loft(p,n,m,rows,b=0,smooth=False,seg=1,closed=False):
    k=len(rows[0]);v=sum(rows,[]);l=len(v)
    ff=[] if closed else [tuple(range(k-1,-1,-1)),tuple(range(l-k,l))]
    for i in range(l if closed else l-k):
        j=i+1 if (i+1)%k else i+1-k
        ff.append((i,j,(j+k)%l,(i+k)%l))
    return mesh(p,n,m,v,ff,b,smooth,seg)
def pt(axis,x,y,z):
    return (z,x,y) if axis=='X' else (x,z,y) if axis=='Y' else (x,y,z)
def plate(p,n,m,pts,a,c,axis='Z',b=0,seg=1):
    return loft(p,n,m,[[pt(axis,x,y,z)for x,y in pts] for z in [a,c]],b,False,seg)
def box(p,n,m,center,size,b=0,seg=1):
    x,y,z=center;w,h,d=[a*.5 for a in size]
    return plate(p,n,m,[(x-w,y-h),(x+w,y-h),(x+w,y+h),(x-w,y+h)],z-d,z+d,b=b,seg=seg)
def octa(x,y,w,h,c):
    w*=.5;h*=.5
    return [(x+u,y+v)for u,v in [(-w,-h+c),(-w+c,-h),(w-c,-h),(w,-h+c),(w,h-c),(w-c,h),(-w+c,h),(-w,h-c)]]
def tube(p,n,m,center,r,d,axis='X',b=0,r0=0,N=16):
    if 'proxy' in args:N=8
    c=V(center)
    prof=[(r,-d/2),(r,d/2)]+([(r0,d/2),(r0,-d/2)] if r0 else [])
    return loft(p,n,m,[[tuple(c+V(pt(axis,R*cos(i*2*pi/N),R*sin(i*2*pi/N),z)))for i in range(N)]for R,z in prof],b,True,closed=bool(r0))
def ball(p,n,m,center,r,N=16,M=8):
    if 'proxy' in args:N,M=8,5
    c=V(center)
    return loft(p,n,m,[[tuple(c+V((r*cos(a)*cos(j*2*pi/N),r*cos(a)*sin(j*2*pi/N),r*sin(a)))) for j in range(N)]for a in np.linspace(-1.445,1.445,M)],0,True)
def chan(node,axis,lo,hi,group,label,key=None):
    channels.append(dict(node=node.name,key=key or node.name,axis=[axis[0],axis[2],-axis[1]],min=lo,max=hi,group=group,label=label))
def master_socket(p):
    # Upright wrist post and barrel held between cheeks under the two palm plates
    tube(p,'End stud','Carbon',(0,-.178,0),.079,.195,'Y',.006,N=20)
    tube(p,'Post lip','Face',(0,-.234,0),.083,.024,'Y',.003,N=20)
    tube(p,'Peg shoulder','Core',(0,-.103,0),.102,.048,'Y',.005,N=20)
    ball(p,'Wrist ball','Pin',(0,0,0),.088,20,10)
def palm(p,side):
    # Every fixture consists of a left and right moulding, meeting down the palm.
    x=.209*side
    def pl(n,m,outline,lo,hi,b=.004):
        return plate(p,n,m,[(u*side,v)for u,v in outline],lo,hi,b=b)
    pl('Carpal foundation',frame,[(.004,.143),(.16,.143),(.189,.048),(.378,.048),(.423,.103),(.422,.607),(.39,.687),(.004,.687)],-.118,.028,.009)
    pl('Carpal seat',frame,[(.003,.021),(.306,.021),(.336,.067),(.302,.143),(.004,.143)],-.13,-.106)
    tube(p,'Wrist cheek','Core',(.147*side,.016,0),.095,.059,b=.005)
    tube(p,'Axle','Steel',(.131*side,.016,0),.047,.066,b=.003)
    pl('Mid palm',palmcol,[(.014,.389),(.354,.389),(.407,.443),(.407,.625),(.023,.625),(.014,.608)],.025,.079,.005)
    pl('Wing bevel',frame,[(.081,.556),(.332,.556),(.382,.605),(.081,.605)],.078,.089,.002)
    if side<0:
        pl('Heel guard',palmcol,[(.074,.048),(.369,.051),(.414,.096),(.414,.281),(.359,.37),(.079,.37)],.019,.102,.009)
        for i in range(2):
            xx=side*(.256+.104*i);box(p,'Heel rib',frame,(xx,.161,.103),(.092,.168,.019),.004)
        pl('Lifeline',frame,[(.08,.429),(.289,.429),(.346,.473),(.08,.473)],.079,.096,.003)
    else:
        # A notched thenar block and three sides of the thumb socket.
        if variant=='Dragonzord':
            pl('Thenar block',palmcol,[(.078,.045),(.304,.045),(.395,.101),(.395,.128),(.296,.128),(.242,.18),(.243,.401),(.08,.393)],.018,.163,.007)
        else:pl('Thenar block',palmcol,[(.078,.045),(.303,.045),(.395,.103),(.395,.15),(.305,.15),(.269,.19),(.269,.287),(.302,.326),(.407,.326),(.407,.376),(.297,.445),(.081,.393)],.018,.163,.007)
        pl('Thumb saddle',frame,[(.266,.123),(.434,.123),(.434,.351),(.266,.351)],.025,.084,.005)
        pl('Thenar return',frame,[(.428,.388),(.405,.433),(.321,.479),(.283,.435),(.391,.362)],.064,.105)
    pl('Palm spine',frame,[(.002,.161),(.067,.161),(.067,.604),(.002,.604)],.02,.066,.004)
    pl('Lock plate',palmcol,[(.005,.385),(.061,.385),(.06,.54),(.005,.54)],.067,.103,.003)
    pl('Key socket','Core',[(.002,.458),(.037,.458),(.037,.527),(.002,.527)],.101,.107,.002)
    pl('Socket flange',frame,[(.006,.602),(.42,.602),(.411,.684),(.006,.684)],-.089,.037,.004)
    # Separate dorsal cladding and raised edge returns.
    pl('Dorsal shell',armor,[(.003,.039),(.383,.039),(.45,.118),(.45,.448),(.417,.485),(.417,.588),(.003,.588)],-.179,-.115,.009)
    pl('Knuckle shell',armor,[(.004,.596),(.416,.596),(.444,.626),(.444,.773),(.377,.819),(.005,.819)],-.177,-.092,.007)
    pl('Side return',armor,[(.418,.105),(.457,.131),(.457,.479),(.443,.509),(.418,.509)],-.124,.045,.006)
    pl('Forward return',armor,[(.408,.553),(.451,.573),(.451,.735),(.415,.793),(.403,.793)],-.126,.028,.004)
    trim(p,side,pl)
def trim(p,side,pl):
    if variant=='Mastodon':
        # Separate halves of the protective shell follow one raised central seam.
        pl('Outer gauntlet','Onyx',[(.011,.093),(.337,.093),(.411,.143),(.441,.474),(.372,.642),(.009,.641)],-.172,-.239,.014)
        pl('Cuff rim','Pin',[(.009,.069),(.362,.069),(.427,.148),(.435,.204),(.37,.178),(.332,.117),(.009,.117)],-.172,-.232,.006)
        pl('Inner bevel','Face',[(.016,.163),(.134,.163),(.326,.255),(.362,.462),(.011,.461)],-.236,-.27,.007)
        pl('Fluted panel','Core',[(.025,.192),(.139,.192),(.299,.27),(.319,.379),(.023,.379)],-.267,-.283,.005)
        pl('Ivory return','Silver',[(.043,.342),(.196,.307),(.249,.265),(.311,.276),(.316,.351),(.29,.379),(.119,.375)],-.28,-.29,.003)
        pl('Vent','Onyx',[(.048,.233),(.142,.233),(.229,.275),(.041,.266)],-.279,-.293,.003)
        tube(p,'Cuff fastener','Steel',(side*.364,.2,-.242),.038,.018,'Z',.002,N=10)
        tube(p,'Cuff pin','Bore',(side*.364,.2,-.252),.021,.01,'Z',.001,N=6)
        for v in (.108,.323):
            x=v*side
            plate(p,'Knuckle armor','Carbon',[(.404,-.253),(.445,-.294),(.612,-.297),(.731,-.247),(.795,-.181),(.757,-.167),(.588,-.185)],x-.096,x+.096,'X',.011,2)
            box(p,'Knuckle inlay','Onyx',(x,.531,-.297),(.117,.087,.014),.005)
            box(p,'Inset hub','Pin',(x,.533,-.306),(.099,.043,.006),.002)

    if variant=='ThunderLion':
        # All seven surfaces sit on the visible dorsal plane or on the new
        # backplate. No flange crosses into the other blade of an ornament.
        pl('Lion backplate','Carbon',[(.002,.048),(.333,.048),(.423,.158),(.423,.552),(.391,.651),(.002,.651)],-.179,-.222,.005)
        pl('Cuff lip','Silver',[(.009,.057),(.325,.057),(.394,.151),(.353,.151),(.308,.101),(.009,.101)],-.222,-.242,.004)
        pl('Red inlay','Red',[(.009,.11),(.302,.11),(.362,.187),(.225,.175),(.009,.175)],-.222,-.237,.003)
        # Octagonal mortise cut into both inner rails. The same polygon
        # profile is used for the low-poly host, with no Boolean dependency.
        y0=.352
        R=.132
        p8=sqrt(2)-1
        for inner in (True,False):
            left=.022 if inner else .238
            right=.194 if inner else .410
            rows=[]
            keys=[(.211,-.233),(.307,-.273),(.616,-.285),(.726,-.251),(.766,-.222)]
            stops=[y for y,_ in keys]+[.656,.689]
            if inner:
                d=R-left*p8
                stops.extend([y0-d,y0-R/sqrt(2),y0,y0+R/sqrt(2),y0+d])
            for y in sorted(stops):
                dx=abs(y-y0)
                l=max(left,min(R-p8*dx,(R-dx)/p8))
                face=float(np.interp(y,*zip(*keys)))
                foot=float(np.interp(y,[.656,.689,.766],[-.222,-.202,-.201]))
                # The inner edge chamfer follows every machined corner.
                b=min(.006,(foot-face)*.28)
                profile=[(l,foot-.003),(l+.003,foot),(right-.003,foot),(right,foot-.003),
                     (right,face+b),(right-b,face),(l+b,face),(l,face+b)]
                rows.append([(side*x,y,z) for x,z in profile])
            loft(p,'Recessed rail' if inner else 'Outer rail','Onyx',rows,.001,False)
        if side==1:
            # Seat, washer and keyed plug have their own wall sections.
            # The underside has a narrow bearing land, entirely behind the
            # collar. Gold has an octagonal outside and a true hexagonal bore.
            def contour(n,r,z):
                pts=[]
                for i in range(24):
                    a=i*tau/24
                    radial=r*cos(pi/n)/cos(a%(tau/n)-pi/n)
                    pts.append((radial*cos(a),y0+radial*sin(a),z))
                return pts
            def revolve(n,m,sections,hollow=False):
                return loft(p,n,m,[contour(*row) for row in sections],closed=hollow)
            revolve('Stud seat','Core',[(8,.088,-.222),(8,.114,-.227),(8,.119,-.232),(8,.119,-.251),(8,.114,-.256)])
            revolve('Gold ring','Gold',[(8,.095,-.256),(8,.101,-.262),(8,.101,-.28),(8,.095,-.286),
                        (6,.062,-.286),(6,.057,-.281),(6,.057,-.26),(6,.061,-.256)],True)
            revolve('Hex plug','Onyx',[(6,.044,-.256),(6,.050,-.262),(6,.050,-.280),(6,.045,-.284)])
    if variant=='RedWarrior':
        # Each part has its own dowel. The assembled wrist has no central
        # fixed support, and splits along the finger-pair seam.
        x=side*.22
        tube(p,'Post shoulder','Core',(x,.023,-.025),.091,.088,'Y',.006)
        tube(p,'Branch pin','Steel',(x,-.058,-.025),.063,.12,'Y',.004)
        tube(p,'Locking collar','Silver',(x,-.096,-.025),.073,.018,'Y',.002)
        pl('Dorsal ridge','Silver',[(.006,.506),(.343,.506),(.378,.164),(.418,.164),(.4,.572),(.006,.572)],-.179,-.197,.005)
        pl('Cuff line','Gold',[(.014,.064),(.341,.064),(.38,.123),(.014,.123)],-.178,-.195,.004)
        pl('Tip heel','Cherry',[(.047,.64),(.363,.64),(.381,.68),(.336,.758),(.047,.758)],-.173,-.186,.004)
        # A recessed pair of mortices receives two tongues on the opposite
        # shell. Nothing in the seam changes dimensions when sliding.
        for i,y in enumerate((.207,.389)):
            female=(side==1)==(i==0)
            if female:
                for k in (-1,1):box(p,'Guide cheeks','Red',(side*.074,y+k*.048,-.203),(.137,.023,.054),.003)
                box(p,'Guide cover','Red',(side*.074,y,-.226),(.137,.118,.014),.003)
                box(p,'Guide return','Cherry',(side*.137,y,-.202),(.017,.091,.046),.003)
            else:
                box(p,'Key bed','Red',(side*.099,y,-.202),(.136,.088,.052),.004)
                box(p,'Tenon','Steel',(-side*.032,y,-.199),(.164,.057,.027),.003)

def cover(p,ape):
    # Modular scale versions of the Ninja hands' mirrored cheek and lens contours.
    # Local x = thumb, y = finger extension, z = palm. Dorsal cladding is one
    # detachable piece with a recessed rail matching the core shell.
    color='Red' if ape else 'Blue'
    def rails(n,m,stations,b=.003):
        return loft(p,n,m,[[(x,y,z) for x,z in octa(0,(a+c)/2,2*w,c-a,v)]for y,a,c,w,v in stations],b)
    rails('Cladding seat','Core',[(.067,-.205,-.179,.335,.01),(.148,-.222,-.179,.438,.01),(.523,-.242,-.179,.358,.02),(.58,-.225,-.179,.316,.017)])
    if ape:
        rails('Cheek','Silver',[(.062,-.256,-.204,.38,.013),(.13,-.29,-.197,.44,.02),(.31,-.271,-.2,.438,.017),(.443,-.256,-.198,.421,.015),(.562,-.233,-.198,.396,.01)])
        profile=[(-.078,.501),(-.113,.402),(-.291,.358),(-.36,.289),(-.421,.147),(-.381,.071),(-.332,.05)]
        crown=profile+[(-x,d)for x,d in reversed(profile)]
        plate(p,'Brow gasket','Core',[(1.018*x,.272+1.074*(y-.272))for x,y in crown],-.299,-.236,b=.006)
        plate(p,'Split brow','Silver',crown,-.337,-.27,b=.011,seg=2)
        for k in [-1,1]:
            plate(p,'Eye recess','Bore',[(k*x,y)for x,y in [(.087,.379),(.31,.319),(.226,.441),(.132,.451)]],-.287,-.215,b=.003)
            plate(p,'Lens',color,[(k*x,y)for x,y in [(.109,.399),(.272,.349),(.216,.416),(.144,.429)]],-.295,-.268,b=.003)
    else:
        rails('Brow','Silver',[(.037,-.238,-.185,.135,.008),(.075,-.275,-.187,.194,.024),(.137,-.302,-.199,.405,.027),(.182,-.312,-.205,.449,.023),(.252,-.31,-.211,.45,.024),(.336,-.305,-.208,.426,.029),(.48,-.275,-.201,.362,.022),(.599,-.246,-.187,.311,.018)])
        rails('Bridge','Silver',[(.229,-.326,-.259,.058,.014),(.319,-.319,-.263,.051,.012),(.43,-.303,-.236,.04,.012)])
        for k in (-1,1):
            plate(p,'Eye recess','Navy',[(k*x,y)for x,y in [(.044,.301),(.423,.201),(.415,.279),(.047,.397)]],-.322,-.239,b=.004)
            plate(p,'Lens',color,[(k*x,y)for x,y in [(.059,.319),(.402,.223),(.398,.268),(.061,.379)]],-.329,-.295,b=.004)
    for k in (-1,1):
        profile=([(.079,-.271),(.072,-.114),(.291,-.067),(.388,-.096),(.518,-.049),(.699,-.092),(.756,-.166),(.572,-.228),(.151,-.285)]if ape else
                [(.21,-.293),(.117,-.24),(.053,-.112),(.19,-.062),(.471,-.052),(.654,-.141),(.664,-.178),(.518,-.266),(.31,-.308)])
        plate(p,'Temple housing','Silver',profile,.459*k,.508*k,'X',.007)
        plate(p,'Temple base','Steel',[(.178,-.235),(.219,-.199),(.461,-.187),(.51,-.201),(.394,-.243)],k*.298,k*.475,'X',.006)
        y=.292 if ape else .362
        z=-.175
        tube(p,'Cap race','Core',(k*.51,y,z),.158,.02,'X',.004,N=24)
        loft(p,'Enamel cap',color,[[(k*x,y+r*cos(i*tau/24),z+r*sin(i*tau/24))for i in range(24)]for x,r in [(.517,.147),(.536,.145),(.561,.113),(.574,.067)]],.002,True)
    for x in [-.32,-.107,.107,.32]:
        prof=[(.529,-.228),(.562,-.277),(.691,-.241),(.809,-.186),(.784,-.178),(.644,-.178),(.557,-.193)]
        if not ape:prof=[(.508,-.267),(.573,-.27),(.698,-.217),(.788,-.192),(.792,-.178),(.633,-.178),(.50,-.218)]
        plate(p,'Knuckle rail','Silver',prof,x-.102,x+.102,'X',.007)

def socket(p,x,y,w):
    # U-shaped opening, recessed behind a separate frame and saddle.
    bot=.598;sy=y-.092
    plate(p,'Knuckle bed',frame,[(x-w*.537,bot),(x+w*.537,bot),(x+w*.537,y+.036),(x-w*.537,y+.036)],-.118,-.076,b=.004)
    arc=[(x+.078*cos(a),y+.078*sin(a))for a in np.linspace(-pi,0,9)]
    outline=[(x-.104,bot),(x-.104,y+.012),(x-.078,y+.012)]+arc+[(x+.078,y+.012),(x+.104,y+.012),(x+.104,bot)]
    plate(p,'Ball cradle',frame,outline,-.083,.085,b=.003)
    plate(p,'Socket lips',palmcol,[(u,v+.001) for u,v in outline],.078,.095,b=.003)
    tube(p,'Socket floor','Pin',(x,y,-.082),.06,.012,'Z',.001)
def bearing(p,z,w,r0=.025):
    # Each moving prong has a through-bearing. Its pin belongs to the parent link.
    for k in (-1,1):
        x=k*(.041+w/2)/2;d=w/2-.041
        r=.065
        # The forward extension of the annulus forms the beginning of the side rail.
        ring=[]
        for u in np.linspace(0,2*pi,17)[:-1]:
            yy=r*cos(u);zz=r*sin(u)
            if yy>0:yy=.128;zz=min(.063,max(-.063,zz))
            if abs(cos(u))<.0001:yy=.007
            ring.append((yy,zz))
        rr=[(.027*cos(i*2*pi/16),.027*sin(i*2*pi/16))for i in range(16)]
        loft(p,'Clevis',frame,[[(a,y,v+z)for y,v in pts]for pts,a in [(ring,x-d/2),(ring,x+d/2),(rr,x+d/2),(rr,x-d/2)]],.0017,False,closed=True)
def pin(p,l,w):
    tube(p,'Cross pin','Pin',(0,l,0),.024,w+.004,'X',.0015,N=12)
    for k in [-1,1]:
        tube(p,'Locking head','Core',((w*.5+.0041)*k,l,0),.032,.007,'X',.0015,N=12)
        tube(p,'Steel inset','Pin',((w*.5+.008)*k,l,0),.019,.002,'X',N=12)
def link(p,j,l,w,finger):
    thumb=finger=='Thumb'
    if j==0:
        ball(p,'Socket ball','Core',(0,0,0),.073 if not thumb else .084)
        tube(p,'Ball neck','Pin',(0,.096,0),.039,.081,'Y',.002,N=12)
    else:bearing(p,0,w)
    if variant=='Dragonzord' and j==2:
        # A real annular wall and a dark inset frame the hole, with an
        # uninterrupted cavity to the shoulder at the root of the cap.
        a=.116
        tube(p,'Tip collar','Steel',(0,.116,0),.089,.038,'Y',.003,N=18)
        tube(p,'Tubular shell','Silver',(0,(l+a)*.5,0),.093,l-a,'Y',.0025,.054,24)
        tube(p,'End face','Silver',(0,l-.019,0),.095,.038,'Y',.003,.055,24)
        tube(p,'Inner sleeve','Core',(0,(l+a)*.5-.023,0),.054,l-a-.055,'Y',.001,.051,24)
        tube(p,'Shadow seat','Bore',(0,.135,0),.052,.008,'Y',.002,N=18)
        return
    a=.113 if j==0 else .101
    last=j==2
    end=l-.109 if not last else l-.014
    # Sculpted lower shell. Recessed on the palm side so the inner spar is visible.
    r=w*.5
    if variant=='Dragonzord':
        if j==0:a=.113
        tube(p,'Round casing','Silver',(0,(end+a)/2,0),.084,end-a+.011,'Y',.003,N=18)
        tube(p,'Collar seam','Steel',(0,end-.008,0),.087,.019,'Y',.002,N=18)
    else:
        rows=[]
        for y,t,lo,hi in [(a,r*.91,-.055,-.012),(a+.033,r,-.081,-.011),(end-.029,r,-.079,-.011),(end,r*.91,-.061,-.006)]:
            rows.append([(x,y,z)for x,z in octa(0,(lo+hi)/2,t*2,hi-lo,.012)])
        loft(p,'Dorsal phalanx',case,rows,.0035)
        for k in (-1,1):
            outline=[(a,.0 if j==0 else -.037),(a+.011,.059),(a+.032,.073),(end-.026,.072),(end,.047),(end,-.035),(a+.029,-.059)]
            plate(p,'Digit sleeve',case,outline,k*(r-.038),k*r,'X',.004)
        box(p,'Well','Onyx',(0,(end+a)/2,-.008),(.093,end-a,.016),.002)
        box(p,'Recessed tie',frame,(0,(end+a)/2,.002),(.057,end-a,.024),.003)
        if j==0:
            box(p,'Bridge',case,(0,(end+a)/2,.033),(w-.033,.061,.074),.004)
            box(p,'Bridge mark',palmcol,(0,(end+a)/2,.071),(.047,.042,.004),.001)
    if not last:
        # Neck leading into the next free-turning clevis
        plate(p,'Link spar',palmcol,[(end-.051,-.047),(l,-.047),(l+.031,-.032),(l+.042,.001),(l+.031,.031),(l,.042),(end-.056,.042)],-.036,.036,'X',.003)
        pin(p,l,w-.007 if not thumb else w-.016)
        tube(p,'Hinge seat','Core',(0,l,0),.045,.074,'X',.001,.026,12)
        if variant!='Dragonzord':box(p,'Nail',case,(0,(a+end)*.5,-.082),(w*.67,(end-a)*.6,.009),.002)
    else:
        terminal(p,l,w,thumb,a,end)
def terminal(p,l,w,thumb,a,end):
    # Faceted fingertip, box recess and two inset indexing marks.
    r=w*.5
    plate(p,'Tip pad',case,[(a+.018,.006),(end-.067,.058),(end-.008,.052),(l,.028),(l,-.041),(l-.041,-.068),(a+.018,-.051)],-r+.012,r-.012,'X',.005)
    box(p,'Pad return',case,(0,end-.024,.048),(w-.039,.049,.037),.005)
    for k in (-1,1):
        box(p,'Pad notch','Core',(k*.026,end-.027,.066),(.023,.015,.003),.001)
        tube(p,'Tip lock','Pin',(k*(r+.0005),(a+end)*.5,-.006),.016,.003,'X',.001,N=10)
def dimensions():
    if variant=='Dragonzord':return [(.329-i*.22,.819,.19,.388,.285,.277)for i in range(4)]
    return [(.329,.825,.192,.411,.292,.283),(.109,.847,.194,.427,.307,.301),(-.111,.821,.184,.393,.293,.273),(-.326,.765,.167,.338,.255,.227)]
def build():
    peg=joint('Mount',None,(0,0,0))
    if variant!='RedWarrior':master_socket(peg)
    w=joint('Wrist',peg,(0,0,0))
    chan(w,(1,0,0),-35,35,'Wrist','Flex','Flex')
    chan(w,(0,0,s),-27,27,'Wrist','Deviate','Deviate')
    chan(w,(0,s,0),-105,105,'Wrist','Twist','Twist')
    parts=[]
    for k in [1,-1]:
        p=joint('Radial' if k==1 else 'Ulnar',w,(0,0,0));parts.append(p)
        palm(p,k)
    if variant=='Ninja':
        cover(joint('DorsalCover',w,(0,0,-.0005)),s<0)
        if 'render' in args and 'save' not in args:
            cover(joint('ApeCover',w,(0,0,-.0005)),s>0)
    for i,(x,y,width,L1,L2,L3) in enumerate(dimensions()):
        n=['Index','Middle','Ring','Little'][i];p=parts[i//2]
        socket(p,x,y,width)
        a=joint(n+'Spread',p,(x,y,0));chan(a,(0,0,-s),-25,25,n,'Spread')
        b=joint(n+'Base',a,(0,0,0));chan(b,(1,0,0),-8,96,n,'Base')
        c=joint(n+'Middle',b,(0,L1,0));chan(c,(1,0,0),0,109,n,'Middle')
        d=joint(n+'Tip',c,(0,L2,0));chan(d,(1,0,0),0,89,n,'Tip')
        link(b,0,L1,width,n);link(c,1,L2,width-.007,n);link(d,2,L3,width-.014,n)
    a=joint('ThumbSwing',parts[0],(.367,.238,.173));chan(a,(0,0,-s),-60,86,'Thumb','Swing')
    b=joint('ThumbLift',a,(0,0,0));chan(b,(1,0,0),-10,110,'Thumb','Lift')
    c=joint('ThumbRoll',b,(0,0,0));chan(c,(0,-s,0),-10,160,'Thumb','Roll')
    d=joint('ThumbTip',c,(0,.455,0));chan(d,(1,0,0),0,91,'Thumb','Tip')
    link(c,0,.455,.212,'Thumb');link(d,2,.34,.196,'Thumb')
def poses():
    result={}
    def pose(n,thumb,rows):
        values=[0,0,0]+sum(rows,[])+thumb
        result[n]={c['key']:v for c,v in zip(channels,values)}
    pose('Open',[62,16,66,27],[[11,4,8,5],[3,2,7,6],[-5,3,8,8],[-15,6,11,8]])
    pose('Fist',[34,65,96,75],[[0,81,94,77],[0,84,95,75],[0,84,93,72],[0,84,92,76]])
    pose('Claw',[34,42,78,53],[[14,29,31,21],[3,23,43,35],[-8,48,51,47],[-17,52,65,48]])
    pose('Point',[34,65,96,75],[[9,0,4,5],[0,84,95,75],[0,84,93,72],[0,84,92,76]])
    if variant=='Dragonzord':
        pose('Aligned',[5,9,0,0],[[0,0,0,0]for i in range(4)])
    if variant=='RedWarrior':
        result['Split']=dict(result['Open'],Split=1.)
    return result
def apply(vals,update=True):
    for o in pivots.values():o.rotation_quaternion=Q()
    for k,a in [('Radial',1),('Ulnar',-1)]:
        pivots[k].location.x=s*a*.301*vals.get('Split',0.)
    for c in channels:
        x,y,z=c['axis'];o=pivots[c['node']]
        o.rotation_quaternion=o.rotation_quaternion@Q((x,-z,y),radians(vals[c['key']]))
    if update:bpy.context.view_layer.update()
def init(style,side):
    global variant,collection,s,frame,armor,palmcol,case,pivots,channels
    bpy.ops.wm.read_factory_settings(use_empty=True)
    collection=bpy.data.collections.new('Hand | '+style+' | '+side)
    bpy.context.scene.collection.children.link(collection)
    variant=style;s=1 if side=='L'else -1
    frame='Carbon';armor='White';case='Carbon';palmcol='Face'
    if variant=='ThunderLion':armor='Onyx';case='Carbon';frame='Core';palmcol='Face'
    if variant=='RedWarrior':armor='Red';case='Silver';frame='Steel';palmcol='Red'
    if variant=='Ninja':armor='Steel';case='Silver';frame='Pin';palmcol='Steel'
    if variant=='Mastodon':armor='Onyx';case='Carbon';frame='Face';palmcol='Core'
    if variant=='Dragonzord':armor='Silver';case='Silver';frame='Steel';palmcol='Pin'
    pivots={};channels=[]
    build()
def check(label,vals):
    from itertools import combinations
    apply(vals)
    deps=bpy.context.evaluated_depsgraph_get();obs=[]
    for b in collection.objects:
        if b.type!='MESH':continue
        v=b.evaluated_get(deps);me=v.data
        verts=[v.matrix_world@vert.co for vert in me.vertices]
        faces=[tuple(f.vertices)for f in me.polygons]
        tree=BVHTree.FromPolygons(verts,faces)
        loc=np.array(verts);obs.append((b,b.parent,tree,loc.min(axis=0),loc.max(axis=0)))
    bad=defaultdict(list)
    for (a,p,ta,aa,ab),(b,q,tb,ba,bb) in combinations(obs,2):
        if p==q:continue
        if np.any(aa>=bb-1e-5)or np.any(ab<=ba+1e-5):continue
        if ta.overlap(tb):bad[p.name,q.name].append((a.name.split('   ')[1].split('.')[0],b.name.split('   ')[1].split('.')[0]))
    print('CHECK',label,len(bad))
    for pair,ls in bad.items():print(*pair,len(ls),sorted(set(ls))[:4])
def save(style,side):
    key=style+'-'+side
    allposes=poses()
    doc={'channels':channels,'poses':allposes}
    if variant=='RedWarrior':
        doc['split']={'channel':'Split','Radial':[s*.301,0,0],'Ulnar':[-s*.301,0,0]}
    if variant=='ThunderLion':
        doc['mount']='Pair L with opposite side R for inward palm, forward thumb.'
    if 'proxy'in args:
        root=ROOT/'Fit';root.mkdir(exist_ok=True)
        for kind in ['Open','Fist']:
            apply(allposes[kind])
            write_glb(pivots,root/(key+'-'+kind+'.glb'))
        return
    if 'blendonly' not in args:
        db=ROOT/'Model/controls.json';content=json.loads(db.read_text()) if db.exists()else {}
        content[key]=doc
        db.write_text(json.dumps(content,indent=2))
        if variant=='RedWarrior':
            apply(allposes['Fist'])
            write_glb(pivots,ROOT/('Model/'+key+'-Fist.glb'))
            apply(allposes['Split'])
            write_glb(pivots,ROOT/('Model/'+key+'-Separated.glb'))
            apply(allposes['Open'])
            write_glb(pivots,ROOT/('Model/'+key+'-Split.glb'),split=s)
        apply(allposes['Open'])
        write_glb(pivots,ROOT/('Model/'+key+'.glb'))
        if 'fast' in args:return
    from motion import schedule,travel
    order=schedule(allposes)
    scene=bpy.context.scene;scene.render.fps=24;scene.frame_start=1;scene.frame_end=24*(len(order)-1)+1
    for j,name in enumerate(order):
        f=1+j*24
        scene.timeline_markers.new(name,frame=f)
        steps=24 if j<len(order)-1 else 1
        for step in range(steps):
            values=travel(allposes,name,order[j+1],step/24) if steps>1 else allposes[name]
            apply(values,update=False)
            for o in pivots.values():
                if o.name not in ('Mount','DorsalCover','Radial','Ulnar'):
                    o.keyframe_insert('rotation_quaternion',frame=f+step)
                if variant=='RedWarrior' and o.name in ('Radial','Ulnar'):
                    o.keyframe_insert('location',frame=f+step)
    for action in bpy.data.actions:
        for curve in action.fcurves:
            for keypoint in curve.keyframe_points:keypoint.interpolation='LINEAR'
    scene.frame_set(1)
    # Show a palm rather than an unframed factory view when opening the source.
    for area in bpy.context.screen.areas:
        if area.type!='VIEW_3D':continue
        v=area.spaces.active
        v.overlay.show_relationship_lines=False;v.overlay.show_floor=False;v.overlay.show_axis_x=False;v.overlay.show_axis_y=False
        v.shading.type='SOLID';v.shading.color_type='MATERIAL';v.shading.show_cavity=True;v.shading.cavity_type='WORLD'
        region=v.region_3d;region.view_perspective='ORTHO'
        region.view_location=(0,.805,.11);region.view_distance=3.22
        region.view_rotation=Q((0,0,1),radians(-21*s))@Q((1,0,0),radians(16))
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/('Source/'+key+'.blend')),compress=True)
def run(style):
    for side in ('L','R'):
        init(style,side)
        if 'check' in args and side=='L':
            for label,vals in poses().items():check(label,vals)
        if 'save' in args:save(style,side)
        if side=='L' and 'render' in args:
            from studio import render
            render(style,pivots,poses(),apply,args)
        if 'one' in args:break
if __name__=='__main__':
    for style in args[0].split(',') if args else ['Master']:run(style)

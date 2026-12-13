"""Ape and Wolf power gloves. One moving set of plates per arm.
Local (u,v,d) increases toward palm, toward little finger, and down.
The relaxed silhouette is authored directly. Two local rotations at each
joint describe the fist and edge strike, both in degrees from that bind pose.
"""
from kit import *
import kit
def build(elbow,side,modern=False):
    old=kit.active
    kit.active=elbow.users_collection[0]
    try:return _build(elbow,side,modern)
    finally:kit.active=old

def _build(elbow,side,modern):
    s=1 if side=='R' else -1
    ape=s>0
    c=V((-1.98,0,5.10) if ape else (2.08,0,5.02))
    color='red' if ape else 'blue'

    def vec(u,v,d):return V((u*s,v,-d))

    root=joint(elbow,'Wrist '+side,c)
    def loft(node,name,m,rows,smooth=False):
        n=len(rows[0]);e=n*(len(rows)-1)
        fs=[tuple(range(n-1,-1,-1)),tuple(range(e,e+n))]
        for a in range(e):
            b=a+1 if (a+1)%n else a+1-n
            fs.append((a,b,b+n,a+n))
        return mesh(node,name,m,[v for row in rows for v in row],fs,smooth=smooth)
    def oct(a,b,x,y,k):
        return [(a+k,x),(b-k,x),(b,x+k),(b,y-k),(b-k,y),(a+k,y),(a,y-k),(a,x+k)]
    # Each receiver is a cup machined directly into the knuckle carrier.
    # Sections run from the knuckles up to the shoulder of the rim, across
    # the return and down the internal draw. No lid, tenon or crossing face.
    wrist=c
    if not ape:
        _wolf_cup(root,c,modern,loft,oct)
        c=wrist+vec(.161,0,0)
        spread=1.135
    else:
        outer=[
            (.581,-.287,.021,.488,.037,.042),
            (.461,-.318,.077,.510,.047,.113),
            (.328,-.465,.09,.511,.062,.103),
            (.288,-.491,.137,.511,.062,.181),
            (.139,-.495,.238,.511,.062,.252),
            (.071,-.509,.298,.511,.082,.277),
            (.042,-.495,.303,.475,.083,.233)]
        inside=[
            (.042,-.474,.272,.368,.054,.167),
            (.081,-.461,.249,.345,.049,.164),
            (.151,-.454,.204,.329,.048,.153),
            (.243,-.443,.122,.313,.051,.125),
            (.300,-.432,.084,.290,.055,.094)]
        def rimrow(row):
            d,a,b,w,r,q=row
            poly=[(a+r,-w),(b-q,-w),(b,-w+q),(b,w-q),(b-q,w),(a+r,w),(a,w-r),(a,-w+r)]
            return [wrist+vec(u,v,d) for u,v in poly]
        loft(root,'Palm chassis • open socket','dark',[rimrow(row) for row in outer+inside])
        # A bevelled metallic mouth leaves the draw unobstructed.
        def ring(n,m,rows):
            vs=[v for row in rows for v in rimrow(row)]
            fs=[(a,b,(b+8)%len(vs),(a+8)%len(vs)) for a in range(len(vs)) for b in [a+1 if a%8!=7 else a-7]]
            mesh(root,n,m,vs,fs)
        def adjust(row,depth,e):
            d,a,b,w,r,q=row
            return (depth,a-e,b+e,w+e,r+.6*e,q+.6*e)
        z=outer[-1][0]
        ring('Dorsal shield • mouth','silver',[
            adjust(outer[-1],z+.004,.001),adjust(outer[-1],z-.013,.001),
            adjust(outer[-1],z-.022,-.007),adjust(inside[0],z-.022,.009),
            adjust(inside[0],z-.012,0),adjust(inside[0],z+.004,0)])
        # Backing wall carrying the recessed eyes and the flared temple fins.
        plates=([( .059,-.514,-.489,.454,.012),(.126,-.525,-.477,.534,.019),
                 (.296,-.515,-.467,.532,.021),(.429,-.451,-.287,.526,.04),
                 (.554,-.376,-.211,.492,.039),(.585,-.307,-.183,.468,.023)])
        loft(root,'Dorsal shield • cheek','silver',[rimrow((*row,row[-1])) for row in plates])
        # The palm pads follow the sloping return. Slim clearance for the
        # opposed thumbs is provided by the large chamfer on the palm side.
        for sign in [-1,1]:
            rows=[]
            for idx,(d,a,b,w,r,q) in enumerate(outer[-2:0:-1]):
                w0=(w-q)*.925
                rows.append([wrist+vec(b+u,v*sign,d) for u,v in oct(-.013,.011,.009,w0,.008)])
            loft(root,'Palm • thumb pad' if sign<0 else 'Palm • heel pad','rubber',rows)
        spread=1.26
        shift=-.052
        c=wrist+vec(shift,0,0)
        def p(u,v,d):
            u+=min(0,u+.046)*.48
            return c+vec(u,v*spread,d)
        def shell(n,m,rows):
            loft(root,n,m,[[p(u,v,d) for u,v in oct(a,b,-w,w,k)] for d,a,b,w,k in rows])
        shell('Metacarpal rail','steel',[(.558,-.177,.013,.397,.026),(.58,-.182,.04,.403,.029),(.602,-.151,.014,.389,.018),(.614,-.116,-.024,.345,.016)])
        def pad(name,m,pts,a,b,bevel=0):
            lo,hi=sorted([p(a,0,0).x,p(b,0,0).x])
            return prism(root,name,m,[(v*spread,p(0,0,d).z) for v,d in pts],lo,hi,'X',bevel)
        # The face follows the flare of the receiver, clear of the whole draw.
        chassis_point=p
        def p(u,v,d):
            pt=chassis_point(u,v,d)
            return wrist+vec(-.503+.48*(pt.x-wrist.x+.33),v*spread,d)
        # Split brow casts a shadow on the eye recess. Ape has the central muzzle.
        profile=[(-.078,.501),(-.113,.402),(-.291,.358),(-.36,.289),(-.421,.147),(-.381,.071),(-.332,.05)]
        crown=profile+[(-y,d) for y,d in reversed(profile)]
        pad('Brow • reveal','rubber',[(1.013*v,.246+1.052*(d-.246)) for v,d in crown],-.277,-.205)
        pad('Dorsal shield • brow','silver',crown,-.295,-.21,.013)
        for sign in (-1,1):
            rim=[(.09,.38),(.306,.321),(.226,.425),(.141,.432)]
            slit=[(.117,.4),(.27,.355),(.217,.405),(.152,.414)]
            pad('Eye • shadow','void',[(sign*v,d) for v,d in rim],-.258,-.198)
            pad('Eye • lens','ruby',[(sign*v,d) for v,d in slit],-.275,-.243)
            # Two temple disks make the color mark visible in edge view.
            def wing(name,m,outline,start,width,reach=0):
                for half in ([1,-1] if reach else [1]):
                    cut=[]
                    for i,(u,d) in enumerate(outline):
                        x,z=outline[i-1]
                        if z*d<0:cut.append((x+(u-x)*z/(z-d),0))
                        if d*half>=0:cut.append((u,d))
                    rows=[[wrist+vec(u,sign*(start+y+reach*max(0,-d)),d) for u,d in cut] for y in (0,width)]
                    loft(root,name,m,rows)
            wing('Dorsal shield • temple','silver',
                  [(-.427,.034),(.109,.033),(.115,.274),(.078,.39),(.111,.526),(.275,.676),(.049,.745),(-.279,.764),(-.407,.619)],.53,.022)
            if sign==1:
                wing('Palm • sidewall','silver',[(.058,.037),(.294,.037),(.414,.164),(.414,.39),(.372,.592),(.344,.717),(.104,.728),(.053,.47)],.523,.025)
            wing('Temple • crease','steel',[(-.22,.737),(-.013,.5),(.031,.459),(-.051,.62),(-.186,.744)],.549,.01)
            # Saturated enamel cap on a steel race, near the old fixed disk.
            def disc(name,m,stations,n=18):
                u0,d0=(-.060,.300)
                loft(root,name,m,[[wrist+vec(u0+r*cos(i*tau/n),sign*v,d0+r*sin(i*tau/n)) for i in range(n)] for v,r in stations],True)
            seat=.546
            disc('Temple • bearing','dark',[(seat-.082,.209),(seat,.218),(seat+.014,.204)],16)
            end=.663
            disc('Enamel cap',color,[(seat+.011,.196),(seat+.027,.191),(.5*(seat+end)+.021,.159),(end,.086)],20)
        # Four longitudinal knuckle ways lead away from the ape face.
        for i in range(4):
            y=((i-1.5)*.219)
            pts=[(-.403,.535),(-.462,.571),(-.423,.725),(-.32,.850),(-.308,.845),(-.366,.659),(-.331,.543)]
            loft(root,'Dorsal shield • knuckle','silver',[[wrist+vec(u,y+dv,d) for u,d in pts] for dv in (-.105,.105)])
        # Sideways thumb journal seats into the raised palm bolster.
        box(root,'Thumb • plinth','dark',wrist+vec(.083,-.408,.224),(.102,.128,.181),.023)
    # Finger joints keep their length as the palm widths change.
    def p(u,v,d):return c+vec(u,v*spread,d+(0 if ape else .820))
    # Unit quaternions in world axes. In the bind model all empties have
    # identity rotations, so each joint stores a relative change of frame.
    from mathutils import Quaternion
    def hinge(parent,title,at,rest,fist,chop,prev):
        j=joint(parent,title+' '+side,at)
        rel=[]
        for target,old,key in zip((fist,chop),prev,('curl','chop')):
            q=target@rest.inverted()
            j[key]=[degrees(v) for v in (old.inverted()@q).to_euler('XYZ')]
            rel.append(q)
        j.empty_display_size=.045
        return j,rel
    def digit(node,at,rot,l,w,t,first,last,thumb=False):
        if modern:
            import ninja_adapter
            return ninja_adapter.digit(node,at,rot,l,w,t,first,last,thumb,vec,ape)
        if not thumb:w*=1.238 if ape else 1.109
        x,y,z=[rot@vec(*v) for v in ((1,0,0),(0,1,0),(0,0,1))]
        def a(u,v,d):return at+x*u+y*v+z*d
        r=t*.957
        rod(node,'Flex bearing','rubber',a(0,-w*.904,0),a(0,w*.904,0),r,10)
        if thumb or node.name.startswith(('Index','Little')):
            rod(node,'Joint face','steel',a(0,-w*.958,0),a(0,w*.958,0),r*.66,10)
        # Separate grip pads and strike plates have matching mitred edges.
        # Inner cuts follow the bisector of the fully curled adjacent joints.
        if thumb:
            def thumbrow(d,f,end):
                return [a(u,v,d+end*hypot(u,v)) for u,v in oct(-t*f,t*f,-w*f,w*f,min(w,t)*.252)]
            if first:
                loft(node,'Phalanx • saddle','steel',[thumbrow(.022,.73,.5),thumbrow(l*.46,.81,0),thumbrow(l-.022,.677,-.59)])
            else:
                loft(node,'Phalanx • thumb','silver',[thumbrow(.009,.774,.58),thumbrow(.042,.995,.32),thumbrow(l-.035,.962,0 if last else -.38),thumbrow(l-.003,.708,0 if last else -.5)])
            return at+z*l
        pos=.085 if first else .074 if not last else .062

        if ape:neg=.22 if first else .168 if not last else .110
        else:neg=.345 if first else .302 if not last else .263
        if ape and node.name.startswith("Little"):pos-=.009
        left=.637 if first else 1.37 if not last else .594
        right=1.37 if first else .59 if not last else 0
        def band(d,f,seam,contact):
            lo,hi=(-.005,pos) if contact else (-neg,.006)
            def crest(u,v):
                if contact or u>=0:return u
                if not ape:return u*(1-.110*d/l)
                return u*(1+(1-d/l)*.08+d/l*(-.15 if not last else -.245))
            def extent(u,v):return d+seam*max(0,u)
            return [a(crest(u,v),v,extent(u,v)) for u,v in oct(lo*f,hi*f,-w*f,w*f,min(w*.22,.017 if contact else .028,.47*(hi-lo)*f))]
        for contact in (False,True):
            k=.885 if contact else 1.
            if not contact and not ape:
                rows=[band(.002,.958,left,False),band(.015,1,left*.89,False),
                      band(l-.02,.98,-right*.89,False),band(l-.002,.922,-right,False)]
            else:
                rows=[band(.004,.825*k,left,contact),band(.03,.998*k,left*.787,contact),
                  band(l-(.038 if last else .029),.966*k,-right*.787,contact),
                  band(l-(0 if last else .005),(.655 if last else .838)*k,-right,contact)]
            loft(node,'Digit • grip' if contact else 'Phalanx • casing','dark' if contact else 'silver',rows)
        return at+z*l
    # Different finger lengths and a restrained fan at rest. The chop removes
    # all fan angles, presenting one continuous flat striking edge.
    for i,(name,v,d,lengths,fan,close) in enumerate([
        ('Index',-.31,.649,(.284,.204,.161),-1.5,(56,104,45)),
        ('Middle',-.104,.657,(.311,.222,.173),0,(59,103,52)),
        ('Ring',.104,.648,(.281,.21,.155),0,(57,104,44)),
        ('Little',.308,.631,(.24,.174,.133),7,(59,90,56))]):
        if not ape:
            # The four raised knuckle strips carry into four aligned fingers.
            d=.651;v=(i-1.5)*.234/spread
            lengths=(.273,.207,.167)
            close=(53,76,44) if i==3 else (53,97,28)
            if i==0:fan=0
        parent=root;at=p(-.052,v,d)
        if modern and not ape:
            box(root,'Knuckle race','steel',at+V((.058,0,.083)),(.185,.191,.084),.011)
            box(root,'Knuckle bolster','dark',at+V((.107,0,.124)),(.168,.167,.095),.018)
        prev=(Quaternion(),Quaternion())
        a=b=0
        for k,suffix in enumerate(('MCP','PIP','DIP')):
            aa=1 if not ape and i in (1,2) else i
            a+=(4+aa*2,5+aa,4+aa)[k]
            b+=close[k]
            rest=Quaternion((1,0,0),radians(fan))@Quaternion((0,1,0),radians(-s*a))
            fist=Quaternion((0,1,0),radians(-s*b))
            chop=Quaternion((0,1,0),radians(-s*(4 if ape else 0)))
            parent,prev=hinge(parent,name+' '+suffix,at,rest,fist,chop,prev)
            if k==0:parent['arc']=[(-.6,-.2,.2,.6)[i],0.,0.]
            at=digit(parent,at,rest,lengths[k]*(1 if ape else .818),((.100,.096,.089)[k]-(.007 if i==3 else 0)) if ape else .102,(.092,.081,.071)[k],k==0,k==2)
    # Opposition folds beside the index. The visible thumb has two plates.
    prev=(Quaternion(),Quaternion())
    parent=root;at=p(.224 if ape else .219,-.313 if ape else -.302,.232 if ape else .266)
    if not ape:at=wrist+vec(.524*(.804 if modern else 1.),-.303*(.804 if modern else 1.),1.046)
    for k,(name,rest,fist,chop) in enumerate([
        ('Opposition',(.08,-.1,.068),(.122,-.063,.010 if ape else .00),(.081 if ape else .156,.05,.079)),
        ('MCP',(.065,-.255,.158),(.087,.237,.166 if ape else .120),(.034,.265,.141 if ape else .044)),
        ('IP',(.035,-.192,.118),(-.033,.224,-.034 if ape else -.104),(-.033,.215,-.010 if ape else -.053))]):
        base=vec(0,0,1)
        if not ape:
            if k==0:fist=(.132,-.054,.043)
            if k==1:fist=(.231,.096,.158)
            if k==2:fist=(.073,.206,.116)
        angles=[base.rotation_difference(vec(*v).normalized()) for v in (rest,fist,chop)]
        parent,prev=hinge(parent,'Thumb '+name,at,*angles,prev)
        if k==0:
            parent["arc"]=[0.,-30.*s,0.]
            if not ape and modern:
                parent["arc"]=[0.,43.,0.]
                parent["chop"]=[parent["chop"][0],parent["chop"][1]+12.,parent["chop"][2]]
        at=digit(parent,at,angles[0],V(rest).length,(.086,.102,.091)[k],(.066,.096,.083)[k],k==0,k==2,True)
    return root


def _wolf_cup(root,c,modern,loft,oct):
    """Silver over-shell with an open pair of scallops. The two blue
    pinnae belong to Wolf alone. They pass through the cut-down dorsal
    edge while the rest of the housing seats in the tapered cup.
    """
    scale=.804 if modern else 1.
    def p(u,v,d):return c+V((-u*scale,v*scale,-d))
    # Half-stations, mirrored across the centerline of the snout.
    def contour(a):
        return [p(u,v,d) for u,v,d in a]+[p(u,-v,d) for u,v,d in a[-2:0:-1]]
    def row(d,a,b,w,f,g):
        return contour([(a,0,d),(a,(w-f)*.36,d),(a,(w-f)*.54,d),
            (a,w-f,d),(a+f,w,d),((b-g+a+f)/2,w,d),
            (b-g,w,d),(b,w-g,d),(b,0,d)])
    inside=[
        (.417,-.452,.503,.485,.109,.102),
        (.456,-.397,.486,.463,.108,.119),
        (.601,-.340,.419,.405,.088,.105),
        (.741,-.287,.363,.325,.073,.091),
        (.918,-.220,.346,.259,.064,.097),
        (1.099,-.172,.325,.201,.049,.063),
        (1.214,-.146,.277,.161,.043,.049),
        (1.310,-.127,.171,.139,.044,.052)]
    outer=[
        (1.361,-.227,.298,.390,.042,.065),
        (1.330,-.264,.328,.453,.042,.066),
        (1.208,-.312,.386,.471,.085,.118),
        (1.006,-.346,.421,.492,.104,.151),
        (.734,-.418,.459,.512,.128,.154),
        (.503,-.469,.527,.533,.116,.103),
        (.411,-.508,.551,.549,.104,.108)]
    lip=[(-.525,0,.220),(-.512,.147,.240),(-.503,.209,.339),
         (-.507,.402,.360),(-.405,.558,.309),(-.038,.563,.260),
         (.456,.560,.148),(.571,.452,.190),(.579,0,.214)]
    throat=[(-.461,0,.226),(-.459,.145,.246),(-.467,.204,.344),
         (-.463,.379,.369),(-.359,.503,.321),(-.036,.508,.265),
         (.415,.514,.151),(.514,.427,.191),(.521,0,.220)]
    loft(root,'Palm chassis • open socket','silver',
        [row(*r) for r in outer]+[contour(lip),contour(throat)]+[row(*r) for r in inside])
    def cover(n,m,sections):
        loft(root,n,m,[[p(u,v,d) for u,v in oct(lo,hi,-w,w,k)] for d,lo,hi,w,k in sections])
    # One small, continuous face with sharply angled optic slots.
    cover('Dorsal shield • brow','silver',[
        (.226,-.528,-.507,.130,.009),(.271,-.565,-.495,.169,.020),
        (.363,-.600,-.485,.417,.056),(.424,-.627,-.467,.451,.046),
        (.523,-.622,-.457,.463,.039),(.671,-.611,-.395,.464,.047),
        (.924,-.480,-.310,.389,.071),(1.102,-.402,-.271,.300,.062)])
    cover('Dorsal shield • bridge','silver',[
        (.549,-.627,-.521,.054,.017),(.700,-.620,-.451,.051,.022),
        (.833,-.570,-.451,.037,.017)])
    cover('Metacarpal rail','steel',[(1.318,-.222,.265,.402,.053),(1.357,-.231,.279,.449,.069),(1.393,-.162,.213,.440,.058)])
    for i in range(4):
        mid=(i-1.5)*.234
        rows=[]
        for d,u,v,w in [(1.032,-.417,-.280,.093),(1.090,-.422,-.251,.114),(1.318,-.319,-.181,.115),(1.370,-.292,.010,.115),(1.453,-.241,.022,.111)]:
            rows.append([c+V((-x*scale,y+mid,-d)) for x,y in oct(u,v,-w,w,.019)])
        loft(root,'Dorsal shield • knuckle','silver',rows)
    for side in (-1,1):
        def p2(x,y,d):return p(x,side*y,d)
        def blade(name,m,pts,thick):
            loft(root,name,m,[[p2(x+u,y,d) for x,y,d in pts] for u in (0,thick)])
        blade('Eye • shadow','navy',[(-.644,.043,.636),(-.644,.442,.476),
            (-.634,.428,.582),(-.634,.047,.760)],.107)
        blade('Eye • lens','blue',[(-.652,.055,.648),(-.652,.430,.495),
            (-.642,.422,.575),(-.642,.058,.744)],.038)
        def wing(n,m,outline,start,width):
            loft(root,n,m,[[p2(u,start+y,d) for u,d in outline] for y in (0,width)])
        mantle=[(-.388,.342),(-.086,.228),(.353,.112),(.482,.173),
            (.476,.580),(.276,1.03),(.004,1.302),(-.218,1.329),(-.388,1.096),(-.452,.621)]
        wing('Dorsal shield • mantle','silver',mantle,.491,.081)
        def disc(n,m,stations,N):
            loft(root,n,m,[[p2(.009+r*cos(i*tau/N),b,.752+r*sin(i*tau/N)) for i in range(N)] for b,r in stations],True)
        disc('Enamel cap','blue',[(.565,.226),(.591,.225),(.626,.195),(.648,.112)],20)
        rows=[]
        for d,b,w in [(.223,.572,.365),(.369,.552,.401),(.547,.517,.352),(.778,.459,.321),(1.003,.419,.253),(1.242,.364,.218)]:
            rows.append([p2(u+b,v,d) for u,v in oct(-.025,.014,.011,w,.013)])
        loft(root,'Palm • thumb pad' if side<0 else 'Palm • heel pad','rubber',rows)
    box(root,'Thumb • plinth','dark',p(.419,-.303,1.046),(.147*scale,.119*scale,.171),.018)

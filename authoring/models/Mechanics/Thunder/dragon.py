"""Red Dragon. The reference space has the upright Warrior facing -Y.
Only the top-level Dragon part is inverted. Each shoe and each arm fork
has a permanent physical hinge. The two detachable caps are separate.
"""
from kit import *

def plate(p,name,m,pts,y,depth=.025,b=0,s=1):
    return prism(p,name,m,[(s*x,z) for x,z in pts],y,y-depth,'Y',b)
def relief(p,name,m,pts,x,width=.016,b=0):
    return prism(p,name,m,pts,x,x+copysign(width,x),'X',b)
def mirror(prof):
    return [(x,z)for x,z in prof]+[(-x,z)for x,z in prof[::-1] if x]
def j(p,n,c,kind,s=0):
    o=joint(p,'Dragon • '+n if p else n,c);o['stage']=kind;o['side']=s;return o

def helm(root):
    p=j(root,'collar',NECK,'helmet')
    # Three nested octagonal slides. Each stage retains 0.083 of bearing
    # overlap at full extension. Only the helmet pivots around the ball.
    sleeve(j(root,'lift lower',(0,.242,6.25),'lift_lower'),'lower',.174,.152,'dark')
    sleeve(j(root,'lift upper',(0,.242,6.25),'lift_upper'),'upper',.144,.122,'steel')
    hull(p,'Lift • piston','dark',[(0,.242,7.47,.228,.228,.061),
        (0,.242,7.989,.228,.228,.061),(0,.242,8.0,.239,.239,.05)])
    # The lift deck is also the roof of the storage bay. Its underside
    # stops short of the stationary abdomen in the retracted position.
    def deck(z,k):
        side=[(.195,-.322),(.253,-.272),(.253,-.064),(.311,-.014),
              (.428,-.014),(.476,.042),(.476,.661),(.38,.772)]
        return [(x*k,y*k,z) for x,y in side+[(-x,y) for x,y in side[::-1]]]
    loft(p,'Neck • lift deck','black',[deck(8.0,.964),deck(8.021,1),deck(8.038,.966)])
    hull(p,'Neck • recessed bed','rubber',[(0,.109,8.038,.472,.727,.083),
        (0,.109,8.048,.463,.708,.079)])
    for s in [-1,1]:
        for y in [.083,.628]:
            cyl(p,'Neck • stud','steel',(s*.347,y,8.048),.033,.02,'Z',6)
        box(p,'Neck • gasket','dark',(s*.35,.356,8.045),(.057,.331,.014))
    hull(p,'Neck • post','dark',[(0,.094,8.048,.439,.568,.076),
        (0,.073,8.069,.445,.518,.079),(0,0,8.129,.347,.323,.071),
        (0,0,8.154,.261,.24,.053)])
    # Constant-radius bearing grows from a cylindrical stem. The socket
    # in the coif is an actual empty cavity rather than a solid overlap.
    def arc(z,r,n=16):
        return [(r*cos(a*2*pi/n),r*sin(a*2*pi/n),z) for a in range(n)]
    ballrows=[arc(8.154,.073),arc(8.192,.073),arc(8.215,.073)]
    for a in (-45,-30,-15,0,15,30,45,60,75,86):
        ballrows.append(arc(NECK[2]+.125*sin(radians(a)),.125*cos(radians(a))))
    loft(p,'Neck • ball','dark',ballrows,0,1,True)
    p=j(p,'Warrior helm',NECK,'head_yaw')
    # Annular socket with a retaining lip below the equator.
    socket=[arc(z,r) for z,r in [(8.466,.207),(8.447,.239),(8.292,.192),
            (8.266,.176),(8.266,.122),(8.281,.13),(8.317,.137),
            (8.369,.131),(8.42,.094),(8.456,.045)]]
    loft(p,'Neck • socket','rubber',socket,0,1,True)
    hull(p,'Helmet • under shell','red',[(0,.045,8.466,.778,.864,.155),
        (0,.035,8.806,.841,.828,.164),(0,.045,8.925,.725,.734,.133)],.008)
    # Swept crown. The stepped key and the bottom seals follow the same arc.
    def band(n,m,rx,ry,base,top,bevel=0):
        rows=[[(rx*sin(i*pi/16),-.032-ry*cos(i*pi/16),z) for i in range(32)] for z in (base,top)]
        loft(p,'Crown • '+n,m,rows,bevel,1,True)
    dome=[]
    for a in [0,.23,.46,.69,.92,1.15,1.38,1.51]:
        dome.append([(.426*cos(a)*sin(i*pi/14),-.014-.514*cos(a)*cos(i*pi/14),8.81+.344*sin(a))for i in range(28)])
    loft(p,'Helmet • black dome','black',dome,0,1,True)
    spine=[(-.553*cos(a)-.014,8.81+.367*sin(a)) for a in [i*pi/18 for i in range(19)]]
    prism(p,'Helmet • center rail','red',spine+[(.423,8.81),(.277,9.055),(0,9.109),(-.277,9.055),(-.455,8.81)],-.119,.119,'X',.006)
    cyl(p,'Helmet • top cap','red',(0,-.005,9.165),.152,.044,'Z',18,.005)
    band('ruby reveal','red',.451,.557,8.692,8.711)
    band('ebony gasket','black',.457,.565,8.706,8.748)
    band('headband','gold',.462,.57,8.745,8.887,.005)
    def arc(x):return -.032-.57*sqrt(1-(x/.462)**2)
    def trim(name,mat,xs,lo,hi,d,t):
        loft(p,'Brow • '+name,mat,[[(x,arc(x)+f,z) for f,z in [(d,lo),(d,hi),(t,hi),(t,lo)]] for x in xs])
    trim('stepped key','gold',[i*.027 for i in range(-8,9)],8.746,8.959,-.009,.032)
    trim('center notch','brass',[-.004,.004],8.747,8.959,-.014,-.008)
    # A continuous silver casting. Each station defines a real facial cross
    # section from the midline to the outer cheek, with a separate return.
    # z, breadth, seam x, center depth, mouth, malar, sidewall at seam, edge
    face=[
     (8.324,.076,.055,.538,.536,.533,.524,.507),
     (8.346,.122,.091,.56,.558,.55,.529,.485),
     (8.377,.167,.132,.568,.565,.55,.517,.451),
     (8.408,.193,.161,.569,.565,.554,.516,.424),
     (8.427,.208,.179,.566,.563,.556,.515,.411),
     (8.448,.221,.186,.571,.569,.56,.517,.397),
     (8.462,.232,.193,.582,.577,.562,.515,.383),
     (8.481,.243,.20,.579,.572,.558,.518,.37),
     (8.517,.266,.21,.56,.558,.553,.522,.342),
     (8.562,.302,.219,.555,.552,.555,.518,.323),
     (8.598,.343,.222,.54,.539,.538,.501,.311),
     (8.62,.351,.213,.532,.531,.524,.484,.306),
     (8.708,.363,.205,.545,.531,.519,.475,.305)]
    rows=[]
    for z,w,k,mid,l,m,t,end in face:
        half=[(0,-mid),(.27*k,-l),(.61*k,-m),(.86*k,-(.55*t+.45*m)),(k,-t),(.53*k+.47*w,-(.72*t+.28*end)),(w,-end),(.945*w,-.254)]
        rows.append([(x,y,z) for x,y in half+[(x,-.253) for x in [0]]+[(-x,y) for x,y in half[:0:-1]]])
    loft(p,'Mask • cheek planes','silver',rows,0,1,True)
    for s in (-1,1):
        # Fine U-cut on each half of the gold band.
        for x in [.106,.214]:
            trim('cut','brass',[(x-.005)*s,(x+.005)*s],8.794,8.917 if x<.2 else 8.882,-.015,-.008)
        trim('crossbar','brass',[s*x for x in (.102,.13,.16,.19,.218)],8.793,8.802,-.015,-.007)
        # The black parting line follows the convex side of the face.
        loft(p,'Mask • cheek seam','dark',[[(s*(k+u),-t+v,z)for u,v in [(-.002,-.0025),(.002,-.0025),(.002,.003),(-.002,.003)]] for z,w,k,mid,l,m,t,end in face[1:-1]])
        # Wrap the two lenses round to the temples. The outer tips turn up.
        def eye(n,mat,expand,step):
            rows=[]
            for x,lo,hi in [(.057,8.613,8.628),(.073,8.611,8.662),(.105,8.61,8.699),(.204,8.613,8.704),(.28,8.617,8.703),(.316,8.636,8.701),(.351,8.689,8.697)]:
                y=-.575+1.201*x*x+step
                rows.append([(s*x,y+d,z)for d,z in [(0,lo-expand),(-.006,(lo+hi)*.5),(0,hi+expand),(.054,hi+expand),(.054,lo-expand)]])
            loft(p,'Optic • '+n,mat,rows,0,1,True)
        eye('onyx seat','void',.008,.006)
        eye('yellow lens','amber',0,-.003)
        # Forward cheek armor chamfers inward around the chin.
        def cheek(z,inn,outer,y0,y1):
            return [(s*x,y,z) for x,y in [(inn,y0),(outer,y1),(outer,.208),(inn,.235)]]
        loft(p,'Helmet • jaw hinge','red',[cheek(*row) for row in [
         (8.337,.242,.348,-.357,-.252),(8.427,.207,.395,-.404,-.316),
         (8.551,.255,.46,-.413,-.341),(8.616,.329,.477,-.31,-.253),
         (8.832,.359,.477,-.247,-.209)]],.009)
        for z in [8.485,8.512]:
            vs=[]
            for d in (0,.031):
                for x,f in [(.301,-.005),(.353,-.005),(.360,0),(.353,.006),(.301,.006),(.296,0)]:
                    vs.append((s*x,-.4+.377*(x-.301)+d,z+f))
            mesh(p,'Helmet • cheek vent','void',vs,loftfaces(6))
        # Negative space between the swept fin and lower ear cup is intentional.
        relief(p,'Helmet • swept ear','red',[(-.272,8.566),(-.281,8.864),(.595,9.114),(.608,9.069),(.482,8.884),(.092,8.764),(.09,8.644),(.277,8.656),(.28,8.55)],s*.358,.123,.009)
        relief(p,'Helmet • gold channel','gold',[(-.211,8.617),(-.216,8.817),(.54,9.037),(.478,8.973),(-.174,8.781),(-.176,8.632),(.227,8.624),(.226,8.61)],s*.48,.006)
        relief(p,'Helmet • ear cup','red',[(-.274,8.596),(-.275,8.394),(.159,8.393),(.336,8.405),(.348,8.628),(.173,8.645)],s*.3,.142,.014)
        relief(p,'Helmet • ear well','wine',[(-.145,8.55),(-.091,8.44),(.244,8.426),(.255,8.555)],s*.442,.005)
        relief(p,'Helmet • ear recess','red',[(-.128,8.541),(-.08,8.452),(.228,8.441),(.236,8.544)],s*.447,.004)
        relief(p,'Helmet • ear return','red',[(-.211,8.421),(.278,8.411),(.292,8.567),(.318,8.573),(.307,8.398),(-.217,8.398)],s*.436,.025,.005)
    # T-section bridge. Hard side planes and a distinct undercut, with the
    # tip well forward of the lip and cheek surfaces in elevation.
    rows=[]
    for z,w,k,y,t in [(8.479,.057,.026,-.584,-.554),(8.503,.067,.026,-.69,-.552),(8.604,.052,.024,-.602,-.544),(8.626,.055,.027,-.596,-.55),(8.705,.111,.057,-.57,-.539)]:
        rows.append([(-w,t,z),(-k,y,z),(k,y,z),(w,t,z),(w,-.494,z),(-w,-.494,z)])
    # Cast the side planes separately so the return stays legible in
    # bright ambient light, including in the three.js viewer.
    # Carry all three strips back past the cheeks. At the inner corners
    # they share edges, including at the tip, so light cannot leak through.
    def wedge(n,m,left,right):
        loft(p,n,m,[[r[left],r[right],(r[right][0],-.493,r[right][2]),
                     (r[left][0],-.493,r[left][2])] for r in rows[1:]])
    wedge('Mask • nose ridge','silver',1,2)
    for i in (0,2):wedge('Mask • nose plane','steel',i,i+1)
    loft(p,'Mask • nasal base','dark',rows[:2])
    # Define the mouth on a curved path with a returned silver lower lip.
    def mouth(n,mat,pts):
        loft(p,'Mouth • '+n,mat,[[(x,y,z) for y,z in [(-d,lo),(-d-.004,hi),(-d+.027,hi),(-d+.03,lo)]]for x,lo,hi,d in [(-x,lo,hi,d) for x,lo,hi,d in pts[:0:-1]]+pts])
    mouth('crease','wine',[(0,8.444,8.453,.586),(.043,8.445,8.452,.581),(.077,8.441,8.449,.571),(.112,8.436,8.443,.56)])
    mouth('lower lip','silver',[(0,8.425,8.444,.591),(.044,8.424,8.444,.583),(.076,8.432,8.441,.57)])
    mouth('under lip','wine',[(0,8.406,8.419,.574),(.039,8.408,8.419,.571),(.063,8.412,8.418,.565)])
    # Chin rail wraps back to the two cheek hinges.
    ch=[(0,-.597,8.246,8.327),(.071,-.59,8.25,8.329),(.148,-.544,8.257,8.357),(.244,-.426,8.339,8.451),(.269,-.318,8.356,8.46)]
    loft(p,'Helmet • chin rail','red',[[(x,y,hi),(x,y+.013,lo),(x,y+.193,lo),(x,y+.166,hi)]for x,y,lo,hi in [(-x,y,lo,hi) for x,y,lo,hi in ch[:0:-1]]+ch],.007)


def breast(root,s):
    # Each side is swept out from the sternum.  The inset and its raised keys
    # use the same rake as the casting, retaining a rim along the steep bevel.
    def front(x,z):
        return -.995+.257*(x-.52)-.079*(z-7.57)
    def section(z,left,right,edge,back,step=0):
        # Three shoulders of the side wall turn into the narrower back rib.
        left=max(.66,left) if z>7.20 else max(.57,left)
        center=.87 if left<.87<right else (left+right)/2
        return [(s*x,y,z) for x,y in (
          (left,front(left,z)+step),(center,front(center,z)+step),
          (right,front(right,z)+step),(edge-.025,-.583+step),
          (edge,-.327),(edge,.19),(edge-.048,.461),
          (edge-.154,back-.071),(edge-.277,back),
          (left+.083,back-.09),(left,back-.219),(left,-.53+step))]
    loft(root,'Trunk • black breast','black',[
        section(6.402,.559,.911,1.015,.477,.215),
        section(6.534,.492,.973,1.092,.59),
        section(6.825,.449,1.189,1.32,.728),
        section(7.208,.439,1.206,1.273,.817),
        section(7.841,.463,1.211,1.275,.821),
        section(8.034,.513,1.135,1.304,.739,.172)],.021)
    def inset(label,material,outline,offset,depth,radius=0):
        verts=[(s*x,front(x,z)-offset-d,z) for d in (0,depth) for x,z in outline]
        mesh(root,'Chest • '+label,material,verts,loftfaces(len(outline)),radius)
    inset('border','pyrite',[(.538,7.81),(1.159,7.815),(1.146,6.867),(.881,6.561),(.526,6.712)],-.01,.043,.009)
    inset('emerald shield','green',[(.568,7.784),(1.13,7.793),(1.121,6.868),(.872,6.613),(.563,6.737)],.031,.012)
    inset('upper key','gold',[(.632,7.762),(1.082,7.772),(1.071,7.334),(.951,7.277),(.951,7.66),(.835,7.66),(.833,7.148),(.628,7.202)],.042,.012)
    inset('lower key','gold',[(.834,7.148),(.964,7.255),(1.07,7.18),(1.07,6.898),(.876,6.672),(.614,6.789),(.614,7.125),(.813,7.078),(.814,6.852),(.929,6.936),(.928,7.06),(.831,7.079)],.042,.012)
    # Flat reinforcing rib on the lower return and tapered side undercut.
    relief(root,'Trunk • lower casing','black',[(-.438,6.682),(-.519,6.419),(-.379,6.182),(.381,6.189),(.478,6.593),(.367,6.831)],s*.858,.112,.023)
    if modern:
        for i in range(3):
            box(root,'Cooling • rib','dark',(s*(1.279-.003*i),-.061,7.127+i*.077),(.021,.461,.028),0)
        for z in (7.685,6.908):
            cyl(root,'Casing • stud','pyrite',(s*1.162,front(1.162,z),z),.026,.033,v=8)

def hip_case(h,s,x):
    # The belt and its two colors return around each independent hip. A pair
    # of bevels turns the front into the cheek, then the cheek into the back.
    def ring(z,w,d,dx):
        return [(s*(abs(x)+dx+w*u),d*v,z) for u,v in (
            (-.92,-.76),(-.68,-.966),(.372,-1),(.75,-.913),
            (.966,-.634),(1,-.297),(1,.383),(.899,.734),
            (.642,.95),(-.562,.968),(-.898,.79),(-1,.43),(-1,-.447))]
    def shell(label,m,levels,bevel=.0):
        loft(h,'Hip • '+label,m,[ring(*l) for l in levels],bevel)
    def lip(width,depth,lift):
        row=ring(5.258,width,depth,.015)
        return [(a,b,z+lift+.16*max(-b,0)+.114*max((s*a-.67),0))for a,b,z in row]
    # Annular lower shell, machined open to receive the thigh ball.
    rim=[lip(.538,.605,0),lip(.581,.626,.039),ring(5.544,.57,.624,.013),
         ring(5.694,.549,.589,0),ring(5.908,.504,.526,-.045),
         ring(6.007,.438,.456,-.063),ring(6.007,.134,.132,0),
         ring(5.566,.154,.157,0),ring(5.566,.427,.454,.001),
         lip(.432,.475,.01),lip(.465,.51,0)]
    ring_mesh(h,'Hip • cap','black',rim)
    cyl(h,'Hip • liner','dark',(x,0,5.576),.291,.031,'Z',12)
    cyl(h,'Hip • swivel','steel',(x,0,5.522),.131,.163,'Z',10)

    shell('gilded edge','palegold',[(5.673,.549,.591,0),(5.709,.557,.612,-.004),(5.811,.549,.593,-.029)])
    shell('red binding','red',[(5.811,.549,.593,-.029),(5.908,.532,.569,-.048)])
    shell('top lip','black',[(5.908,.532,.569,-.048),(5.974,.493,.538,-.054),(6.019,.444,.462,-.063)])

# Socket and hatch are independent. The hatch retains a rear journal.
NECK=(0,0,8.317)
LID=(0,1.055,8.213)

def ring_mesh(p,n,m,rows):
    # Closed annulus. No buried end caps across the bore.
    k=len(rows[0]);v=[a for row in rows for a in row]
    fs=[(i*k+a, i*k+(a+1)%k, ((i+1)*k+(a+1)%k)%len(v), ((i+1)*k+a)%len(v))
        for i in range(len(rows)) for a in range(k)]
    return mesh(p,n,m,v,fs,0,1,True)

def bushing(p,n,m,s,pivot,section,count=12):
    x,y,z=pivot
    def ring(X,R):
        yz=[(R*cos(t*2*pi/count),R*sin(t*2*pi/count)) for t in range(count)] if type(R)==float else R
        return [(s*X,y+u,z+v) for u,v in yz]
    return ring_mesh(p,n,m,[ring(X,R) for X,R in section])

def sleeve(ob,name,r,a,metal):
    # Inward chamfer on each exposed rim. The fixed support has the
    # same slide profile and locates in the abdominal cavity.
    def profile(z,t): return octo(0,.242,z,2*t,2*t,t*.536)
    ring_mesh(ob,'Lift • '+name+' sleeve',metal,[profile(6.259,r),
        profile(6.771,r),profile(6.784,r-.008),profile(6.784,a),profile(6.259,a)])

def supports(root):
    sleeve(root,'guide',.204,.182,'dark')
    carriage=j(root,'hinge carriage',LID,'slide')
    for s in (-1,1):
        # Sliding ears hold the rear trunnions as the hatch becomes a
        # platform. Each rail remains inside a socket through its .648 travel.
        ear=[(.124,0),(.114,.07),(.065,.118),(0,.131),(-.065,.118),(-.114,.07),
             (-.124,0),(-.124,-.12),(-.124,-.973),(0,-.973),(.124,-.973),(.124,-.12)]
        bushing(carriage,'Lift • journal','dark',s,LID,
                [(.846,.077),(.846,ear),(.964,ear),(.964,.077)])
        def seat(z,w,h):
            return [(s*(.905+dx*w),1.055+dy*h,z)for dx,dy in [(-1,-1),(1,-1),(1,1),(-1,1)]]
        box(root,'Pack • carriage brace','dark',(s*.903,.756,7.674),(.202,.294,.339),.023)
        ring_mesh(root,'Pack • slide receiver','dark',[
            seat(7.183,.108,.194),seat(7.998,.108,.194),seat(8.022,.088,.165),
            seat(8.022,.071,.136),seat(7.183,.071,.136)])
        ring_mesh(root,'Pack • stop rim','steel',[
            seat(7.924,.112,.199),seat(7.957,.112,.199),seat(7.957,.1,.19),seat(7.924,.1,.19)])
    return carriage

def body(root):
    # Shoulder beams and two black pods frame the cavity used by the retracted helmet.
    for s in (-1,1):box(root,'Trunk • shoulder spar','black',(s*.91,.292,7.558),(.734,.42,.653),.069)
    # A true through-hole accepts the nested slide stack. The floor of
    # this bore is the existing waist return. No solid passes through it.
    ring_mesh(root,'Trunk • abdominal shell','black',[octo(*row) for row in
        [(0,.025,6.142,1.54,.885,.193),(0,.02,6.263,1.826,1.123,.231),
         (0,.012,6.531,1.947,1.199,.244),(0,.014,6.779,1.843,1.102,.181),
         (0,.242,6.779,.449,.449,.121),(0,.242,6.759,.41,.41,.11),(0,.242,6.142,.41,.41,.11)]])
    ring_mesh(root,'Lift • foot','steel',[octo(0,.242,z,2*r,2*r,r*.536) for z,r in
        [(6.229,.204),(6.259,.204),(6.259,.18),(6.229,.18)]])
    hull(root,'Trunk • red belly','red',[(0,-.335,6.152,1.278,.353,.095),(0,-.384,6.246,1.57,.427,.149),(0,-.409,6.534,1.913,.446,.133),(0,-.396,6.78,1.593,.331,.134)],.023)
    for s in (-1,1):
        box(root,'Trunk • well return','void',(s*.643,-.484,7.213),(.025,.267,.784))
    carriage=supports(root)
    for s in (-1,1):
        breast(root,s)
        plate(root,'Trunk • belly panel','wine',[(.119,6.597),(.871,6.549),(.759,6.25),(.593,6.178),(.12,6.198)],-.569,.048,.012,s)
        plate(root,'Trunk • belly plate','red',[(.161,6.548),(.817,6.518),(.713,6.285),(.562,6.226),(.157,6.25)],-.616,.029,.011,s)
        box(root,'Pack • raised rail','red',(.77*s,.68,7.166),(.147,.183,2.208),.023)
        box(root,'Pack • overrun','red',(.662*s,.567,8.231),(.227,.206,.285),.027)
        cyl(root,'Pack • latch','black',(.667*s,.462,8.245),.056,.032,v=10)
        box(root,'Pack • lower socket','black',(s*.685,.671,6.94),(.31,.169,.997),0)
    for sign in (-1,1):
        box(root,'Throat • golden rail','yellow',(.699*sign,-.199,7.976),(.094,1.88,.106),.019)
        cyl(root,'Throat • rear hinge','dark',(.624*sign,.666,8.024),.138,.218,'X',12,0)
        box(root,'Pack • side socket','black',(.628*sign,.688,7.565),(.236,.227,.928),0)
    # The red hatch is the low platform with the torso inverted.
    p=j(carriage,'cockpit door',LID,'hatch')
    prism(p,'Pack • hatch shell','red',[(.538,6.075),(.759,6.075),(.786,7.777),(.575,8.079),(.486,8.029),(.554,7.665)],-.747,.747,'X',.034)
    box(p,'Pack • rimmed inset','wine',(0,.789,7.026),(1.284,.063,1.475),.019)
    for d in (-1,1):
        box(p,'Pack • recessed panel','red',(d*.419,.821,7.019),(.373,.045,1.415),.008)
    for x in [-.699,.699]:
        box(p,'Pack • rail','red',(x,.887,6.956),(.095,.211,1.631),.012)
    for z in (6.265,6.624,6.982):
        for d in (-1,1):box(p,'Pack • slat','red',(d*.437,.882,z),(.42,.12,.065),.009)
    for x in [-.45,.45]:box(p,'Pack • brace','red',(x,.88,6.621),(.057,.117,.708))
    cyl(p,'Pack • bayonet','red',(0,.867,7.653),.14,.157,'Y',16,.01)
    cyl(p,'Pack • recess','wine',(0,.946,7.653),.106,.014,'Y',16)
    box(p,'Pack • rail catch','black',(0,.678,7.968),(1.201,.131,.176),.024,rot=(41,0,0))
    for u in p.children:u.location.y+=.537
    for sign in (-1,1):
        relief(p,'Pack • swept cheek','red',[(.82,6.249),(.856,7.926),(1.025,8.265),(1.432,7.736),(1.442,7.057),(1.495,6.968),(1.495,6.349),(1.233,6.078),(.855,6.098)],.689*sign,.096,.024)
        # Open middle span gives the folding helmet a clear path.
        cyl(p,'Pack • upper joint','red',(.699*sign,1.055,8.213),.134,.206,'X',12,.009)
        cyl(p,'Pack • trunnion','steel',(.8*sign,1.055,8.213),.071,.338,'X',12)
        cyl(p,'Pack • hex key','black',(.968*sign,1.055,8.213),.036,.006,'X',6)
    box(p,'Pack • return','red',(0,1.048,6.144),(1.436,.497,.189),.032)
    box(p,'Pack • upper wall','black',(0,1.125,7.948),(1.365,.178,.211),.039)
    latch=j(p,'platform tongue',(0,1.442,6.163),'tongue')
    for d in (-1,1):
        box(p,'Pack • latch cradle','red',(d*.269,1.384,6.159),(.098,.204,.169),.013)
    cyl(p,'Pack • cross pin','steel',(0,1.442,6.163),.043,.667,'X',12)
    bushing(latch,'Pack • tongue socket','dark',1,(0,1.442,6.163),
            [(-.202,.05),(-.202,.064),(.202,.064),(.202,.05)],10)
    plate(latch,'Pack • central tab','red',mirror([(0,6.219),(.203,6.219),(.203,7.365),(.119,7.461),(0,7.461)]),1.504,.124,.014)
    cyl(root,'Hips • rotation','black',(0,.025,6.118),.451,.151,'Z',12,0)
    cyl(root,'Hips • race','rubber',(0,.025,6.105),.482,.051,'Z',16,0)
    hull(root,'Trunk • waist return','black',[(0,.036,6.092,1.335,.928,.169),(0,.024,6.163,1.482,1.027,.157),(0,.024,6.229,1.566,1.029,.176)],0)
    cyl(root,'Hips • connector','red',(0,0,6.052),.037,1.683,'X',10)
    hull(root,'Hips • yoke','black',[(0,0,5.564,.156,.644,.044),
          (0,0,5.661,.209,.832,.061),(0,0,5.999,.172,.797,.057)],.009)
    for s in (-1,1):leg(root,s);arm(root,s)
    helm(root)

def arm(root,s):
    x=s*1.615
    p=j(root,'shoulder',(x,0,7.64),'shoulder',s)
    bushing(root,'Shoulder • receiver','dark',s,(0,0,7.602),
       [(1.277,.151),(1.277,.209),(1.397,.209),(1.434,.183),(1.434,.151)],10)
    guide=j(root,'shoulder slide',(s*1.615,0,7.64),'guide',s)
    bushing(guide,'Shoulder • extension','steel',s,(0,0,7.602),
       [(1.301,.121),(1.301,.141),(1.46,.141),(1.481,.13),(1.481,.121)],10)
    # A spherical cap with a narrow shank rides in the clear bore.
    cyl(p,'Shoulder • plunger','steel',(s*1.471,0,7.64),.062,.312,'X',10)
    ball(p,'Shoulder • pin','rubber',(x,0,7.64),(.245,.252,.252),10,5)
    cyl(p,'Shoulder • split journal','dark',(x,0,7.64),.082,.424,'Y',10)

    # Two half shells split fore and aft about the same shoulder axle.
    pa=[(1.397,8.098),(1.941,8.098),(2.081,7.973),(2.081,7.716),(2.027,7.538),(1.883,7.367),(1.673,7.377),(1.397,7.335)]
    for a in (-1,1):
        near=a<0
        branch=j(p,'outer branch' if near else 'inner branch',(x,a*.167,7.641),'fork',s)
        branch['branch']=a
        # At lock the cast shoulders meet along the centre seam.
        shoulder=plate(branch,'Shoulder • shield','red',pa,a*.164,-a*.381,.034,s)
        for v in shoulder.data.vertices:
            z=v.co.z+shoulder.location.z+7.641
            if v.co.y*a>0 and z<7.62:v.co.y-=a*(7.62-z)*.18
        relief(branch,'Shoulder • rounded return','red',[(a*.13,7.621),(a*.398,7.628),(a*.512,7.753),(a*.502,7.94),(a*.386,8.01),(a*.13,8.01)],2.054*s,.037,.005)
        # Cast the spiral shoulder medallion into both shell faces.
        for m,pts,d in [('gold',[(1.411,8.015),(1.916,8.015),(1.99,7.934),(1.99,7.73),(1.916,7.559),(1.762,7.438),(1.411,7.349)],.418),
                        ('green',[(1.437,7.987),(1.912,7.987),(1.957,7.925),(1.957,7.741),(1.891,7.58),(1.748,7.472),(1.437,7.38)],.433),
                        ('gold',[(1.498,7.923),(1.879,7.923),(1.884,7.731),(1.814,7.584),(1.654,7.487),(1.496,7.442)],.444),
                        ('green',[(1.557,7.864),(1.816,7.864),(1.817,7.718),(1.765,7.621),(1.638,7.55),(1.556,7.538),(1.556,7.757),(1.636,7.757),(1.636,7.635),(1.716,7.682),(1.744,7.798),(1.557,7.798)],.453)]:
            plate(branch,'Shoulder • curled enamel',m,pts,(d+.135)*a-.014*a,-.017*a,0,s)
        # Pairs close into a common bearing in Warrior.  Geometry in
        # the two halves meets on the center plane, with a running gap.
        y=a*.216;ex=s*1.82;z0=6.762
        u=j(branch,'biceps' if near else 'paired biceps',(ex,-a*.058,7.287),'biceps',s)
        u['branch']=a
        def barrel(parent,n,m,r,depth,z):
            # One half of an octagonal shaft, milled flat at the split.
            outline=[(-r,.007),(-r,depth-.049),(-r+.049,depth),
                     (r-.049,depth),(r,depth-.049),(r,.007)]
            loft(parent,n,m,[[(ex+t,a*(v-.058),h)for t,v in outline]for h in z])
        barrel(branch,'Biceps • landing','dark',.191,.296,[7.275,7.45])
        barrel(branch,'Biceps • bezel','steel',.219,.201,[7.276,7.335])
        barrel(u,'Biceps • anvil','silver',.18,.15,[6.855,7.263])
        barrel(u,'Biceps • reveal','dark',.186,.157,[7.144,7.167])
        barrel(u,'Biceps • swivel','rubber',.119,.114,[7.242,7.343])
        e=j(u,'elbow' if near else 'paired elbow',(ex,0,z0),"elbow",s)
        e['branch']=a
        # Recessed silver knuckle. Both cheeks of the fork ride outside
        # the upper member, leaving a clear arc for 98 degrees of flex.
        def disk(parent,n,m,r,w,center,ax):
            arc=[(a*(r*cos(i*pi/8)+ax),z0+r*sin(i*pi/8))for i in range(-4,5)]
            prism(parent,n,m,arc,ex+center-w*.5,ex+center+w*.5,'X')
        disk(u,'Elbow • knuckle','steel',.224,.384,0,-.058)
        disk(u,'Elbow • pin','dark',.089,.694,0,-.058)
        profile=[(.003,.293),(.113,.27),(.206,.203),(.267,.107),(.292,0),
                 (.317,-.227),(.362,-.44),(.004,-.457)]
        for t in [-1,1]:
            center=ex+t*.279
            rows=[]
            # Each half-journal closes into a real through-hole around
            # the silver pin and clears its knuckle through the flex arc.
            for w,scale,r in [(.207,1,.099),(.329,1,.099),(.348,.944,.107)]:
                yz=[(v*scale,dz*scale)for v,dz in profile]
                yz.extend([(.003+r*sin(i*pi/8),-r*cos(i*pi/8))for i in range(9)])
                rows.append([(ex+t*w,a*v,z0+dz)for v,dz in yz])
            loft(e,'Elbow • yoke','red',rows)
        # The red button sits on the relieved leading wall below the axle.
        # The high end of the casing is cut back behind that wall.
        hull(e,'Arm • vambrace','red',[(s*1.797,y*.89,5.607,.562,.377,.044),
              (s*1.8,y*.94,5.784,.602,.392,.048),(ex,y*.931,6.222,.743,.392,.066),
              (ex,y*.82,6.414,.705,.345,.049)],.011)
        cyl(e,'Elbow • raised drum','red',(ex,.383*a,6.201),.259,.06,'Y',16,.011)
        cyl(e,'Elbow • round key','red',(ex,.414*a,6.201),.151,.028,'Y',10,0)
        box(e,'Elbow • slot','wine',(ex,.427*a,6.201),(.046,.009,.195),rot=(0,28,0))
        plate(e,'Arm • long ridge','red',[(1.718,5.982),(1.894,5.982),(1.878,5.891),(1.84,5.891),(1.835,5.665),(1.76,5.665),(1.755,5.891),(1.718,5.891)],.381*a,-.035*a,0,s)
        # Ribbed silver slide, exposed by the split.
        box(e,'Forearm • inner bed','wine',(ex,.034*a,5.988),(.49,.057,.778),0)
        for k in range(3):
            box(e,'Forearm • inner tongue','steel',(ex,.025*a,5.746+k*.232),(.374,.047,.194),0)
            box(e,'Forearm • rib','silver',(ex,.019*a,5.846+k*.232),(.455,.034,.056),0)
        # Outside of the arm carries a single lengthwise chrome insert.
        relief(e,'Forearm • chrome cheek','silver',[(.006*a,6.529),(.142*a,6.5),(.137*a,5.944),(.006*a,5.911)],2.153*s,.046,.004)
        h=j(e,'wrist' if near else 'paired wrist',(s*1.8,0,5.575),"wrist",s)
        h['branch']=a
        box(h,'Cuff • tenon','dark',(s*1.8,a*.129,5.566),(.358,.247,.197))
        lift=.071 if modern else 0.
        hull(h,'Cuff • gilded band','yellow',[(s*1.8,y,z+lift,w,d,.054)for z,w,d in [(5.358,.673,.406),(5.393,.697,.414),(5.486,.656,.4),(5.524,.668,.404)]],0)
        box(h,'Cuff • raised edge','black',(s*1.8,y,5.433+lift),(.691,.396,.181),0)
        box(h,'Cuff • inset trim','palegold',(s*1.8,y,5.438+lift),(.696,.404,.081),0)
        box(h,'Cuff • line','gold',(s*1.795,a*.427,5.445+lift),(.52,.026,.049),0)
        if modern:
            import handkit
            handkit.link(h,s,(s*1.925,0,5.435),.816,a)
        else:
            box(h,'Fist • shell','red',(s*1.804,y,5.207),(.521,.373,.371),.048)
            plate(h,'Fist • edging','silver',[(1.551,5.354),(1.612,5.354),(1.623,5.214),(1.997,5.214),(1.997,5.155),(1.556,5.155)],a*.361,-a*.036,.005,s)
            cyl(h,'Fist • pin','steel',(s*1.943,y,5.053),.056,.379,'Y',10)
            pad=j(h,'claws' if near else 'paired claws',(s*1.944,0,5.032),'claw',s)
            pad['branch']=a
            for k in range(2):
                # Two distinct fingers per half hand.
                profile=[(1.856,5.123),(2.038,5.11),(2.093,4.893),(2.006,4.809),(1.681,4.664),(1.617,4.795),(1.881,4.98)]
                plate(pad,'Claw • curved finger','silver',profile,(.022+k*.186)*a,-a*.169,.021,s)
            if near:
                plate(h,'Claw • opposing thumb','silver',[(1.655,5.197),(1.736,5.111),(1.566,4.934),(1.548,4.878),(1.439,4.977),(1.493,5.128)],-.126,.192,.024,s)
        if modern:
            for k in range(3):
                z=5.745+k*.102
                box(e,'Arm • crease','wine',(s*1.815,a*(.392+.002*k),z),(.486,.013,.012))
            box(e,'Lower • vent','dark',(s*2.119,y,6.104),(.025,.201,.292),0,rot=(0,s*5,0))

def ribbons(p,s,x,lo,hi):
    # The yellow repeated device is carried on the outer, turning, leg wall.
    half=.27
    relief(p,'Leg • emerald recess','green',[(-half,lo),(half,lo),(half,hi),(-half,hi)],x,.017)
    x+=s*.015
    for r in (-1,1):
        relief(p,'Leg • rail','gold',[(r*.257,lo),(r*.207,lo),(r*.207,hi),(r*.257,hi)],x,.014)
    for i in range(2):
        mid=lo+(hi-lo)*(.25+.5*i)
        q=(hi-lo)*.23
        def Y(y):return y*s
        relief(p,'Leg • linked motif','yellow',[(Y(-.212),mid-q),(Y(-.133),mid-q*.93),(Y(-.133),mid-.064),(Y(.202),mid+.093),(Y(.202),mid+q),(Y(.128),mid+q),(Y(.128),mid+.164),(Y(-.212),mid+.016)],x,.013)
    relief(p,'Leg • register line','wine',[(-.267,(lo+hi)*.5-.009),(.267,(lo+hi)*.5-.009),(.267,(lo+hi)*.5+.009),(-.267,(lo+hi)*.5+.009)],x+s*.015,.007)

def leg(root,s):
    x=s*.67
    h=j(root,'hip',(x,0,5.883),'hip',s)
    hip_case(h,s,x)
    t=j(h,'thigh',(x,0,5.122),'thigh',s)
    ball(t,'Hip • spherical joint','rubber',(x,0,5.122),(.721,.782,.742),10,5)

    k=j(t,'knee',(x,0,3.651),'knee',s)
    ball(k,'Knee • inner bearing','rubber',(x,0,3.651),(.759,.759,.759),14,7)
    for side in [s,-s]:
        xx=x+.364*side
        cyl(k,'Knee • bezel','dark',(xx,0,3.651),.174,.063,'X',10,.008)
        cyl(k,'Knee • paint cap','red',(xx+.035*side,0,3.651),.127,.012,'X',10)

    k=j(k,'shin',(x,0,3.651),'shin',s)
    for parent,lo,hi in [(t,3.91,4.914),(k,2.19,3.393)]:
        # Open octagonal sleeves with cup-shaped seats under each ball.
        def deck(z,w,d,c):return octo(x,0,z,w,d,c)
        def inside(z,r):
            return [(x+r*sin(radians(i*45-22.5)),-r*cos(radians(i*45-22.5)),z)for i in range(8)]
        rim=[deck(lo,.821,.863,.076),deck(lo+.081,.877,.939,.119),
            deck(hi-.103,.877,.939,.119),deck(hi,.816,.835,.121)]
        rim.extend([inside(hi,.377),inside(hi-.122,.288),inside(hi-.194,.139),
                    inside(lo+.191,.139),inside(lo+.103,.276),inside(lo,.372)])
        ring_mesh(parent,'Leg • long casing','red',rim)
        cyl(parent,'Leg • seat','steel',(x,0,hi-.189),.161,.043,'Z',12)
        cyl(parent,'Leg • upper pin','rubber',(x,0,hi-.107),.102,.189,'Z',10)
        if parent==t:
            cyl(parent,'Leg • lower seat','steel',(x,0,lo+.18),.161,.043,'Z',12)
            cyl(parent,'Leg • lower pin','rubber',(x,0,lo+.093),.102,.193,'Z',10)
        else:
            cyl(parent,'Leg • fork seat','red',(x,0,lo+.024),.351,.074,'Z',12)
        ribbons(parent,s,x+s*.435,lo+.064,hi-.087)
        for side in [-1,1]:
            y=side*.471;mid=(hi+lo)*.5
            box(parent,'Leg • horizontal line','wine',(x,y,mid),(.608,.006,.011))
            for z in [lo+.244,hi-.292]:
                box(parent,'Leg • raised key','red',(x,y+side*.03,z),(.174,.191,.268),.021 if side==-1 else 0)
                box(parent,'Leg • crown','red',(x,y+side*.113,z+.03),(.104,.036,.138),0)
            if modern:
                for i in range(2):
                    box(parent,'Leg • trim','red',(x+s*.211,y,mid+.046+i*.152),(.033,.027,.141),0)
    for r in (-1,1):
        xx=x+r*.408
        def fork(side,inner):
            pts=[(.357,1.673),(.444,2.071),(.364,2.219),(-.347,2.219),(-.417,2.091),(-.308,1.672),(-.196,1.481),(0,1.407),(.184,1.47)]
            if inner: pts=[(.097*cos(2*i*pi/9),1.671+.097*sin(2*i*pi/9)) for i in range(9)]
            return [(xx+side*.032,u,h)for u,h in pts]
        ring_mesh(k,'Ankle • fork','red',[fork(-1,False),fork(1,False),fork(1,True),fork(-1,True)])
    t=j(k,'ankle',(x,0,1.671),'shoe',s)
    cyl(t,'Shoe • black axle','black',(x,0,1.671),.307,.646,'X',12,0)
    cyl(t,'Shoe • axle','steel',(x,0,1.671),.073,.891,'X',12)
    for r in (-1,1):
        cyl(t,'Shoe • axle retainer','dark',(x+r*.44,0,1.671),.112,.016,'X',12)
        cyl(t,'Shoe • axle key','steel',(x+r*.45,0,1.671),.056,.009,'X',6)
        xx=x+r*.348
        prism(t,'Shoe • toe runner','black',[(-.582,1.089),(.638,1.089),(.636,1.161),(-.581,1.161)],xx-.024,xx+.024,'X')
        prism(t,'Shoe • fixed guide','steel',[(-.579,1.152),(.638,1.152),(.635,1.298),(-.578,1.298)],xx-.021,xx+.021,'X')
    prism(t,'Shoe • heel stop','black',[(.354,1.089),(.446,1.089),(.457,1.31),(.402,1.413),(.354,1.409)],x-.33,x+.33,'X',.012)
    prism(t,'Shoe • roof','black',[(-.609,1.32),(.452,1.32),(.364,1.54),(.213,1.714),(-.13,1.815),(-.411,1.524),(-.6,1.412)],x-.323,x+.323,'X',.014)
    toe=j(t,'toe carriage',(x,-.562,1.197),'toe_slide',s)
    prism(toe,'Shoe • stepped toe','black',[(-1.257,1.111),(-.328,1.111),(-.329,1.238),(-1.126,1.242),(-1.257,1.204)],x-.322,x+.322,'X',.011)
    hull(toe,'Shoe • outsole','void',[(x,-.795,1.089,.629,.974,.071),(x,-.795,1.161,.637,.974,.072)],.008)
    box(toe,'Shoe • lip','red',(x,-.896,1.132),(.648,.749,.029))
    for i in range(6):
        box(toe,'Shoe • tread','rubber',(x,-1.148+.135*i,1.259),(.602,.123,.053))
    for r in [-1,1]:
        cyl(toe,'Shoe • tread bolt','dark',(x+r*.32,-.622,1.244),.046,.009,'X',10)

def masks(root):
    # The dragon snout rests nose-down on the sternum in the bind pose.
    p=j(root,'snout',(0,-.922,8.058),'mask')
    # The crest flanks the opening at the collar and runs into the tapered bridge.
    hull(p,'Dragon • head shell','red',[(0,-.883,6.402,.438,.136,.033),(0,-.88,6.571,.483,.159,.041),(0,-.853,7.194,.668,.289,.068),(0,-.757,7.546,.884,.817,.161),(0,-.687,7.858,1.068,.793,.147),(0,-.686,7.996,.97,.605,.091)],.026)
    box(p,'Muzzle • squared nose','red',(0,-.899,6.437),(.495,.219,.166),.028)
    for s in [-1,1]:
        box(p,'Muzzle • nostril','wine',(.12*s,-.895,6.395),(.093,.094,.026),.009)
        # A stepped cheek casting. Relief is present on both lateral faces.
        relief(p,'Dragon • cheek','red',[(-.327,7.307),(-.722,7.035),(-.883,7.121),(-.934,7.369),(-.831,7.829),(-.538,8.062),(-.304,8.017)],.279*s,.231,.023)
        relief(p,'Dragon • temple recess','wine',[(-.363,7.461),(-.522,7.31),(-.728,7.57),(-.721,7.799),(-.572,7.932),(-.365,7.944)],.506*s,.009)
        relief(p,'Dragon • glyph','gold',[(-.407,7.511),(-.439,7.486),(-.447,7.891),(-.587,7.886),(-.667,7.787),(-.663,7.658),(-.569,7.636),(-.563,7.745),(-.524,7.748),(-.53,7.584),(-.698,7.617),(-.707,7.799),(-.604,7.922),(-.406,7.93)],.516*s,.013)
        # Both optics face out of the dorsal deck. Only the rim catches
        # the light in side elevation. The lateral casting carries the trim.
        def lens(label,mat,outline,offset,depth):
            verts=[(s*x,-1.089-.35*(z-7.104)+.077*(x-.2)+offset+d,z)
                   for d in (0,depth) for x,z in outline]
            mesh(p,'Dragon • '+label,mat,verts,loftfaces(len(outline)),.0028)
        lens('recess','wine',[(.092,7.113),(.275,7.097),(.44,7.222),(.481,7.368),(.38,7.341),(.124,7.18)],0,.154)
        lens('top eye','canary',[(.136,7.126),(.263,7.122),(.421,7.238),(.455,7.33),(.396,7.314),(.152,7.172)],-.009,.027)
        relief(p,'Dragon • cheek border','black',[(-.80,7.04),(-.955,7.434),(-.693,7.49),(-.416,7.369)],.506*s,.022)
        relief(p,'Dragon • cheek shield','pyrite',[(-.781,7.102),(-.921,7.414),(-.7,7.462),(-.49,7.363)],.528*s,.011)
        relief(p,'Dragon • brow','red',[(-.811,6.996),(-.852,6.961),(-1.145,7.336),(-1.167,7.841),(-.951,7.994),(-.961,7.527)],.298*s,.244,.018)
        plate(p,'Dragon • crest ear','red',[(.057,7.862),(.362,8.08),(.416,8.159),(.54,8.107),(.538,7.828),(.338,7.721)],-.626,.468,.018,s)
        for i in range(6):
            z=6.537+i*.097
            rod(p,'Dragon • serration','ivory',((.178+i*.013)*s,-.805+.005*i,z),((.178+i*.013)*s,-.729+.005*i,z),.032,6,0,.006)
        a=j(p,'horn',(s*.568,-.921,7.892),'antler',s)
        cyl(a,'Horn • round base','yellow',(s*.624,-.923,7.892),.134,.157,'X',18,.014)
        cyl(a,'Horn • round bushing','silver',(s*.709,-.923,7.892),.075,.022,'X',10,0)
        # The two-pronged gold horns fold back into the rails flanking the throat.
        relief(a,'Horn • main tine','yellow',[(-.963,7.76),(-.679,7.765),(-.194,7.901),(.759,7.932),(.851,7.974),(.807,8.022),(-.711,8.036),(-.944,8.006)],.524*s,.112,.017)
        relief(a,'Horn • fork','gold',[(-.601,7.89),(-.07,7.681),(.315,7.695),(.391,7.736),(-.065,7.787),(-.386,7.984)],.536*s,.079,.011)
    # Articulate the lower jaw into the space behind the plate.
    mand=j(p,'lower jaw',(0,-.38,7.488),'jaw')
    cyl(mand,'Jaw • trunnion','red',(0,-.386,7.483),.069,.528,'X',12,.006)
    hull(mand,'Jaw • lower','red',[(0,-.508,6.501,.328,.092,.027),(0,-.483,6.873,.37,.137,.05),(0,-.345,7.288,.509,.19,.045),(0,-.35,7.443,.522,.155,.032)],.021)
    box(mand,'Jaw • palate','wine',(0,-.517,6.982),(.364,.043,.809),.017,rot=(-6,0,0))
    for s in (-1,1):
        for i in range(6):
            z=6.537+i*.105
            rod(mand,'Jaw • serration','ivory',((.147+i*.016)*s,-.517,z),((.148+i*.016)*s,-.585,z),.031,6,0,.007)
    for k in range(6):
        z=6.535+.112*k;w=.137+.022*k;y=-.99-.014*k
        mesh(p,'Bridge • silver course','silver',[(x,y+d+.044*(abs(x)>.001)-dz*.27,6.5+(z-6.5)*1.044+dz)for dz,r in [(-.05,w),(.052,w+.02)]for x,d in [(-r,0),(0,-.02),(r,0),(r,.095),(-r,.095)]],loftfaces(5),.005)
    plate(p,'Dragon • brow ridge','red',mirror([(0,7.082),(.381,7.313),(.49,7.744),(.471,7.929),(.286,7.843),(0,7.781)]),-1.045,.141,.012)
    plate(p,'Dragon • chevron','green',[(0,7.092),(.405,7.386),(.474,7.722),(.324,7.65),(.263,7.476),(0,7.225),(-.263,7.476),(-.324,7.65),(-.474,7.722),(-.405,7.386)],-1.182,.049,.01)
    mesh(p,'Dragon • gold leaf','gold',[(0,-1.195,7.269),(.105,-1.196,7.534),(.098,-1.196,7.716),(0,-1.196,7.811),(-.098,-1.196,7.716),(-.105,-1.196,7.534),(0,-1.309,7.544)],[(0,1,2,3,4,5)]+[(a,(a+1)%6,6) for a in range(6)],.005)
    # Seat the bridge above the sloping shell so each segmented rib catches light.
    for u in p.children:
        if u.type!='MESH':continue
        if not u.name.startswith(('Dragon • brow ridge','Dragon • chevron')):continue
        for v in u.data.vertices:
            z=v.co.z+u.location.z+8.058
            v.co.y+=.174*max(0.,min(1.,(7.358-z)/.225))
    # The tail cap alone becomes the faceted dark apron at the belt.
    a=j(root,'tail blade',(0,-.726,6.456),'apron')
    box(a,'Apron • stem','black',(0,-.718,6.099),(.201,.184,.838),.019)
    tip=j(a,'tail point',(0,-.739,5.756),'fin')
    profile=mirror([(0,5.927),(.236,5.791),(.425,5.46),(.376,5.309),(0,4.838)])
    plate(tip,'Apron • back','black',profile,-.668,.151,.021)
    mesh(tip,'Apron • facets','black',[(x,-.82,z)for x,z in profile]+[(0,-.994,5.488)],[(a,(a+1)%8,8)for a in range(8)]+[tuple(range(8))],.005)
    mesh(tip,'Apron • kite','rubber',[(0,-.887,5.753),(.19,-.927,5.48),(0,-.947,5.154),(-.19,-.927,5.48),(0,-1.025,5.484),(0,-.838,5.52)],[(j,(j+1)%4,k) for k in (4,5) for j in range(4)])
    if not modern:
        for side in [-1,1]:
            plate(tip,'Apron • rim','palegold',[(.196,5.803),(.248,5.79),(.415,5.48),(.405,5.352),(0,4.846),(0,4.925),(.345,5.367),(.366,5.461)],-.848,.018,.002,side)
        mesh(tip,'Apron • jewel','palegold',[(0,-.948,5.673),(.115,-.986,5.484),(0,-.99,5.289),(-.115,-.986,5.484),(0,-1.067,5.484),(0,-.878,5.507)],[(j,(j+1)%4,k) for k in (4,5) for j in range(4)])
    for s in [-1,1]:
        rod(tip,'Apron • edge','dark',(s*.368,-.833,5.41),(0,-.836,4.887),.017,6,0,.006)

def build():
    root=j(None,'Dragon',(0,0,6.88),'core')
    body(root);masks(root)
    return root

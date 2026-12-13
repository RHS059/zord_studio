"""Modern edition. Service access plates, strakes, reinforced joints,
integrated light housings, worn ceramic and exposed alloy."""
import bpy
from math import sin,cos,pi
import patina
def reinforce(a):
    white,ivory,steel,silver,gold,brass,dark,black,red=(a.mats[k] for k in 'white ivory steel silver gold brass dark black red'.split())
    root,head,neck,tail=a.root,a.head,a.neck,a.tail
    rod,extr,lat,sw,pin=a.rod,a.extr,a.lat,a.sweep,a.pin
    # Laminated collar and vertically stacked radial head light ridges.
    a.body(root,dark,[(-1.568,.054,.488,.458),(-1.455,.043,.537,.491)],20,.91)
    a.body(root,gold,[(-1.511,.054,.528,.481),(-1.471,.043,.546,.495)],20,.89)
    a.body(root,steel,[(.746,-.038,.619,.545),(.807,-.041,.62,.529)],24,.74)
    a.body(root,brass,[(.761,-.041,.625,.546),(.778,-.039,.624,.544)],24,.74)
    # Telescopic vertebra and carved side plating.
    for i in range(3):
        z=-.723+.006*i
        rod(root,silver if i==1 else brass,(-.127+.037*i,-.44,z),(.081-.035*i,-.44,z),.011,n=6)
    for i in range(12):
        c,s=cos(i*pi/6),sin(i*pi/6)
        rod(root,dark,(.223*c,-.4+.223*s,-.713),(.223*c,-.4+.223*s,-.723),.012,n=6)
    for s,side in a.both():
        def plate(p,mat,points,t=.026):
            sw(p,mat,[[(s*x,y,z) for x,y,z in points],[(s*(x+t),y,z) for x,y,z in points]],.007,'Baffle')
        # Cross-polished beak hinge bends into the cheek panel.
        pin(head,s,-2.872,.139,.361,.034)
        plate(head,steel,[(.307,-2.949,.222),(.335,-2.63,.319),(.332,-2.404,.34),(.328,-2.528,.292),(.341,-2.801,.21)],.037)
        rod(head,gold,(s*.352,-2.959,.226),(s*.37,-2.533,.312),.011,.008,9)
        for j in range(3):
            y=-2.539+j*.069
            rod(head,dark,(s*.367,y,.211+j*.018),(s*.367,y+.046,.281+j*.015),.009,n=8)
        # Delicate hinges and fasteners with an open air inlet by the jaw.
        plate(neck,dark,[(.321,-2.37,.179),(.388,-1.974,.239),(.426,-1.716,-.108),(.322,-2.124,-.126)],.03)
        plate(neck,ivory,[(.343,-2.324,.134),(.392,-2.003,.195),(.417,-1.908,.06),(.341,-2.27,.011)],.024)
        for i in range(4):
            y=-2.216+i*.079
            rod(neck,silver,(s*(.344+i*.019),y,.006),(s*(.344+i*.019),y+.051,-.091),.019,n=6)
        pin(neck,s,-1.878,.128,.459,.049)
        # Fitted vents lie along the trailing cheek of each shoulder.
        plate(root,ivory,[(.574,-1.293,-.054),(.719,-1.041,-.016),(.74,-.747,-.104),(.692,-.785,-.196),(.58,-1.224,-.238)],.02)
        plate(root,ivory,[(.704,-.272,-.22),(.744,.262,-.194),(.657,.447,-.132),(.637,.514,-.307),(.692,.219,-.391),(.718,-.109,-.392)],.023)
        for i in range(4):
            rod(root,dark,(s*.748,.002+i*.066,-.353),(s*.774,.044+i*.066,-.195),.013,n=6)
        for i in [0,1]:
            pin(root,s,-.154+i*.5,-.262,.741,.042)
        # Inlay along the folded plates and paired reinforcement staples.
        for y in (1.528,1.715,1.918,2.162,2.423,2.671):
            w=.409+.316*(y-1.21)
            z=.326-.102*(y-1.21)
            rod(tail,steel,(s*(w-.073),y-.039,z-.001),(s*(w-.165),y-.039,z+.008),.012,n=7)
            rod(tail,brass,(s*(w-.083),y-.08,z+.003),(s*(w-.108),y-.04,z+.011),.01,n=7)
        # Offset lift cylinders and a layered ring between white knee shell and claw.
        hip=a.nodes['Hip'+side]
        plate(hip,ivory,[(.709,.637,-.503),(.716,.913,-.592),(.71,1.107,-.514),(.713,.931,-.87),(.717,.721,-.885)],.026)
        for j in range(3):
            x=.75
            rod(hip,dark,(s*x,.741+j*.073,-.637),(s*x,.795+j*.073,-.778),.015,n=6)
        rod(hip,steel,(s*.599,.727,-.788),(s*.599,.727,-1.018),.051,n=8)
        rod(hip,silver,(s*.599,.727,-1.017),(s*.599,.74,-1.272),.029,n=8)
        for i in range(2):
            rod(hip,black,(s*.522,.87,-1.01-i*.145),(s*.522,.87,-1.044-i*.145),.106,n=10)
        for j in range(3):
            x=.522+(j-1)*.215
            rod(a.nodes['Hook'+side],brass,(s*x,.628,-1.259),(s*x,.418,-1.32),.017,n=7)
            rod(a.nodes['Talon'+side],steel,(s*(x+.028*(j-1)),.318,-1.351),(s*(x+.033*(j-1)),.178,-1.387),.025,.016,n=8)
def texture(a):
    if a.enamel:
        patina.enamel=True
        patina.PALETTE.update({
            'white':('fffefa',.12,.31),'ivory':('ebe9e7',.48,.38),'gold':('ffbf21',.86,.24),
            'brass':('c17b0d',.73,.33),'dark':('343640',.66,.37),'black':('111216',.24,.39),
            'silver':('e9e6d9',.86,.28),'steel':('797f87',.81,.32),'red':('ff1820',.22,.24),
            'jade':('277372',.63,.25),'inset':('413f37',.70,.43)})
    for k,m in a.mats.items():
        m.name=k
        patina.shader(m,k)
    armor=[]
    for o in a.scene.objects:
        if o.type!='MESH':continue
        m=o.data.materials[0].name
        patina.uv(o.data,m)
        dims=sorted(o.dimensions)
        if m in ['ivory','white','gold','steel','silver','brass','red'] and dims[1]>.152 and dims[2]>.255:
            armor.append(o)
    patina.draw('Falcon',armor,1536)

"""Pocketed wolf torso. The two existing castings meet over the rigid cartridge."""
from kit import V, mesh, bpy, box
from mechanical import bore, geo, mapv
import wolf_hinge

# Convex sections through the cartridge, side caps and keyed seats.
def _outline(top,bottom,left,right,shape):
    half=[(1,0),(.984,.42),(.939,.663),(.82,.802),(.67,.921),(.36,.982),
          (0,1),(-.37,.984),(-.664,.895),(-.855,.816),(-.964,.695),(-1,.50),(-1,0)]
    from math import cos,sin,pi
    def v(i,s):
        x,y=half[i]
        a=i*pi/12
        dx=(x*(1-shape)+cos(a)*shape)
        return (dx*(top if dx>0 else bottom),s*((1-shape)*y+shape*sin(a))*(right if s>0 else left))
    return [v(i,1) for i in range(13)]+[v(i,-1) for i in range(11,0,-1)]

def _solid(host,name,mat,loops,closed=False):
    n=len(loops[0]);k=len(loops)
    f=[] if closed else [tuple(range(n-1,-1,-1)),tuple(range((k-1)*n,n*k))]
    for i in range(k if closed else k-1):
        a=i*n;b=(i+1)%k*n
        for j in range(n):
            p=(j+1)%n
            f.append((a+j,a+p,b+p,b+j))
    return mesh(host,name,mat,[v for loop in loops for v in loop],f,0,1,True)

def install(root,cuff,modern):
    center=wolf_hinge.CENTER+V((0,.11,0))
    # The former shoulder filler is replaced by the sculpted front casting.
    bridge=bpy.data.objects.get('Shoulder bridge')
    if bridge is not None:bpy.data.objects.remove(bridge,do_unlink=True)
    rod=bpy.data.objects.get('Wrist • sliding bearing')
    if rod:
        mapv(rod,lambda x,y,z:(x,y,min(z,5.65)))
    # The dorsal skin belongs to the rebuilt chest. Keep its index in the
    # animal pose while the lower wrist and hand travel on the original rail.
    carrier=bpy.data.objects.get('Telescoping cuff')
    for obj in geo(carrier) if carrier else ():
        if obj.name.startswith(('Lower cuff','Forearm • dorsal')):
            obj.parent=cuff
            obj.location+=V(carrier['pivot'])-V(cuff['pivot'])+V(carrier['slide'])
    for host,s in ((root,1),(cuff,-1)):
        def profile(d,params):
            return [center+V((x,y,d*s)) for x,y in _outline(*params)]
        shoulder=(.318,.385,.496,.46,0)
        bore_shape=[(.253,shoulder),(.406,shoulder),(.482,(.318,.34,.458,.419,.05)),
            (.56,(.318,.32,.43,.37,.27)),(.61,(.318,.318,.421,.334,.52)),
            (.715,(.314,.314,.37,.319,.72)),(.806,(.312,.312,.32,.318,.94))]
        if s>0:
            for o in geo(host):
                if o.name.startswith('Dorsal carapace'):
                    def sweep(x,y,z):
                        d=z-center.z
                        if d>.982 or d<.63:return x,y,z
                        lift=min(1,(.982-d)/.173,(d-.63)/.139)
                        return (x+lift*max(0,min(1,(x-2.09)/.21))*(.124 if modern else .085),y,z)
                    mapv(o,sweep)
        if s<0:
            bore_shape[0:1]=[(.253,(.352,.407,.52,.482,0)),
                             (.356,(.352,.407,.52,.482,0))]
        stock=[o for o in geo(host) if not o.name.startswith(('Bicep clevis','Carpal seat','Master • '))]
        bore(_solid(host,'Cartridge pocket','blue',[profile(*r) for r in bore_shape]),stock)
        base=(.355,.411,.525,.49,0)
        if s>0:
            outside=[(.321,base),(.330,(.362,.418,.525,.50,.015)),(.47,(.36,.404,.496,.455,.035)),
                (.55,(.349,.36,.47,.43,.12)),(.653,(.341,.341,.447,.386,.30)),
                (.73,(.334,.342,.400,.359,.55)),(.795,(.33,.33,.353,.352,.76))]
        else:
            outside=[(.321,base),(.330,(.358,.413,.525,.50,0)),(.42,(.358,.404,.506,.478,.01)),
                (.53,(.346,.355,.477,.42,.06)),(.622,(.345,.345,.443,.384,.30)),
                (.725,(.34,.340,.405,.365,.60)),(.795,(.33,.33,.353,.352,.75))]
        if s>0:
            inner=[(.321,shoulder)]+bore_shape[1:-1]+[(.795,bore_shape[-1][1])]
        else:
            # Mandrel clearance at the tongue, with a short scalloped return
            # ahead of the shoulder wheel well on each side.
            inner=[(.321,bore_shape[0][1])]+bore_shape[1:5]
            outside=outside[:3]+[(.52,(.35,.36,.48,.435,.03)),(.56,(.34,.345,.462,.402,.22))]

        shell=_solid(host,'Waist • saddle' if s>0 else 'Waist • chest','blue' if modern else 'blue • Wolf',
               [profile(*r) for r in outside+inner[::-1]],True)

        if s>0:
            # Taper the trailing corner above the stowed carpal pads.
            bore(box(host,'Hock well','blue',(1.8,0,7.172),(.702,1.26,.40)),[shell])
            bore(box(host,'Tail groove','blue',(2.5,0,7.3),(.20,.17,.30)),[shell])
            blue='blue' if modern else 'blue • Wolf'
            # Stepped tongue behind the parting line; the sections disengage
            # along the same axes as the machined sockets.
            _solid(host,'Waist • return',blue,[profile(z,p) for z,p in [
                (.328,(.347,.405,.517,.475,0)),(.293,(.337,.395,.505,.465,0)),
                (.290,(.334,.392,.499,.462,0)),(.290,shoulder),(.328,shoulder)]],True)
        else:
            def nose(x,y,z):
                amount=min(1,max(0,(x-center.x+.06)/.18))
                d=center.z-z
                return x,y,z-amount*max(0,d-.42)*1.03
            mapv(shell,nose)
            # Clearance grooves on both flanks continue along the drum travel.
            for sign in (-1,1):
                path=[]
                base=.30 if modern else .355
                for d,w in [(.395,.45),(.45,.38),(.53,.323),(.611,base),(.86,base)]:
                    if not modern:w=min(.36,w)
                    path.append([center+V((x,sign*y,-d)) for x,y in [(-.8,w),(-.8,.82),(.018,.82),(.018,w)]])
                bore(_solid(host,'Shoulder wheel well','blue',path),[shell])

        # Return the side walls over the deep leg reliefs. Each flank closes
        # the gap from the middle casting to the shoulder or haunch fender.
        blue='blue' if modern else 'blue • Wolf'
        if s>0:
            rows=[(.444,-.357,.118,.463),(.485,-.39,.106,.452),
                  (.558,-.262,.083,.427),(.645,-.204,.092,.392),
                  (.740,-.161,.128,.364),(.781,-.149,.152,.338)]
        else:
            rows=[(.336,-.245,.156,.511),(.362,-.248,.166,.511),
                  (.395,-.211,.190,.492),(.446,-.145,.214,.471),
                  (.531,-.082,.241,.449),(.651,-.050,.236,.411),
                  (.755,.010,.205,.393),(.852,.046,.187,.358)]
        for side in (-1,1):
            panels=[]
            for d,lo,hi,w in rows:
                q=[]
                for a,b in [(0,-.026),(0,-.006),(.074,0),(.64,.002),
                            (.92,0),(1,-.007),(1,-.026)]:
                    x=lo+a*(hi-lo)
                    slope=max(0,-x-.115)*.32 if s>0 else 0
                    q.append(center+V((x,side*(w+b-slope),s*d)))
                panels.append(q)
            _solid(host,'Waist • swept cheek',blue,panels)


            if s<0:
                # Recessed crescent behind the main wheel. The inside arc
                # follows the shoulder travel, with a rolled edge at the hub.
                liner=[]
                for d,x,w in [(.390,-.232,.477),(.415,-.251,.470),
                              (.438,-.260,.460),(.455,-.229,.447),
                              (.476,-.198,.429),(.497,-.167,.415),
                              (.527,-.142,.398),(.565,-.124,.389),
                              (.612,-.107,.371),(.659,-.089,.354)]:
                    liner.append([center+V((u,side*(w+v),-d)) for u,v in
                        [(x+.012,-.012),(x,-.006),(x+.003,0),(.015,0),(.015,-.012)]])
                _solid(host,'Waist • wheel arch','navy' if modern else 'navy • Wolf',liner)

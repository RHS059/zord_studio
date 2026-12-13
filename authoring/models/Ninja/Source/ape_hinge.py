"""Central Master elbow in Red Ape's waist.

The gold sash closes over a twin-axis cartridge. A pair of captured
telescopic joints draws it out as the folded forearms enter their pocket.
Both ways of posing the arm run the same equal-angle links.
"""
from math import copysign
from kit import V, joint, cyl, box, material
from mechanical import bore, geo, ring
import master_elbow

CENTER=V((-2.070,0,6.153))    # suit frame, below the helmet pocket
STROKE=(.20,.22)
WINDOW=(.30,.70)
STAGES=10
FIT=.825
SIZE=2.
DRAW=.002                     # additional travel at either end per degree


def _forge(name,p):
    """Broaden the transverse cheeks around the original Master eyes."""
    x,y,z=p
    h=abs(z)
    if name.startswith(('Master • keyed insert','Master • eye')):
        if h>.193:
            z=copysign(.193+(h-.193)*.42,z)
        if name.startswith('Master • keyed insert'):
            return V((x*.8,y*.82,z))
        return V((x*1.27,y,z))
    if name.startswith('Master • captured pin'):
        return V((x*1.27,y,z))
    if name.startswith('Master • side plate'):
        # Crown follows the inside elbow at full flex. The outside follows
        # the saddle of the cylindrical power unit under the gold sash.
        if y<-.075:
            y,h={54:(-.285,.043),80:(-.213,.094),97:(-.146,.146),
                 111:(-.108,.189),121:(-.067,.214)}[round(h*1000/SIZE)]
        else:
            y,h={122:(.018,.224),111:(.117,.204),87:(.205,.157),
                 68:(.272,.109),54:(.311,.083),40:(.319,.056)}[round(h*1000/SIZE)]
        return V((x*1.27,y,copysign(h,z)))
    if name.startswith('Master • crosshead'):
        return V((x*1.27,y*(1.42 if y<0 else 2.),z))
    # The bezel, recessed silver cap and diagonal slot stay concentric.
    return V((x*1.27,y*1.53,z*1.53))


def _cartridge(fork):
    # The neutral ±u pin direction of the master maps onto Blender X.
    master,elbow=master_elbow.cartridge(fork,0,1.98,8.30,FIT,'Ape master','Ape elbow')
    def axes(v):
        return V((v.y,v.x,-v.z))*SIZE
    base=V(fork['pivot'])
    for o in list(fork.children_recursive):
        if o.type!='MESH':continue
        key=base if o.parent==fork else V()
        o.location=axes(o.location+key)
        origin=o.location+(V() if o.parent==fork else axes(V(o.parent['pivot'])))
        for v in o.data.vertices:
            v.co=_forge(o.name,origin+axes(v.co))-origin
        for mod in o.modifiers:
            if mod.type=='BEVEL':mod.width*=SIZE
        if o.name.startswith('Master • carrier'):
            o.data.materials[0]=material('dark')
        o.data.update()
    for j in (master,elbow):
        point=base+axes(V(j['pivot']))
        j['pivot']=list(point)
        j.location=point-V(j.parent['pivot'])
        j['rest']=list(j.location)
    return elbow


def _drive(node,draw):
    node['draw']=draw
    return node


def _drawbar(station,tip,base,sign,stroke):
    """Nest rigid annuli in the 0.062 deep socket at each end."""
    near=sign>0
    name='Ape proximal ' if near else 'Ape distal '
    # Each layer remains overlapped even with the slider at full flexion.
    # Near and far cylinders face each other, reversing the stack order.
    for i in range(STAGES+1):
        t=i/STAGES
        point=base+V((0,0,sign*.265-t*stroke))
        if i==0:
            moving=station
        elif i==STAGES:
            moving=tip
        else:
            moving=_drive(joint(station,name+str(i),point,shift=(0,0,t*stroke),interval=WINDOW),t)
        index=STAGES-i if near else i
        r=.139+.009*index
        ring(moving,'Ape bearing • draw sleeve',
             'steel' if index%3==1 else 'dark',point,r,r+.007,.060,'Z',32)
    inner=tip if near else station
    outer=station if near else tip
    local=base-V((0,0,stroke if near else 0))
    cyl(inner,'Ape bearing • insert pin','steel',local+V((0,0,sign*.261)),.046,.062,'Z',24,.001)
    # Match the different keyed lengths of the two original Master inserts.
    shoulder=.283 if near else .270
    ring(inner,'Ape bearing • key retainer','black',local+V((0,0,sign*(.293+shoulder)/2)),
         .045,.144,.293-shoulder,'Z',32)
    seat=base-V((0,0,stroke if not near else 0))
    cyl(outer,'Ape bearing • pressure plate','dark',seat+V((0,0,sign*.307)),.241,.019,'Z',36,.003)
    ring(outer,'Ape bearing • crown','brass',seat+V((0,0,sign*.288)),.234,.247,.021,'Z',36)


def install(root,cuff,modern):
    # The stowed cartridge occupies the real cavity above the beam.
    from ape_torso import waist_clearance
    gap=box(cuff,'Ape sleeve well','dark',CENTER+V((0,0,-.109)),(.543,.640,.404),.011)
    bore(gap,[o for o in geo(cuff) if o.name.startswith((
        'Pectoral shell','Hatch • interior','Hatch • sill','Bridge • lower','Bridge • pectoral'))])
    waist_clearance(root,cuff,modern)
    cuff.name='Ape cuff'
    upper,lower=STROKE
    base=CENTER-V((0,0,upper))
    fork=_drive(joint(root,'Ape fork',base,shift=(0,0,upper),interval=WINDOW),1.)
    elbow=_cartridge(fork)
    old=V(cuff['pivot'])
    cuff.parent=elbow
    cuff['pivot']=list(base-V((0,0,lower)))
    cuff.location=V(cuff['pivot'])-V(elbow['pivot'])
    cuff['rest']=list(cuff.location)
    cuff['slide']=[0.,0.,lower]
    cuff['range']=list(WINDOW)
    _drive(cuff,1.)
    for o in cuff.children:
        o.location+=old-CENTER
        if o.type=='EMPTY':o['rest']=list(o.location)
    for o in cuff.children_recursive:
        if o.type=='EMPTY':
            o['pivot']=list(V(o['pivot'])-V((0,0,upper+lower)))
    _drawbar(root,fork,CENTER,1,upper)
    _drawbar(elbow,cuff,base,-1,lower)

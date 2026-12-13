"""Host the Master cartridge in the Wolf's waist. The moving parts are
rigid. Only the two bearings turn when switching the elbow plane."""
from kit import V, joint, cyl, box, bpy, copysign
from mechanical import bore, geo, mapv, ring
import master_elbow

CENTER=V((2.18,-.11,6.465))
# Keep original pin spacing and unit joint scales.
SIZE=2.16
FIT=.845
ROLL=(.56,.90)
# The forged cheek sections on this host are double width. The keyed
# ends and eyes keep their original axial stations and running diameters.
WIDTH=2.0
KEY=1.3

def _forge(name,p):
    x,y,z=p
    if name.startswith('Master • keyed insert'):
        return V((x*KEY,y*KEY,z))
    x*=WIDTH
    if name.startswith(('Master • captured pin','Master • eye')):
        return V((x,y,z))
    if name.startswith('Master • side plate'):
        # A short return at the joint's inside corner runs behind the
        # socket lip at full elbow flexion. Every ring stays circular.
        h=abs(z)
        if y<-.075:
            y,h={54:(-.285,.056),80:(-.218,.115),97:(-.178,.18),
                 111:(-.146,.234),121:(-.098,.260)}[round(h*1000/SIZE)]
        else:
            y,h={122:(.010,.265),111:(.123,.243),87:(.18,.196),
                 68:(.245,.170),54:(.325,.122),40:(.350,.083)}[round(h*1000/SIZE)]
        z=copysign(h,z)
    elif name.startswith('Master • crosshead'):
        y*=1.65 if y<0 else 2.6
    else:
        # Rim, silver bezel, bed and paired slot leaves share one radius.
        y=y*1.52+.018
        z*=1.52
    return V((x,y,z))


def _cartridge(fork):
    # Generate the master in its own coordinate system. Its +u pin direction
    # maps to +X in arm mode and to +Y when the flank is facing the viewer.
    upper,lower=master_elbow.cartridge(fork,0,1.98,8.30,FIT,'Wolf master','Wolf elbow')
    def axes(p):return V((p.y,p.x,-p.z))*SIZE
    # Each mesh is authored relative to its own pivot. Move the fork's two
    # meshes back to the same design origin before changing basis.
    old=V(fork['pivot'])
    for o in list(fork.children_recursive):
        if o.type!='MESH':continue
        origin=o.location+(old if o.parent==fork else V())
        anchor=axes(V(o.parent['pivot'])) if o.parent!=fork else V()
        o.location=axes(origin)
        for v in o.data.vertices:
            pin=anchor+o.location
            v.co=_forge(o.name,pin+axes(v.co))-pin
        for mod in o.modifiers:
            if mod.type=='BEVEL':mod.width*=SIZE
        o.data.update()
    for j in (upper,lower):
        p=CENTER+axes(V(j['pivot']))
        j['pivot']=list(p)
        j.location=p-V(j.parent['pivot'])
        j['rest']=list(j.location)
    return upper,lower

def _wrist(j,modern):
    # Preserve each existing paw's animal endpoint and its guideway.
    for leg in j.children:
        if leg.type=='EMPTY' and leg.name.startswith('Foreleg '):
            leg.location.z-=.247
            leg['rest']=list(leg.location)
            leg['slide']=list(V(leg['slide'])+V((0,0,.247)))
    if modern:
        cuff=bpy.data.objects['Telescoping cuff']
        bore(cyl(j,'Blue spindle well','dark',(2.08,0,5.438),.289,1.024,'Z',18,.009),
             [o for o in geo(cuff)+geo(j) if o.name.startswith(('Lower cuff','Wrist keel','Spine liner','Wrist fairing','Cranial collar','Shoulder axle','Forearm • outer shell'))])
        box(bpy.data.objects['Wrist L'],'Muzzle stop','rubber',(2.249,0,4.358),(.024,.088,.092),.006)
        for o in geo(j):
            if o.name.startswith('Shoulder axle'):
                mapv(o,lambda x,y,z:(x,y*.72,z))
        bore(box(cuff,'Axle shoe clearance','navy',(1.88,0,5.937),(.597,.552,.863),.057),
             [o for o in geo(cuff) if o.name.startswith(('Lower cuff','Cranial collar','Wrist keel','Spine liner','Wrist fairing','Forearm • outer shell'))])
    else:
        for o in geo(j):
            if o.name.startswith('Shoulder axle'):
                mapv(o,lambda x,y,z:(1.84+(x-1.84)*.56,copysign(.083+(abs(y)-.29)*.365,y),5.80+(z-5.80)*.655))
            if o.name.startswith('Cranial collar'):
                mapv(o,lambda x,y,z:(x,y,z+.093*min(1,max(0,(5.37-z)/.225))))
        for s in (-1,1):
            bore(box(j,'Foreleg • runway','blue',(1.767,.30*s,5.707),(.628,.444,.934),.07,2),
                 [o for o in geo(j) if o.name.startswith(('Wrist keel','Lower cuff','Cranial collar','Wrist fairing','Spine liner'))])
            bore(box(j,'Ear dock','blue',(2.358,.301*s,5.102),(.495,.302,.262),.042),
                 [o for o in geo(j) if o.name.startswith(('Lower cuff','Cranial collar','Wrist fairing'))])

def install(root,cuff,modern):
    _wrist(cuff,modern)
    # Leave the head, leg and glove chains together under the counter-rotor.
    cuff.name='Wolf cuff'
    fork=joint(root,'Wolf fork',CENTER,rot=(0,0,90),interval=ROLL)
    upper,lower=_cartridge(fork)
    before=V(cuff['pivot'])
    cuff.parent=lower
    cuff.location=CENTER-V(lower['pivot'])
    cuff['pivot']=list(CENTER)
    cuff['rest']=list(cuff.location)
    cuff['animal_rotation']=[0.,0.,-fork['animal_rotation'][2]]
    cuff['range']=list(ROLL)
    for o in list(cuff.children):
        o.location+=before-CENTER
        if o.type=='EMPTY':o['rest']=list(o.location)
    # The keyed blocks seat inside hollow blue shoulders on continuous pins.
    for s,host in ((1,root),(-1,cuff)):
        for o in geo(host):
            if o.name.startswith(('Bicep clevis','Carpal seat')):
                o.location.y+=CENTER.y
        point=CENTER+V((0,0,s*.385))
        bore(cyl(host,'Master • socket bore','dark',point,.239,.164,'Z',32),
             [o for o in geo(host) if o.name.startswith(('Bicep clevis','Carpal seat','Thoracic keel','Bicep inset','Dorsal return','Lower cuff','Shoulder bridge','Shoulder axle','Wrist keel'))])
        ring(host,'Master • socket lip','steel',point-V((0,0,s*.070)),.243,.274,.019,'Z',32)
        cyl(host,'Master • locating spindle','steel',point+V((0,0,s*.019)),.080,.160,'Z',24,.004)
    import wolf_cover
    wolf_cover.install(root,cuff,modern)
    # The two castings carry the feet and head inboard in animal mode.
    # The clevises and keyed bearings remain on the supporting chassis.
    for host,section,stroke in ((root,'rear',-.310),(cuff,'fore',.310)):
        body=joint(host,'Wolf '+section+' body',V(host['pivot']),
                   shift=(0,-.11,stroke),interval=(13/59,31/59))
        for child in list(host.children):
            if child==body or child==fork or child.name=='Wolf glove':
                continue
            if child.name.startswith(('Bicep clevis','Carpal seat',
                                      'Master • socket lip','Master • locating spindle')):
                continue
            child.parent=body
            if modern and child.type=='EMPTY' and child.name.startswith('Foreleg '):
                # Clear the keyed seat as the two torso castings close.
                s=1 if child.name.endswith('L') else -1
                child['slide']=list(V(child['slide'])+V((0,s*.144,0)))
                # Keep all stock and both hinge centers. Only the legs
                # follow a different track inside the folded forebody.
                child['paw_rail']=s
                paw,=[o for o in child.children if o.type=='EMPTY' and o.name.startswith('Carpal hinge')]
                paw['paw_fold']=s

def park_foreleg(node,pos,rot,frame):
    """Shared modern leg stops for the combine, native poser and exports."""
    from motion import smooth
    from mathutils import Quaternion
    from math import radians
    if frame<=204:return pos,rot
    if 'paw_fold' in node:
        # Roll each foot back on its existing pin before the ankle would
        # reach the blue bearing. Counter-slide to clear the piston trim.
        a=smooth(204,225,frame)
        pos=pos+V((0,-node['paw_fold']*.042*a,0))
        rot=Quaternion((0,1,0),radians(36*a))@rot
    elif 'paw_rail' in node:
        # Keep the upper casting on the outer side of the rotating cuff.
        a=smooth(213,235,frame)
        pos=pos+V((-.050*a,node['paw_rail']*.048*smooth(220,236,frame),.030*a))
        rot=Quaternion((0,1,0),radians(-8*a))@rot
    return pos,rot

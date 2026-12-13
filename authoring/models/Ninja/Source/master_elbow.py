"""Twin-axis elbow cartridge, in upright arm coordinates (see ape.xyz).

A pair of captive transverse pins connects two keyed inserts to a rigid
black link. Nothing in this component telescopes. The arm sliding over the
upper insert and the turntable beneath the lower insert belong to its host.
"""
from math import cos, sin, pi, sqrt, radians
from kit import joint, mesh
from ape import xyz, drum, profile, stamp

HALF_SPAN = .080
SETBACK = .027
MAX_FLEX = 140


def split(angle):
    """Return proximal and distal flex in the caller's units and convention."""
    return angle * .5, angle * .5


def _insert(mount, u, v, k, z, sign, length):
    """White keyed block with a stepped seat and a dark rotating eye."""
    # Four corner cuts and paired keyways locate the socket against twist.
    # Leave the central hole open to receive the arm's axial spindle.
    outline = [(-.055,-.073),(-.067,-.061),(-.067,-.020),(-.052,-.010),
               (-.052,.010),(-.067,.020),(-.067,.061),(-.055,.073)]
    outline += [(0,.073)] + [(-x, y) for x, y in reversed(outline)] + [(0,-.073)]
    verts = []
    faces = []
    n = len(outline)
    for width, height in [(.91,.063),(1,.067),(1,length-.006),
                          (.90,length-.006),(.90,length),(0,length),(0,.063)]:
        for x,y in outline:
            f = k * (width or .039 / sqrt(x*x+y*y))
            verts.append(xyz(u+x*f, v+y*f, z+sign*height))
    for i in range(7):
        a, b = i*n, (i+1)%7*n
        for j in range(n):
            q = (j+1)%n
            faces.append((a+j,a+q,b+q,b+j))
    mesh(mount,'Master • keyed insert','white',verts,faces)
    # An annular knuckle. The transverse pin turns in the open bore and
    # terminates within the cheeks, so neither end is visible on the side.
    loop = [(-.033,.063),(-.033,.020),(-.033,0),(-.031,-.013),(-.023,-.024),
            (-.013,-.031),(0,-.033),(.013,-.031),(.023,-.024),
            (.031,-.013),(.033,0),(.080,.046),(.080,.063),(.035,.063),(0,.063)]
    verts = []
    faces = []
    n = len(loop)
    for face,eye in [(-1,False),(1,False),(1,True),(-1,True)]:
        for x,h in loop:
            f = .015/sqrt(x*x+h*h) if eye else 1
            verts.append(xyz(u+face*k*.028, v-SETBACK+x*f, z+sign*h*f))
    for i in range(4):
        a, b = i*n, (i+1)%4*n
        for j in range(n):
            q = (j+1)%n
            faces.append((a+j,a+q,b+q,b+j))
    mesh(mount,'Master • eye','black',verts,faces)


def _link(master,u,v,z,k):
    """Rigid two-cheek link with an enclosed crossover and flush access caps."""
    pin = v-SETBACK
    for end in (-1,1):
        drum(master,'Master • captured pin','steel',
             (u,pin,z+end*HALF_SPAN),.013,.136*k,'X',12)
    # At both ends keep a circular relief for the socket's return edge.
    half = [(-.054,.054),(-.044,.080),(-.041,.097),(-.031,.111),(-.017,.121),
            (.012,.122),(.031,.111),(.044,.087),(.051,.068),
            (.084,.054),(.092,.040)]
    side = half + [(x,-h) for x,h in reversed(half)]
    def plate(name,mat,outline,a,b,bevel):
        stamp(master,'Master • '+name,mat,[(pin+x,z+h) for x,h in outline],
              u+min(a,b)*k,u+max(a,b)*k,'X',bevel)
    plate('crosshead','black',[(-.050,.041),(.014,.041),(.084,.031),
            (.084,-.031),(.014,-.041),(-.050,-.041)],-.042,.042,.004)
    for s in (-1,1):
        plate('side plate','black',side,s*.032,s*.090,.004)
        def turned(name,mat,section):
            profile(master,'Master • '+name,mat,u,v,z,
                    [(r,k*d) for r,d in section],'X',24,s)
        turned('carrier','black',[(.035,.068),(.049,.068),(.051,.092),
                (.050,.102),(.046,.108),(.035,.108)])
        turned('metal bezel','steel',[(.033,.099),(.044,.099),(.044,.108),
                (.041,.112),(.035,.112),(.033,.110)])
        drum(master,'Master • slot bed','void',(u+s*k*.101,v,z),
             .035,.022*k,'X',16)
        # Two leaves leave a physical diagonal screwdriver recess. Low
        # grazing angles reveal its black floor and bright chamfered walls.
        for hand in (-1,1):
            steps = 12
            arc = []
            for i in range(steps+1):
                theta = .143+(pi-2*.143)*i/steps + radians(39)
                arc.append((SETBACK+hand*.031*cos(theta),hand*.031*sin(theta)))
            plate('slotted cap','silver',arc,s*.108,s*.121,.0015)


def cartridge(fork,u,v,z,k,master_name,forearm_name):
    """Fit the master at (u,v,z), returning both live hinge nodes.

    u and v are the common sleeve axis and z is midway between the pins.
    k sizes the insert to the host's bore without changing the pin spacing.
    """
    top, bottom = z+HALF_SPAN, z-HALF_SPAN
    master = joint(fork,master_name,xyz(u,v-SETBACK,top))
    forearm = joint(master,forearm_name,xyz(u,v-SETBACK,bottom))
    _insert(fork,u,v,k,top,1,.127)
    _insert(forearm,u,v,k,bottom,-1,.110)
    _link(master,u,v,z,k)
    return master, forearm


def standalone():
    """Unfitted cartridge at the Blender origin, +Z pointing down the arm."""
    mount = joint(None,'Master elbow',(0,0,0))
    return (mount, *cartridge(mount,0,1.98,8.30,.883,
                             'Master / upper','Master / lower'))

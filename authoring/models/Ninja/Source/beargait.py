"""Heavy diagonal trot of the Bear. Distances are in model units."""
from kit import *
from mathutils import Quaternion
import numpy as np


def apply(n,u,rig,f,d,a):
    """Advance one stride by distance. Root transit and takeoff remain caller-owned."""
    if not a:return
    from motion import world,tolocal,smooth
    group=rig.groups[n]
    js={j.name.split(' • ')[-1]:j for j in group}
    base=world(group,u)
    root=group[0]
    pos,q=u[root]
    stride=10./3.    # Sixteen frames per cycle at full speed
    p=d/stride+.133
    w=2*pi*p
    # Springs compress under a diagonal foot pair, then rebound. Leave enough
    # clearance for the glove clipped below the belly, even in a deep roll.
    bounce=.5-.5*cos(2*w-.38)
    delta=V((.057*cos(w-.39),.025*sin(2*w),.064+.164*bounce))*a
    rot=Euler((.045*sin(2*w-.55)*a,.047*cos(w-.24)*a,-.033*sin(w)*a)).to_quaternion()
    u[root]=(pos+delta,rot@q)
    # Let the separate carriage track the horizon as the chassis pitches.
    def drive(name,offset,angle):
        j=js[name]
        v,q=u[j]
        u[j]=(v+V(offset)*a,Quaternion((1,0,0),angle*a)@q)
    drive('slide carriage',(0,.037*sin(2*w),.029*sin(2*w-.74)),-.034*sin(2*w-.55))
    drive('face slide',(0,-.040*cos(2*w-.34),.028*sin(2*w-1.12)),.044*sin(2*w-1.2))
    drive('jaw',(0,0,0),-.042-.057*cos(2*w-.85))
    drive('mouth rail',(0,0,0),-.028-.044*cos(2*w-1.15))
    parents=world(group,u)
    for fore in (True,False):
        for s in (-1,1):
            j=js[('foreleg' if fore else 'haunch')+(' L' if s>0 else ' R')]
            # Opposing limbs arrive just before the forepaw takes the load.
            t=(p+(.5 if (s>0)==fore else 0)+(0 if fore else .042))%1
            swing=min(1.,max(0.,(t-.183)/.634))
            lift=sin(pi*swing)**2
            # At ground contact dy/dd=1. During the return, accelerate the
            # foot forward and fold the claw slightly under the shoulder.
            reach=stride*(t-smooth(0.,1.,swing))*a
            turn=asin(reach/(1.55 if fore else 1.72))+.115*a*lift
            v,r=base[j]
            R=Quaternion((1,0,0),turn)
            rr=R@r
            # Preserve the rest contact's fore/aft coordinate under ankle
            # rotation. Seat the actual beveled sole against the moving floor.
            foot=V((0,-.35,-1.51) if fore else (0,.59,-1.28))
            center=v+foot-R@foot
            center.y+=reach
            center.x+=s*.055*a*lift
            cloud=rig.cloud[j]
            bottom=float(np.min(cloud@np.array(rr.to_matrix()[2])))
            bottom0=float(np.min(cloud@np.array(r.to_matrix()[2])))
            floor0=pos.z-rig.base[n][0].z
            # The rotating paw sweeps slightly below either key at mid-frame.
            # Allow for the arc when the glTF viewer interpolates at 60 fps.
            center.z=(v.z+bottom0)*(1-a)+a*(floor0+.00425+(.395 if fore else .321)*lift)-bottom
            u[j]=tolocal(parents[j.parent],(center,rr))

"""Wolf gait, leap and Crane flight in the animal hierarchy."""
from kit import *
from mathutils import Quaternion as Q
import numpy as np
from math import hypot
from master_elbow import split

def bend(u,j,deg,axis=(0,1,0)):
    v,r=u[j]
    u[j]=v,Q(axis,radians(deg))@r

def keel(n,u,j,x,y,z):
    k=parts[n]
    v,q=u[k]
    u[k]=v,matxyz((x,y,z)).to_quaternion()@q
    for name,s in [('Port sweep',-1),('Starboard sweep',1)]:
        # Vanes pivot about the same vertical hinge used for retraction.
        bend(u,j[name],s*(3+min(10,abs(y)*.5))*(abs(y)+abs(x))*.04,(0,0,1))

def apply(n,u,rig,f,d,a):
    from motion import smooth,world
    if a<=0:return
    j={o.name:o for o in rig.groups[n]}
    root=parts[n];v,q=u[root]
    if n=='Crane':
        # Shallow S-turn crossing behind the pack. Roll into each turn,
        # lift the nose on recovery and flatten out over the last stride.
        t=(f-1)/24.
        roll=1.56*t-.27
        climb=2.96*t+1.12
        u[root]=v+Vector((1.31*sin(roll),.48*cos(roll*1.43),.44*cos(climb)))*a,q
        keel(n,u,j,7.4*a*sin(climb),-17.5*a*sin(roll),17*a*cos(roll))
        return

    # The moving road travels 5 units per second. Twenty film frames per
    # stride leave four frames of support per paw and two flights per cycle.
    # At source frame 5 (zero-based), the first forepaw catches the bridge.
    travel=5./24.
    phase=(d/travel)%20.
    t=(phase-3)*tau/20.
    # Keep the pelvis travelling straight while the shoulder takes the load.
    # In the running pose the fork has turned a quarter revolution about
    # the spine. Its two transverse X pins now arch the back in sagittal flexion.
    drop=-.203+.055*cos(t)+.094*sin(t)+.032*cos(2*t)
    pitch=.087*sin(t)-.029+.054*cos(t)
    # Keep the lip of the closed torso seated throughout the stride.
    flex=.013-.026*cos(t)
    rest=u.copy()
    origin=world(rig.groups[n],u)
    u[root]=v+Vector((0,0,drop)),Q((1,0,0),pitch)@q
    proximal,distal=split(degrees(flex))
    bend(u,j['Wolf master'],proximal,(1,0,0))
    bend(u,j['Wolf elbow'],distal,(1,0,0))
    spine=pitch+flex
    bend(u,j['Wolf head'],degrees(-spine-.069*sin(t-.31)))
    bend(u,j['Mandible'],-7+3.2*sin(t-.8))
    bend(u,j['Tail  /  dorsal slot'],degrees(-pitch)+4+8*sin(t-.9))
    bend(u,j['Tail  /  dorsal slot'],4.3*sin(t-.54),(1,0,0))
    # Move the shoulder and hip bearings apart along their rails during
    # the run. They return with the same deceleration as the final stride.
    spread=.15
    for side in ('L','R'):
        for stem,stroke in (('Foreleg ',-spread),('Haunch ',spread)):
            node=j[stem+side]
            pos,rot=u[node]
            u[node]=(pos+V((0,0,stroke)),rot)
    moving=world(rig.groups[n],u)
    # Rotary gallop. The far forepaw lands first and the near rear paw
    # drives first. Both paws of a pair return on the same side of the cycle.
    for front,left,strike in ((True,False,5),(True,True,7),
                              (False,True,15),(False,False,17)):
        joint=j[('Foreleg ' if front else 'Haunch ')+('L' if left else 'R')]
        ankle=next(k for k in joint.children if k.type=='EMPTY')
        h,k=origin[joint][0],origin[ankle][0]
        p=moving[joint][0]
        c=(phase-strike)%20
        swing,lift=paw_path(front,c)
        # The joined torso leaves less room between the two knee paths.
        # Shorten the recovery tuck after the last planted toe lifts.
        lift*=.48 if front else .56
        swing+=(-1 if front else 1)*(spread+.36*smooth(4,6,c)*(1-smooth(12,16,c)))
        sole=rig.cloud[ankle]@np.array(origin[ankle][1].to_matrix()).T
        foot=sole[sole[:,2]<sole[:,2].min()+.035]
        sy,sz=foot[:,1].mean(),sole[:,2].min()
        thigh=k-h
        radius=hypot(thigh.y,thigh.z)
        length=hypot(sy,sz)
        hip0=atan2(thigh.y,-thigh.z)
        shin0=atan2(sy,-sz)
        # The cast paw and shin share one hinge. Solve against the lowest
        # actual toe or heel corner as the contact rolls through stance.
        target=h.y+swing
        z=lift+.0025
        contact=z
        for _ in range(7):
            dy=target-p.y;dz=contact-p.z
            cosk=(dy*dy+dz*dz-radius**2-length**2)/(2*radius*length)
            knee=acos(min(.99999,max(-1,cosk)))*(-1 if front else 1)
            hip=atan2(dy,-dz)-atan2(length*sin(knee),radius+length*cos(knee))
            ds=hip+knee-shin0
            zx=p.z-radius*cos(hip)+float(np.min(sole[:,1]*sin(ds)+sole[:,2]*cos(ds)))
            contact+=z-zx
            if lift<.12:
                # Match ground velocity at the active support vertex, even
                # while its contact patch rolls from heel to toe.
                half=.5*ds
                mid=float(np.min(sole[:,1]*sin(half)+sole[:,2]*cos(half)))
                end=zx-p.z+radius*cos(hip)
                arc=-ds*(sz+4*mid+end)/6.
                target=h.y+swing+(sy*(cos(ds)-1)-sz*sin(ds)-arc)*(1-smooth(.0,.12,lift))
        bend(u,joint,degrees(hip-hip0-(spine if front else pitch)))
        bend(u,ankle,degrees(knee-(shin0-hip0)))
        if front:
            # During recovery only, swing each foreleg outside the
            # Master link around the shoulder's vertical axis. The toe
            # keeps its solved height and the full planted arc is unchanged.
            lift_out=smooth(4,5.25,c)*(1-smooth(12.3,15,c))
            if lift_out>0:
                parent=moving[joint.parent][1]
                bend(u,joint,(-44 if left else 44)*lift_out,parent.inverted()@V((0,0,1)))
        else:
            span=smooth(9.5,12.5,c)*(1-smooth(17,20,c))
            if span>0:
                parent=moving[joint.parent][1]
                bend(u,joint,(20 if left else -20)*span,parent.inverted()@V((0,0,1)))
    # The last strides decelerate into the original launch stance. Preserve
    # the baked pose at frame 121 and all subsequent folding channels.
    if a<1:
        for node,(pos,rot) in rest.items():
            pv,pr=u[node]
            u[node]=pos.lerp(pv,a),rot.slerp(pr,a)
        floor=rig.box(n,u)[0].z
        pos,rot=u[root]
        u[root]=pos+Vector((0,0,-floor)),rot

def paw_path(front,c):
    # Local longitudinal position, clearance and derivatives per film frame.
    # Follow the ground exactly through support, fold on the forward return.
    s=5./24.
    offset=-.12 if front else .07
    if c<=4:return offset+(c-2)*s,0.
    keys=[(4,offset+2*s,0,s,0),
          (7,.91 if front else 1.58,.64 if front else .74,0,.09),
          (10,.66 if front else 1.06,.705 if front else .517,-.20,-.04),
          (13,-.40 if front else -.29,.590 if front else .46,-.42,.038),
          (16,-1.62 if front else -1.05,.857 if front else .55,0,-.015 if front else -.08),
          (18,-1.32 if front else -.74,.47 if front else .235,.38 if front else .222,-.25 if front else -.20),
          (20,offset-2*s,0,s,0)]
    for k,l in zip(keys,keys[1:]):
        if c<=l[0]:
            dt=l[0]-k[0]
            u=(c-k[0])/dt
            blend=u*u*(3-2*u)
            return tuple(k[i]*(1-blend)+l[i]*blend+dt*u*(1-u)*((1-u)*k[i+2]-u*l[i+2]) for i in (1,2))

def windup(n,u,rig,f):
    from motion import smooth
    j={o.name:o for o in rig.groups[n]}
    root=parts[n]
    if n=='Crane':
        if f>258:return
        a=smooth(121,141,f)*(1-smooth(228,258,f))
        t=(f-121)*pi/58
        keel(n,u,j,-a*(5.5+4.2*sin(t*1.8)),a*17*cos(t),-a*15*sin(t+.55))
        return
    if 207<f<238:
        # Let the shoulder turn just ahead of the forepaw. The Classic
        # chest requires more lead to tuck the claws behind the muzzle.
        import edition
        lead=smooth(207,217,f)*(1-smooth(223,238,f))
        for side in ('L','R'):
            shoulder=j['Foreleg '+side]
            bend(u,shoulder,(4 if edition.modern else 21)*lead)
            if edition.modern:
                paw=next(ch for ch in shoulder.children if ch.type=='EMPTY')
                bend(u,paw,2*lead)
    if f>193:return
    v,q=u[root]
    watch=smooth(121,146,f)*(1-smooth(148,163,f))
    coil=smooth(147,166,f)*(1-smooth(166,175,f))
    fly=smooth(170,181,f)*(1-smooth(181,193,f))
    bend(u,j['Wolf head'],-7.5*watch-4*coil+4*fly)
    bend(u,j['Mandible'],-10*watch-8*fly)
    bend(u,j['Tail  /  dorsal slot'],11.5*watch-13*coil-6*fly)
    for left in (True,False):
        for front in (True,False):
            k=j[('Foreleg ' if front else 'Haunch ')+('L' if left else 'R')]
            shoe=next(ch for ch in k.children if ch.type=='EMPTY')
            sign=1 if front else -1
            bend(u,k,sign*(26*coil-41*fly))
            bend(u,shoe,sign*(-53*coil+6*fly))
    u[root]=(v,matxyz((5*coil-11*fly,0,0)).to_quaternion()@q)
    floor=rig.box(n,u)[0].z
    h=v.z-rig.base[n][0].z
    u[root]=v+Vector((0,0,(h-floor)*(1-smooth(177,192,f)))),u[root][1]

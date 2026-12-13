"""Locomotion in the uncombined animal hierarchy, advancing toward -Y."""
from kit import *
from master_elbow import split

def elbow(bend,side,angle):
    """The paired hinge normals stay parallel as the center link swings."""
    upper,lower=split(angle)
    bend('Ape / master '+side,upper,axis='Y')
    bend('Ape / forearm '+side,lower,axis='Y')

def leg(bend,side,pitch,spread,twist,flex,tuck):
    """Pitch and open the hip cradle before turning the thigh on its peg."""
    outward=-1 if side=='R' else 1
    bend('Ape / hip pitch '+side,pitch,axis='Y')
    bend('Ape / hip spread '+side,outward*spread,axis='X')
    bend('Ape / hip '+side,outward*twist,axis='Z')
    upper,lower=split(flex)
    bend('Ape / knee '+side,upper,axis='Y')
    bend('Ape / knee lower '+side,lower,axis='Y')
    bend('Ape / shin '+side,0,axis='Y',tuck=tuck)

def cycle(samples,t):
    """Periodic cubic interpolation of the gait poses."""
    n=len(samples)
    x=(t%1)*n;i=int(x);t=x-i
    a,b,c,d=[samples[(i+k)%n] for k in (-1,0,1,2)]
    return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)))

def apply(n,u,rig,f,d,a):
    if a<=0:return
    j={o.name:o for o in rig.groups[n]}
    root=parts[n];v,q=u[root]
    def bend(name,degrees,axis='X',tuck=0):
        k=j[name];l,r=u[k]
        if tuck:l=l-Vector((0,0,tuck*a))
        u[k]=(l,Matrix.Rotation(radians(a*degrees),3,axis).to_quaternion()@r)
    if n=='Ape':
        # Each half-stride contains a heel contact, support and a toe release.
        # The standing Ape's transverse axis is local Y after unfolding.
        t=d/4.5+.09
        tilt=9
        sway=sin(t*tau);cross=cos(t*tau)
        v=v+Vector((.047*sway,0,0))*a
        q=matxyz((tilt*a,-1.6*sway*a,4.3*cross*a)).to_quaternion()@q
        # Keep the combined elbow locked inside the upright suit.
        bend('Ape / head',-6,'Y')
        for side,p in [('R',t),('L',t+.5)]:
            hip=cycle([-35,-29,-22,-14,-4,7,14,13,4,-9,-25,-40,-49,-51,-47,-42],p)
            knee=cycle([19,23,27,24,20,15,17,30,47,60,66,63,49,31,23,19],p)
            tuck=cycle([.046,.10,.20,.24,.20,.13,.075,.085,.155,.20,.25,.25,.18,.09,.052,.04],p)
            # Turn the toe out and clear the planted leg on the return.
            release=.5-.5*cos(tau*(p-.08))
            leg(bend,side,hip-tilt,5*release,8*release,knee,.15*tuck)
            # Contralateral swing, elbow already flexing as the shoulder returns.
            bend('Ape / shoulder '+side,33*cos(tau*(p+.06))-13,'Y')
            elbow(bend,side,-54+14*cos(tau*(p+.1)))
            # Roll toward the chest as each fist reaches the top of its arc.
            sign=1 if side=='R' else -1
            bend('Ape / swivel '+side,sign*(23-19*cos(tau*(p+.035))),'Z')
        flight=(t*2+.217)%1
        air=.088*max(0,1-((flight-.99+.5)%1-.5)**2/.217**2)
    elif n=='Frog':
        # A paired rear-leg launch. The palms lead the catch and the legs
        # draw up beneath the body before the next compression.
        t=d/4.5
        k=lambda curve:cycle(curve,t)
        pitch=k([3,-1,-6,-9,-8,-5,-1,2,6,8,8,5])
        q=matxyz((a*pitch,0,0)).to_quaternion()@q
        hip=k([-3,7,22,35,38,34,23,12,4,-2,-6,-6])
        shin=k([0,-6,-12,-15,-17,-14,-8,0,5,7,6,2])
        foot=k([0,4,15,25,34,31,20,8,-1,-6,-5,-1])
        reach=k([4,12,18,15,6,-4,-15,-21,-23,-17,-11,-4])
        sweep=k([-19,-21,-27,-39,-48,-39,-13,3,9,8,1,-10])
        toes=k([0,5,17,20,7,-4,-17,-16,-11,-6,0,0])
        bend('Crown slide',-.47*pitch)
        bend('Mouth hinge',max(0,5*sin(tau*(t-.28))))
        for side in ('L','R'):
            bend('Hip • '+side,hip-pitch)
            bend('Knee • '+side,shin-hip)
            bend('Ankle • '+side,foot-shin)
            bend('Forelimb • '+side,reach-.53*pitch)
            bend('Elbow • '+side,sweep)
            bend('Palm fold • '+side,toes-reach-sweep)
        air=1.38*max(0,1-((t%1-.437)/.395)**2)
    else:return
    if n=="Frog":
        import travel
        travel.align(u)
    u[root]=v,q
    lo,hi=rig.box(n,u)
    dz=air*a-lo.z if n=='Ape' else max(-lo.z,air*a)
    u[root]=v+Vector((0,0,dz)),q

def windup(n,u,rig,f):
    """Coil and release from a neutral stance, preserving the travel path."""
    if not (n=='Frog' and 121<f<136 or n=='Ape' and 147<f<194):return
    def ramp(first,last):
        x=max(0,min(1,(f-first)/(last-first)))
        return x*x*(3-2*x)
    j={o.name:o for o in rig.groups[n]}
    root=parts[n];v,q=u[root]
    def bend(name,angle,tuck=0,axis=None):
        k=j[name];l,r=u[k]
        if tuck:l=l-Vector((0,0,tuck))
        u[k]=(l,Matrix.Rotation(radians(angle),3,axis or ('Y' if n=='Ape' else 'X')).to_quaternion()@r)
    low=rig.box(n,u)[0].z
    if n=='Ape':
        coil=ramp(147,161)*(1-ramp(161,167))
        reach=ramp(161,171)*(1-ramp(181,194))
        knees=ramp(166,175)*(1-ramp(179,194))
        pitch=15*coil-5*reach
        q=matxyz((pitch,0,0)).to_quaternion()@q
        bend('Ape / head',-12*coil-9*reach)
        for side in ('L','R'):
            knee=19 if side=='R' else 34
            brace=ramp(147,161)*(1-ramp(165,181))
            leg(bend,side,-20*coil-knee*knees-pitch,6*brace,10*brace,
                20*coil+48*knees,.039*coil+.018*knees)
            bend('Ape / shoulder '+side,21*coil-144*reach)
            # Draw the fists back by the shoulders before driving upward.
            elbow(bend,side,-124*coil-43*reach)
            # Return to the keyed axial seat before the hands start to slide.
            roll=22*coil+56*ramp(162,174)*(1-ramp(178,189))
            bend('Ape / swivel '+side,roll if side=='R' else -roll,axis='Z')
        v=v+Vector((0,.237*coil,0))
        contact=1-ramp(166,169)
    else:
        coil=ramp(121,128)*(1-ramp(128,134))
        lift=ramp(128,132)*(1-ramp(132,136))
        for side in ('L','R'):
            bend('Hip • '+side,-10*coil+6*lift)
            bend('Knee • '+side,15*coil-9*lift)
            bend('Ankle • '+side,-5*coil+4*lift)
            bend('Forelimb • '+side,-7*coil+13*lift)
            bend('Elbow • '+side,-14*coil-21*lift)
            bend('Palm fold • '+side,21*coil+8*lift)
        v=v+Vector((0,.217*coil,0))
        contact=1
    if n=="Frog":
        import travel
        travel.align(u)
    u[root]=(v,q)
    dz=low-rig.box(n,u)[0].z
    u[root]=v+Vector((0,0,dz*contact)),q

"""Bake the running frog's forelegs onto the same thigh pivots as the poser."""
from bisect import bisect_right
from motion import V,Q,LEAD,getjoints,joinpose,tolocal

# Align with the end of Frog's assembly interval in Rig.evaluate().
DOCK=LEAD+110

def pin_dock(node,tracks):
    """Keep key reduction from spreading a final tiny adjustment across the pose."""
    if not node.name.startswith(('Forelimb • ','Elbow • ','Palm fold • ')):return
    for track in tracks:
        if len(track)>1:
            track[:]=[(t,v) for t,v in track if t<DOCK]+[(DOCK,track[-1][1])]

def lock_forelegs(rig,keys):
    """Run after exporting the individual animals and computing all motion.

    The frog's forelegs initially follow the moving head. For film playback the
    viewer turns each thigh independently after docking. Bake the existing path
    relative to the thigh, so the paw follows that thigh without a live constraint.
    """
    frog=rig.groups['Frog']
    names={j.name:j for j in frog}
    def sample(j,t):
        values=[]
        for axis,track in enumerate(keys[j]):
            i=bisect_right(track,t,key=lambda key:key[0])
            if i==len(track):
                values.append(track[-1][1])
                continue
            a,u=track[i-1]
            b,v=track[i]
            f=(t-a)/(b-a)
            values.append(u.slerp(v,f) if axis else u.lerp(v,f))
        return tuple(values)
    for side in ('L','R'):
        fore=names['Forelimb • '+side]
        hip=names['Hip • '+side]
        crown=fore.parent
        hinge=crown.parent
        assert hinge.parent==hip.parent==frog[0]
        seat=V(fore['pivot'])-V(hip['pivot'])
        position=[];rotation=[]
        # Compute relative motion in frog space. Quarter-frame samples retain
        # curved paths between 24 fps keys when the film slows a jump down.
        for i in range(4*(DOCK-1)):
            t=1+i/4
            path=joinpose(sample(hinge,t),joinpose(sample(crown,t),sample(fore,t)))
            v,q=tolocal(sample(hip,t),path)
            if rotation and q.dot(rotation[-1][1])<0:q.negate()
            position.append((t,v));rotation.append((t,q))
        # The assembled local transform must match the static poser exactly.
        keys[fore]=[position+[(DOCK,seat)],rotation+[(DOCK,Q())]]
        for child in getjoints(fore):
            if child!=fore:pin_dock(child,keys[child])
        fore.parent=hip
        fore.location=seat
        fore['rest']=list(seat)
        rig.rest[fore]=(seat,Q())
    rig.groups['Frog']=list(getjoints(frog[0]))
    rig.joints=sum(rig.groups.values(),[])

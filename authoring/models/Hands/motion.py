"""Canonical pose transitions. The thumb waits outside the curling index."""
def schedule(poses):
    return ['Open','Fist','Claw','Point']+(['Aligned']if 'Aligned'in poses else [])+(['Open','Split']if 'Split'in poses else [])+['Open']
def mix(a,b,t):
    u=t*t*(3-2*t)
    return {k:a.get(k,0)*(1-u)+b.get(k,0)*u for k in set(a)|set(b)}
def travel(poses,a,b,t):
    safe=dict(poses['Fist'],ThumbSwing=55,ThumbLift=69,ThumbRoll=69,ThumbTip=16)
    if a=='Fist':
        return mix(poses[a],safe,t/.35) if t<.35 else mix(safe,poses[b],(t-.35)/.65)
    if b=='Fist':
        return mix(poses[a],safe,t/.65) if t<.65 else mix(safe,poses[b],(t-.65)/.35)
    return mix(poses[a],poses[b],t)

"""Fit the shared Red Ape suit to the articulated glove and shoulder."""
from kit import *
from ape import suit, xyz

def build():
    root,elbow=suit(True)
    shape_armor(root)
    import edition as ed
    ed.gauntlet(elbow, "Ape", xyz(0,0,3.64))
    return root

def shape_armor(root):
    # Machine the neutral solids into a slimmer taper while preserving the
    # bearing surfaces on the cross-pin and the throat of the glove socket.
    for o in root.children_recursive:
        if o.type!='MESH': continue
        if o.get("hip_stock"): continue
        name=o.name
        parent=o.parent.name
        center=Vector(o.parent['pivot'])+o.location
        for vert in o.data.vertices:
            x,y,z=vert.co+center
            u,v,w=y,x+1.98,8.30-z
            if parent.startswith('Ape / shin'):
                if name.startswith('Socket sleeve'):continue
                if name.startswith('Split socket'):
                    if w>.937:w=.937+.59*(w-.937)
                    if abs(u)>.31:u=copysign(.31+.755*(abs(u)-.31),u)
                else:
                    sloping=name.startswith(('Scarlet','Greave','Toe','Shin','Reflector'))
                    if sloping and v<0:v*=.716
                    elif not sloping:v*=.844
                    w*=.844
                    u*=.835
            elif parent.startswith('Ape / hip'):
                v*=.855
                u*=.846
            elif parent=='Ape':
                v*=.814
                u*=.806
            elif parent in ('Ape elbow','Ape / dorsal hatch'):
                if name.startswith('Chest medallion'):
                    # Keep the round, slotted face flat against the breastplate.
                    v*=.814
                    u*=.885
                    w=2.666+.885*(w-2.666)
                else:
                    v*=.814
                    u*=.806
            elif parent in ('Ape / shoulder L','Ape / shoulder R'):
                u*=.811
                v*=.769
            elif parent=='Ape / head':
                u*=.858
                v*=.844
            else: continue
            vert.co=Vector(xyz(u,v,w))-center

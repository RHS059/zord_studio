"""Native UV-chart engraving and metal finish, shared by the Ninja and Falcon.

Distances are in final texels. Full-color coatings stay continuous between the
inset cuts. Use a sheet-specific design for each major articulated housing.
"""
import numpy as np
import zlib

ALLOY={'silver','steel','dark','gold','brass'}
FERROUS={'silver','steel','dark'}

def clip(x):
    return np.clip(x,0,1)

def plate(name,material,palette):
    # All charts on a single casting sample the same mill batch.
    mark=zlib.crc32(name.encode())
    color,metal,rough=palette[material]
    rgb=np.array(list(bytes.fromhex(color)),dtype='f')
    if material in FERROUS:
        offsets=[(-7,-2,4),(-4,-6,-6),(1,0,-3),(3,1,-1),(8,3,-5),(0,2,5)]
        rgb+=np.float32(offsets[mark%len(offsets)])
        if material=='steel':rgb+=np.float32([9,8,5])
        if material=='silver':
            rgb-=np.float32([14,15,16] if not name.startswith('Dorsal shield') else [35,36,37])
        metal=.93 if material!='dark' else .90
        rough=(.35 if material=='silver' else .405)+.012*((mark>>5)%5-2)
    elif material in ALLOY:
        metal=max(.88,metal)
        rough=.345 if material=='gold' else .42
    elif material not in ('ruby','void','rubber','inset'):
        metal=.17 if material!='black' else .29
        rough=.405 if material!='black' else .39
        rgb*=1.018+.006*((mark>>5)%5-2)
    return rgb,metal,rough

def engrave(sheet,name,material,axis,depth,border,margin):
    # Distances below use the padded rectangle only as a coordinate frame.
    # Recess profiles are rebuilt independently at the resolution of each chart.
    h,w=depth.shape
    u=w-2*margin
    v=h-2*margin
    if min(u,v)<31 or max(u,v)<46 or sheet=='Hands' and not name.startswith('Dorsal shield'):return
    n=name.split('.')[0]
    if n!='Crown • double camber' and (material in ('brass','gold','ruby','rubber','wine') or any(word in n.lower() for word in (
        'coin','bearing','rotor','seal','lip','collar','bed','drum','ring ','axle',
        'disk','bezel','boss','camber','crown','piston','spindle','frame','sash',
        'socket','palm','keel','visor','rim','flute','rail','lamella','talon'))):return
    y,x=np.indices((h,w),dtype='f')+.5-margin
    if name.endswith('.001') and sheet in ('Wolf','Bear','Ape','Frog'):
        x=u-x
    def stroke(field,d,radius=.6,amplitude=.89):
        # A narrow dark cut, two eased bevels and a barely raised machined lip.
        groove=clip(radius+.51-d)
        lip=clip(.92-abs(d-radius-.94))
        np.minimum(field,-amplitude*groove,out=field)
        field[:]+=lip*.106*(field>-.04)
    def seam(*path):
        d=np.full_like(depth,100)
        pts=[(a*u,b*v) for a,b in path]
        for (px,py),(qx,qy) in zip(pts,pts[1:]):
            dx,dy=qx-px,qy-py
            t=clip(((x-px)*dx+(y-py)*dy)/max(.0001,dx*dx+dy*dy))
            np.minimum(d,np.hypot(x-px-dx*t,y-py-dy*t),out=d)
        radius=.76 if sheet=='Bear' and material=='yellow' else .66 if min(u,v)>68 else .52
        stroke(depth,d,radius,1.04 if sheet=='Bear' else .89)
    def screw(px,py):
        iy,ix=np.unravel_index(np.argmin((x-px*u)**2+(y-py*v)**2),x.shape)
        if border[iy,ix]<2.7:return
        dx=x-u*px;dy=y-v*py
        r=np.hypot(dx,dy)
        stroke(depth,np.abs(r-2.04),.48,.78)
        depth[:]+=.24*clip(1.65-r)
        depth[:]-=.67*clip(1.15-np.maximum(abs(dx),abs(dy)*.9+abs(dx)*.43))
    def louver(cx,cy,width=.30,count=4):
        for i in range(count):
            yy=cy*v+(i-(count-1)*.5)*3.75
            dx=np.maximum(0,abs(x-cx*u)-width*u*.5)
            d=np.hypot(dx,y-yy)
            stroke(depth,d,.92,1.22)
    def hatch(x0,y0,x1,y1):
        a=min(.065,6/u);b=a*u/v
        seam((x0+a,y0),(x1-a,y0),(x1,y0+b),(x1,y1-b),(x1-a,y1),
             (x0+a,y1),(x0,y1-b),(x0,y0+b),(x0+a,y0))
        if (x1-x0)*u>22 and (y1-y0)*v>22:
            screw(x0+6/u,y0+6/v);screw(x1-6/u,y1-6/v)
    if n=='Crown • double camber':
        if axis==2:
            seam((.22,0),(.22,.32),(.31,.42),(.31,.78),(.19,.87),(.19,1))
            seam((.78,0),(.78,.32),(.69,.42),(.69,.78),(.81,.87),(.81,1))
            for a in (.35,.65):
                for b in (.46,.74):screw(a,b)
        elif axis==1:
            seam((.23,0),(.23,.71),(.29,1))
            seam((.77,0),(.77,.71),(.71,1))
        return
    if n=='Muzzle':
        # Each nested wedge of the muzzle has a shallow centerline seat
        # and two stepped outboard plates straddling the nasal ridge.
        if axis==1:
            seam((0,.48),(.245,.48),(.34,.28),(.66,.28),(.755,.48),(1,.48))
            seam((.24,1),(.24,.7),(.32,.48),(.32,0))
            seam((.76,1),(.76,.7),(.68,.48),(.68,0))
        elif axis==2:
            seam((0,.54),(.31,.54),(.4,.36),(.6,.36),(.69,.54),(1,.54))
            for a in (.334,.666):screw(a,.65)
        else:
            seam((.31,0),(.31,.54),(.51,.76),(.51,1))
        return
    if n=='Upper face' and axis==1:
        for sign in (-1,1):
            def mirrored(a):return .5+sign*(a-.5)
            seam((mirrored(.73),.78),(mirrored(.79),.71),(mirrored(.79),.35),(mirrored(.88),.25),(mirrored(.88),0))
            seam((mirrored(.79),.44),(mirrored(.86),.5),(mirrored(1),.5))
            screw(mirrored(.84),.4)
        return
    if sheet=='Bear' and n in ('Upper face','Muzzle','Lower mask','Lower mandible'):
        # Tapered strike plates continue the edge of the jaw up into the brow.
        if axis==0:
            seam((.4,0),(.4,.22),(.27,.34),(.27,.7),(.40,.82),(.40,1))
            if n=='Upper face':
                louver(.6,.55,.3,3)
                screw(.46,.37);screw(.46,.72)
        else:
            for sign in (-1,1):
                def mirrored(a):return .5+sign*(a-.5)
                seam((mirrored(.78),0),(mirrored(.78),.22),(mirrored(.86),.36),
                     (mirrored(.86),.62),(mirrored(.68),.86),(mirrored(.68),1))
                screw(mirrored(.72),.33);screw(mirrored(.65),.78)
            if n=='Lower mask':louver(.5,.53,.34,3)
            elif n=='Upper face':
                seam((.14,.61),(.38,.61),(.44,.69),(.56,.69),(.62,.61),(.86,.61))
        return
    if sheet=='Ape' and n in ('Scarlet greave','Gauntlet • carapace','Vambrace',
                               'Pectoral shell','Back hatch','Back plate','Guard • back'):
        # Interrupted side channels and a recessed inspection door.
        seam((.19,0),(.19,.22),(.11,.3),(.11,.76),(.25,.86),(.25,1))
        seam((.84,0),(.84,.34),(.75,.43),(.75,.9),(.85,1))
        screw(.28,.25);screw(.63,.8)
        if min(u,v)>52:
            hatch(.26,.37,.66,.695)
            if v>88:louver(.46,.535,.19,3)
        return
    if sheet=='Wolf' and n in ('Dorsal carapace','Rump armor','Lower cuff','Forearm • outer shell',
                                'Wrist fairing','Swept shoulder fairing','Cranial housing','Upper muzzle','Forearm • stepped cuff'):
        # Chevron contours follow the ascending blade sections.
        seam((.22,0),(.22,.34),(.12,.46),(.12,1))
        seam((0,.75),(.12,.75),(.6,.62),(.82,.62),(1,.53))
        seam((.82,.62),(.82,.28),(.69,.2),(.69,0))
        screw(.33,.29);screw(.7,.56);screw(.24,.81)
        if min(u,v)>47 and v>80:louver(.47,.44,.245,4)
        if min(u,v)>70 and v>142:hatch(.33,.765,.81,.93)
        return
    if material in FERROUS and min(u,v)>47:
        if sheet=='Hands':
            seam((.13,0),(.13,.28),(.23,.4),(.23,.63),(.12,.81),(.12,1))
            seam((.87,0),(.87,.28),(.77,.4),(.77,.63),(.88,.81),(.88,1))
            for a in (.21,.79):
                for b in (.22,.83):screw(a,b)
            return
        if n in ('Polished teardrop','Rolled seat','Inlaid shield'):
            for i,j in ((.21,.47),(.79,.47),(.5,.875)):screw(i,j)
            return
        if min(u,v)>76:
            hatch(.155,.125,.845,.86)
            screw(.845-6/u,.125+6/v);screw(.155+6/u,.86-6/v)
        else:
            seam((.19,0),(.19,.38),(.27,.5),(.27,1))
            screw(.36,.2);screw(.43,.76)
        return
    if min(u,v)<46 or max(u,v)<78:return
    if u>v:x,y,u,v=y,x,v,u
    seam((.185,0),(.185,.36),(.32,.51),(.32,1))
    screw(.315,.22);screw(.45,.825)
    if n in ('Gorget','Greave • flowing shell','Shoulder casing','Cast chassis','Thigh • shell'):
        hatch(.45,.23,.85,.69)
        if u>60:louver(.65,.48,.21,3)

def finish(color,metal,roughness,edge,depth,scratches,grain,roll,mottle,streak):
    # edge is a sharp physical bevel mask only. Random fields have no path
    # into paint brightness or wear except within this subtexel boundary.
    steel=clip((metal-.84)*16)
    chipped=edge*clip((grain+.42*mottle-1.04)*1.37)
    wear=chipped*(1-steel)
    recess=clip(-depth*1.12)
    ridge=clip(depth*4.1)
    oil=recess*(.14+.14*streak)
    # Let only oil trapped in an engraving bleed downhill. UV vertical
    # projections run from the lower edge toward the top of each casting.
    for dy in (1,2,3,4):
        oil[:-dy]+=recess[dy:]*clip(streak[:-dy]-.72)*(.038/dy)
    oil=clip(oil)
    base=color*(1-.635*recess-.17*oil+.125*ridge)[...,None]
    base+=(np.array([154,162,168],'f')-base)*(wear*.83)[...,None]
    # Roll direction, matte mill scale and hairline scratches modify the
    # specular lobe. Leave brushed steel's albedo constant across each plate.
    r=roughness+steel*(.055*roll+.077*clip(mottle-.42)-.13*scratches-.084*edge)
    r+=.21*oil+.074*recess+.009*grain-.062*ridge-.067*chipped
    m=metal+(.947-metal)*wear
    rough=np.round(np.clip(r,.23,.88)*48)*(255/48)
    alloy=np.round(m*64)*(255/64)
    rm=np.stack((np.full_like(m,255),rough,alloy),axis=-1)
    dy,dx=np.gradient(depth+steel*(.055*roll+.012*grain-.115*scratches)-.065*chipped)
    normal=np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
    normal*=127/np.sqrt((normal*normal).sum(axis=-1))[...,None]
    normal=np.round(normal/3)*3+128
    return np.rint(base),np.rint(rm),normal

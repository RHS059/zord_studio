"""Ape / right arm. Local u, v, w model the standing figure.
Legs are the shoulder. The short nested actuators sit behind a hinged red hatch.
"""
from kit import *

def xyz(u,v,w):
    return v-1.98, u, 8.30-w
def q(p,n,m,pos,size,b=0,seg=1,rot=(0,0,0)):
    return box(p,n,m,xyz(*pos),(size[1],size[0],size[2]),b,seg,rot)
def drum(p,n,m,pos,r,d,axis='Y',v=16,b=0,seg=1,r2=None):
    if axis=='Z' and r2 is not None: r,r2=r2,r
    return cyl(p,n,m,xyz(*pos),r,d,dict(Y='X',X='Y',Z='Z')[axis],v,b,seg,r2)
def orb(p,n,m,pos,size,v=16,rings=8):
    return ball(p,n,m,xyz(*pos),(size[1],size[0],size[2]),v,rings)
def stamp(p,n,m,pts,lo,hi,axis='Y',b=0,seg=1):
    if axis=='Y':
        return prism(p,n,m,[(u,8.30-w) for u,w in pts],lo-1.98,hi-1.98,'X',b,seg)
    if axis=='Z':
        return prism(p,n,m,[(v-1.98,u) for u,v in pts],8.30-hi,8.30-lo,'Z',b,seg)
    return prism(p,n,m,[(v-1.98,8.30-w) for v,w in pts],lo,hi,'Y',b,seg)
def profile(p,n,m,u,v,w,contour,ax='Y',steps=24,sign=1):
    # Closed, turned profile, radius and offset from center
    verts=[];faces=[]
    for r,d in contour:
        for i in range(steps):
            a=tau*i/steps
            uvw=(u+r*cos(a),v+sign*d,w+r*sin(a)) if ax=='Y' else (u+sign*d,v+r*cos(a),w+r*sin(a)) if ax=='X' else (u+r*cos(a),v+r*sin(a),w+sign*d)
            verts.append(xyz(*uvw))
    for j in range(len(contour)):
        a=j*steps;c=(j+1)%len(contour)*steps
        for i in range(steps):
            nxt=(i+1)%steps
            faces.append((a+i,a+nxt,c+nxt,c+i))
    return mesh(p,n,m,verts,faces,smooth=True)

def suit(modern):
    """Both wrist systems use the same suit and hinge centerlines."""
    from ape_boots import leg
    from ape_torso import trunk
    from ape_limbs import arm
    from ape_mask import head

    root=joint(None,'Ape',xyz(0,0,1.82),rot=(180,0,90))
    for s in (-1,1): leg(root,s)
    elbow=joint(root,'Ape elbow',xyz(-.335 if modern else -.49,0,2.03))
    trunk(root,elbow,arm)
    head(elbow)
    return root,elbow

def build():
    root,elbow=suit(False)
    glove(elbow)
    return root

def glove(p):
    # A removable silver shell. The four knuckles and hooked fingers wrap
    # a hollow center sized to clear the decorated crown.
    g=joint(p,'Ape glove',xyz(0,0,3.64))
    side=[(-.462,3.201),(.293,3.201),(.480,3.309),(.480,3.595),(.431,3.627),(.431,3.858),(.133,4.153),(-.155,4.153),(-.283,4.041),(-.425,3.821),(-.462,3.561)]
    for s in (-1,1):
        stamp(g,'Glove • palm','silver',side,*sorted((s*.390,s*.541)),'X',.026,2)
        stamp(g,'Glove • thumb','silver',[(.118,3.201),(.273,3.201),(.478,3.312),(.478,3.561),(.097,3.561)],*sorted((s*.536,s*.565)),'X',.013)
        stamp(g,'Glove • outer finger','steel',[(-.085,4.122),(.092,3.625),(.121,3.625),(-.079,4.145)],*sorted((s*.531,s*.548)),'X')
        stamp(g,'Glove • heel','steel',[(.104,4.124),(.115,3.551),(.128,3.551),(.117,4.123)],*sorted((s*.528,s*.548)),'X')
        drum(g,'Glove • bearing','steel',(.570*s,.025,3.50),.224,.068,'X',18,.014)
        orb(g,'Glove • ruby cap','red',(.582*s,.025,3.50),(.179,.423,.423),16,6)
    for i in range(4):
        u=(i-1.5)*.218
        stamp(g,'Glove • knuckle','silver',[(-.384,3.201),(-.474,3.201),(-.474,3.706),(-.426,3.942),(-.211,4.154),(.134,4.154),(.44,3.869),(.44,3.638),(.382,3.638),(.382,3.820),(.109,4.045),(-.230,4.055),(-.387,3.940)],u-.106,u+.106,'X',.019)
        q(g,'Glove • joint','steel',(u,-.463,3.57),(.209,.031,.013))
    q(g,'Glove • wrap','silver',(0,.424,3.4355),(.856,.084,.469),.033)
    q(g,'Glove • pad','steel',(0,.412,3.708),(.814,.066,.251),.023)

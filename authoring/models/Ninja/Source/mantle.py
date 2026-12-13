"""Arcuate slip joints for the two transforming arm spines.

The rolled eye stays on the original axis.  A shell is a short section
of an octagonal conduit swept around the eye.  Each consecutive shell
fits inside the preceding one.  The angular overlap survives the full
95-degree stroke without a scale channel, even at the inner radius.
"""
from kit import *
from mechanical import geo,bore,mapv

COUNT=8
def rim(left,right,near,far,b):
    return [(left+b,near),(right-b,near),(right,near+b),(right,far-b),
        (right-b,far),(left+b,far),(left,far-b),(left,near+b)]

def tube_part(node,name,material,rows):
    # Each row is one loop. The return path goes back along the inside
    # of the tube, so both exposed rims have a finite wall thickness.
    faces=[]
    for i in range(len(rows)):
        a,b=i*8,((i+1)%len(rows))*8
        for k in range(8):
            n=(k+1)%8
            faces.append((a+k,a+n,b+n,b+k))
    return mesh(node,'Mantle • '+name,material,[v for row in rows for v in row],faces,smooth=True)

def install(root,elbow,modern):
    p=V(elbow['pivot'])
    ape=root.name=='Ape'
    if ape:
        x,w,r=(.022,.316,.846) if modern else (.023,.389,1.045)
    else:
        x,w,r=(.052,.379,.757) if modern else (.052,.455,.938)
    inner=.212
    # Machined upper pocket with a flat land below the belt / tail slot.
    def cut_stock(items,left,right,y0,y1,z0,z1,name):
        center=p+V(((left+right)/2,(y0+y1)/2,(z0+z1)/2))
        cutter=box(root,name,'dark',center,(right-left,y1-y0,z1-z0))
        bore(cutter,items)
    if ape:
        stock=[o for o in geo(root) if o.name.startswith(('Lower sash','Sash.','Sash • center','Sash • lower','Sash'))]
    else:
        stock=[o for o in geo(root) if o.name.startswith(('Dorsal carapace','Thoracic keel','Bicep clevis','Bicep inset','Swept shoulder'))]
        for o in geo(bpy.data.objects['Tail  /  dorsal slot']):
            if o.name.startswith('Tail fin'):
                mapv(o,lambda a,b,c:(a,b,c+.66*max(0,p.z+(.318 if modern else .416)-c)))
    h=r*.214+(.035 if ape else .054)
    cut_stock(stock,x-w-.013,x+w+.013,.193,r+.01,-.025,h,'Mantle • shoulder recess')
    # Fixed cap follows the inset overhead, then the radial sweep below.
    def loop(offset,degrees_,lo=inner,hi=r,width=w):
        a=radians(degrees_)
        return [p+V((u,v*cos(a),v*sin(a))) for u,v in rim(x-width+offset,x+width-offset,lo+offset,hi-offset,.058-.38*offset)]
    def land(width,lo,hi,z,b=.045):
        return [p+V((u,v,z)) for u,v in rim(x-width,x+width,lo,hi,b)]
    def close(j,name,m,first,last):
        mesh(j,'Mantle • '+name,m,first+last,loftfaces(8))
    start=12.0
    end=-2.16
    tube_part(root,'upper flange','steel',[loop(.0005,start+.17),
        land(w-.0005,inner+.001,r-.008,h-.0015,.058),
        land(w-.007,inner+.007,r-.016,h-.0015,.055),loop(.007,start+.17)])
    for i in range(COUNT+1):
        node=root if i==0 else elbow if i==COUNT else joint(root,root.name+'_Mantle_'+str(i),p)
        if 0<i<COUNT:node['mantle']=i/COUNT
        offset=.016*i
        # A rolled-out lip and a returning bevel create a fine shadow line
        # that remains visible as consecutive surfaces telescope together.
        profile=[(0,start),(0,5.3),(0,.21),(-.002,-.48),(-.002,-1.48),(.002,end),(.007,end),(.007,4.85),(.007,start)]
        if i==0:
            profile=[(0,start),(0,9.65),(-.008,8.4),(-.008,7.5),(0,6.6),(0,4.95),(-.008,3.7),(-.008,2.8),(0,1.9)]+profile[2:]
        rows=[loop(offset+dr,a) for dr,a in profile]
        tube_part(node,'lamella %02d'%(i+1),'dark',rows)
    # Flat lower shoe carried by the forearm. The leaf at the end of the
    # sweep never disconnects from this shoe.
    low=-.089 if ape else (-.048 if modern else -.139)
    close(elbow,'throat','dark',loop(.129,end-.10),land(w-.116,inner+.114,r-.118,low+.0009,.022))
    if not ape and modern: sliding_liner(root,elbow,p,cut_stock)

def sliding_liner(root,elbow,p,cut):
    # A second set of straight, nested sleeves follows the travelling
    # Wolf cuff through its full .303 stroke in animal mode.
    cuff=bpy.data.objects['Telescoping cuff']
    L,R,A,B=.194,.408,.266,.677
    cut(geo(cuff),L-.01,R+.01,A-.01,B+.01,-.20,.03,'Mantle • sliding well')
    cut(geo(cuff),-.232,R+.01,.247,B+.01,-.078,.03,'Mantle • terminal seat')
    for i in range(5):
        fraction=i/4
        part=elbow if i==0 else cuff if i==4 else joint(elbow,'Wolf_Mantle_Slide_'+str(i),p,
             shift=V(cuff['slide'])*fraction,interval=cuff['range'])
        d=i*.013
        def section(s,z):
            t=d+s
            return [p+V((u,v,z)) for u,v in rim(L+t,R-t,A+t,B-t,.037-.3*t)]
        rows=[section(s,z) for s,z in [(0,-.075),(0,-.16),(-.002,-.164),(.002,-.171),(.007,-.171),(.007,-.075)]]
        tube_part(part,'gaiter %02d'%(1+i),'dark',rows)
    box(cuff,'Mantle • slide bearing','steel',p+V(((L+R)*.5,(A+B)*.5,-.186)),(R-L-.004,B-A-.003,.027),.01)
    box(elbow,'Mantle • lower flange','steel',p+V((.092,.471,-.061)),(.632,.411,.024),.005)

def follow(n,u):
    from mathutils import Quaternion
    # The smaller lateral spine motions in animal mode use the same
    # concentric leaves. Each one takes one eighth of the relative turn.
    q=u[bpy.data.objects[n+' elbow']][1]
    for j in parts[n].children:
        if 'mantle' in j:u[j]=(u[j][0],Quaternion().slerp(q,j['mantle']))

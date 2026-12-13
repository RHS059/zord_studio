"""Static bearing seats, joint reliefs and clearance volumes for the Falcon."""
import sys, bpy, bmesh, math
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'python'))
import manifold3d as m
import numpy as np
from scipy.spatial.transform import Rotation
from scipy.spatial import HalfspaceIntersection
M=m.Manifold

def solid(o):
    me=o.data
    pts=np.array([v.co[:] for v in me.vertices],dtype=np.float64)
    tri=np.array([t.vertices[:] for t in me.loop_triangles],dtype=np.uint64)
    a=M(m.Mesh64(pts,tri))
    if a.status()!=m.Error.NoError:raise Exception(o.name,a.status())
    return a

def store(o,a):
    name=o.name
    if a.is_empty() or a.volume()<1e-7:
        print('Discard',name,flush=True)
        bpy.data.objects.remove(o,do_unlink=True)
        return
    if a.status()!=m.Error.NoError:raise Exception(o.name,a.status())
    sm=any(f.use_smooth for f in o.data.polygons)
    ac=a.to_mesh64()
    d=bpy.data.meshes.new(name)
    d.from_pydata(ac.vert_properties[:,:3].tolist(),[],ac.tri_verts.tolist())
    d.materials.append(o.data.materials[0])
    bm=bmesh.new();bm.from_mesh(d)
    bm.normal_update()
    if sm:
        for f in bm.faces:f.smooth=True
        for e in bm.edges:e.smooth=e.is_manifold and e.calc_face_angle()<.64
    bm.to_mesh(d);bm.free()
    o.data=d

def overlap(a,b):
    return all(max(a[i],b[i])<min(a[i+3],b[i+3]) for i in range(3))

def cut(objs,tools):
    if isinstance(tools,M):tools=[tools]
    tools=[(t,t.bounding_box()) for t in tools if not t.is_empty()]
    for o in list(objs):
        if o.type!='MESH':continue
        pts=np.array([v.co[:] for v in o.data.vertices])
        bb=(*pts.min(0),*pts.max(0))
        hits=[t for t,b in tools if overlap(bb,b)]
        if not hits:continue
        a=solid(o)
        if a.volume()<1e-9: print('tiny',o.name,a.volume());continue
        d=a
        for t in hits:d=d-t
        if a.volume()-d.volume()>1e-10:
            print('CUT',o.name,round(a.volume(),5),'->',round(d.volume(),5),flush=True)
            store(o,d)

def box(x0,x1,y0,y1,z0,z1):
    return M.cube((x1-x0,y1-y0,z1-z0)).translate((x0,y0,z0))

def bore(x0,x1,y,z,r,n=24):
    return M.cylinder(x1-x0,r,quality=n).rotate((0,90,0)).translate((x0,y,z))

def cylinder(x,z,y0,y1,r,n=24):
    return M.cylinder(y1-y0,r,quality=n).rotate((-90,0,0)).translate((x,y0,z))

def items(p):
    return [o for o in p.children if o.type=='MESH']
def pts(p):
    if isinstance(p,bpy.types.Object):
        if p.type=='MESH':return np.array([v.co[:] for v in p.data.vertices])
        p=items(p)
    return np.vstack([pts(o) for o in p])

directions=np.array([a for a in np.ndindex(5,5,5) if 0 in a or 4 in a],float)-2
directions/=np.linalg.norm(directions,axis=1)[:,None]
def envelope(points,pad=.006):
    # A circumscribed, outward-offset shell. Its facets run along the natural
    # x/y/z datum planes and their bevels so the cuts stay inexpensive.
    p=points.mean(0)
    # Avoid threaded matrix overhead for the tiny 3xN multiplication.
    support=np.einsum('ij,kj->ik',directions,points).max(1)+pad
    hs=HalfspaceIntersection(np.column_stack([directions,-support]),p)
    return M.hull_points(hs.intersections)
def arc(points,axis,ctr,start,end,offset=(0,0,0)):
    p=np.array(ctr)
    rotations=Rotation.from_euler(axis,np.linspace(start,end,max(2,1+math.ceil(abs(end-start)/5))),degrees=True)
    return np.einsum('kij,nj->kni',rotations.as_matrix(),points-p).reshape(-1,3)+p+offset

def seatZ(x,y,z0,z1,r):
    return M.cylinder(z1-z0,r,quality=24).translate((x,y,z0))

def seats(a):
    root=a.root
    # Offset white tail leaves pivot between fixed cheeks on a continuous shaft.
    p=(0,1.14,.02)
    cut(items(a.tail), bore(-.56,.56,1.14,.02,.140,32))
    tail=[bore(x-.073,x+.073,1.14,.02,.297,28) for x in (-.155,.155)]
    for x in (-.155,.155):
        tail.append(envelope(arc(pts([o for o in items(a.tail) if o.name.startswith('Panel') and x*pts(o)[:,0].mean()>0]),'x',p,0,88)))
    # Forward stop at the deepest point of the fan's arc. The lower white
    # keel continues behind the gimbal. No cut reaches the steel axle.
    fan=pts([o for o in items(a.tail) if not o.name.startswith(("Coupler","Panel"))])
    fan=fan[(fan[:,1]>1.306)&(fan[:,1]<1.99)&(fan[:,2]>.10)]
    for lo,hi in [(0,37),(37,72),(72,88)]:
        tail.append(envelope(arc(fan,'x',p,lo,hi)))
    cut(items(root),tail)
    # Capture the full rigid travel at the throat and around the temples.
    beak=pts(a.beak)
    cut(items(a.head),envelope(arc(beak,'x',(0,-3.026,.041),0,44),.004))
    rear=pts(a.head)
    # The neck is relieved for the convex rear corners independently, so
    # the flat underside of the head doesn't replace the throat's contour.
    rear=rear[rear[:,1]>-3.21]
    cut(items(a.neck),[envelope(arc(rear,'x',(0,-2.52,.075),i,i+20),.005) for i in range(0,79,20)])
    throat=pts(a.neck)
    forwardneck=arc(throat,'x',(0,-1.40,.03),-4.1,6)
    cut(items(root),envelope(np.vstack((forwardneck,forwardneck+[0,.59,0])),.005))
    # Small draw relief directly beneath the gold dorsal cap.
    cut(items(root),[box(-.345,.345,-1.977,-1.335,.365,.525),box(-.079,.079,-1.967,-1.369,.48,.584)])
    for s,side in a.both():
        wing=a.shoulder[s]
        pivot=(s*.68,-.33,.15)
        # Trunnion journal and its lateral wall clearance. Use the full
        # shoulder range, plus the extra shift into Forward and Swoop.
        blades=pts(wing)
        blades=blades[abs(blades[:,0])<1.47]
        # The deck pockets are independent on the forward spar and rear spar.
        tools=[]
        for low,high in ((-1.4,-.75),(-.75,-.25),(-.25,.7)):
            q=blades[(blades[:,1]>=low-.04)&(blades[:,1]<high+.04)]
            # Cut the shoulder swept volume, while preserving the inboard
            # shoulder bearing land. Axis Y is fixed on the breast.
            swept=arc(q,'y',pivot,-55*s,90*s)
            tools.append(envelope(swept))
        for low,high in ((-1.4,-.75),(-.75,-.25),(-.25,.7)):
            q=blades[(blades[:,1]>=low-.04)&(blades[:,1]<high+.04)]
            shifted=arc(q,'y',pivot,90*s,90*s)
            shifted=arc(shifted,'x',pivot,-4.561,-4.561,(s*.228,-.175,0))
            tools.append(envelope(shifted))
        cut(items(root),tools)
        # Horizontal guide through the shoulder half-shafts. The inner spar
        # rotates around this steel pin while the brass carrier translates.
        carrier=a.pivot('Rail'+side,pivot,root)
        xx=s*.68
        a.rod(carrier,a.steel,(xx,-.81,.15),(xx,.04,.15),.081,n=18,b=.004)
        a.rod(carrier,a.brass,(xx,-.386,.15),(xx,-.274,.15),.155,n=18,b=.006)
        a.rod(carrier,a.dark,(s*.092,-.33,.15),(xx,-.33,.15),.05,n=14)
        a.rod(carrier,a.steel,(s*.313,-.33,.15),(s*.473,-.33,.15),.057,n=14,b=.004)
        q=pts(carrier)
        cut(items(root),[envelope(np.vstack((q,q+[.228*s,-.175,0],q+[.228*s,0,0])),.005)])
        # Radial section of the arm through the angular range of the rail.
        plate=pts([o for o in items(carrier) if np.ptp(pts(o)[:,1])<.145])
        railtools=[cylinder(xx,.15,-.84,.071,.125)]
        railtools += [envelope(arc(plate,'y',pivot,-a0*s,-a1*s),.009) for a0,a1 in ((-55,0),(0,55),(55,90))]
        beam=arc(plate,'x',pivot,4.561,4.561)
        railtools.append(envelope(arc(beam,'y',pivot,-90*s,-56*s),.007))
        # Medallion pose sweeps both wings rearward by 19 degrees.
        # The carrier translates outboard first to clear the torso.
        railtools.append(envelope(arc(pts(carrier),'z',pivot,-s*13,s*19),.006))
        cut(items(wing),railtools)

        # Circular thigh recess. Long travel toward the rear shares no space
        # with the stock or the ring just behind the wings.
        hip,grip,hook,talon,heel,spur=[a.nodes[k+side] for k in ('Hip','Grip','Hook','Talon','Heel','Spur')]
        x=s*.522
        cut(items(root),envelope(arc(pts(hip),'x',(x,.86,-.34),0,90)))
        # Body-side axle, secured in a central barrel between both thighs.
        a.rod(root,a.steel,(0,.86,-.34),(s*.638,.86,-.34),.096,n=22,b=.004)
        cut(items(hip),bore(min(s*.26,s*.652),max(s*.26,s*.652),.86,-.34,.103))
        # Pivot trough at the base of each leg.
        cut(items(hip),[envelope(arc(pts(grip),'x',(x,.87,-1.259),-56,54),.004)])
        # Each silver claw pin rides in a relieved slot.
        cut(items(hook),[envelope(arc(pts(o),'x',(x,.445,-1.478),0,65),.003) for o in items(talon)])
        cut(items(heel),envelope(arc(pts(spur),'x',(x,1.226,-1.466),-54,0),.003))
        cut(items(grip),[envelope(arc(pts(hook),'x',(x,.745,-1.367),0,46),.004),envelope(arc(pts(heel),'x',(x,1.03,-1.36),-35,0),.004)])
        # Rigid outward-folding plate between pin knuckles and tip saddle.
        fold=a.nodes['Fold'+side]; sweep=a.nodes['Sweep'+side]
        ax=(s*3.670,-1.28,.405)
        riser=a.nodes['Riser'+side]
        # A fixed collar supports the captive intermediate stage throughout
        # the entire lift. The narrow central spindle only turns after lift.
        cut(items(fold),seatZ(s*4.956,-.104,-.65,.23,.141))
        cut(items(riser),seatZ(s*4.956,-.104,-.60,.23,.108))
        cut([o for o in items(sweep) if not o.name.startswith('Wing lift slide')],[seatZ(s*4.956,-.104,-.596,.163,.142),seatZ(s*4.956,-.104,-.596,-.113,.18)])

        cut(items(fold),cylinder(s*3.67,.405,-1.89,-.5,.063))
        # Keep the folding bail clear behind the trailing edge of the
        # inboard panel, and leave the through axle on the fixed side.
        arm=[o for o in items(wing) if not o.name.startswith('Outer elbow pin')]
        brace=pts(fold)
        brace=brace[abs(brace[:,0])<4.027]
        cut(arm,[envelope(arc(brace,'y',ax,-s*a0,-s*a1)) for a0,a1 in ((-27,0),(0,36),(36,78),(78,124))])
        # Recess at the inner edge of the outer wing casing for the fold
        # pin. Use a true coaxial socket instead of letting it sit inside.
        cut(items(sweep),cylinder(s*3.67,.405,-1.89,-.5,.132))
        # The wingtip slides vertically before swivelling. Its edge has
        # a long slot for the stationary knuckle and hinged white mount.
        slidepts=[(s*x,y,z) for x in (3.394,3.813) for y in (-1.891,-.651) for z in (-.358,.594)]
        cut(items(sweep),M.hull_points(np.array(slidepts)))
        # Clearance between leading and trailing laminates at the most
        # negative fold angle. Keep the leading pin and ivory cheeks.
        q=pts(sweep)
        q=q[abs(q[:,0])<4.702]
        # Preserve the entire hinge when the leading edge now clears it.
        arm=[o for o in arm if not o.name.startswith('Wing knuckle')]
        cut(arm,[envelope(arc(q,'y',ax,-s*a0,-s*a1),.005) for a0,a1 in ((-27,0),(0,18),(67,98),(98,124))])

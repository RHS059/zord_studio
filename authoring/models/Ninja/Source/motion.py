from kit import *
from mathutils import Quaternion as Q
import numpy as np
from collections import defaultdict
from functools import lru_cache
# Blender, GLB, and the viewer share this 24 fps timeline. The first five
# seconds track the running pack, then the camera holds the docking point.
LEAD=96
LAST=265+LEAD
MILESTONES={1:'01   •   Running formation',121:'02   •   Launch Bear',145:'03   •   Extend legs',161:'04   •   Retract paws',207:'05   •   Align torso',230:'06   •   Seat Bear',250:'07   •   Turn arms',280:'08   •   Fit gloves',315:'09   •   Lock shoulders',332:'10   •   Lower helmet',349:'11   •   Ninja Megazord'}
def distance(frame):
    t=(frame-1)/24.
    if t<4:return 5*max(0.,t)
    s=min(1.,t-4)
    return 20+5*(s-s**3+.5*s**4)
def speed(frame):
    return 1-smooth(97,121,frame)
def sat(x):return max(0,min(1,x))
def smooth(a,b,f):
    x=sat((f-a)/(b-a));return x*x*(3-2*x)
def via(f,*keys):
    for (a,x),(b,y) in zip(keys,keys[1:]):
        if f<=b:return V(x).lerp(V(y),smooth(a,b,f))
    return V(keys[-1][1])
def rq(r):return Euler(tuple(r)).to_quaternion()
def joinpose(P,R):
    return P[0]+P[1]@R[0], P[1]@R[1]
def tolocal(P,R):
    qi=P[1].inverted()
    return qi@(R[0]-P[0]),qi@R[1]
def getjoints(root):
    yield root
    for o in root.children:
        if o.type=='EMPTY':yield from getjoints(o)
def world(joints,local):
    result={}
    for j in joints:
        result[j]=joinpose(result[j.parent],local[j]) if j.parent in result else local[j]
    return result

# Release from Bear as the arms come around, fan the digits, and form the
# two characteristic poses on the way into the matching wrist receivers.
# The driver in blender_master uses the identical cosine envelope.
def grasp(f):
    return .5-.5*cos(pi*min(1,max(0,(230-f)/44,(f-263)/28)))

class Rig:
    def __init__(self,data):
        self.groups={n:list(getjoints(p)) for n,p in parts.items()}
        self.joints=sum(self.groups.values(),[])
        self.cloud={j:np.vstack([t[0][:,:3] for t in data[j].values()])[:,[0,2,1]]*[1,-1,1] for j in self.joints if data[j]}
        # Loose display accessories never set actor height or flight clearance.
        rack=bpy.data.objects.get('Ape / display props')
        if rack:
            for j in getjoints(rack):self.cloud.pop(j,None)
        self.rest={o:(V(o['rest']),Q()) for o in self.joints}
        self.gloves={n:bpy.data.objects[n+' glove'] for n in ('Ape','Wolf')}
        self.transfers={k for g in self.gloves.values() for k in getjoints(g)}
        self.fingers={j:V(j['grasp'])*radians(1) for j in self.transfers if 'grasp' in j}
        self.fixed_covers=not self.fingers
        self.arcs={j:V(j['arc'])*radians(1) for j in self.fingers if 'arc' in j and j.name.endswith(' R')}
        for j,angles in self.fingers.items():
            self.rest[j]=(self.rest[j][0],rq(angles))
        self.base={};self.animals={}
        for n,js in self.groups.items():
            p=js[0];local=self.fold(n,0)
            lo,hi=self.box(n,local)
            o=V(((lo.x+hi.x)*-.5,(lo.y+hi.y)*-.5,-lo.z))
            local[p]=(local[p][0]+o,local[p][1])
            self.base[n]=local[p]
            self.animals.update(local)
            print('ALIGNED',n,tuple(round(k,3) for k in hi-lo),tuple(round(k,3) for k in local[p][0]))
        self.cache={}
    def box(self,n,local,gloves=False):
        transforms=world(self.groups[n],local)
        pts=[]
        for j,(v,q) in transforms.items():
            if j in self.cloud and (gloves or j not in self.transfers):
                pts.append(self.cloud[j]@np.array(q.to_matrix()).T+np.array(v))
        xyz=np.vstack(pts)
        return V(xyz.min(axis=0)),V(xyz.max(axis=0))
    def fold(self,n,t):
        local={}
        for j in self.groups[n]:
            a,b=j['range']
            x=sat((t-a)/(b-a));m=1-smooth(0,1,x)
            rot=V(j['animal_rotation'])*m
            if 'swing' in j:rot+=V(j['swing'])*radians(1)*smooth(.0,.215,x)*(1-smooth(.79,1,x))
            local[j]=(self.rest[j][0]+V(j['slide'])*m,rq(rot))
        if n=="Frog":
            import travel
            travel.align(local)
        return local
    def evaluate(self,frame):
        if frame in self.cache:return self.cache[frame]
        import hunt, beargait, stride
        f=frame-LEAD
        d=distance(frame);a=speed(frame)
        m={}
        for n,(start,finish) in {'Frog':(48,110),'Bear':(62,113),'Ape':(93,152),'Wolf':(97,156),'Crane':(162,224)}.items():
            root=parts[n]
            t=sat((f-start)/(finish-start))
            u=self.fold(n,t)
            v,r=self.base[n];end=self.rest[root][0]
            if n=='Frog':
                L=v.lerp(end,smooth(.08,.9,t))
                L.x+=-2.04*(1-smooth(35,52,f))
                L.y+=-.2*(1-smooth(35,52,f))
                if 0<t<1:
                    u[root]=(L,r)
                    lo,hi=self.box(n,u)
                    L.z+=.047*sin(pi*t)-lo.z
                # One final bound centers the Frog beneath the Bear.
                if 35<f<52:L.z+=.75*(1-((f-43.5)/8.5)**2)
            elif n=='Bear':
                import edition
                lane=2.50 if edition.modern else 3.055
                L=via(f,(25,v+V((lane,-.2,0))),(47,(2.55,.1,6.22)),(75,(2.1,0,9.31)),(110,(0,0,8.29)),(132,end+V((0,0,.045))),(135,end))
            elif n=='Crane':
                L=via(f,(25,v+V((0.0,2.50,4.34))),(83,(-1.73,4.48,7.84)),(139,(1.85,4.35,9.29)),(193,(0,2.75,9.79)),(232,(0,0,9.59)),(249,end+V((0,0,.04))),(252,end))
            else:
                s=-1 if n=='Ape' else 1
                # Maintain a clear corridor during the 180-degree wrist turn
                L=via(f,((70 if s<0 else 76),v+V((s*6.2,1.3,0))),((108 if s<0 else 114),v+V((s*6.46,-.17,2.56))),(151,(s*5.38,0,6.0 if s<0 else 6.6)),(181,end+V((s*2.32,0,0))),(197,end+V((s*2.32,0,0))),(216,end+V((s*.12,0,0))),(220,end))
                r=r.slerp(Q(),smooth(138,181,f))
            # The Ape surges forward. The Wolf keeps its paws locked to the road.
            if frame<121 and n=='Ape':
                L.y+=a*(.21*sin(.052*frame+s*1.3)+.08*s)
                L.x+=a*s*.095*sin(.048*frame+.65)
            if n=='Ape':
                # In Classic, the red arm needs a wider lane than the Frog
                # greaves during the introduction. Rejoin before launch.
                import edition
                if not edition.modern:L.x-=.732*(1-smooth(15,48,f))
            u[root]=(L,r)
            if frame<121:
                source={'Ape':stride,'Frog':stride,'Bear':beargait,'Crane':hunt,'Wolf':hunt}[n]
                source.apply(n,u,self,frame,d,a)
            elif n in ('Ape','Frog') and frame<195:
                stride.windup(n,u,self,frame)
            elif n in ('Wolf','Crane'):
                hunt.windup(n,u,self,frame)
            if n=='Wolf' and frame>204:
                from wolf_hinge import park_foreleg
                for node in self.groups[n]:
                    if 'paw_fold' in node or 'paw_rail' in node:
                        u[node]=park_foreleg(node,*u[node],frame)
            m.update(u)
        for n,g in self.gloves.items():
            s=-1 if n=='Ape' else 1
            arm=parts[n];bear=parts['Bear']
            # Unclip from the underside and spine before folding the Bear.
            # The two rigid covers have their original offsets on Bear.
            if self.fixed_covers:here=V((0,-.01,-1.415) if s<0 else (0,1.665,-.06))
            else:here=V((0,-.01,-1.4) if s<0 else (0,1.768,-.06))
            rot=Q() if s<0 else matxyz((90,0,0)).to_quaternion()
            initial=joinpose(m[bear],(here,rot))
            parent=world(self.groups[n],m)[g.parent]
            dock=joinpose(parent,self.rest[g])
            if f<=42:target=initial
            elif f>=197:target=dock
            else:
                drop=V((0,0,-1.17) if s<0 else (0,1.51,0))
                wait=V((s*4.30,-.15,2.04))
                stroke=1.24 if s<0 or self.fixed_covers else 1.54
                seat=V(g['pivot'])+V((s*2.32,0,-stroke))
                A=initial[0]+drop*smooth(42,54,f)
                if s<0:L=via(f,(54,A),(69,(2.36,-3.78,3.46)),(96,(-4.30,-3.05,3.09)),(125,(-4.30,-2.35,2.24)),(164,(-4.30,-2.35,2.24)),(181,seat),(197,dock[0]))
                elif self.fixed_covers:
                    L=via(f,(54,A),(78,(7.58,3.9,4.12)),(110,(7.70,-3.15,3.14)),(135,(4.39,-3.05,2.32)),(164,(4.39,-2.35,2.32)),(181,seat),(197,dock[0]))
                    # Slip the rigid silver cheek over the original ear seam.
                    if f>=181:L.x+=min(.0145,max(0,dock[0].z-L.z)*.36)*smooth(181,192,f)
                else:L=via(f,(54,A),(78,(8.12,3.9,4.12)),(110,(8.12,-3.15,3.14)),(135,(4.39,-3.05,2.32)),(164,(4.39,-2.35,2.32)),(181,seat),(197,dock[0]))
                # A straight approach seats the complete animal crown or
                # snout in the hollow shell. Keep both horizontal axes true
                # for the entire stroke, including the last contact frames.
                if f>=181 and not self.fixed_covers:
                    d=1-smooth(181,197,f)
                    L=dock[0]+V((0,0,-stroke*d))
                target=(L,initial[1].slerp(Q(),smooth(54,110,f)))
            m[g]=tolocal(parent,target) if f<197 else self.rest[g]
        closure=grasp(frame)
        for j,angles in self.fingers.items():
            path=angles*closure
            if j in self.arcs:path+=self.arcs[j]*(4*closure*(1-closure))
            m[j]=(self.rest[j][0],rq(path))
        self.cache[frame]=m
        return m
    def keys(self):
        poses=[self.evaluate(f) for f in range(1,LAST+1)]
        out={}
        for j in self.joints:
            rot=[p[j][1].copy() for p in poses]
            for a,b in zip(rot,rot[1:]):
                if a.dot(b)<0:b.negate()
            out[j]=[reducekeys([p[j][0] for p in poses],False),reducekeys(rot,True)]
            if j.name in ('Wolf master','Wolf elbow'):
                # End the small gallop flexion at the planted stance. Without
                # this stop, key reduction can carry a residual bend into the
                # cartridge turn and the assembled arm's programmed pose.
                stop=121
                rotation=out[j][1]
                if all(f!=stop for f,_ in rotation):
                    rotation.append((stop,rot[stop-1]))
                    rotation.sort(key=lambda key:key[0])
        return out
def reducekeys(values,rotation):
    def dif(a,b):return sum((x-y)**2 for x,y in zip(a,b))
    tol=(.00055 if rotation else .0023)**2
    if max(dif(values[0],v) for v in values)<1e-12:return [(1,values[0])]
    ks=[0]
    def cut(a,b):
        if b-a<2:return
        worst=0;mid=0
        for k in range(a+1,b):
            t=(k-a)/(b-a)
            y=values[a].slerp(values[b],t) if rotation else values[a].lerp(values[b],t)
            err=dif(y,values[k])
            if err>worst:mid=k;worst=err
        if worst>tol:
            cut(a,mid);ks.append(mid);cut(mid,b)
    cut(0,LAST-1);ks.append(LAST-1)
    return [(k+1,values[k]) for k in ks]
def setpose(d):
    for j,(v,q) in d.items():
        j.rotation_mode='QUATERNION';j.rotation_quaternion=q;j.location=v
    bpy.context.view_layer.update()
def apply_keys(s,rig,keys):
    s.frame_start=1;s.frame_end=LAST;s.render.fps=24
    for f,n in MILESTONES.items():s.timeline_markers.new(n,frame=f)
    setpose(rig.rest)
    for j,channels in keys.items():
        if max(map(len,channels))==1:continue
        j.animation_data_create()
        act=bpy.data.actions.new(j.name+' • Combine')
        j.animation_data.action=act
        for path,channel in zip(('location','rotation_quaternion'),channels):
            if len(channel)<2:continue
            for i in range(len(channel[0][1])):
                fc=act.fcurves.new(data_path=path,index=i)
                fc.keyframe_points.add(len(channel))
                fc.keyframe_points.foreach_set('co',[k for f,v in channel for k in (float(f),v[i])])
                for pt in fc.keyframe_points:pt.interpolation='LINEAR'
                fc.update()
    s.frame_set(LAST)

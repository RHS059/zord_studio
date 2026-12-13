"""Add six independent standard glTF clips to the Falcon model.
Python 3 + NumPy. Example: python3 poses.py Falcon.glb Falcon-Poses.glb
The original node pivots and named model poses are the sole sources for rotations.
"""
import argparse, struct, json
from pathlib import Path
from math import pi, sin, cos, acos
import numpy as np

FPS=30
def ease(a,b,x):
    u=max(0.,min(1.,(x-a)/(b-a)))
    return u*u*(3.-2.*u)
def mix(x,y,u):return x+(y-x)*u
def unit(q):return q/(np.dot(q,q)**.5)
def slerp(a,b,u):
    dot=np.dot(a,b)
    if dot<0:b=-b;dot=-dot
    if dot>.9999:return unit(mix(a,b,u))
    theta=acos(dot)
    return unit(a*sin((1-u)*theta)+b*sin(u*theta))
def matrix(k):
    (tx,ty,tz),(x,y,z,w)=k
    return np.array([[1-2*y*y-2*z*z,2*x*y-2*z*w,2*x*z+2*y*w,tx],
                     [2*x*y+2*z*w,1-2*x*x-2*z*z,2*y*z-2*x*w,ty],
                     [2*x*z-2*y*w,2*y*z+2*x*w,1-2*y*y-2*x*x,tz],
                     [0,0,0,1]])
def pair(a,b,t,tp=None):
    return [mix(a[0],b[0],t if tp is None else tp),slerp(a[1],b[1],t)]
def blend(a,b,t):
    return {n:pair(a[n],b[n],t) for n in a}

class Rig:
    def __init__(self,source):
        data=source.read_bytes()
        magic,v,size,j=struct.unpack_from('<4sIII',data)
        assert (magic,v,size)==(b'glTF',2,len(data))
        self.g=g=json.loads(data[20:20+j])
        self.b=bytearray(data[28+j:28+j+g['buffers'][0]['byteLength']])
        assert 'animations' not in g
        self.index={o['name']:i for i,o in enumerate(g['nodes'])}
        raw=g['nodes'][self.index['Falcon']]['extras']['poses']
        self.poses={n:{key:[np.array(k['p']),unit(np.array(k['q']))] for key,k in p.items()} for n,p in json.loads(raw).items()}
        self.joints=list(self.poses['Flight'])
        self.v={}
        self.tree=[]
        def walk(idx,par):
            node=g['nodes'][idx]; name=node['name']
            if 'mesh' in node:
                assert not set(node.keys()).intersection(('translation','rotation','scale','matrix'))
                self.v[par]=np.concatenate([self.vertices(p['attributes']['POSITION']) for p in g['meshes'][node['mesh']]['primitives']])
            else:
                assert name in self.joints
                self.tree.append((name,par))
                for child in node.get('children',[]):walk(child,name)
        walk(self.index['Falcon'],None)
        self.g['animations']=[]
    def vertices(self,ix):
        a=self.g['accessors'][ix];view=self.g['bufferViews'][a['bufferView']]
        assert a['componentType']==5126 and a['type']=='VEC3'
        pts=np.ndarray((a['count'],3),dtype='<f4',buffer=self.b,
                       offset=view.get('byteOffset',0)+a.get('byteOffset',0),strides=(view.get('byteStride',12),4))
        return np.unique(pts.astype(float),axis=0)
    def evaluate(self,state):
        m={None:np.eye(4)}
        for n,par in self.tree:m[n]=m[par]@matrix(state[n])
        ymin=min(float((xyz @ m[n][1,:3]).min()+m[n][1,3]) for n,xyz in self.v.items())
        return ymin,m['Grip_L'][:3,3].copy()
    def accessor(self,a):
        a=np.ascontiguousarray(a,dtype='<f4')
        while len(self.b)%4:self.b.append(0)
        vs=self.g['bufferViews'];xs=self.g['accessors']
        vs.append(dict(buffer=0,byteOffset=len(self.b),byteLength=a.nbytes))
        self.b.extend(a.tobytes())
        xs.append(dict(bufferView=len(vs)-1,componentType=5126,type={1:'SCALAR',3:'VEC3',4:'VEC4'}[a.shape[1]],count=len(a)))
        if a.shape[1]==1:xs[-1].update(min=[float(a.min())],max=[float(a.max())])
        return len(xs)-1
    def clip(self,name,duration,method):
        ts=np.arange(round(duration*FPS)+1,dtype=float)/FPS
        take=[method(t) for t in ts]
        # Check full meshes and temporal midpoints, including the last pose.
        samples=[self.evaluate(s)[0] for s in take]
        samples.extend(self.evaluate(blend(a,b,.5))[0] for a,b in zip(take,take[1:]))
        print(name,duration,'s | minimum height %.6f'%min(samples),flush=True)
        assert min(samples)>-.004, 'floor crossing'
        chan=[];sam=[]
        anim=dict(name=name,channels=chan,samplers=sam)
        self.g['animations'].append(anim)
        inputs=self.accessor(ts[:,None])
        info=self.g['nodes']
        for n in self.joints:
            idx=self.index[n]
            for j,path in enumerate(('translation','rotation')):
                vals=np.array([s[n][j] for s in take],float)
                ref=info[idx].get(path,[0,0,0] if not j else [0,0,0,1])
                if not j and np.max(abs(vals-ref))<1e-6:continue
                if j:
                    assert np.allclose(np.linalg.norm(vals,axis=1),1.,atol=.00001)
                    for i in range(1,len(vals)):
                        if np.dot(vals[i-1],vals[i])<0:vals[i]*=-1
                chan.append(dict(sampler=len(sam),target=dict(node=idx,path=path)))
                sam.append(dict(input=inputs,output=self.accessor(vals),interpolation='LINEAR'))
    def save(self,dest):
        self.g['buffers'][0]['byteLength']=len(self.b)
        while len(self.b)%4:self.b.append(0)
        raw=json.dumps(self.g,separators=(',',':'),ensure_ascii=False).encode()
        raw+=b' '*(-len(raw)%4)
        dest.write_bytes(struct.pack('<4sIII4s',b'glTF',2,28+len(raw)+len(self.b),len(raw),b'JSON')+
                        raw+struct.pack('<I4s',len(self.b),b'BIN\0')+self.b)

def animate(rig):
    poses=rig.poses
    S,R,F,P,A,B,U,D=(poses[n] for n in ('Standing','Raptor','Flight','Folded','Open','Closed','Raised','Down'))
    def wing_cycle(t,period=1.4):
        d=(t%period)/period
        e=ease(0,.422,d) if d<.422 else 1-ease(.422,1,d)
        return e
    def flying(t):
        state=blend(F,F,0)
        for n in state:
            if n.startswith(('Shoulder','Rail')):state[n]=pair(U[n],D[n],wing_cycle(t))
            if n.startswith('Fold'):state[n]=pair(U[n],D[n],wing_cycle(t-.105))
        wave=(1-cos(2*pi*t/1.4))*.5
        for n in ['Tail','Head','Neck','Falcon']:
            state[n]=pair(F[n],R[n],wave*(.043 if n=='Falcon' else .08))
        state['Falcon'][0][1]=4.564+.178*wave
        return state
    def ground(state):
        bottom,foot=rig.evaluate(state)
        state['Falcon'][0][1]+=.0025-bottom
        return foot
    anchor=rig.evaluate(S)[1][2]
    def launch(t):
        # Gather, extend the distal fans, lean over planted feet, push off.
        if t<=1.6:
            w=ease(.35,1.55,t)
            state=blend(S,R,w)
            for n in state:
                if n.startswith('Fold'):state[n]=pair(S[n],R[n],ease(.10,1.17,t))
                if n.startswith(('Shoulder','Rail')):state[n]=pair(S[n],R[n],ease(.52,1.55,t))
            foot=ground(state)
            state['Falcon'][0][2]+=anchor-foot[2]
            return state
        target=flying(t-1.76)
        rise=ease(1.6,2.62,t)
        state=blend(R,target,rise)
        for n in state:
            if n.startswith(('Shoulder','Rail','Fold')):state[n]=pair(R[n],target[n],ease(1.60,1.82,t))
            elif n.startswith(('Hook','Talon','Heel','Spur')):state[n]=pair(R[n],target[n],ease(1.77,2.43,t))
            elif n.startswith(('Hip','Grip')):state[n]=pair(R[n],target[n],ease(1.86,2.66,t))
        state['Falcon'][0][1]=mix(R['Falcon'][0][1]+.0025,target['Falcon'][0][1],ease(1.6,2.48,t))
        state['Falcon'][0][2]=anchor-rig.evaluate(R)[1][2]+2.0*ease(1.60,4.2,t)
        floor,_=rig.evaluate(state)
        state['Falcon'][0][1]+=max(0,.0025-floor)
        return state
    def fold(t):
        # Open elbows before extending the lift slides. Swing each distal fan
        # only when the mechanism is high enough to clear the primary plate.
        x=min(t,4.8-t)
        state=blend(S,P,ease(.13,1.85,x))
        for n in state:
            if n.startswith('Fold'):state[n]=pair(S[n],P[n],ease(.08,1.01,x))
            if n.startswith('Riser'):
                state[n]=pair(S[n],P[n],ease(.95,1.41,x))
            if n.startswith('Sweep'):
                state[n]=pair(S[n],P[n],ease(1.43,2.15,x),ease(.95,1.41,x))
        foot=ground(state)
        state['Falcon'][0][2]=anchor-foot[2]
        return state
    def talons(t):
        x=min(t,3.2-t)
        state=blend(A,A,0)
        for n in state:
            for prefix,delay in [('Hook',.1),('Talon',.30),('Heel',.21),('Spur',.39)]:
                if n.startswith(prefix):state[n]=pair(A[n],B[n],ease(delay,.92+delay,x))
        state['Falcon'][0][1]=2.15
        return state
    def mantle(t):
        # Lower the whole wing from a perched display. Extend the tip pan
        # before closing the shoulder hinge. Feet stay on the ground.
        Q=poses['Forward'];u=min(t,5.2-t)
        st=blend(R,Q,ease(.26,1.9,u))
        for n in st:
            if n.startswith(('Shoulder','Rail')):
                st[n]=pair(R[n],Q[n],ease(.55,2.1,u),ease(.18,.67,u))
            elif n.startswith('Fold'):
                st[n]=pair(R[n],Q[n],ease(.16,.87,u))
            elif n=='Beak':st[n]=pair(R[n],Q[n],ease(1.55,2.11,u))
        foot=ground(st)
        st['Falcon'][0][2]+=anchor-foot[2]
        return st
    def call(t):
        st=blend(F,poses['Call'],ease(.13,.76,min(t,2.-t)))
        st['Falcon'][0][1]=2.26
        return st
    rig.clip('Launch',4.2,launch)
    rig.clip('Fold wings',4.8,fold)
    rig.clip('Wingbeat',1.4,flying)
    rig.clip('Talon grip',3.2,talons)
    rig.clip('Forward wings',5.2,mantle)
    rig.clip('Open beak',2.0,call)
    def docking(t):
        initial=launch(4.2)
        target=poses['Docked']
        st=blend(initial,target,ease(.02,.94,t))
        for name in st:
            if name.startswith(('Shoulder','Rail')):
                st[name]=pair(initial[name],target[name],ease(.35,.98,t),ease(0,.34,t))
        st['Falcon'][0]=np.array([0.,4.8,0.])
        st['Falcon'][1]=np.array([0.,0.,0.,1.])
        return st
    rig.clip('Dock medallion',1.,docking)

if __name__=='__main__':
    parse=argparse.ArgumentParser(description=__doc__)
    parse.add_argument('source',type=Path);parse.add_argument('destination',type=Path)
    a=parse.parse_args()
    if a.source.resolve()==a.destination.resolve():raise ValueError('Keep the original intact')
    rig=Rig(a.source)
    animate(rig)
    rig.save(a.destination)

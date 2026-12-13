"""Export evaluated, rigid mesh groups to glTF 2.0. Coordinates are meters, Y up."""
import os,sys,struct,json
import numpy as np
import bpy
from collections import defaultdict

class Model:
    def __init__(self):
        self.doc={'asset':{'generator':'Modular hand • 01','version':'2.0'},'scene':0,'scenes':[{'nodes':[]}],'buffers':[{}],'nodes':[],'meshes':[],'materials':[],'bufferViews':[],'accessors':[]}
        self.bin=bytearray();self.texture_cache={};self.mats={};self.nodes={};self.count=0
    def add(self,key,data):
        arr=self.doc[key];i=len(arr);arr.append(data);return i
    def data(self,arr,dim,typ=5126,target=None,limits=False):
        ary=np.asarray(arr,dtype={5126:'<f4',5123:'<u2',5125:'<u4'}[typ]).reshape((-1,dim))
        assert np.isfinite(ary).all()
        dat=ary.tobytes()
        view={'buffer':0,'byteOffset':len(self.bin),'byteLength':len(dat)}
        if target:view['target']=target
        self.bin.extend(dat);self.bin.extend(b'\0'*(-len(dat)%4))
        acc={'bufferView':self.add('bufferViews',view),'componentType':typ,'type':{2:'VEC2',3:'VEC3',4:'VEC4',1:'SCALAR'}[dim],'count':len(ary)}
        if limits:acc.update(min=ary.min(axis=0).tolist(),max=ary.max(axis=0).tolist())
        return self.add('accessors',acc)
    def material(self,m):
        if m not in self.mats:
            ma=bpy.data.materials[m]
            spec={'name':m,'pbrMetallicRoughness':{'baseColorFactor':list(ma.diffuse_color),'metallicFactor':ma.metallic*.91,'roughnessFactor':max(.22,ma.roughness)}}
            self.mats[m]=self.add('materials',spec)
        return self.mats[m]
    def build(self,groups,poses,meshdata,anim=None):
        for obj in groups:
            q=poses[obj]
            nd={'name':obj.name,'translation':xyz(q[0]),'rotation':quat(q[1])}
            ni=self.add('nodes',nd);self.nodes[obj]=ni
            if obj.parent and obj.parent in self.nodes:
                self.doc['nodes'][self.nodes[obj.parent]].setdefault('children',[]).append(ni)
            else:self.doc['scenes'][0]['nodes'].append(ni)
            pris=[]
            for m,(verts,idx) in meshdata.get(obj,{}).items():
                pos=self.data(verts[:,:3],3,target=34962,limits=True)
                norm=self.data(verts[:,3:6],3,target=34962)
                indices=self.data(idx,1,5123 if len(verts)<65535 else 5125,34963)
                pris.append({'attributes':{'POSITION':pos,'NORMAL':norm},'material':self.material(m),'mode':4,'indices':indices})
                if verts.shape[1]>6:
                    pris[-1]['attributes']['TEXCOORD_0']=self.data(verts[:,6:8],2,target=34962)
                if verts.shape[1]>8:
                    pris[-1]['attributes']['TANGENT']=self.data(verts[:,8:12],4,target=34962)
                self.count+=len(idx)//3
            if pris:nd['mesh']=self.add('meshes',{'name':obj.name,'primitives':pris})
    def write(self,path):
        self.doc['buffers'][0]['byteLength']=len(self.bin)
        doc=json.dumps(self.doc,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode('utf8')
        doc+=b' '*(-len(doc)%4)
        with open(path,'wb') as f:
            f.write(struct.pack('<4sIII4s',b'glTF',2,28+len(doc)+len(self.bin),len(doc),b'JSON'))
            f.write(doc);f.write(struct.pack('<I4s',len(self.bin),b'BIN\0'));f.write(self.bin)
        print('EXPORTED',path,self.count,'triangles',flush=True)

def xyz(v):return [v[0],v[2],-v[1]]
def quat(q):return [q.x,q.z,-q.y,q.w]
def collect(groups):
    bpy.context.view_layer.update()
    deps=bpy.context.evaluated_depsgraph_get()
    res={};poly={};tris={};weld={}
    for j in groups:
        batches=defaultdict(list);poly[j]=0;tris[j]=0
        for o in j.children:
            if o.type!='MESH':continue
            t=o.evaluated_get(deps)
            me=t.data
            poly[j]+=len(me.polygons);tris[j]+=len(me.loop_triangles)
            vert=np.empty(len(me.vertices)*3,np.float32);me.vertices.foreach_get('co',vert)
            co=vert.reshape(-1,3);basis=np.array(t.matrix_local)
            co=co@basis[:3,:3].T+basis[:3,3]
            nrm=np.empty(len(me.loops)*3,np.float32);me.corner_normals.foreach_get('vector',nrm)
            nrm=nrm.reshape(-1,3)@np.linalg.inv(basis[:3,:3])
            idx=np.empty(len(me.loops),np.int32);me.loops.foreach_get('vertex_index',idx)
            tri=np.empty(len(me.loop_triangles)*3,np.int32);me.loop_triangles.foreach_get('loops',tri)
            normlen=np.linalg.norm(nrm,axis=1)
            if np.any(normlen<1e-5):nrm[normlen<1e-5]=[0,0,1]
            nrm=nrm/np.linalg.norm(nrm,axis=1)[:,None]
            data=np.hstack((co[idx],nrm))[tri][:,[0,2,1,3,5,4]]
            data[:,[2,5]]*=-1
            batches[me.materials[0].name].append(data)
        res[j]={}
        for m,vs in batches.items():
            data=np.vstack(vs).astype(np.float32)
            _,first,idx=np.unique(np.round(data,6),axis=0,return_index=True,return_inverse=True)
            res[j][m]=(data[first],idx.ravel())
    return res,poly,tris

def write_glb(pivots,path,split=0):
    groups=list(pivots.values())
    meshdata,polys,tri=collect(groups)
    model=Model()
    poses={obj:(obj.location,obj.rotation_quaternion)for obj in groups}
    model.build(groups,poses,meshdata)
    if split:
        samp=[];channels=[]
        times=model.data([0,.35,1.33,2.42,3.42,4],1,limits=True)
        for n,a in [('Radial',1),('Ulnar',-1)]:
            keys=model.data([(a*split*x*.301,0,0)for x in [0,0,1,1,0,0]],3)
            channels.append({'sampler':len(samp),'target':{'node':model.nodes[pivots[n]],'path':'translation'}})
            samp.append(dict(input=times,output=keys,interpolation='LINEAR'))
        model.doc['animations']=[{'name':'Part and rejoin','samplers':samp,'channels':channels}]
    model.write(path)

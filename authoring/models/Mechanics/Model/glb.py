"""Export evaluated, rigid mesh groups to glTF 2.0. Coordinates are meters, Y up."""
import os,sys,struct,json
import numpy as np
import kit
from kit import *
from collections import defaultdict

class Model:
    def __init__(self):
        self.doc={'asset':{'generator':'Dragonzord • transform rig','version':'2.0'},'scene':0,'scenes':[{'nodes':[]}],'buffers':[{}],'nodes':[],'meshes':[],'materials':[],'bufferViews':[],'accessors':[]}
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
    def texture(self,name,png):
        if png in self.texture_cache:return self.texture_cache[png]
        for key in ('images','textures'):self.doc.setdefault(key,[])
        view=self.add('bufferViews',{'buffer':0,'byteOffset':len(self.bin),'byteLength':len(png)})
        self.bin.extend(png);self.bin.extend(bytes((-len(png))%4))
        i=self.add('images',{'name':name,'mimeType':'image/png','bufferView':view})
        self.texture_cache[png]={'index':self.add('textures',{'source':i})}
        return self.texture_cache[png]
    def material(self,m):
        if m not in self.mats:
            ma=material(m)
            # Slightly softer metals in viewers without a reflection probe
            spec={'name':m,'pbrMetallicRoughness':{'baseColorFactor':list(ma.diffuse_color),'metallicFactor':ma.metallic*.91,'roughnessFactor':max(.22,ma.roughness)}}
            if m=='ruby':spec['emissiveFactor']=[.26,0,.004]
            if kit.surface_artist:
                if m=='ruby':spec['emissiveFactor']=list(kit.surface_artist.EMISSIVE)
                imgs=kit.surface_artist.textures(m)
                if imgs:
                    spec['pbrMetallicRoughness']={
                        'baseColorTexture':self.texture(m+' • Color',imgs['Color']),
                        'metallicRoughnessTexture':self.texture(m+' • Roughness and metal',imgs['Roughness and metal'])}
                    if 'Emission' in imgs:
                        spec['emissiveTexture']=self.texture(m+' • Emission',imgs['Emission'])
                    if 'Normal' in imgs:
                        spec['normalTexture']=self.texture(m+' • Relief',imgs['Normal'])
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
        if anim:
            sam=[];channels=[]
            for o,k in anim.items():
                if o not in self.nodes:continue
                for i,(path,size,conv) in enumerate([('translation',3,xyz),('rotation',4,quat)]):
                    ks=k[i]
                    if len(ks)<2:continue
                    times=self.data([(f-1)/30 for f,v in ks],1,limits=True)
                    out=self.data([conv(v) for f,v in ks],size)
                    channels.append({'sampler':len(sam),'target':{'node':self.nodes[o],'path':path}})
                    sam.append({'input':times,'output':out,'interpolation':'LINEAR'})
            self.doc['animations']=[{'name':'Combine','samplers':sam,'channels':channels}]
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
def tangent_frame(x):
    # Surface-space normal maps use a consistent frame on either side of UV seams.
    a,b,c=x.reshape((-1,3,8)).transpose(1,0,2)
    u,v=b-a,c-a
    det=u[:,6]*v[:,7]-v[:,6]*u[:,7]
    axis=np.where(det<0,-1.,1.)[:,None]
    du=np.repeat((u[:,:3]*v[:,7:8]-v[:,:3]*u[:,7:8])*axis,3,axis=0)
    dv=np.repeat((v[:,:3]*u[:,6:7]-u[:,:3]*v[:,6:7])*axis,3,axis=0)
    n=x[:,3:6]
    du-=np.sum(du*n,axis=1,keepdims=True)*n
    d=np.linalg.norm(du,axis=1)
    bad=np.where(d<1e-11)
    if len(bad[0]):
        unit=np.eye(3)[np.argmin(abs(n[bad]),axis=1)]
        du[bad]=np.cross(n[bad],unit)
    du/=np.linalg.norm(du,axis=1,keepdims=True)
    handed=np.where(np.sum(np.cross(n,du)*dv,axis=1)<0,-1.,1.)
    return np.column_stack((x,du,handed))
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
            if me.uv_layers.active:
                uv=np.empty(len(me.loops)*2,np.float32)
                me.uv_layers.active.data.foreach_get('uv',uv)
                uv=uv.reshape(-1,2)
                uv[:,1]=1.-uv[:,1]
                data=np.hstack((data,uv[tri]))
                if me.materials[0].name.endswith(' • plating'):
                    data=tangent_frame(data)
            batches[me.materials[0].name].append(data)
            if os.environ.get('PIECES'):
                weld.setdefault(j.name,{}).setdefault(me.materials[0].name,[]).append([o.name,len(data)//3])
        res[j]={}
        for m,vs in batches.items():
            data=np.vstack(vs).astype(np.float32)
            tri=data[:,:3].reshape((-1,3,3))
            valid=np.linalg.norm(np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]),axis=1)>1.e-9
            data=data[np.repeat(valid,3)]
            _,first,idx=np.unique(np.round(data,6),axis=0,return_index=True,return_inverse=True)
            tris_idx=idx.reshape(-1,3)
            keep=np.all(tris_idx!=np.roll(tris_idx,1,axis=1),axis=1)
            if os.environ.get('PIECES'):
                live=valid.copy();live[live]=keep;count=0
                for item in weld[j.name][m]:
                    n=item[1];item[1]=int(np.sum(live[count:count+n]));count+=n
            res[j][m]=(data[first],tris_idx[keep].ravel())
    if os.environ.get("PIECES"):
        with open(os.environ["PIECES"],"w") as log:json.dump(weld,log)
    return res,poly,tris

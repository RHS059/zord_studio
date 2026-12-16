"""Build a portable GLB from the actual evaluated Blender castings and baked rigid transforms."""
import bpy, json, struct, math
from collections import defaultdict
from pathlib import Path
import numpy as np

def export(roots, path):
    sc = bpy.context.scene
    sc.frame_set(sc.frame_start)
    bpy.context.view_layer.update()
    graph = bpy.context.evaluated_depsgraph_get()
    buff = bytearray()
    mats, nodes, meshes, views, accessors = [], [], [], [], []
    by_material = {}
    anim = dict(name='Dino Megazord', samplers=[], channels=[])
    def attr(array, size, fmt=5126, bound=False):
        data=np.ascontiguousarray(array,dtype={5126:'<f4',5125:'<u4',5123:'<u2'}[fmt]).reshape((-1,size))
        assert np.isfinite(data).all()
        view=len(views)
        views.append(dict(buffer=0, byteLength=data.nbytes, byteOffset=len(buff)))
        buff.extend(data.tobytes())
        buff.extend(bytes((-len(buff))%4))
        ac=dict(bufferView=view, componentType=fmt, count=len(data), type=['','SCALAR','VEC2','VEC3','VEC4'][size])
        if bound:
            ac.update(min=data.min(0).tolist(), max=data.max(0).tolist())
        accessors.append(ac)
        return len(accessors)-1
    def paint(m):
        if m in by_material: return by_material[m]
        slot=by_material[m]=len(mats)
        shader=next((n for n in m.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None) if m and m.use_nodes else None
        def get(s,v): return shader.inputs[s].default_value if shader and s in shader.inputs else v
        rgb=get('Base Color',m.diffuse_color if m else [.4,.4,.4,1])
        pbr=dict(baseColorFactor=[min(1.,max(0.,float(v))) for v in rgb[:3]]+[1.],metallicFactor=get('Metallic',m.metallic if m else 0.),roughnessFactor=get('Roughness',m.roughness if m else .4))
        em=get('Emission Color',(0,0,0,1))
        mats.append(dict(name=m.name if m else 'Steel', pbrMetallicRoughness=pbr,emissiveFactor=[min(1.,float(c*get('Emission Strength',0.))) for c in em[:3]]))
        return slot
    index={}
    grouping=defaultdict(lambda:defaultdict(list))
    def register(o,parent=None):
        if o.type not in ('EMPTY','MESH','CURVE','SURFACE','FONT'): return
        # Local stationary fittings share a draw call with their carrier.
        keep=parent is None or o.animation_data or o.constraints or o.get('dino_id') or o.name in {'Rex_KeyL','Rex_KeyR','Rex_Part137_Helmet'}
        if keep:
            n=index[o]=len(nodes)
            node=dict(name=o.name)
            if o.get('dino_id'): node['extras']={'unit':o['dino_id']}
            nodes.append(node)
            if parent is not None: nodes[index[parent]].setdefault('children',[]).append(n)
            parent=o
        if o.type!='EMPTY' and not o.hide_render:
            ev=o.evaluated_get(graph)
            mesh=ev.to_mesh(preserve_all_data_layers=False, depsgraph=graph)
            if mesh and len(mesh.polygons):
                mesh.calc_loop_triangles()
                tris=mesh.loop_triangles
                local=np.array(parent.matrix_world.inverted_safe() @ ev.matrix_world)
                mat=local[:3,:3]
                def vals(items,prop,size,dt=np.float32):
                    out=np.empty(len(items)*size,dtype=dt)
                    items.foreach_get(prop,out)
                    return out.reshape(-1,size)
                tri=vals(tris,'loops',3,np.int32)
                if np.linalg.det(mat)<0: tri=tri[:,::-1]
                material_idx=vals(tris,'material_index',1,np.int32).ravel()
                positions=vals(mesh.vertices,'co',3) @ mat.T + local[:3,3]
                corners=vals(mesh.loops,'vertex_index',1,np.int32).ravel()
                normals=vals(mesh.corner_normals,'vector',3) @ np.linalg.inv(mat)
                normals/=np.maximum(1e-12,np.linalg.norm(normals,axis=1,keepdims=True))
                for j in np.unique(material_idx):
                    loops=tri[material_idx==j].ravel()
                    material=o.material_slots[j].material if j<len(o.material_slots) else None
                    grouping[parent][paint(material)].append(np.hstack([positions[corners[loops]],normals[loops]]).astype('<f4'))
            ev.to_mesh_clear()
        for c in sorted(o.children,key=lambda q:q.name): register(c,parent)
    for key,o in roots.items(): o['dino_id']=key
    for o in roots.values():
        if not o.parent: register(o)
    for o,groups in grouping.items():
        primitives=[]
        for m,raw in groups.items():
            buf=np.concatenate(raw)
            # Keep all hard normal seams, including adjacent faces with coincident vertices.
            key=np.ascontiguousarray(buf.round(6)).view('V24').ravel()
            _,i,indices=np.unique(key,return_index=True,return_inverse=True)
            values=buf[i]
            primitives.append(dict(attributes={'POSITION':attr(values[:,:3],3,bound=True),'NORMAL':attr(values[:,3:],3)},indices=attr(indices,1,5123 if len(values)<65536 else 5125),material=m))
        nodes[index[o]]['mesh']=len(meshes)
        meshes.append(dict(name=o.name,primitives=primitives))
    print('GLB geometry',len(meshes),'rigid groups',len(buff),'bytes',flush=True)
    # Registration may have collapsed intermediate static pivots. Recover each
    # effective parent transform, including Blender parent-inverse matrices.
    frames=range(sc.frame_start,sc.frame_end+1)
    times=np.arange(len(frames),dtype=np.float32)*sc.render.fps_base/sc.render.fps
    parents={}
    tracks={}
    for o in index:
        p=o.parent
        while p and p not in index: p=p.parent
        parents[o]=p
        tracks[o]=np.zeros((len(frames),10),np.float32)
    for f,frame in enumerate(frames):
        sc.frame_set(frame)
        for o,parent in parents.items():
            mat=parent.matrix_world.inverted_safe() @ o.matrix_world if parent else o.matrix_world
            l,q,s=mat.decompose()
            tracks[o][f]=(*l,q.x,q.y,q.z,q.w,*s)
    channel_time={}
    for o,track in tracks.items():
        q=track[:,3:7]
        q[1:]*=np.cumprod(np.where((q[1:]*q[:-1]).sum(1)<0,-1,1))[:,None]
        for key,segment,tol in [('translation',track[:,:3],1.5e-6), ('rotation',q,1.2e-6), ('scale',track[:,7:],1.e-5)]:
            nodes[index[o]][key]=segment[0].tolist()
            if np.abs(segment-segment[0]).max()<=tol: continue
            if key=='scale': print('Scale track',o.name,segment.min(0),segment.max(0))
            changes=np.flatnonzero(np.max(np.abs(np.diff(segment,axis=0)),axis=1)>1e-7)
            idx=np.unique(np.r_[0,changes,changes+1,len(frames)-1])
            code=idx.tobytes()
            if code not in channel_time:channel_time[code]=attr(times[idx],1,bound=True)
            anim['channels'].append(dict(sampler=len(anim['samplers']),target=dict(node=index[o],path=key)))
            anim['samplers'].append(dict(interpolation='LINEAR',input=channel_time[code],output=attr(segment[idx],segment.shape[1])))
    # One static transform converts Blender's +Z to glTF +Y, preserving local axes.
    rt=len(nodes)
    nodes.append(dict(name='Studio',rotation=[-math.sqrt(.5),0,0,math.sqrt(.5)],children=[index[o] for o in roots.values() if not o.parent]))
    meta=dict(fps=sc.render.fps/sc.render.fps_base,first=sc.frame_start,last=sc.frame_end,markers={m.name:m.frame for m in sc.timeline_markers})
    doc=dict(asset=dict(version='2.0',generator='Zord Studio / Dino Megazord'),scene=0,scenes=[dict(nodes=[rt],extras=meta)],nodes=nodes,materials=mats,meshes=meshes,buffers=[{'byteLength':len(buff)}],bufferViews=views,accessors=accessors)
    if anim['channels']: doc['animations']=[anim]
    j=json.dumps(doc,ensure_ascii=False,allow_nan=False,separators=(',',':')).encode()
    j+=b' '*((-len(j))%4)
    with open(path,'wb') as fh:
        fh.write(struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(buff),len(j),b'JSON'))
        fh.write(j)
        fh.write(struct.pack('<I4s',len(buff),b'BIN\x00'))
        fh.write(buff)
    print('Exported',path,len(anim['channels']),'motion channels',flush=True)

if __name__ == '__main__':
    import sys
    dest=Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else Path(bpy.data.filepath).with_suffix('.glb')
    roots={o['dino_id']:o for o in bpy.context.scene.objects if o.get('dino_id')}
    assert len(roots)==7
    export(roots,dest)

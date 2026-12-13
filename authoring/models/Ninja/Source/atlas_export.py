"""Repack Modern glTF assets, preserving all original primitive data in viewer files.
Run with original modern folder, output modern folder and path to the baked atlas.
Use --engine to also build a single-skeleton GLB with direct atlas coordinates for FBX.
"""
import struct,json,sys,os
from pathlib import Path
import numpy as np

def read(src):
    b=src.read_bytes()
    n=struct.unpack_from('<I',b,12)[0]
    return json.loads(b[20:20+n]),memoryview(b)[28+n:]

def transform_key(name):
    return name.split(' • ')[1] if name.endswith(' • plating') else name

def repack(src,out,atlas,baked=False):
    txs=json.loads((atlas/'UV-Transforms.json').read_text())
    g,d=read(src)
    original={im['bufferView'] for im in g['images']}
    raw=bytearray();views=[];ids={}
    def add(data,info=None):
        v=dict(info or {})
        v.update(buffer=0,byteOffset=len(raw),byteLength=len(data))
        raw.extend(data)
        raw.extend(bytes(-len(raw)%4))
        views.append(v)
        return len(views)-1
    for i,v in enumerate(g['bufferViews']):
        if i in original:continue
        a=v.get('byteOffset',0)
        ids[i]=add(d[a:a+v['byteLength']],v)
    for accessor in g['accessors']:
        accessor['bufferView']=ids[accessor['bufferView']]
    g['bufferViews']=views;g['textures']=[];g['images']=[]
    lookup={}
    def info(label,tx):
        if label not in lookup:
            path=atlas/'Maps'/('T_Ninja_4K_'+label+'.png')
            idx=len(lookup)
            g['images'].append(dict(name=path.stem,bufferView=add(path.read_bytes()),mimeType='image/png'))
            g['textures'].append(dict(source=idx,name=path.stem))
            lookup[label]=idx
        result=dict(index=lookup[label])
        if not baked:
            result['extensions']={'KHR_texture_transform':tx}
        return result
    for m in g['materials']:
        if m['name']=='void':continue
        t=txs[transform_key(m['name'])]
        p=m['pbrMetallicRoughness']
        assert 'baseColorTexture' in p and 'metallicRoughnessTexture' in p
        p['baseColorTexture']=info('BaseColor',t)
        p['metallicRoughnessTexture']=info('RM',t)
        if 'normalTexture' in m or m['name'] in ('dark','steel','silver','brass','gold'):
            m['normalTexture']=info('NormalGL',t)
        if 'emissiveTexture' in m:m['emissiveTexture']=info('Emissive',t)
    if not baked:
        g['extensionsUsed']=['KHR_texture_transform'];g['extensionsRequired']=['KHR_texture_transform']
    else:
        g.pop('extensionsRequired',None);g.pop('extensionsUsed',None)
    done={}
    for mesh in g['meshes']:
        for prim in mesh['primitives']:
            name=g['materials'][prim['material']]['name']
            if name=='void':continue
            tr=txs[transform_key(name)]
            idx=prim['attributes']['TEXCOORD_0']
            if idx in done:
                assert done[idx]==tr
                continue
            done[idx]=tr
            v=g['accessors'][idx];view=views[v['bufferView']]
            assert v['componentType']==5126 and v['type']=='VEC2'
            uv=np.ndarray((v['count'],2),dtype='<f4',buffer=raw,
                offset=view['byteOffset']+v.get('byteOffset',0),strides=(view.get('byteStride',8),4))
            new=uv*tr['scale']+tr['offset']
            assert new.min()>=-0.00001 and new.max()<=1.00001,(name,new.min(),new.max())
            if baked:
                uv[:]=new
                if 'min' in v:v.update(min=uv.min(axis=0).tolist(),max=uv.max(axis=0).tolist())
            del uv
    g['buffers']=[{'byteLength':len(raw)}]
    g['asset']['generator']='Ninja Modern | Native 4K'
    jb=json.dumps(g,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
    jb+=b' '*(-len(jb)%4)
    out.parent.mkdir(parents=True,exist_ok=True)
    tmp=out.with_suffix('.tmp')
    with tmp.open('wb') as writer:
        writer.write(struct.pack('<4sIII4s',b'glTF',2,len(jb)+len(raw)+28,len(jb),b'JSON'))
        writer.write(jb);writer.write(struct.pack('<I4s',len(raw),b'BIN\0'));writer.write(raw)
    tmp.replace(out)
    print(out,len(g['images']),'maps',len(done),'UV streams',out.stat().st_size,'bytes',flush=True)
    return g

def engine(src,atlas):
    from skin import skin
    target=atlas/'UE'
    tmp=target/'_direct.glb'
    g=repack(src,tmp,atlas,baked=True)
    ids=[];names=[]
    for m in g['materials']:
        label='M_Ninja_4K_'+('Cavity' if m['name']=='void' else 'Lens' if 'emissiveTexture' in m else 'Armor' if 'normalTexture' in m else 'Trim')
        if label not in names:names.append(label)
        ids.append(names.index(label))
    rig=skin(tmp,target/'SK_Ninja_Modern.glb','Ninja',(ids,names))
    (target/'Rig.json').write_text(json.dumps(rig,indent=2,ensure_ascii=False)+'\n')
    tmp.unlink()
    (target/'Materials.json').write_text(json.dumps(read(target/'SK_Ninja_Modern.glb')[0]['materials'],indent=2)+'\n')

if __name__=='__main__':
    src,out,atlas=map(Path,sys.argv[1:4])
    root=src/'Ninja-Modern.glb'
    if '--engine' in sys.argv:engine(root,atlas)
    if '--engine-only' not in sys.argv:
        if src.is_file():repack(src,out,atlas)
        else:
            for p in sorted(src.rglob('*.glb'),key=lambda p:0 if p in (root,src/'Poser.glb') else 1):
                repack(p,out/p.relative_to(src),atlas)

"""Industrial armor maps for the Modern edition. Albedo, packed metal and
roughness, and tangent-space relief are shared by Blender and glTF.
"""
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
from collections import defaultdict
import struct,zlib,sys
sys.path.insert(0,str(Path(__file__).resolve().parent.parent/"Source"))
from plate_finish import plate, engrave, finish
import bpy
import numpy as np

# sRGB coating, underlying reflectance and nominal roughness
PALETTE={
    'jade':('307674',.6,.35),'inset':('343640',.71,.46),'red':('de2227',.52,.48),'wine':('6a1b28',.47,.52),
    'blue':('224e94',.56,.46),'navy':('142945',.67,.48),
    'yellow':('d79a32',.51,.48),'white':('dde2e4',.32,.45),
    'ivory':('959da9',.51,.42),'silver':('b2bcc4',.92,.41),
    'steel':('7f8b99',.91,.45),'gold':('e6ab44',.88,.39),
    'brass':('906136',.84,.48),'black':('29313c',.74,.47),
    'dark':('424b57',.85,.47),'void':('0c0f14',.02,.68),
    'rubber':('212630',.03,.72),'ruby':('ff172d',.06,.16),
}
# Further variation comes from the projected edge profile of each individual part.
PAINT={'blue','red','navy','black','white','yellow','wine'}
METALS={'steel','silver','gold','brass','dark'}
EMISSIVE=(1.,1.,1.)
sheets={}
enamel=False

def variant(name,base):
    return 'ruby' if name=='Cut lens' and base=='red' else base

def uv(mesh,key):
    if key=='void':return
    co=np.array([tuple(v.co) for v in mesh.vertices])
    axis=np.argmax(np.abs([tuple(f.normal) for f in mesh.polygons]),axis=1)
    n=np.repeat(axis,[f.loop_total for f in mesh.polygons])
    ids=np.array([l.vertex_index for l in mesh.loops])
    a=np.where(n==0,1,0)
    b=np.where(n==2,1,2)
    xy=np.column_stack((co[ids,a],co[ids,b]))
    offset=np.random.default_rng(zlib.crc32(mesh.name.encode())).uniform(0,1,2)
    if key=='ruby':
        size=co.max(axis=0)-co.min(axis=0)
        center=(co.max(axis=0)+co.min(axis=0))/2
        uv=(co-center)/np.maximum(.001,size)+.5
        xy=np.column_stack((uv[ids,a],uv[ids,b]))
    else:
        xy=xy/.89+offset
    mesh.uv_layers.new(name='Surface').data.foreach_set('uv',xy.astype('f').ravel())

def png(data):
    a=np.ascontiguousarray(np.clip(data,0,255).astype('uint8'))
    def chunk(key,raw):
        return struct.pack('>I',len(raw))+key+raw+struct.pack('>I',zlib.crc32(key+raw))
    h,w=a.shape[:2]
    raw=b''.join(b'\x00'+r.tobytes() for r in a)
    header=struct.pack('>IIBBBBB',w,h,8,2,0,0,0)
    return b'\x89PNG\r\n\x1a\n'+chunk(b'IHDR',header)+chunk(b'IDAT',zlib.compress(raw,5))+chunk(b'IEND',b'')

def rgb(key):
    return np.array(list(bytes.fromhex(PALETTE[key][0])),dtype='f')

def field(rng,shape,w,h=None):
    # Periodic bilinear noise on a grid with independent sweep and grain scales.
    h=h or w
    h=max(int(h),1);w=max(int(w),1)
    a,b=shape
    g=rng.standard_normal((h,w),dtype=np.float32)
    x=np.arange(b,dtype='f')*w/b
    y=np.arange(a,dtype='f')*h/a
    i=x.astype(int);j=y.astype(int)
    fx=(x-i).astype('f');fy=(y-j).astype('f')[:,None]
    band=g[:,i]*(1-fx)+g[:,(i+1)%w]*fx
    return band[j]*(1-fy)+band[(j+1)%h]*fy

def surface(rng,color,metal,rgh,edge,relief,scratch,grain,brushed,brush):
    # Share UV rectangles across finishes. Clean enamel preserves plate boundaries
    # and nominal metal and gloss but omits corrosion, grain and scuff maps.
    if enamel:
        rgbmap=np.broadcast_to(color,(*edge.shape,3))
        alloy=np.broadcast_to(metal,edge.shape); gloss=np.broadcast_to(rgh,edge.shape)
        mr=np.stack((np.ones_like(gloss),gloss,alloy),-1)
        out={'Color':png(rgbmap),'Roughness and metal':png(mr*255)}
        if brush:
            out['Normal']=png(np.broadcast_to(np.array([128,128,255]),(8,8,3)))
        return out
    shape=edge.shape
    scale=max(shape)
    base,packed,normal=finish(color,metal, rgh,edge,relief,scratch,grain,brushed,
                              field(rng,shape,scale/21),field(rng,shape,scale/1.5,scale/15))
    out={'Color':png(base),'Roughness and metal':png(packed)}
    if brush:out['Normal']=png(normal)
    return out

@lru_cache(None)
def textures(key):
    if key=='void':return {}
    if key=='ruby':
        y,x=(np.indices((64,64),dtype='f')+.5)/64
        r=np.hypot(x-.5,y-.5)
        center=np.exp(-r*r*17)
        col=np.stack((66+183*center,4+16*center,14+19*center),axis=-1)
        emission=np.stack((240*np.exp(-r*r*5.8)+12,40*center,51*center),axis=-1)
        return {'Color':png(col),'Emission':png(emission),'Roughness and metal':png(np.tile([255,44,26],(8,8,1)))}
    if key.endswith(' • plating'):return sheets[key.split(' • ')[1]]
    rng=np.random.default_rng(zlib.crc32(key.encode()))
    shape=(192,192);z=np.zeros(shape,'f');g=rng.standard_normal(shape,dtype=np.float32)
    brushed=field(rng,shape,13,192)*.82 if key in METALS else z
    if key=='rubber':
        y,x=np.indices(shape)
        brushed=np.where((x+y)%12<2,-1.,0.).astype('f')
    scratch=np.zeros_like(g)
    for i in range(18):
        a,b=rng.integers(14,178,2)
        scratch[a,b-7:b+5]=rng.uniform(0,.44)
    base=(rgb(key),*PALETTE[key][1:]) if enamel else plate(key,key,PALETTE)
    return surface(rng,*base,z,z,scratch,g,brushed,False)

def unique_charts(mesh):
    coords=np.array([tuple(v.co) for v in mesh.vertices])
    normals=np.array([tuple(f.normal) for f in mesh.polygons])
    # Each of three shell planes gets its own chart. Opposite faces of a
    # closed plate share the edge silhouette but adjacent objects never do.
    axes=np.argmax(abs(normals),axis=1)
    edges=defaultdict(list)
    for poly in mesh.polygons:
        for key in poly.edge_keys:edges[key].append(poly.index)
    chart=[]
    for d,pair in enumerate(((1,2),(0,2),(0,1))):
        if not (axes==d).any():continue
        uv=coords[:,pair]
        mn=uv.min(axis=0)
        extent=uv.max(axis=0)-mn
        edgeset=[]
        for ij,faces in edges.items():
            if not any(axes[i]==d for i in faces):continue
            u,v=faces[0],faces[-1]
            if axes[u]!=axes[v] or normals[u]@normals[v]<.875:
                edgeset.append(ij)
        chart.append((d,uv-mn,extent,edgeset))
    loops=np.repeat(axes,[p.loop_total for p in mesh.polygons])
    return chart,loops

def place(charts,dimension):
    # Keep a consistent texel density, with a gutter around each projection.
    total=sum(np.prod(c[2]) for _,c in charts)
    scale=np.sqrt(dimension*dimension*.82/total)
    for _ in range(60):
        rects=[]
        for idx,(_,c) in enumerate(charts):
            w,h=(np.ceil(c[2]*scale)+8).astype(int)
            rects.append((h,w,idx))
        x=y=height=0
        loc={}
        for h,w,idx in sorted(rects,reverse=True):
            if x+w>dimension:
                y+=height;x=height=0
            if w>dimension or y+h>dimension:break
            loc[idx]=(x,y,w,h)
            height=max(height,h)
            x+=w
        if len(loc)==len(charts):return loc,scale
        scale*=.94
    raise ValueError('Projection charts do not fit')

def trace(dist,p1,p2,reach):
    # Euclidean distance field around an individual edge or scratch.
    lo=np.maximum(0,np.floor(np.minimum(p1,p2)-reach)).astype(int)
    hi=np.minimum(dist.shape[::-1],np.ceil(np.maximum(p1,p2)+reach)).astype(int)
    if (hi<=lo).any():return
    a,b=lo;c,d=hi
    delta=p2-p1
    x=np.arange(a,c,dtype='f')+.5-p1[0]
    y=np.arange(b,d,dtype='f')[:,None]+.5-p1[1]
    t=np.clip((x*delta[0]+y*delta[1])/max(.0001,delta@delta),0,1)
    r=np.hypot(x-delta[0]*t,y-delta[1]*t)
    dist[b:d,a:c]=np.minimum(dist[b:d,a:c],r)

def draw(sheet,objects,dimension):
    rng=np.random.default_rng(zlib.crc32(sheet.encode()))
    charts=[];coverage={}
    for ob in objects:
        parts,axes=unique_charts(ob.data)
        charts.extend((ob,c) for c in parts)
        ids=np.array([l.vertex_index for l in ob.data.loops])
        coverage[ob]=(np.zeros((len(ids),2),'f'),ids,axes)
    if not charts:return
    locations,scale=place(charts,dimension)
    shape=(dimension,dimension)
    def empty():return np.zeros(shape,dtype='f')
    color=np.zeros((*shape,3),'f')
    edge,depth,metal,rough,brushed,scratch=[empty() for _ in range(6)]
    grain=rng.standard_normal(shape,dtype=np.float32)
    brush=field(rng,shape,dimension/11,dimension)
    names={}
    for idx,(ob,(d,coords,extent,edges)) in enumerate(charts):
        a,b,w,h=locations[idx]
        names[ob]=key=ob.data.materials[0].name
        pts=coords*scale+4
        xy,ids,axes=coverage[ob]
        mask=axes==d
        xy[mask]=(pts[ids[mask]]+[a,b])/dimension
        xy[mask,1]=1-xy[mask,1]
        region=np.s_[b:b+h,a:a+w]
        if enamel:
            color[region]=rgb(key)
            metal[region],rough[region]=PALETTE[key][1:]
            continue
        color[region],metal[region],rough[region]=plate(ob.name,key,PALETTE)
        if key in METALS:brushed[region]=brush[region]
        dist=np.full((h,w),100.,'f')
        for i,j in edges:trace(dist,pts[i],pts[j],2)
        edge[region]=np.clip(1.08-dist*1.3,0,1)
        engrave(sheet,ob.name,key,d,depth[region],dist,4)
        if key in METALS:
            scratch_dist=np.full((h,w),100.,'f')
            for _ in range(rng.poisson(h*w/1450)):
                p=rng.uniform([0,0],[w,h])
                trace(scratch_dist,p,p+rng.uniform([4,-4],[22,4]),1.2)
            scratch[region]=np.clip(.95-scratch_dist*1.72,0,1)
    sheets[sheet]=surface(rng,color,metal,rough,edge,depth,scratch,grain,brushed,True)
    new=bpy.data.materials.new('Falcon • '+sheet+' • plating')
    new.use_nodes=True
    shader(new,'Falcon • '+sheet+' • plating')
    for ob,(xy,_,_) in coverage.items():
        ob.data.uv_layers.active.data.foreach_set('uv',xy.ravel())
        ob.data.materials[0]=new
        ob.data.update()
    print('Armor',sheet,len(objects),len(charts),'charts at',round(scale),'px per unit',flush=True)

def image(key,label,raw):
    name=(key.split(' • ')[1] if key.endswith(' • plating') else key)+' • '+label
    existing=bpy.data.images.get(name)
    if existing:return existing
    with TemporaryDirectory() as directory:
        file=Path(directory)/'surface.png'
        file.write_bytes(raw)
        im=bpy.data.images.load(str(file))
        im.name=name
        if label not in ('Color','Emission'):im.colorspace_settings.name='Non-Color'
        im.pack()
        im.filepath='//Textures/'+name+'.png'
        return im

def shader(ma,key):
    if key=='ruby':
        bs=ma.node_tree.nodes.get('Principled BSDF')
        bs.inputs['Emission Color'].default_value=(*EMISSIVE,1.)
        bs.inputs['Emission Strength'].default_value=2.3
    if key=='void':return
    tree=ma.node_tree
    bs=tree.nodes.get('Principled BSDF')
    bs.inputs['Coat Weight'].default_value=.021 if key.split(' • ')[0] in ('red','blue','white','yellow') else 0
    bs.inputs['Coat Roughness'].default_value=.32
    for label,raw in textures(key).items():
        tex=tree.nodes.new('ShaderNodeTexImage')
        tex.image=image(key,label,raw)
        tex.label=label
        tex.location=(-680,290 if label=='Color' else -35)
        if label=='Color':
            tree.links.new(tex.outputs[0],bs.inputs['Base Color'])
        elif label=='Emission':
            tex.location=(-680,-384)
            tree.links.new(tex.outputs[0],bs.inputs['Emission Color'])
        elif label=='Normal':
            tex.location=(-680,-384)
            normal=tree.nodes.new('ShaderNodeNormalMap')
            normal.location=(-360,-343)
            tree.links.new(tex.outputs[0],normal.inputs['Color'])
            tree.links.new(normal.outputs[0],bs.inputs['Normal'])
        else:
            split=tree.nodes.new('ShaderNodeSeparateColor');split.location=(-360,-25)
            tree.links.new(tex.outputs[0],split.inputs[0])
            tree.links.new(split.outputs[1],bs.inputs['Roughness'])
            tree.links.new(split.outputs[2],bs.inputs['Metallic'])

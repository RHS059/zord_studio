"""Industrial armor maps for the Modern edition. Albedo, packed metal and
roughness, and tangent-space relief are shared by Blender and glTF.
"""
from functools import lru_cache
from pathlib import Path
from tempfile import TemporaryDirectory
from collections import defaultdict
import struct,zlib
import bpy
import numpy as np

# sRGB coating, underlying reflectance and nominal roughness
PALETTE={
    'red':('a32331',.52,.48),'wine':('6a1b28',.47,.52),
    'blue':('224e94',.56,.46),'navy':('142945',.67,.48),
    'yellow':('d79a32',.51,.48),'white':('cbd4db',.32,.45),
    'ivory':('b6b7b2',.51,.42),'silver':('b2bcc4',.92,.41),
    'steel':('7f8b99',.91,.45),'gold':('c89a4d',.88,.39),
    'brass':('906136',.84,.48),'black':('29313c',.74,.47),
    'dark':('424b57',.85,.47),'void':('0c0f14',.02,.68),
    'rubber':('212630',.03,.72),'ruby':('ff172d',.06,.16),
}
# Further variation comes from the projected edge profile of each individual part.
PAINT={'blue','red','navy','black','white','yellow','wine'}
METALS={'steel','silver','gold','brass','dark'}
EMISSIVE=(1.,1.,1.)
sheets={}
plate_finishes={}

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

def surface(rng,color,metal,rgh,edge,relief,scratch,grain,brushed,damage,oil,brush):
    # Large stains under pitted scuffs, scraped primer and bare steel.
    shape=edge.shape
    scale=max(shape)
    def noise(s,d=None):return field(rng,shape,scale/s,scale/(d or s))
    macro=noise(35)*.60+noise(15)*.45+noise(5)*.32+noise(2)*.19
    dust=noise(11)*.68+noise(3)*.31+grain*.26
    streak=noise(3,27)*.48+noise(2,10)*.22
    stain=np.clip(.29+macro*.35+streak*.17,0,1)
    oxid=np.clip((stain-.55)*1.94+.15*dust,0,1)
    # Grazing strikes follow hard edges. The stochastic threshold keeps most
    # of the edge intact and breaks large nicks into irregular islands.
    abrasion=(1.49*edge+.46*macro+.62*dust+.21*streak+damage-.64)
    worn=np.clip((abrasion-.74)*3.4,0,1)
    fleck=np.maximum(scratch,np.clip((abrasion-1.01)*4.5,0,1))
    dirt=np.clip(oil+oxid*.32+np.maximum(.0,dust-.72)*.14,0,.91)
    tone=1+macro*.061+grain*.033+brushed*.089-dirt*.53
    tone-=np.clip(-relief,0,1)*.58
    tone+=np.clip(relief,0,1)*.17
    value=color*tone[...,None]
    percent=oxid*.17+stain*.06
    value+=((np.array([83,68,52],dtype='f')-value)*percent[...,None])
    value+=(np.array([61,59,59],dtype='f')-value)*worn[...,None]
    steel=(128+grain*21+dust*15+brushed*14)[...,None]+np.array([0,5,10],dtype='f')
    value+=(steel-value)*fleck[...,None]
    rough=np.clip(rgh+.052*macro+.039*dust+.073*brushed+.18*dirt+.056*grain-.135*fleck,.215,.95)
    alloy=metal*(1-.32*dirt)+(.92-metal)*fleck
    packed=np.stack((np.ones_like(rough),np.round(rough*42)/42,np.round(alloy*25)/25),axis=-1)
    out={'Color':png(np.rint(value/4)*4),'Roughness and metal':png(packed*255)}
    if brush:
        height=relief*.65-.143*worn-.087*fleck
        y,x=np.gradient(height)
        v=np.stack((-x,y,np.ones_like(x)),axis=-1)
        normal=np.rint(127.5+127.5*v/np.sqrt((v*v).sum(axis=-1,keepdims=True)))
        out['Normal']=png(np.round((normal-128.)/4)*4+128.)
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
    return surface(rng,rgb(key),PALETTE[key][1],PALETTE[key][2],z,z,scratch,g,brushed,0,z,False)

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
    edge,depth,metal,rough,brushed,damage,oil,scratch=[empty() for _ in range(8)]
    grain=rng.standard_normal(shape,dtype=np.float32)
    grain2=field(rng,shape,dimension/4)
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
        color[region]=rgb(key)*rng.uniform(.955,1.045)
        metal[region],rough[region]=plate_finishes.get((sheet,key),PALETTE[key][1:])
        if key in METALS:brushed[region]=brush[region]*.56
        dist=np.full((h,w),100.,'f')
        for i,j in edges:trace(dist,pts[i],pts[j],11)
        falloff=np.exp(-dist/3.4)
        strength=rng.uniform(.88,1.26) if key in PAINT else rng.uniform(.62,.91)
        if key in ('yellow','gold'):strength*=.79
        if ob.name.startswith(('Shin • lacquer','Upper face')):strength*=.66
        if key=='blue':strength+=.15
        if 'Foot' in ob.name or 'Greave' in ob.name:strength+=.12
        edge[region]=strength*falloff
        if sheet=='Hands' and ob.name.startswith('Finger • strike'):
            color[region]=rgb('silver')*.89
            brushed[region]=field(rng,(h,w),w,6)*.85
            oil[region]+=.11
            strength*=1.07
        oil[region]+=np.exp(-np.abs(dist-2.9)/4.5)*.37
        # Scores in the primer belt follow clusters of nearly parallel strikes.
        area=extent[0]*extent[1]
        for _ in range(rng.poisson(area*7)):
            uv=rng.uniform(.07,.93,2)*extent*scale+4
            a0=rng.uniform(-1.35,1.35)
            v=np.array((np.cos(a0),np.sin(a0)))
            sc=np.full((h,w),4.,'f')
            for j in range(rng.integers(1,4)):
                start=uv+rng.normal(0,2.1,2)
                trace(sc,start,start+v*scale*rng.uniform(.036,.245),2.)
            cut=np.clip(1.08-sc*1.36+grain[region]*.14,0,1)
            scratch[region]=np.maximum(scratch[region],cut*rng.uniform(.47,.91))
            depth[region]-=cut*.34
        # Large flakes are rare. The outer Wolf fairing has seen the most wear.
        if w>24 and h>33 and (rng.random()<.23 or ob.name.startswith(('Wrist fairing','Greave • flowing','Scarlet greave'))):
            y,x=np.indices((h,w),dtype='f')
            x-=w*rng.choice((.17,.81));y-=h*rng.choice((.19,.75))
            size=min(min(h,w)*.16,scale*rng.uniform(.043,.12))
            r=((x+.38*y)/size)**2+(y/(size*.61))**2
            damage[region]+=np.clip(2.86-r*1.25+grain2[region]*.64,0,2.4)
        if ob.name.startswith('Wrist fairing') and d==1 and w>22:
            yy,xx=np.indices((h,w),dtype='f')
            xx-=.49*w
            yy-=.32*h
            rr=np.hypot((xx+.64*yy)/(.23*w),yy/(.105*h))
            damage[region]+=np.clip(3.77-rr*1.68+grain2[region]*.82,0,2.92)
        if key in ('gold','brass') and w*h>530:
            # Tarnished rolled rims, polished high points and dark scoring.
            yy,xx=np.indices((h,w),dtype='f')
            radial=np.hypot((xx-w*.5)/w,(yy-h*.5)/h)
            oil[region]+=.37*np.exp(-abs(radial-.414)/.044)
            color[region]*=1+(.134*np.exp(-radial*4))[...,None]
            if max(w,h)>42:
                skew=grain2[region]*.84+grain[region]*.28
                crack=(yy-rng.uniform(.26,.69)*h)-.18*xx+skew
                branch=abs(crack+(xx-.46*w)*.8)
                line=np.maximum(np.clip(1.-abs(crack),0,1),
                                np.clip(.86-branch,0,1)*(xx>.46*w)*(xx<.75*w))
                depth[region]-=.95*line
                oil[region]+=.36*line
        # Long, non-repeating panel breaks on the largest armor blanks.
        if min(h,w)>31 and area>.48 and key in PAINT:
            y,x=np.indices((h,w),dtype='f')
            line=x-w*rng.choice((.16,.72,.835))-.65*np.clip(y-.53*h,0,.116*h)
            if rng.random()<.46:line=y-h*rng.uniform(.21,.77)+np.clip(x-.32*w,0,.132*w)*.65
            seam=np.clip(1.12-abs(line),0,1)
            oil[region]+=.34*np.exp(-abs(line)/2.)
            depth[region]-=seam*1.38
            depth[region]+=.21*np.clip(1.14-abs(line-1.45),0,1)
            edge[region]+=np.exp(-abs(line+1.4)/1.9)*.60
    sheets[sheet]=surface(rng,color,metal,rough,edge,depth,scratch,grain,brushed,damage,oil,True)
    import kit
    for ob,(xy,_,_) in coverage.items():
        ob.data.uv_layers.active.data.foreach_set('uv',xy.ravel())
        ob.data.materials[0]=kit.material(names[ob]+' • '+sheet+' • plating')
        ob.data.update()
    print('Armor',sheet,len(objects),len(charts),'charts at',round(scale),'px per unit',flush=True)

def finish():
    import kit
    for group,root in kit.parts.items():
        if group in sheets:continue
        meshes=[]
        for ob in root.children_recursive:
            if ob.type!='MESH':continue
            key=ob.data.materials[0].name
            if key not in PAINT|METALS|{'ivory'}:continue
            size=sorted(ob.dimensions)
            if (size[1]>.315 and size[2]>.41) or (size[1]>.18 and size[2]>.73):
                meshes.append(ob)
        if meshes:draw(group,meshes,dict(Frog=1024,Bear=768,Wolf=768,Ape=768,Crane=512)[group])

def hands():
    if 'Hands' in sheets:return
    plates=[]
    for side in ('L','R'):
        wrist=bpy.data.objects.get('Wrist '+side)
        if not wrist:continue
        for ob in wrist.children_recursive:
            if ob.type=='MESH' and ob.name.startswith(('Dorsal shield','Finger • strike','Enamel cap','Phalanx')):
                plates.append(ob)
    if plates:draw('Hands',plates,512)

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

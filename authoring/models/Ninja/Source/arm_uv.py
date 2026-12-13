"""Targeted generator-stage repair for the two Ninja arm trees, before glTF batching.
Never rewrites valid source polygons or hand-mapped cap_uv objects. Call finish([ape,wolf])
after geometry repair, after surfaces.finish(), before export or motion. No rendering.
"""
import json, math, struct,zlib
from collections import defaultdict
import bpy
import numpy as np
from mathutils import Vector

PLATING = ' • plating'
# Include guard bands inside atlas_4k.py's trim extents. V is Blender's bottom-up axis.
WINDOW = {'dark':(-.49,-.47,1.46,1.48),'rubber':(-1.38,-1.46,1.87,1.89),
'black':(-.74,-.27,1.2,1.33),'steel':(-.63,-.74,1.54,1.53),
'ruby':(-.11,-.11,1.11,1.11),'silver':(-.51,-.37,1.49,1.46),
'gold':(-.74,-.53,1.38,1.41),'brass':(-.64,-.34,1.28,1.27),
'wine':(-.28,-.54,1.33,1.58),'yellow':(.1,-.21,1.29,.84),
'ivory':(-.17,-.17,1.12,1.18),'white':(-.47,-.68,1.5,1.76),
'red':(-.31,-.33,1.30,1.37),'navy':(-.38,-.27,1.15,1.37),
'blue':(-.3,-.27,1.32,1.27)}

def _arr(items,key,dim,dtype=np.int32):
    a=np.empty(len(items)*dim,dtype)
    items.foreach_get(key,a)
    return a.reshape(-1,dim)

def _uv(me):
    return _arr(me.uv_layers.active.data,'uv',2,np.float32).astype(np.float64)

def _bad(me,check_export=True):
    if not me.uv_layers.active:
        return list(range(len(me.polygons)))
    uv=_uv(me)
    tr=me.loop_triangles
    a,b,c=uv[_arr(tr,'loops',3)].transpose(1,0,2)
    u,v=b-a,c-a
    d=u[:,0]*v[:,1]-u[:,1]*v[:,0]
    idx=_arr(tr,'polygon_index',1).ravel()
    total=np.bincount(idx,np.abs(d),minlength=len(me.polygons))
    signed=np.bincount(idx,d,minlength=len(me.polygons))
    invalid=set(idx[(d==0)|~np.isfinite(d)].tolist())
    invalid.update(np.flatnonzero((total==0)|(np.abs(signed)<(1-1e-12)*total)).tolist())
    if check_export:
        # The exporter flips V in float32, which can collapse a narrow UV near zero.
        uv[:,1]=(np.float32(1)-uv[:,1].astype(np.float32)).astype(np.float64)
        a,b,c=uv[_arr(tr,'loops',3)].transpose(1,0,2)
        i,j=b-a,c-a
        d=i[:,0]*j[:,1]-i[:,1]*j[:,0]
        invalid.update(idx[d==0].tolist())
    return sorted(invalid)

def _issues(o):
    """Also catch anisotropy on the two wraparound machined Wolf joints."""
    me=o.data
    failed=_bad(me)
    if o.name not in ('Waist • saddle','Waist • chest') or not me.uv_layers.active:
        return failed
    tr=me.loop_triangles
    xy=_uv(me)[_arr(tr,'loops',3)]
    world=np.asarray(o.matrix_world.to_3x3())
    coords=_arr(me.vertices,'co',3,np.float32).astype(float)@world.T
    xyz=coords[_arr(tr,'vertices',3)]
    # A UV/world Jacobian with unequal singular values stretches the texel grid.
    dx=xyz[:,1:]-xyz[:,:1];dy=xy[:,1:]-xy[:,:1]
    sv=np.linalg.svd(np.linalg.pinv(dx)@dy,compute_uv=False)
    stretched=_arr(tr,'polygon_index',1).ravel()[sv[:,0]>1.15*sv[:,1]]
    return sorted(set(failed).union(stretched.tolist()))

def _stabilize(o,permitted,dim):
    """Try a rigid subpixel chart rotation, never stretch or shift a good island."""
    me=o.data
    unresolved=set(_bad(me))
    if not unresolved:return []
    tris=_triangles(me)
    for index in sorted(unresolved & permitted):
        f=me.polygons[index]
        layer=me.uv_layers.active.data
        xy=np.array([tuple(layer[k].uv) for k in f.loop_indices],float)
        center=(xy.min(0)+xy.max(0))/2
        rel=xy-center
        tri=np.array(tris[index])-f.loop_start
        radius=max(np.max(np.linalg.norm(rel,axis=1)),1e-8)
        def good(uv):
            a,b,c=uv.astype(float)[tri].transpose(1,0,2)
            i,j=b-a,c-a
            return bool(np.all(i[:,0]*j[:,1]-i[:,1]*j[:,0]>0))
        for i in range(1,65):
            angle=(-1 if i%2 else 1)*((i+1)//2)*min(.025,.4/(dim*radius))/32
            r,s=math.cos(angle),math.sin(angle)
            moved=np.float32(center+rel@np.array([[r,s],[-s,r]]))
            if not good(moved):continue
            exported=moved.copy()
            exported[:,1]=np.float32(1)-exported[:,1]
            if not good(-exported*np.array([-1.,1.])):continue
            for loop,pt in zip(f.loop_indices,moved):layer[loop].uv=pt
            break
    return _bad(me)


def _triangles(me):
    m=defaultdict(list)
    for tr in me.loop_triangles:
        m[tr.polygon_index].append(tuple(tr.loops))
    return m

def _island(me,f,tris,pts):
    # Unfold the polygon's existing triangulation, preserving every triangle's
    # metric, including non-planar returns cut across several projection axes.
    xy={}
    left=list(tris)
    if not left: raise ValueError('No triangulation for '+me.name)
    a,b,_=left[0]; length=(pts[a]-pts[b]).length
    if not length: raise ValueError('Collapsed edge')
    xy[a]=Vector((0,0));xy[b]=Vector((length,0))
    while left:
        progress=False
        for tri in tuple(left):
            for k in range(3):
                a,b,c=tri[k],tri[(k+1)%3],tri[(k+2)%3]
                if a not in xy or b not in xy: continue
                e=pts[b]-pts[a]; w=pts[c]-pts[a]
                if not e.length: raise ValueError('Collapsed edge')
                h=e.cross(w).length/e.length
                if not h: raise ValueError('Collapsed triangle')
                d=w.dot(e)/e.length
                ax=(xy[b]-xy[a]).normalized()
                xy[c]=xy[a]+ax*d+Vector((-ax.y,ax.x))*h
                left.remove(tri);progress=True;break
        if not progress: raise ValueError('Disconnected tessellation')
    coords=[xy[k] for k in f.loop_indices]
    lowx=min(t.x for t in coords);lowy=min(t.y for t in coords)
    shifted=[(t.x-lowx,t.y-lowy) for t in coords]
    width=max(t[0] for t in shifted);height=max(t[1] for t in shifted)
    # Shelves and narrow repair strips pack more efficiently in this orientation.
    if height>width: return height,width,[(y,width-x) for x,y in shifted]
    return width,height,shifted

def _original(o):
    import surfaces
    if "arm_surface_charts" in o: return json.loads(o["arm_surface_charts"])
    me=o.data
    key,sheet,_=me.materials[0].name.split(' • ')
    parts,axes=surfaces.unique_charts(me)
    uv=_uv(me); uv[:,1]=1-uv[:,1]
    ids=_arr(me.loops,'vertex_index',1).ravel()
    charts=[]
    for d,_,_,edges in parts:
        mask=axes==d
        if not mask.any(): continue
        points=uv[mask]; by_id=dict(zip(ids[mask],points))
        lines=[[by_id[a].tolist(),by_id[b].tolist()] for a,b in edges if a in by_id and b in by_id]
        charts.append([o.name,key,int(d),[points.min(0).tolist(),points.max(0).tolist()],lines])
    return charts

def emit_charts(data,o):
    """Preserve original chart extents; list each repair rectangle independently."""
    if 'arm_surface_charts' not in o:return False
    key,sheet,_=o.data.materials[0].name.split(' • ')
    data[sheet].extend(json.loads(o['arm_surface_charts']))
    return True

class _Sheet:
    def __init__(self,material):
        self.plated=material.endswith(PLATING)
        self.boxes=[]
        self.name=material.split(' • ')[1] if self.plated else material
        if self.plated:
            self.dim={'Ape':768,'Wolf':768,'Hands':512}[self.name]
            self.pad=2 if self.name=="Wolf" else 4
            self.lo=np.array([0.,0.])
            self.mask=np.zeros((self.dim,self.dim),bool)
        else:
            x,y,X,Y=WINDOW[material]
            self.dim=320; self.pad=2
            self.lo=np.array([x,1-Y])
            self.mask=np.zeros((int((Y-y)*self.dim),int((X-x)*self.dim)),bool)
    def reserve(self,lo,hi):
        a,b=np.floor((lo-self.lo)*self.dim).astype(int)-self.pad
        c,d=np.ceil((hi-self.lo)*self.dim).astype(int)+self.pad
        self.mask[max(0,b):max(0,d),max(0,a):max(0,c)]=True
    def add(self,corners):
        self.reserve(corners.min(0),corners.max(0))
    def place(self,w,h,key):
        W,H=math.ceil(w*self.dim)+2*self.pad,math.ceil(h*self.dim)+2*self.pad
        # Blank rectangles only; no migration, rescaling or overlap of old islands.
        for transposed in (False,True):
            width,height=(H,W) if transposed else (W,H)
            m=self.mask
            if width>m.shape[1] or height>m.shape[0]:continue
            a=np.pad(m.astype(np.int32).cumsum(0,dtype=np.int32).cumsum(1,dtype=np.int32),((1,0),(1,0)))
            free=(a[height:,width:]-a[:-height,width:]-a[height:,:-width]+a[:-height,:-width])==0
            if not free.any():continue
            y,x=divmod(int(np.argmax(free)),free.shape[1])
            if m[y:y+height,x:x+width].any():raise RuntimeError('UV overlap')
            m[y:y+height,x:x+width]=True
            self.boxes.append((x,y,width,height,key))
            return self.lo+(np.array([x,y])+self.pad)/self.dim,transposed
        raise ValueError(f'No matching-density area on {self.name} for {key}, {W} by {H}')
    def repaint(self):
        if not self.boxes or not self.plated:return
        import surfaces
        # Native generated PNGs use filter 0 and a single IDAT block. Update only
        # reserved pixels of the existing maps; the 4K vector rebake uses emit_charts.
        maps=surfaces.sheets.get(self.name)
        if maps is None: return # read-back test on an existing .blend
        for label,raw in list(maps.items()):
            n=raw.index(b'IDAT'); size=struct.unpack('>I',raw[n-4:n])[0]
            rows=np.frombuffer(zlib.decompress(raw[n+4:n+4+size]),'u1').reshape(self.dim,-1)
            if rows[:,0].any() or rows.shape[1]!=1+self.dim*3:raise ValueError('Unexpected generated PNG')
            pixels=rows[:,1:].reshape(self.dim,self.dim,3).copy()
            for x,y,w,h,key in self.boxes:
                rgb,m,r=surfaces.PALETTE[key]
                value={'Color':list(bytes.fromhex(rgb)),'Roughness and metal':[255,round(255*r),round(255*m)],'Normal':[128,128,255]}[label]
                pixels[self.dim-y-h:self.dim-y,x:x+w]=value
            maps[label]=surfaces.png(pixels)
            im=bpy.data.images.get(self.name+' • '+label)
            if im:
                data=np.empty(self.dim*self.dim*4,np.float32)
                im.pixels.foreach_get(data); p=data.reshape(self.dim,self.dim,4)
                for x,y,w,h,key in self.boxes:
                    sample=pixels[self.dim-y-1,x].astype(np.float32)/255.
                    if label=='Color':sample=np.where(sample<=.04045,sample/12.92,((sample+.055)/1.055)**2.4)
                    p[y:y+h,x:x+w,:3]=sample
                im.pixels.foreach_set(data); im.update()
                im.pack(data=maps[label],data_len=len(maps[label]))

def _bake(o,dg):
    if not o.modifiers:return
    if any(m.type not in ('BEVEL','WEIGHTED_NORMAL') for m in o.modifiers):
        raise ValueError('Unexpected modifier on '+o.name)
    mesh=bpy.data.meshes.new_from_object(o.evaluated_get(dg),preserve_all_data_layers=True,depsgraph=dg)
    o.modifiers.clear()
    o.data=mesh

def _blank(charts):
    # Only completely missing, constant-color UV sets: one coherent atlas per
    # assembly, not per-object normalized scales. Existing layers never enter.
    if not charts:return
    dim=4096; pad=2
    total=sum(w*h for w,h,*_ in charts)
    scale=math.sqrt(.67*dim*dim/max(total,1e-9))
    ordered=sorted(charts,key=lambda item:(-item[1],-item[0]))
    for _ in range(90):
        x=y=H=0
        places=[]
        for w,h,*_ in ordered:
            W=math.ceil(w*scale)+2*pad; H0=math.ceil(h*scale)+2*pad
            if x+W>dim:y+=H;x=H=0
            if W>dim or y+H0>dim:break
            places.append((x+pad,y+pad)); x+=W;H=max(H,H0)
        if len(places)==len(ordered):break
        scale*=.9
    else:raise ValueError('Missing-UV atlas cannot fit at the requested gutter')
    for (w,h,coords,o,index),(x,y) in zip(ordered,places):
        layer=o.data.uv_layers.active.data
        for loop,(u,v) in zip(o.data.polygons[index].loop_indices,coords):
            layer[loop].uv=((x+scale*u)/dim,(y+scale*v)/dim)
    print('Arm UV: blank islands',len(ordered),'at',round(scale,2),'px/unit',flush=True)

def finish(roots):
    """Repair only missing channels and provably invalid faces under Ape/Wolf."""
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    work=[]; sheets={}; blank=defaultdict(list); skipped=[]
    def group(key):return key.split(' • ')[1] if key.endswith(PLATING) else key
    for root in roots:
        if root.name not in ('Ape','Wolf'):raise ValueError('Unexpected root '+root.name)
        for o in sorted(root.children_recursive,key=lambda o:o.name):
            if o.type!='MESH' or o.get('cap_uv'):continue
            me=o.data; missing=not me.uv_layers.active
            if not missing and not _issues(o) and (not o.modifiers or not _issues(o.evaluated_get(dg))):continue
            mat=me.materials[0].name
            if not missing and group(mat) not in sheets:sheets[group(mat)]=_Sheet(mat)
            metadata=_original(o) if mat.endswith(PLATING) else []
            work.append((root,o,mat,metadata,missing))
    # Source atlas reservations must precede changes to any mesh.
    for o in bpy.context.scene.objects:
        if o.type!='MESH' or not o.data.materials or not o.data.uv_layers.active:continue
        mat=o.data.materials[0].name; sheet=sheets.get(group(mat))
        if not sheet:continue
        if mat.endswith(PLATING):
            for _,_,_,((x,y),(X,Y)),_ in _original(o):
                sheet.reserve(np.array([x,1-Y]),np.array([X,1-y]))
        else:
            uv=_uv(o.data)
            # The material is a repeating trim. Reserve all source footprints.
            starts=_arr(o.data.polygons,'loop_start',1).ravel()
            lo=np.minimum.reduceat(uv,starts,axis=0); hi=np.maximum.reduceat(uv,starts,axis=0)
            for a,b in zip(lo,hi):sheet.reserve(a,b)
    patches=[]; changed=set(); selected={}; atlas_dim={}
    for root,o,mat,metadata,missing in work:
        _bake(o,dg)
        me=o.data
        if me.users>1: me=o.data=me.copy()
        failed=_issues(o)
        if not failed:continue
        selected[o]=set(failed)
        atlas_dim[o]=4096 if missing else sheets[group(mat)].dim
        if missing:me.uv_layers.new(name='Surface',do_init=False)
        tris=_triangles(me)
        world=o.matrix_world.to_3x3()
        pts=[world@me.vertices[l.vertex_index].co for l in me.loops]
        for index in failed:
            f=me.polygons[index]
            try:w,h,coords=_island(me,f,tris[index],pts)
            except ValueError as err:
                skipped.append((o.name,index,str(err)));continue
            if missing:
                blank[root.name].append((w,h,coords,o,index))
            else:
                sheet=sheets[group(mat)]
                density=1/.89
                if sheet.plated:
                    # Mesh coordinates are affine projections in all three native charts.
                    # Recover assigned chart scale from a healthy, non-collapsed edge.
                    ratios=[]
                    for old in me.polygons:
                        if old.index in failed:continue
                        i,j=old.loop_start,old.loop_start+1
                        d=(pts[i]-pts[j]).length
                        if d>1e-4: ratios.append((me.uv_layers.active.data[i].uv-me.uv_layers.active.data[j].uv).length/d)
                    density=float(np.percentile(ratios,90)) if ratios else .09
                    if not math.isfinite(density) or density<=0:raise ValueError(o.name+" needs a reference projection")
                patches.append((w*density,h*density,[(u*density,v*density) for u,v in coords],o,index,mat,metadata))
            changed.add(o)
    for charts in blank.values():_blank(charts)
    for w,h,coords,o,index,mat,metadata in sorted(patches,key=lambda item:(-item[0]*item[1],item[3].name,item[4])):
        sheet=sheets[group(mat)]; key=mat.split(' • ')[0]
        offset,rot=sheet.place(w,h,key)
        layer=o.data.uv_layers.active.data
        for loop,(u,v) in zip(o.data.polygons[index].loop_indices,coords):
            layer[loop].uv=offset+((v,w-u) if rot else (u,v))
        if metadata:
            lo=offset; hi=offset+((h,w) if rot else (w,h))
            metadata.append([o.name+' • repair',key,0,[[float(lo[0]),float(1-hi[1])],[float(hi[0]),float(1-lo[1])]],[]])
            o['arm_surface_charts']=json.dumps(metadata,separators=(',',':'))
    for sheet in sheets.values():sheet.repaint()
    for o in sorted(changed,key=lambda o:o.name):
        _stabilize(o,selected[o],atlas_dim[o])
        unresolved=_issues(o)
        skipped.extend((o.name,index,'Check precision and geometry') for index in unresolved)
        o.data.update()
    print('Arm UV:',len(changed),'objects;',len(patches),'targeted islands;',len(skipped),'unresolved geometry faces',skipped[:3],flush=True)
    bpy.context.view_layer.update()
    return skipped

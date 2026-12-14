"""Closable arm cuffs. Rigid armor; no scale tricks or hidden pose swaps."""
import bpy, bmesh
from collections import defaultdict
from mathutils import Vector as V
from math import cos, sin, tau, radians
import kit

def _cut_lips(ob):
    # A concave Boolean can leave a tip joined to two opposing n-gons.
    # Both faces then tessellate over the same tiny triangle. Remove the
    # zero-thickness tip at their two-edge intersection, never weld seams.
    me=ob.data
    for attempt in range(12):
        seen=set(); dup=[]
        for tri in me.loop_triangles:
            k=tuple(sorted(tri.vertices))
            if k in seen: dup.append(k)
            seen.add(k)
        if not dup:return
        bm=bmesh.new()
        bm.from_mesh(me);bm.verts.ensure_lookup_table()
        tips={bm.verts[i] for tri in dup for i in tri if len(bm.verts[i].link_edges)==2}
        if not tips:raise RuntimeError((ob.name,dup))
        bmesh.ops.dissolve_verts(bm,verts=sorted(tips,key=lambda v:v.index),use_face_split=False)
        assert all(e.is_manifold and e.is_contiguous for e in bm.edges),ob.name
        bm.to_mesh(me);bm.free();me.update()
    raise RuntimeError(('Unresolved cut',ob.name))

def _relieve(o,modern):
    # Retessellate the non-planar, cored face only. Reuse existing UV
    # corners, contours and material assignments without moving the stock.
    name=o.name
    cuts={'Waist • chest','Brow • canopy','Cranial collar','Dorsal carapace.001','Upper muzzle.002'}
    if not modern:
        cuts.update(('Dorsal return.001','Gauntlet cheek','Spine liner',
                     'Hatch • flared return','Hatch • inner web','Hatch • inner web.001'))
        if name.startswith('Glove • knuckle'):cuts.add(name)
    if not modern and name=='Wrist fairing.001':
        # Relieve the single internal cut corner by 0.5 mm. Address it by
        # the local machining datum, not Blender's volatile Boolean order.
        tip=V((.13528037,.04964197,.19609451))
        v=min(o.data.vertices,key=lambda v:(v.co-tip).length_squared)
        if (v.co-tip).length<1e-4:
            v.co.x-=.0005
            o.data.update()
    if name in cuts:
        me=o.data
        bm=bmesh.new();bm.from_mesh(me)
        bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4],ngon_method='BEAUTY')
        bm.to_mesh(me);bm.free();me.update()
    for mod in o.modifiers:
        if mod.type!='BEVEL':continue
        if name in ('Pinna','Pinna.001'):mod.angle_limit=radians(40)
        if name=='Brow • canopy' and modern:mod.width=.00064
        if name.startswith('Glove • knuckle') and not modern:mod.width=.0114

def prepare(ape,wolf,modern):
    for o in wolf.children_recursive:
        if o.type=='MESH':_cut_lips(o)
    # Use the original sheet painter so the new enamel retains the
    # source platings' texel density and texture-space detail.
    bpy.data.objects['Upper sash • slip seal'].data.materials[0]=kit.material('red')
    # The palm shell and dorsal plates are authored in silver. Only the
    # Enamel finish gets the painted blue cover, never the Modern atlas.
    import edition
    wrist=bpy.data.objects.get('Wrist L')
    if wrist and edition.folder=='enamel':
        for o in wrist.children:
            if o.name.startswith(('Palm chassis • open socket','Dorsal shield • mantle',
                                  'Dorsal shield • brow','Dorsal shield • bridge')):
                o.data.materials[0]=kit.material('blue')
    # Rounded edges must fit within tapered stock after Modern shaping.
    for o in [*ape.children_recursive,*wolf.children_recursive]:
        if o.type!='MESH':continue
        _relieve(o,modern)
        if not o.name.startswith(('Band • gilt boss','Breastplate • face','Bridge • side sill',
                'Hatch • locking bar','Shin • button','Shin • gilt frame',
                'Shin • recess','Shin • slot','Toe • reveal','Rear gate • pull','Shin • piston shaft')):continue
        me=o.data
        span=min((me.vertices[e.vertices[0]].co-me.vertices[e.vertices[1]].co).length for e in me.edges)
        for mod in o.modifiers:
            if mod.type=='BEVEL':mod.width=min(.36*span,.8*mod.width)

def _islands(o):
    # Cap decks use one dedicated planar UV island per side. Coplanar
    # faces stay joined; the folded walls have their own edge-on charts.
    me=o.data;me.update()
    layer=me.uv_layers.get('Surface') or me.uv_layers.new(name='Surface')
    o['cap_uv']=True
    groups=defaultdict(list)
    for f in me.polygons:
        key=('cap',1 if f.normal.z>0 else -1,round(me.vertices[f.vertices[0]].co.z,5)) if abs(f.normal.z)>.999999 else ('wall',f.index)
        groups[key].append(f)
    shapes=[]
    for key,fs in groups.items():
        norm=fs[0].normal.copy()
        a=V((1,0,0)) if key[0]=='cap' else max(((me.vertices[j].co-me.vertices[i].co) for i,j in fs[0].edge_keys),key=lambda v:v.length_squared).normalized()
        b=norm.cross(a).normalized()
        a=b.cross(norm)
        chart={}
        for f in fs:
            for i in f.loop_indices:
                v=me.vertices[me.loops[i].vertex_index].co
                chart[i]=V((v.dot(a),v.dot(b)))
        mn=V([min(pt[k] for pt in chart.values()) for k in (0,1)])
        mx=V([max(pt[k] for pt in chart.values()) for k in (0,1)])
        ext=mx-mn
        shapes.append((ext[1],ext[0],mn,chart))
    # Constant density across all newly machined surfaces.
    scale=.35;pad=.009
    u=v=pad;h=0
    for height,width,mn,chart in sorted(shapes,key=lambda x:(-x[0],-x[1])):
        if u+width*scale>1-pad:u=pad;v+=h+pad;h=0
        for i,pt in chart.items():layer.data[i].uv=(pt-mn)*scale+V((u,v))
        u+=width*scale+pad;h=max(h,height*scale)
    assert v+h<=1,(o.name,v+h)
    me.update()
    return o

def _sweep(host,name,m,rows,closed=True):
    n=len(rows[0]);k=len(rows)
    faces=[] if closed else [tuple(reversed(range(n))), tuple(range(n*(k-1),n*k))]
    for i in range(k if closed else k-1):
        a=i*n;b=((i+1)%k)*n
        for j in range(n):
            q=(j+1)%n;faces.append((a+j,a+q,b+q,b+j))
    return _islands(kit.mesh(host,name,m,[p for row in rows for p in row],faces))

def _rect(a,b,c,d,r,z):
    return [(x,y,z) for x,y in [(a+r,c),(b-r,c),(b,c+r),(b,d-r),(b-r,d),(a+r,d),(a,d-r),(a,c+r)]]

def _deck(node,n,m,box,hole,low,high,b):
    def outer(d,z):
        x,X,y,Y,r=box
        return _rect(x+d,X-d,y+d,Y-d,r-d*.5,z)
    rows=[outer(b,low),outer(0,low+b),outer(0,high-b),outer(b,high)]
    if hole:
        x,X,y,Y,r=hole
        def inside(d,z):return _rect(x-d,X+d,y-d,Y+d,r+d*.5,z)
        rows.extend([inside(b,high),inside(0,high-b),inside(0,low+b),inside(b,low)])
    return _sweep(node,n,m,rows,bool(hole))

def _ape(ape,modern):
    O=bpy.data.objects
    for o in ape.children:
        if o.name.startswith(('Pelvis • wheel well','Pelvis • caisson')):
            o.data.materials[0]=kit.material('red')
    cuff=O['Ape cuff']

    # Tuck the cover under the slip seal, not across the stowed cartridge.
    _deck(cuff,'Ape • cartridge deck','red',
          (-2.345,-1.743,-.320,.322,.036),
          (-2.329,-1.809,-.296,.320,.035),5.796,5.846,.00065)
    # A separate return on the hatch travels with the door as both
    # forearms fold underneath, retaining the white outer sash.
    _deck(O['Ape / dorsal hatch'],'Ape • hatch return deck','red',
          (-1.560,-1.454 if modern else -1.491,-.430,.430,.024),None,5.660,5.681,.005)
    _deck(cuff,'Ape • rear sill','red',
          (-1.654,-1.612 if modern else -1.566,-.340,.340,.012),None,5.704,5.753,.006)
    # A pair of captive crossing plates clears both the slotted wheel
    # below and the retracting side returns above; no moving hydraulics
    # or trim pieces need to be hidden during the transformation.
    def slider(name,x,z,travel):
        original=kit.active;kit.active=cuff.users_collection[0]
        try:
            return kit.joint(cuff,'Ape / '+name,(x,0,z),
                             shift=(travel,0,0),interval=(.74,.94))
        finally:
            kit.active=original
    guide=slider('sill pawl',-1.790,5.707,.016)
    _deck(guide,'Ape • inner sill','red',
          (-1.829,-1.759,-.318,.318,.009),None,5.692,5.722,.003)
    _deck(cuff,'Ape • tongue','red',
          (-1.706,-1.674,-.318,.318,.009),None,5.692,5.722,.003)
    # Slide sideways off the crossing track before either telescopic
    # waist screen reaches the lower sill. This uses the same rigid
    # mechanism in animal, folded, editor and exported motion states.
    latch=slider('cartridge shutter',-1.725,5.738,-.049)
    _deck(latch,'Ape • cartridge shutter','red',
          (-1.764,-1.694,-.318,.318,.009),None,5.726,5.750,.003)
    if not modern:
        # The earlier casting has a wider trailing service slot.
        visor=slider('sill visor',-1.842,5.768,.057)
        _deck(visor,'Ape • sill visor','red',
              (-1.869,-1.814,-.318,.318,.009),None,5.754,5.782,.003)
    for sign in (-1,1):
        a,b=sorted([sign*.379,sign*.396])
        _deck(cuff,'Ape • side seal','red',
             (-1.984,-1.665,a,b,.006),None,5.792,5.814,.002)

def _wolf(wolf,modern):
    O=bpy.data.objects
    host=O['Wolf cuff'];m='blue' if modern else 'blue • Wolf'
    # A stepped blue hub, piloted by the existing seat at the mouth of the
    # moving chest. The white keyed insert keeps its original travel.
    def circle(r,z):
        return [(2.18+r*cos(tau*i/24),-.11+r*sin(tau*i/24),z) for i in range(24)]
    _sweep(host,'Wolf • carpal closure',m,[circle(r,z) for r,z in (
        (.087,5.972),(.258,5.972),(.271,5.985),(.271,6.030),
        (.261,6.046),(.095,6.046),(.087,6.040))])
    if not modern:return
    # The top is an existing fully closed machined end face. Finish it
    # blue without adding a second cap across the folded leg path.
    bearing=O['Wrist • sliding bearing'].data
    bearing.materials.append(kit.material(m))
    top,=[f for f in bearing.polygons if f.normal.z>.9999]
    top.material_index=len(bearing.materials)-1
    if bearing.uv_layers.active:
        for i in top.loop_indices:
            p=bearing.vertices[bearing.loops[i].vertex_index].co
            bearing.uv_layers.active.data[i].uv=(.5+p.x*.35,.5+p.y*.35)
    wrist=O['Wrist L']
    # Return the rim toward the snout but keep both ears' cut-outs.
    cup=next(o for o in wrist.children if o.name.startswith('Palm chassis • open socket'))
    center=V(wrist['pivot'])
    points=[v.co+cup.location for v in list(cup.data.vertices)[128:144]]
    # Chamfer only the two rear shoulders of the lip. The lateral flats
    # must stay over the cheek vanes; the two 45-degree shoulders must
    # also turn inside the parked toe pads through the full wrist range.
    # Keep the original wall thickness and re-project each bevel below.
    setback=.278/.955
    for p in points:
        if p.x < -.30 and abs(p.y) > .30:
            if -p.x < abs(p.y): p.x=-setback
            else: p.y=setback if p.y>0 else -setback
    def ring(q,z):
        return [center+V((p.x*q,p.y*q,p.z+z)) for p in points]
    _sweep(wrist,'Wolf • snout reveal','blue',[ring(q,z) for q,z in (
        (.955,.006),(.940,.013),(.906,.013),(.897,.007),(.897,-.010),(.955,-.010))])

def finish(ape,wolf,modern):
    _ape(ape,modern);_wolf(wolf,modern)
    bpy.context.view_layer.update()

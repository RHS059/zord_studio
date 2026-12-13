"""Attach the native maps to a Modern Blender master, retaining its original UVs."""
import bpy,numpy as np,json,sys
from pathlib import Path
inp,out=map(lambda p:Path(p).resolve(),sys.argv[sys.argv.index('--')+1:][:2])
txs=json.loads((inp/'UV-Transforms.json').read_text())
data=bpy.data;previous=list(data.images)
labels={'Color':'BaseColor','Roughness and metal':'RM','Normal':'NormalGL','Emission':'Emissive'}
images={}
for label,kind in labels.items():
    path=inp/'Maps'/('T_Ninja_4K_'+kind+'.png')
    im=data.images.load(str(path))
    if kind in ('RM','NormalGL'):im.colorspace_settings.name='Non-Color'
    assert tuple(im.size)==(4096,4096)
    im.pack()
    relative=bpy.path.relpath(str(path),start=str(out.parent))
    im.filepath_raw=relative
    for f in im.packed_files:f.filepath=relative
    images[label]=im
def key(name):return name.split(' • ')[1] if name.endswith(' • plating') else name
count=0
for mesh in data.meshes:
    if not mesh.users or not mesh.materials or any(key(m.name) not in txs for m in mesh.materials):continue
    layer=mesh.uv_layers['Surface']
    uv=np.zeros(len(mesh.loops)*2,'f')
    layer.data.foreach_get('uv',uv)
    a=mesh.uv_layers.get('Atlas4K') or mesh.uv_layers.new(name='Atlas4K')
    slots=None if len(mesh.materials)==1 else np.repeat([f.material_index for f in mesh.polygons],[f.loop_total for f in mesh.polygons])
    for index,mat in enumerate(mesh.materials):
        tx=txs[key(mat.name)]
        ox,oy=tx['offset'];sx,sy=tx['scale']
        sel=slice(None) if slots is None else (slots==index)
        uv[::2][sel]=ox+sx*uv[::2][sel]
        uv[1::2][sel]=1-oy-sy*(1-uv[1::2][sel])
    assert uv.min()>=-.00001 and uv.max()<=1.00001,(mesh.name,mat.name,uv.min(),uv.max())
    a.data.foreach_set('uv',uv)
    a.active=True;a.active_render=True
    count+=1
for mat in data.materials:
    if key(mat.name) not in txs:continue
    nodes=mat.node_tree.nodes
    new=[n for n in nodes if n.type=='TEX_IMAGE']
    uv=next((n for n in nodes if n.type=='UVMAP' and n.uv_map=='Atlas4K'),None)
    if not uv:uv=nodes.new('ShaderNodeUVMap')
    uv.uv_map='Atlas4K';uv.label='Atlas4K'
    uv.location=(min(n.location[0] for n in new)-250,max(n.location[1] for n in new))
    for n in new:
        n.image=images[n.label]
        mat.node_tree.links.new(uv.outputs['UV'],n.inputs['Vector'])
    for n in nodes:
        if n.type=='NORMAL_MAP':n.uv_map='Atlas4K'
for im in previous:
    if im.type=='IMAGE' and im.users==0:data.images.remove(im,do_unlink=True)
for name,kind in labels.items():images[name].name='T_Ninja_4K_'+kind+'.png'
print('Meshes:',count,'Maps:',[(im.name,tuple(im.size),im.users) for im in data.images])
assert count>1200
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(out),compress=True,relative_remap=False)

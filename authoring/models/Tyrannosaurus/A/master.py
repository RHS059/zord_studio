"""Bake the production Zord Studio cartridge in a bent rest configuration."""
import sys
from pathlib import Path
def _source_dir():
    for root_dir in (Path.cwd(), Path(__file__).resolve().parent):
        for folder in (root_dir,*root_dir.parents):
            for sub in ('models/Ninja/Source','authoring/models/Ninja/Source','site/.sites-checkout/authoring/models/Ninja/Source'):
                path=folder/sub
                if (path/'master_elbow.py').is_file():return str(path.resolve())
    raise FileNotFoundError('Missing Zord Studio authoring/models/Ninja/Source/master_elbow.py')
sys.path.insert(0,_source_dir())
import master_elbow
from mathutils import Matrix as _M,Vector as _V
from math import radians as _rad
def master_joint(name,center,parent):
    # Unit and bore sizing follow master_elbow.cartridge. Use source's
    # transverse X hinge (Blender Y) remapped to transverse Blender X.
    knee=name.startswith('Knee')
    scale,angles=(1.75,(-23,-18,27)) if knee else (1.57,(-19,-45,-94))
    axis=1 if knee else -1
    basis=_M(((0,axis,0),(axis,0,0),(0,0,-1)))
    upper,link,lower=[_M.Rotation(_rad(t),3,'X') @ basis for t in angles]
    span=master_elbow.HALF_SPAN*scale
    dz=link @ _V((0,0,-span))
    high,low=_V(center)+dz,_V(center)-dz
    core=joint('Master.'+name,high,parent)
    moving=joint(name,low,core)
    for node in (core,moving):
        node['source']='Ninja/Source/master_elbow.py'
        node['bend_fraction']=.5
        node['axis']='X'
    if knee:
        # Preserve the catalog unit's aspect ratio and both stock pins.
        # The host's folded-leg slide supports the upper insert only.
        source,stock,tip=master_elbow.standalone()
    else:
        source=master_elbow.joint(None,'Master stock',(0,0,0))
        stock,tip=master_elbow.cartridge(source,0,1.98,8.30,1.19,'Master upper stock','Master lower stock')
    b.context.view_layer.update()
    dg=b.context.evaluated_depsgraph_get()
    for src,dst,orientation,origin,anchor in [(source,parent,upper,high,stock),(stock,core,link,high,stock),(tip,moving,lower,low,tip)]:
        for obj in list(src.children):
            if obj.type!='MESH':continue
            data=b.data.meshes.new_from_object(obj.evaluated_get(dg))
            transform=_M.Translation(origin-parts[dst]) @ orientation.to_4x4() @ _M.Scale(scale,4) @ _M.Translation(-_V(anchor['pivot'])) @ obj.matrix_world
            data.transform(transform)
            obj.modifiers.clear();obj.data=data
            obj.parent=dst;obj.location=(0,0,0)
            assert all(abs(c)<.85 for v in data.vertices for c in (v.co+parts[dst]-_V(center)))
    for src in (tip,stock,source):b.data.objects.remove(src,do_unlink=True)
    print('MASTER',name,tuple(high),tuple(low),flush=True)
    return moving

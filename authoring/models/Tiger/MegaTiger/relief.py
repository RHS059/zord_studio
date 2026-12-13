import numpy as np
import bpy
import sys
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[2]/'python'))
from manifold3d import Manifold as Solid, Mesh
def positions(obj):
    m=np.array(obj.matrix_world)
    a=np.array([v.co[:] for v in obj.data.vertices])
    return a@m[:3,:3].T+m[:3,3]
def cut(obj,tool):
    data=obj.data
    shape=Solid(Mesh(positions(obj).astype('f'),np.array([p.vertices[:] for p in data.loop_triangles],dtype=np.uint32)))
    if shape.is_empty():return
    nxt=shape-tool
    if nxt.is_empty():
        bpy.data.objects.remove(obj,do_unlink=True);return
    if abs(nxt.volume()-shape.volume())<.00000001:return
    m=nxt.to_mesh()
    p=m.vert_properties[:,:3]
    mat=np.array(obj.matrix_world.inverted())
    v=p@mat[:3,:3].T+mat[:3,3]
    smooth=sum(t.use_smooth for t in data.polygons)>len(data.polygons)/2
    data.clear_geometry()
    data.from_pydata(v.tolist(),[],m.tri_verts.tolist())
    data.update()
    if smooth:data.shade_smooth()
def hollow(target,source,gap):
    p=positions(source)
    center=(p.max(0)+p.min(0))*.5
    tool=Solid.hull_points(center+(p-center)*(1+gap*2/np.ptp(p,axis=0)))
    for ob in list(target.children):
        if ob.type=='MESH':cut(ob,tool)

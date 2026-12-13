"""Classic enamel on the detailed mesh. The only override is the coating pass.
Usage from Source: blender -b -P enamel.py -- [master]
"""
from pathlib import Path
import sys,runpy
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
sys.argv.append('modern')
import kit, edition, surfaces
import numpy as np
edition.folder='enamel'
surfaces.PALETTE.update(kit.pal)
# The Wolf's full-size housings retain a smooth finish. The raised silver
# edges and satin steel castings reflect a broader band than the lacquer.
surfaces.plate_finishes.update({
    ('Wolf','blue'):(.205,.31),('Wolf','navy'):(.24,.37),
    ('Wolf','silver'):(.89,.35),('Wolf','steel'):(.90,.396),
    ('Wolf','gold'):(.88,.31),('Wolf','dark'):(.80,.44)})
def coating(rng,color,metal,rgh,edge,relief,scratch,grain,brushed,damage,oil,brush):
    # Keep machined panel cuts in the lacquer. Suppress scratches and grime.
    recess=np.minimum(relief+.34*scratch,0)
    recess=np.where(recess<-.45,recess,0)
    roll=np.maximum(0,relief)
    depth=np.where(np.asarray(metal)>.65,0,recess+roll)
    stripe=brushed*np.where(np.asarray(metal)>.65,.017,.002)
    tone=1+stripe+.26*depth
    value=color*tone[...,None]
    rough=np.clip(rgh-.08*depth+stripe+.004*grain,.17,.82)
    mask=np.stack((np.ones_like(rough),np.rint(rough*70)/70,np.ones_like(rough)*metal),axis=-1)
    out={'Color':surfaces.png(np.rint(value)),'Roughness and metal':surfaces.png(np.rint(mask*255))}
    if brush:
        y,x=np.gradient(depth*.49)
        n=np.stack((-x,y,np.ones_like(x)),axis=-1)
        n=n/np.linalg.norm(n,axis=-1,keepdims=True)
        out['Normal']=surfaces.png(np.rint(127.5+127.5*n))
    return out
surfaces.surface=coating
base_shader=surfaces.shader
def enamel_shader(ma,key):
    base_shader(ma,key)
    if key.partition(' • ')[0] in surfaces.PAINT:
        bs=ma.node_tree.nodes.get('Principled BSDF')
        wolf=key.endswith(' • Wolf • plating')
        bs.inputs['Coat Weight'].default_value=.07 if wolf else .21
        bs.inputs['Coat Roughness'].default_value=.29 if wolf else .16
surfaces.shader=enamel_shader
runpy.run_path(str(base/('pose.py' if 'master' in sys.argv else 'build.py')),run_name='__main__')

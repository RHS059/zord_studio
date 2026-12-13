import os,sys,importlib
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from motion import *
from studio import *
import glb
import json
import edition as ed
clean();ed.finish()
s=bpy.context.scene
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
for name in ('frog','bear','ape','wolf','crane'):
    r=ed.module(name).build()
import coupling;coupling.improve();ed.budget()
joints=[o for root in parts.values() for o in getjoints(root)]
data,polys,tris=glb.collect(joints)
rig=Rig(data);keys=rig.keys()
counts={n:{'polygons':sum(polys[j] for j in group),'triangles':sum(tris[j] for j in group),'joints':len(group)} for n,group in rig.groups.items()}
print(counts,sum(tris.values()),flush=True)
os.makedirs(ed.folder+'/Individual',exist_ok=True)
os.makedirs(ed.folder+'/Animated',exist_ok=True)
json.dump(counts,open(ed.folder+'/counts.json','w'),indent=2)
for n,group in rig.groups.items():
    a=glb.Model();a.build([j for j in group if j not in rig.transfers],rig.animals,data)
    a.write(ed.folder+'/Individual/'+n+'.glb')
# Preserve the original animal rig above. The animated and posing models
# share a thigh-mounted foreleg after the robot has assembled.
from frog_docking import lock_forelegs
lock_forelegs(rig,keys)
a=glb.Model();a.build(rig.joints,rig.rest,data,keys);a.write(ed.folder+'/'+ed.asset+'.glb')
for n,group in rig.groups.items():
    a=glb.Model();a.build(group,rig.rest,data,keys)
    a.write(ed.folder+'/Animated/'+n+'-Combine.glb')
apply_keys(s,rig,keys)
for f in sorted({1,25,65,121,*MILESTONES,LAST}):
    s.frame_set(f)
    print('Frame',f,'positions',[(j.name,tuple(round(x,2) for x in j.matrix_world.translation)) for j in [*parts.values(),*rig.gloves.values()]],flush=True)
if 'test' in args:
    from showroom import basics,shot,INTRO
    basics(s);shot(s)
    s.eevee.taa_render_samples=5
    s.render.resolution_percentage=50
    for f in (1,48,INTRO+1,INTRO+25,INTRO+111,INTRO+181,INTRO+197,INTRO+225,LAST):
        s.frame_set(f)
        snap(s,'tests/check'+str(f)+'.png')

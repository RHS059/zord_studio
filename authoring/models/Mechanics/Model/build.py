from pathlib import Path
import sys
dir=Path(__file__).resolve().parent
sys.path.insert(0,str(dir))
from rig import *
import glb
clean()
skeleton()
demo='demo' in sys.argv
if demo:
 for n,o in joints.items():
  if not n.startswith('Dino_'): box(o,'Test joint','rubber',ctr(n),(.127,.127,.127))
else:
 import armor
 armor.build()
 import dragon_adapter
 dragon_adapter.install()
for n,(c,w) in blocks(True).items():
 m='black' if n.startswith('Black') else 'red' if n.startswith('Red') else dict(Blue='blue',Red='red',Yellow='yellow',Pink='pink')[n]
 box(joints['Dino_'+n],'Proxy '+n,m,ctr('Dino_'+n),w)
groups=list(joints.values())
meshdata,_,_=glb.collect(groups)
def sample(mode):
 channels={o:[[],[]]for o in groups}
 for frame in range(1,302,2):
  for o,p in pose(mode,(frame-1)/30).items():
   for i,val in enumerate(p):
    track=channels[o][i]
    if i and track and track[-1][1].dot(val)<0:val.negate()
    track.append((frame,val))
 def reduced(track):
  keep=[i for i,(frame,val) in enumerate(track) if not (i>0 and i<len(track)-1 and val==track[i-1][1] and val==track[i+1][1])]
  if len(keep)==2 and track[0][1]==track[-1][1]:return []
  return [track[i] for i in keep]
 return {o:[reduced(t)for t in tracks]for o,tracks in channels.items()}
d=dir/('Demo' if demo else '.')
d.mkdir(exist_ok=True)
clips={}
for mode in ('Dragonzord','Fighting','Mega'):
 model=glb.Model()
 animated=mode!='Dragonzord'
 used=[o for o in groups if animated or not o.name.startswith('Dino_')]
 if animated:clips[mode]=sample(mode)
 model.build(used,pose(mode,0),meshdata,clips.get(mode))
 if animated:model.doc['animations'][0]['name']=mode
 model.write(d/(mode+'.glb'))
if not demo and 'draft' not in sys.argv:
 import source
 source.save(dir,clips)

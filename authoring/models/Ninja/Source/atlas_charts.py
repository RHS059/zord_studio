"""Read the hero's vector edge profiles and UV islands, without reading any pixels."""
import bpy,sys,json,numpy as np
from collections import defaultdict
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import surfaces, arm_uv
data=defaultdict(list)
for o in bpy.context.scene.objects:
 if o.type!='MESH' or not o.data.materials:continue
 me=o.data;name=me.materials[0].name
 if not name.endswith(' • plating'):continue
 key,sheet,_=name.split(' • ')
 if arm_uv.emit_charts(data,o):continue
 parts,axes=surfaces.unique_charts(me)
 uv=np.array([tuple(k.uv)for k in me.uv_layers['Surface'].data]);uv[:,1]=1-uv[:,1]
 ids=np.array([l.vertex_index for l in me.loops])
 for d,coords,extent,edges in parts:
  relevant=axes==d
  if not relevant.any():continue
  points=uv[relevant];idx=ids[relevant];byId={i:p for i,p in zip(idx,points)}
  bounds=np.stack((points.min(0),points.max(0)))
  lines=[]
  for i,j in edges:
   if i in byId and j in byId:
    a,b=byId[i],byId[j]
    lines.append(np.stack((a,b)).tolist())
  data[sheet].append([o.name,key,int(d),bounds.tolist(),lines])
dest=Path(sys.argv[sys.argv.index('--')+1]);dest.mkdir(exist_ok=True,parents=True)
(dest/'charts.json').write_text(json.dumps(dict(palette=surfaces.PALETTE,charts=data),separators=(',',':')))
print('Read UV islands',[(k,len(v))for k,v in data.items()])

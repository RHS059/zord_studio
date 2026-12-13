"""Refresh the mounted hand from the editable Dragonzord/L assembly.
Run with Blender -P import_hand.py -- <path to Hands>. master.json is portable.
Only the circumferential subdivision of small round fittings is reduced.
"""
from pathlib import Path
import sys,json
root=Path(__file__).resolve().parent
sys.path.insert(0,str(Path(sys.argv[-1]).resolve()))
import build as h
h.args=[]
T,B=h.tube,h.ball
def tube(p,n,m,center,r,d,axis='X',b=0,r0=0,N=16):
    steps=14 if n in ('Inner sleeve','End face','Tubular shell','Shadow seat','Tip collar') else 12 if r>=.07 else 8
    T(p,n,m,center,r,d,axis,0,r0,steps)
def ball(p,n,m,center,r,N=16,M=8): B(p,n,m,center,r,10,6)
h.tube,h.ball=tube,ball
h.init('Dragonzord','L')
data={}
for name in ['Mount','Radial','Ulnar','IndexBase','IndexMiddle','IndexTip','ThumbRoll','ThumbTip']:
    parts=[]
    for obj in h.pivots[name].children:
        if obj.type!='MESH':continue
        me=obj.data
        label=obj.name.split('   ')[-1].split('.')[0]
        parts.append([label,me.materials[0].name,[[round(f,6) for f in v.co+obj.location] for v in me.vertices],[list(f.vertices)for f in me.polygons]])
    data[name]=parts
    print(name,sum((len(f)-2)for o in parts for f in o[-1]),len(parts),set(o[1]for o in parts))
(root/'master.json').write_text(json.dumps(data,separators=(',',':')))

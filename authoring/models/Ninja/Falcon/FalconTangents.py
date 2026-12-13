"""Repair zero-length tangents on the two legacy carrier vertices."""
import sys
from pathlib import Path
import json
import numpy as np
file=Path(sys.argv[1]) if len(sys.argv)>1 else Path('Enamel/Falcon.glb')
b=bytearray(file.read_bytes())
split=20+int.from_bytes(b[12:16],'little')
g=json.loads(b[20:split])
n=0
def arr(i,d):
    a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
    assert a['componentType']==5126
    return np.ndarray((a['count'],d),dtype='<f4',buffer=b,offset=split+8+v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',4*d),4))
for m in g['meshes']:
 for p in m['primitives']:
    att=p['attributes']
    if 'TANGENT' not in att:continue
    t=arr(att['TANGENT'],4);norm=arr(att['NORMAL'],3)
    for i in np.flatnonzero(np.linalg.norm(t[:,:3],axis=1)<1e-7):
        v=norm[i]
        axis=np.eye(3)[np.argmin(abs(v))]
        u=np.cross(axis,v)
        t[i,:3]=u/np.linalg.norm(u);n+=1
if n:file.write_bytes(b)
print(n,'zero-length tangents repaired')

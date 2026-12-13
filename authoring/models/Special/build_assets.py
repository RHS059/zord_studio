"""Use the five original Enamel donor scenes. Append Mega's animation to Fighting, sharing identical pivot hierarchy and castings."""
from pathlib import Path
import json,struct,sys,copy,hashlib
dst=Path(__file__).resolve().parent/'assets'
dst.mkdir(exist_ok=True)
def read(path):
 b=path.read_bytes()
 n=struct.unpack_from('<I',b,12)[0]
 return json.loads(b[20:20+n]),b[28+n:]
def merge(folder):
 a,ab=read(folder/'Fighting.glb');b,bb=read(folder/'Mega.glb')
 assert [n['name'] for n in a['nodes']]==[n['name'] for n in b['nodes']]
 payload=bytearray(ab)
 cache={}
 def copyacc(j):
  if j not in cache:
   accessor=copy.deepcopy(b['accessors'][j]);src=copy.deepcopy(b['bufferViews'][accessor['bufferView']])
   start=src.get('byteOffset',0);src['byteOffset']=len(payload)
   payload.extend(bb[start:start+src['byteLength']]);payload.extend(bytes(-len(payload)%4))
   accessor['bufferView']=len(a['bufferViews']);a['bufferViews'].append(src)
   cache[j]=len(a['accessors']);a['accessors'].append(accessor)
  return cache[j]
 clip=copy.deepcopy(b['animations'][0])
 for track in clip['samplers']:
  for key in ['input','output']:track[key]=copyacc(track[key])
 a['animations'].append(clip)
 a['buffers'][0]['byteLength']=len(payload)
 j=json.dumps(a,ensure_ascii=False,separators=(',',':')).encode('utf8');j+=b' '*(-len(j)%4)
 return struct.pack('<4sIII4s',b'glTF',2,28+len(j)+len(payload),len(j),b'JSON')+j+struct.pack('<I4s',len(payload),b'BIN\0')+payload
if __name__=='__main__':
 root=Path(sys.argv[1]).resolve() if len(sys.argv)>1 else dst.parents[1]
 sources={'Tiger':'Tiger/Tiger/Enamel/Tiger.glb',
          'MegaTiger':'Tiger/MegaTiger/Enamel/MegaTiger.glb',
          'Thunder':'Mechanics/Thunder/Enamel/Thunder.glb',
          'Falcon':'Ninja/Falcon/Enamel/Falcon-Poses.glb',
          'Dragon':'Mechanics/Model/Fighting.glb'}
 for key,rel in sources.items():
  src=root/rel
  data=merge(src.parent) if key=='Dragon' else src.read_bytes()
  out=dst/(key+'.glb')
  if not out.exists() or data!=out.read_bytes():
   temp=out.with_suffix('.tmp')
   temp.write_bytes(data)
   temp.replace(out)
  print(key,src,len(data),hashlib.sha256(data).hexdigest()[:12])

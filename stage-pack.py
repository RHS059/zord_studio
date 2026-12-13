"""Pack an independently tested standalone viewer into lazy, content-hashed parts."""
from argparse import ArgumentParser
from pathlib import Path
import gzip
from hashlib import sha256

def pack(viewer, path, expected):
    data=path.read_bytes()
    actual=sha256(data).hexdigest()
    if expected.lower()!=actual:
        raise ValueError(f'Expected {expected}, got {actual} for {path}')
    if not (b'<html' in data.lower() and b'</html>' in data.lower()):
        raise ValueError('Need a complete standalone HTML viewer')
    compressed=gzip.compress(data,compresslevel=8,mtime=0)
    chunk=11*1024**2
    dest=Path(__file__).resolve().parent/'dist'
    files=[]
    for start in range(0,len(compressed),chunk):
        part=compressed[start:start+chunk]
        f=dest/f'{viewer}-{len(files)}-{sha256(part).hexdigest()[:16]}.bin'
        f.write_bytes(part)
        files.append(f)
    if gzip.decompress(b''.join(f.read_bytes() for f in files))!=data:
        raise ValueError('Round-trip mismatch')
    for old in dest.glob(f'{viewer}-*.bin'):
        if old not in files:old.unlink()
    print(viewer, len(files), 'parts,',len(compressed),'compressed bytes, source SHA-256',actual)

if __name__=='__main__':
    parser=ArgumentParser(description=__doc__)
    parser.add_argument('viewer',choices=['studio','dragonzord','hands','hips','special'])
    parser.add_argument('file',type=Path)
    parser.add_argument('sha256')
    args=parser.parse_args()
    pack(args.viewer,args.file,args.sha256)

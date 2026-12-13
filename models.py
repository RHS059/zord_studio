"""Build the private scene index and shared rendering buffers.

Use python3 models.py import <asset root> to build, or python3 models.py to
verify all buffers. Use python3 models.py repack to resize the existing packs
without re-exporting models. The browser consumes separate views through the scene
loader. Source files and the index never go into the public directory.
"""
from collections import defaultdict
from pathlib import Path
import hashlib, json, struct, sys, zlib

MAX_PART_BYTES = 11 * 1024**2
base = Path(__file__).resolve().parent
dest = base / 'dist/models'
manifest = base / 'src/scene-index.json'
models = {}
for edition, folder in (('Classic', 'out'), ('Modern', 'modern'), ('Enamel', 'enamel')):
    path = 'Source/' + folder + '/'
    models['falcon' + edition] = 'Falcon/' + edition + '/Falcon.glb'
    models['asset' if folder == 'out' else folder + 'Asset'] = path + ('Ninja-Megazord.glb' if folder == 'out' else 'Ninja-Modern.glb')
    models['poseAsset' if folder == 'out' else folder + 'Pose'] = path + 'Poser.glb'

def digest(data):
    return hashlib.sha256(data).hexdigest()

def encode(obj):
    return json.dumps(obj, ensure_ascii=False, separators=(',', ':')).encode()

def render_parts(path):
    raw = path.read_bytes()
    magic, version, size, length, kind = struct.unpack_from('<4sIII4s', raw)
    assert (magic, version, size, kind) == (b'glTF', 2, len(raw), b'JSON')
    scene = json.loads(raw[20:20+length])
    assert len(scene['buffers']) == 1 and 'uri' not in scene['buffers'][0]
    assert raw[24+length:28+length] == b'BIN\x00'
    binary = memoryview(raw)[28+length:]
    # A rendering view is addressed directly. File offsets and the original
    # container are unnecessary and cannot be left behind in a public pack.
    scene.pop('buffers')
    scene['asset'].pop('generator', None)
    parts = []
    for view in scene['bufferViews']:
        assert view.pop('buffer') == 0
        offset = view.pop('byteOffset', 0)
        part = binary[offset:offset+view['byteLength']]
        assert len(part) == view['byteLength'] and 0 < len(part) <= 16*1024**2
        parts.append(part)
    return [encode(scene), *parts]

def check(root=None):
    catalog = json.loads(manifest.read_bytes())
    volumes = []
    for name in catalog['packs']:
        data = (dest / name).read_bytes()
        assert name == 'v-' + digest(data)[:16] + '.bin'
        volumes.append(memoryview(zlib.decompress(data)))
    assert set(catalog['models']) == models.keys()
    addresses = catalog['views']
    def part(k):
        i, start, size = addresses[k]
        assert 0 <= start < start + size <= len(volumes[i])
        return volumes[i][start:start+size]
    used = set()
    for key, ids in catalog['models'].items():
        used.update(ids)
        scene = json.loads(part(ids[0]).tobytes())
        assert 'buffers' not in scene and len(ids) == 1+len(scene['bufferViews'])
        assert scene['nodes'] and scene['meshes'] and scene['asset']['version'] == '2.0'
        assert all('uri' not in x for x in scene.get('images', []))
        for i, meta in enumerate(scene['bufferViews']):
            assert meta['byteLength'] == len(part(ids[i+1]))
            assert 'buffer' not in meta and 'byteOffset' not in meta
        if root:
            original = render_parts(root / models[key])
            assert all(a == part(k) for a, k in zip(original, ids, strict=True)), key
    assert used == set(range(len(addresses)))
    assert {p.name for p in dest.iterdir()} == set(catalog['packs'])
    print('Verified', len(models), 'render scenes and', len(addresses), 'unique views')

def build(root):
    blocks = []
    usage = defaultdict(set)
    ids = {}
    index = {}
    for key, relative in models.items():
        edition = 'c' if 'out/' in relative or 'Classic/' in relative else 'm' if 'modern/' in relative or 'Modern/' in relative else 'e'
        index[key] = refs = []
        for part in render_parts(root / relative):
            h = digest(part)
            if h not in ids:
                ids[h] = len(blocks)
                blocks.append(part)
            k = ids[h]
            refs.append(k)
            usage[k].add(edition)
    # Keep per-finish and shared buffers independent. A texture larger than
    # the remaining space begins a new volume and never spans two requests.
    packs, groups, addresses = [], {}, []
    for i, part in enumerate(blocks):
        family = ''.join(sorted(usage[i]))
        slot = groups.get(family)
        if slot is None or len(packs[slot])+len(part) > 16*1024**2:
            slot = groups[family] = len(packs)
            packs.append(bytearray())
        addresses.append([slot, len(packs[slot]), len(part)])
        packs[slot].extend(part)
    write_packs(packs, addresses, index, root)

def write_packs(packs, addresses, index, root=None):
    # Keep small compressed banks intact. If a bank exceeds the transfer
    # limit, start its overflow at a complete view so every fetch can
    # still inflate independently. Existing scene and view IDs stay valid.
    files, payloads = [], []
    slot = 0
    while slot < len(packs):
        volume = packs[slot]
        data = zlib.compress(volume, 8)
        if len(data) > MAX_PART_BYTES:
            ends = sorted(start + size for bank, start, size in addresses if bank == slot)
            for cut in reversed(ends[:-1]):
                if cut > MAX_PART_BYTES and cut != ends[0]:
                    continue
                data = zlib.compress(volume[:cut], 8)
                if len(data) <= MAX_PART_BYTES:
                    break
            else:
                raise ValueError(f'First view in bank {slot} exceeds transfer limit')
            for address in addresses:
                if address[0] == slot and address[1] >= cut:
                    address[0] = len(packs)
                    address[1] -= cut
            packs.append(volume[cut:])
        files.append('v-' + digest(data)[:16] + '.bin')
        payloads.append(data)
        slot += 1
    assert len(set(files)) == len(files)
    dest.mkdir(parents=True, exist_ok=True)
    for name, data in zip(files, payloads):
        (dest / name).write_bytes(data)
        print(name, len(data))
    manifest.write_bytes(encode(dict(packs=files, views=addresses, models=index)))
    for old in dest.iterdir():
        if old.name == 'models.json' or (old.suffix == '.bin' and old.name not in files):
            old.unlink()
    check(root)

if __name__ == '__main__':
    if len(sys.argv) == 3 and sys.argv[1] == 'import':
        build(Path(sys.argv[2]))
    elif sys.argv[1:] == ['repack']:
        check()
        catalog = json.loads(manifest.read_bytes())
        packs = [zlib.decompress((dest / name).read_bytes()) for name in catalog['packs']]
        write_packs(packs, catalog['views'], catalog['models'])
    elif len(sys.argv) == 1:
        check()
    else:
        raise SystemExit(__doc__)

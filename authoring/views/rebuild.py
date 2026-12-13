#!/usr/bin/env python3
"""Verify the privately authored views using the site's current geometry.

Run from the repository with locked npm dependencies installed. By default
no files are written. To preview source changes, use --out /tmp/view-test
and pass that private folder to the site's regular packager separately.
Only scene descriptor, buffer-view, and control data come from the packs.
"""
import argparse,base64,gzip,hashlib,json,re,subprocess,sys,zlib
from pathlib import Path
here=Path(__file__).resolve().parent
root=here.parents[1]
views={
 'hips':('Hips','Hips.html'),
 'hands':('Hands','Hands.html'),
 'dragonzord':('Dragon','Dragonzord.html'),
 'studio':('Studio','Thunder-Tiger.html'),
 'special':('Special','Special.html')
}
def content(text,tag):
    marker='<script id="'+tag+'"'
    start=text.index('>',text.index(marker))+1
    return text[start:text.index('</script>',start)]
def packed(dist,key):
    paths=sorted(dist.glob(key+'-*.bin'),key=lambda p:int(p.name.split('-')[1]))
    if not paths:raise FileNotFoundError('Missing '+key+' packs in '+str(dist))
    return gzip.decompress(b''.join(x.read_bytes() for x in paths))
def hip_source(path):
    """Split the private mesh into the same rendering spans the other views use."""
    sys.path.insert(0,str(root))
    from models import render_parts
    data,ranges,ids,seen=bytearray(),[],[],{}
    for part in render_parts(path):
        digest=hashlib.sha256(part).digest()
        if digest not in seen:
            seen[digest]=len(ranges)
            ranges.append((len(data),len(part)))
            data.extend(part)
        ids.append(seen[digest])
    index=json.dumps([{'Master':ids},ranges],separators=(',',':'))
    packed_data=base64.b64encode(zlib.compress(data,9)).decode('ascii')
    return f'<script id="index">{index}</script><script id="data">{packed_data}</script>'.encode()
def rebuild(directory,original,deps):
    studio=directory.name=='Studio'
    entry=directory/('main.js' if studio else 'app.js')
    bundle=subprocess.check_output([deps/'.bin/esbuild',entry,'--bundle','--minify','--format=iife','--legal-comments=inline'],cwd=here)
    source=(directory/('studio.html' if studio else 'viewer.html')).read_text()
    if not studio:source=source.replace('__STYLE__',(directory/'viewer.css').read_text())
    for key,font in [('INTER','@fontsource-variable/inter/files/inter-latin-wght-normal.woff2'),('BARLOW','@fontsource/barlow-condensed/files/barlow-condensed-latin-700-normal.woff2')]:
        source=source.replace('__'+key+'__',base64.b64encode((deps/font).read_bytes()).decode('ascii'))
    source=source.replace('__THUMBS__',(directory/'thumbnails.json').read_text())
    source=source.replace('__MAP__' if studio else '__INDEX__',content(original,'map' if studio else 'index'))
    source=source.replace('__CODE__' if studio else '__BUNDLE__',bundle.decode().replace('</script','<\\/script'))
    if re.search(r'GLTFExporter|model/gltf-binary|window\.(capture|review)|download=|id="download"|\.(glb|gltf)["\']|\b(Save|Export) GLB',source):
        raise ValueError('A download or debug hook is present in '+directory.name)
    source=source.replace('__DATA__',content(original,'data'))
    for dep in ('@fontsource-variable/inter','@fontsource/barlow-condensed','three'):
        source+='\n<!-- '+dep+'\n'+(deps/dep/'LICENSE').read_text().replace('--','- -')+' -->\n'
    return source.encode('utf8')
def main():
    ap=argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--dist',type=Path,default=root/'dist',help='Current site content packs')
    ap.add_argument('--deps',type=Path,default=root/'node_modules',help='Installed build dependencies')
    ap.add_argument('--out',type=Path,help='Optional private preview destination')
    ap.add_argument('--view',choices=views,action='append',help='Rebuild a single view')
    ap.add_argument('--hip-model',type=Path,help='Replace the private master geometry for --view hips --out')
    args=ap.parse_args()
    if args.hip_model and (not args.out or args.view!=['hips']):
        ap.error('--hip-model requires --view hips and --out')
    if args.out:
        if args.dist.resolve() in [args.out.resolve(),*args.out.resolve().parents]:ap.error('Use a private preview folder outside dist')
        args.out.mkdir(parents=True,exist_ok=True)
    failed=False
    for key in args.view or views:
        folder,name=views[key]
        source=hip_source(args.hip_model) if args.hip_model else packed(args.dist,key)
        result=rebuild(here/folder,source.decode('utf8'),args.deps.resolve())
        changed=result!=source
        print(key,'changed' if changed else 'identical',len(result),hashlib.sha256(result).hexdigest(),flush=True)
        if args.out:
            (args.out/name).write_bytes(result)
        elif changed:failed=True
    if failed:raise SystemExit('View source and the current packs differ.')
if __name__=='__main__':main()

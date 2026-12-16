"""Render the saved animation in Eevee. Usage after build.py
blender -b out/Dino-Megazord.blend -P src/review.py -- out 16 final tank
"""
import bpy,sys,os
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parent))
import stage
args=sys.argv[sys.argv.index('--')+1:]
out=Path(args[0]).resolve()
samples=int(args[1])
s=bpy.context.scene
cam=s.camera
cam.animation_data_clear()
cam.data.animation_data_clear()
floor=bpy.data.objects.get('Cove')
roots={o['dino_id']:o for o in s.objects if o.get('dino_id')}
full=set(roots)
modes={
    'final':(624,-14,9,1280,1536,full),
    'tank':(248,41,20,1536,1080,full-{'sword'}),
    'front':(624,0,0,1120,1344,full),
    'side':(624,88,6,1080,1200,full),
    'profile':(248,88,8,1500,900,full-{'sword'}),
    'group':(1,17,23,1536,1080,full-{'sword'}),
    'tri':(1,46,18,1250,870,{'triceratops'}),
    'saber':(1,-46,18,1250,870,{'saber'}),
    'ptera':(1,31,29,1250,870,{'ptera'}),
    'ventral':(1,-24,-27,1250,870,{'ptera'}),
    'trackA':(246,48,34,1250,870,{'triceratops'}),
    'trackB':(246,-48,34,1250,870,{'saber'}),
    'pterachest':(624,8,4,1250,870,{'ptera'}),
}
for key in (args[2:] or ['final','tank','tri','saber','ptera']):
    f,az,el,w,h,keys=modes[key]
    s.frame_set(f)
    s.render.resolution_x,s.render.resolution_y=w,h
    stage.isolate(roots,keys)
    for o in s.objects:
        if key in {'pterachest','ptera','ventral'} and o.name.startswith('Pte_Pod') and o.type=='EMPTY':
            for child in o.children_recursive:child.hide_render=True
    floor.hide_render=el<=0 or key in {'ptera','ventral','pterachest'}
    bpy.context.view_layer.update()
    pts=stage.corners(o for k,r in roots.items() if k in keys for o in r.children_recursive)
    stage.fit(cam,pts,az,el,1.125 if len(keys)>1 else 1.16)
    if samples<=6:w,h=round(w*.54),round(h*.54)
    stage.render(out/(key+'.png'),w,h,samples,floor.hide_render)

"""Fast image tests on the original engineering files."""
from pathlib import Path
import sys,os
base=Path(__file__).resolve().parent;sys.path.insert(0,str(base))
from kit import *
import kit
from mathutils import Vector
def setup():
    s=bpy.context.scene
    s.world=bpy.data.worlds.new('Neutral studio')
    s.world.color=(.40,.41,.45)
    s.render.engine='BLENDER_EEVEE_NEXT';s.eevee.taa_render_samples=3
    s.render.film_transparent=True
    s.render.resolution_percentage=100;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.view_settings.exposure=-.4
    def light(pos,w,size,tint):
        ob=bpy.data.objects.new('Softbox',bpy.data.lights.new('Softbox','AREA'));s.collection.objects.link(ob)
        ob.location=pos;ob.rotation_euler=(Vector((0,0,5))-Vector(pos)).to_track_quat('-Z','Y').to_euler()
        ob.data.energy=w;ob.data.size=size;ob.data.color=tint
    light((-5,-9,13),1850,7,(1,.92,.85)); light((6,4,11),2500,5,(.83,.91,1))
    light((7,-6,4),700,5,(1,.83,.73));light((-5,3,3),700,3,(.71,.78,1))
    ca=bpy.data.objects.new('Portrait',bpy.data.cameras.new('Portrait'));s.collection.objects.link(ca)
    ca.data.type='ORTHO';s.camera=ca
    return s
def render(name,pos,sz=440,ar=.765,target=None,ortho=None,out=None):
    s=bpy.context.scene;cam=s.camera;bpy.context.view_layer.update()
    pts=[o.matrix_world@v.co for o in s.objects if o.type=='MESH' and not o.hide_render for v in o.data.vertices]
    cam.rotation_euler=(-V(pos)).to_track_quat('-Z','Y').to_euler()
    m=cam.rotation_euler.to_matrix()
    pts=[m.transposed()@v for v in pts]
    hi=V(map(max,zip(*pts)));lo=V(map(min,zip(*pts)))
    center=m@((hi+lo)/2) if target is None else V(target)
    cam.location=center+V(pos)*30
    cam.data.ortho_scale=ortho if ortho else 1.087*max(hi.x-lo.x,ar*(hi.y-lo.y))/min(1,ar)
    s.render.resolution_x=sz;s.render.resolution_y=round(sz/ar)
    out=out or base.parent.parent/'tests7'/'thunder'
    s.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
if __name__=='__main__':
    import dragon
    clean();r=dragon.build();setup()
    print('TRIANGLES',stats(r))
    for o in r.children_recursive:
        if o.type!='EMPTY':continue
        o.location+=V(o.get('undocked',(0,0,0)))
        o.rotation_euler.z+=radians(o.get('undocked_spin',0))
        if 'shoulder' in o.name:o.rotation_euler.y=(-1 if o['pivot'][0]>0 else 1)*radians(5.8)
        if 'elbow' in o.name:o.rotation_euler.x=-radians(12.5)
    render('warrior',(.36,-1,.153));render('warrior_back',(.26,1,.15))
    pose(r,1);render('dragon',(1,-.31,.26),1030,2.48);render('dragon_front',(.42,-1,.337),645,1.13)

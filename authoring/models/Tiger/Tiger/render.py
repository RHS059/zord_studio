"""Run after loading a Tiger.blend file. Select -- proof for draft renders."""
import bpy,sys,os
from mathutils import Vector
from pathlib import Path
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
proof='proof' in args
scene=bpy.context.scene
base=Path(bpy.data.filepath).parent
out=base/('draft' if proof else 'proof')
out.mkdir(exist_ok=True)
def aim(o,pos,target):
    o.location=pos
    o.rotation_euler=(Vector(target)-Vector(pos)).to_track_quat('-Z','Y').to_euler()
def light(origin,watts,size,color):
    bpy.ops.object.light_add(type='AREA',location=origin)
    o=bpy.context.object
    aim(o,origin,(0,0,4));o.data.energy=watts;o.data.shape='DISK';o.data.size=size;o.data.color=color
light((6,-9,12),2750,7,(1,.925,.84))
light((-5,7,10),3900,6,(.72,.831,1))
light((-7,-5,3),1200,5,(.76,.897,1))
light((5,1,-3),250,4,(1,.824,.688))
scene.render.engine='BLENDER_EEVEE_NEXT';scene.eevee.taa_render_samples=4 if proof else (8 if "detail" in args else 16)
scene.render.film_transparent=True
scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG';scene.render.image_settings.color_mode='RGBA'
scene.view_settings.exposure=-.97
bpy.ops.object.camera_add()
cam=bpy.context.object
cam.data.type='ORTHO';scene.camera=cam
def render(f,name,pos,sz=720,aspect=1.38,target=None,ortho=None):
    if len(args)>1 and name not in args[1:]:return
    scene.frame_set(f)
    pts=[o.matrix_world@v.co for o in scene.objects if o.type=='MESH' for v in o.data.vertices]
    cy=cam.data
    aim(cam,Vector(pos)*5,(0,0,0))
    m=cam.rotation_euler.to_matrix()
    pts=[m.transposed()@v for v in pts]
    hi=Vector(map(max,zip(*pts)));lo=Vector(map(min,zip(*pts)))
    center=m@((hi+lo)/2) if target is None else Vector(target)
    aim(cam,center+Vector(pos)*15,center)
    cy.ortho_scale=ortho if ortho else 1.106*max(hi.x-lo.x,aspect*(hi.y-lo.y))/min(1.,aspect)
    scene.render.resolution_x=sz if proof else round(sz*2)
    scene.render.resolution_y=round(scene.render.resolution_x/aspect)
    scene.render.filepath=str(out/(name+'.png'))
    bpy.ops.render.render(write_still=True)
render(193,'Crown',(.6,-1,.31),590,1,(0,-1,7.77),4.7)
render(1,'Animal',(1.56,-1,.39),800,1.58)
render(1,'Profile',(-1,0,0),920,1.92)
render(1,'Roof',(-.00001,0,1),510,.497)
render(1,'Bay',(1,-.64,.92),720,1.08,(0,-3.8,4.24),6.1)
render(104,'Lift',(.45,-.51,.67),660,1.17)
render(1,'Headon',(0,-1,.04),520,1)
render(193,'Warrior',(.53,-1,.19),540,.75)
render(193,'Front',(0,-1,.0),520,.70)
render(193,'Rear',(-.45,1,.12),520,.7)
render(193,'Face',(0,-1,.035),560,1.15,(0,-1,8.1),5.2)
for f in range(1,194,12):render(f,'Test%03d'%f,(1,-1,.16),352,1)

# Matched high-angle view of the chest well. The lids withdraw on frame
# 98 before the face drum rises and turns. All shell pieces remain visible.
for f,name in [(1,'Closed'),(98,'Stowed'),(129,'Lifted'),(193,'Raised')]:
    if name not in args[1:]:continue
    scene.frame_set(f)
    target=bpy.data.objects['Thorax'].matrix_world@Vector((0,-.482,1.05))
    render(f,name,(.195,-.349,1.4),510,1.13,target,4.15)

if 'Crouch' in args[1:]:
    from math import radians
    scene.frame_set(193)
    n=bpy.data.objects
    for ob in scene.objects:ob.animation_data_clear()
    for sign,side in [(-1.,'_R'),(1.,'_L')]:
        def angles(name,x,y,z):
            n[name+side].rotation_euler=tuple(map(radians,(x,y,z)))
        angles('Femur',-32,-sign*2,sign*1)
        n['Femur'+side].location.x+=sign*.149
        n['Femur'+side].location.z-=.079
        n['Shoulder'+side].location.x+=sign*.056
        n['Shin'+side].rotation_euler=n['Femur'+side].rotation_euler.to_quaternion().inverted().to_euler()
        q=n['Femur'+side].rotation_euler.to_quaternion()@n['Shin'+side].rotation_euler.to_quaternion()
        n['Ankle'+side].rotation_euler=q.inverted().to_euler()
        angles('Shoulder',-47,-sign*26,0)
        n['Pauldron'+side].rotation_euler=n['Shoulder'+side].rotation_euler.to_quaternion().inverted().to_euler()
        angles('Elbow',-35,0,0)
    def soles():
        bpy.context.view_layer.update()
        return [min((o.matrix_world@v.co).z for o in scene.objects if o.type=='MESH'
            and o.parent and o.parent.name.endswith(side) and o.parent.name.startswith(
            ('Ankle','HindPad','HockSlide','HockSleeve','Shin')) for v in o.data.vertices)
            for side in ('_L','_R')]
    n['Tiger'].location.z-=min(soles())
    print('Crouch sole heights',soles())
    assert max(abs(h) for h in soles())<1.e-4
    render(193,'Crouch',(.781,-1,.108),630,1.05)

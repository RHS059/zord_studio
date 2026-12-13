"""Handoff from animated machine components to manual combined controls.
All controls act in object mode. Scrubbing back restores the individual craft.
"""
from kit import *

def install(scene):
    scene.frame_set(361)
    c=bpy.data.collections.new('00   /   Pose Thunder    •    f 347 +')
    rig=bpy.data.collections.new('06   /   Internal mount offsets')
    scene.collection.children.link(c)
    scene.collection.children.link(rig)
    links={}
    def control(name,pos,parent=None,r=.56,color=(1,.72,.11,1)):
        obj=bpy.data.objects.new('POSE  /  '+name,None)
        obj.empty_display_type='SPHERE' if parent else 'CIRCLE'
        obj.empty_display_size=r;obj.color=color
        obj.show_in_front=True
        c.objects.link(obj)
        obj['pivot']=tuple(map(float,pos))
        obj.parent=parent
        obj.location=V(pos)-V(parent['pivot']) if parent else V(pos)
        return obj
    def fit(target,handle):
        obj=bpy.data.objects.get(target) if isinstance(target,str) else target
        if not obj:return
        off=bpy.data.objects.new('Seat  /  '+obj.name,None)
        rig.objects.link(off)
        off.parent=handle;off.location=obj.matrix_world.translation-V(handle['pivot'])
        if obj.name.startswith(('Dragon • shoulder','Dragon • elbow','Dragon • paired elbow','Lion • Gauntlet','Lion • Paw','Wrist_')):
            off.rotation_euler=obj.matrix_world.to_euler()
        off.empty_display_size=.01;off.hide_set(True)
        links[obj]=off
    base=control('Master',(0,0,0),r=2.7)
    hips=control('Hips',(0,0,5.67),base,1.4)
    spine=control('Upper body',(0,0,6.18),hips,1.03)
    head=control('Helmet',(0,0,8.317),spine,.87)
    fit('Dragon',spine);fit('Lion',spine);fit('Firebird',hips)
    fit('Lion • Chin',hips)
    fit('Dragon • Warrior helm',head);fit('Lion • Crown',head)
    for s,tag in [(-1,'R'),(1,'L')]:
        red=(.9,.14,.095,1);blue=(.12,.49,1.,1)
        sideColor=red if s<0 else blue
        def limb(key):
            return next(o for o in parts['Dragon'].children_recursive if o.type=='EMPTY' and o.name.startswith('Dragon • '+key) and o['pivot'][0]*s>0)
        arm=control('Shoulder.'+tag,(s*2.012,0,7.64),spine,.77,sideColor)
        axis=V((s*2.012,0,7.64))
        def dock(x,z):
            return Matrix.Rotation(radians(-s*11.6),3,'Y')@(V((s*x,0,z))-axis)+axis
        elbow=control('Elbow.'+tag,dock(2.217,6.762),arm,.66,sideColor)
        hip=control('Hip.'+tag,(s*.97,0,5.27),hips,.65,sideColor)
        knee=control('Knee.'+tag,(s*.97,0,3.921),hip,.69,sideColor)
        fit(limb('shoulder'),arm);fit(limb('elbow'),elbow);fit(limb('paired elbow'),elbow)
        fit('Lion • Gauntlet '+str(s),elbow);fit('Lion • Paw '+str(s),arm)
        wrist=control('Wrist.'+tag,dock(2.195,4.421),elbow,.39,sideColor)
        fit('Wrist_'+tag,wrist)
        if modern:
            # A hidden carrier handles the collective grip. The independent
            # controls remain unkeyed for per-finger posing and animation.
            wrist['Open hand']=0.
            wrist.id_properties_ui('Open hand').update(min=0.,max=1.,description='Uncurl the five digits. The individual handles remain additive.')
            def add_digit(target,handle,anchor):
                if target.type!='EMPTY':return
                if target.get('stage')=='finger':
                    axis=V(target['joint_axis'])
                    pos=V(target['pivot'])
                    relative=pos-anchor
                    carrier=bpy.data.objects.new('Grip  /  '+target.name,None)
                    rig.objects.link(carrier)
                    carrier['pivot']=tuple(pos)
                    carrier.parent=handle
                    carrier.location=relative
                    carrier.empty_display_size=.008
                    carrier.hide_set(True)
                    for i,sign in enumerate(axis):
                        if abs(sign)<.000001:continue
                        fc=carrier.driver_add('rotation_euler',i)
                        driver=fc.driver
                        v=driver.variables.new();v.name='opening';v.type='SINGLE_PROP'
                        v.targets[0].id=wrist;v.targets[0].data_path='["Open hand"]'
                        start=sign*radians(target['angle_Fist'])
                        delta=sign*radians(target['angle_Open']-target['angle_Fist'])
                        driver.expression=f'{start:.12f} + opening * {delta:.12f}'
                    label=target.name.split('Fist ')[-1].split('.')[0]+'.'+tag
                    handle=control(label,pos,carrier,.067,sideColor)
                    handle.lock_location=(True,True,True)
                    handle.lock_scale=(True,True,True)
                    handle.lock_rotation=tuple(abs(a)<1e-5 for a in axis)
                    # Posed carriers are expressed in local coordinates.
                    # The final socket is coaxial, without a world offset.
                    fit(target,handle)
                    links[target].location=(0,0,0)
                    anchor=pos
                for child in target.children:add_digit(child,handle,anchor)
            socket=bpy.data.objects['Wrist_'+tag]
            add_digit(socket,links[socket],V(socket['pivot']))
        fit(limb('hip'),hip);fit(limb('knee'),knee)
        boot='Unicorn' if s<0 else 'Griffin'
        ankle=control('Ankle.'+tag,(s*.97,0,.92),knee,.68,sideColor)
        fit(boot,ankle);fit(boot+' • raise chassis',knee)
    for obj,off in links.items():
        con=obj.constraints.new('COPY_TRANSFORMS')
        con.name='Dock to frame'
        con.target=off
        con.influence=0
        con.keyframe_insert('influence',frame=345)
        con.influence=1
        con.keyframe_insert('influence',frame=347)
    scene.timeline_markers.new('Object controls active',frame=347)
    for obj in list(scene.objects):
        if obj.type=='EMPTY' and obj.get('rest') is not None:obj.hide_set(True)
    scene.frame_set(361)
    return links

def camera(scene):
    # Frame the silhouette throughout deployment. The camera push in begins once
    # the Red Dragon has retracted and all five assemblies approach the center.
    cam=scene.camera;cam.data.type='ORTHO'
    scene.render.resolution_x=1440;scene.render.resolution_y=1080
    for f,angle,elev,look,span in [
        (1,15,9,(.91,0,5.46),22.7),
        (46,18,8,(.92,0,5.5),23),
        (100,25,9,(2.53,0,5.64),22.18),
        (147,24,10,(2.3,0,5.79),20.77),
        (187,13,10,(1.83,0,5.42),19.63),
        (227,-6,11,(1.95,0,5.14),16.83),
        (259,-15,10,(.67,0,5.11),16.02),
        (288,-9,7,(0,0,5.19),16.06),
        (311,0,5,(0,0,6.28),18.77),
        (329,7,4,(0,0,6.21),18.86),
        (350,14,6,(0,0,5.01),15.24),
        (361,17,7,(0,0,5.01),15.09)]:
        ray=V((sin(radians(angle)),-cos(radians(angle)),tan(radians(elev)))).normalized()
        cam.location=V(look)+ray*27
        cam.rotation_euler=(-ray).to_track_quat('-Z','Y').to_euler()
        cam.data.ortho_scale=span
        for path in ['location','rotation_euler']:cam.keyframe_insert(path,frame=f)
        cam.data.keyframe_insert('ortho_scale',frame=f)
    scene.frame_set(361)
    for area in bpy.context.screen.areas:
        if area.type=='VIEW_3D':
            view=area.spaces.active
            view.overlay.show_overlays=False
            view.shading.color_type='MATERIAL'
            view.shading.studio_light='paint.sl'
            view.region_3d.view_location=(0,0,5)
            view.region_3d.view_distance=16
            view.region_3d.view_rotation=cam.rotation_euler.to_quaternion()
            view.region_3d.view_perspective='ORTHO'

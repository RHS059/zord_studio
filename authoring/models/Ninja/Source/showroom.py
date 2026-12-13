from kit import *
from motion import *
from studio import *

INTRO=LEAD
POSE_AT=LAST+15

def track(s):
    """Render-only seams travel under the stationary formation, then fade."""
    floor=bpy.data.objects.get('Studio floor • render only')
    if not floor:return
    mat=floor.data.materials[0];tree=mat.node_tree
    nodes=tree.nodes;link=tree.links.new
    def node(kind,x,y,label):
        obj=nodes.new('ShaderNode'+kind)
        obj.location=(x,y);obj.label=label
        return obj
    def mathnode(op,a,b,x,y):
        n=node('Math',x,y,op.replace('_',' ').title())
        n.operation=op
        for item,sock in zip([a,b],n.inputs):
            if isinstance(item,(float,int)):sock.default_value=item
            else:link(item,sock)
        return n.outputs[0]
    geo=node('NewGeometry',-1390,180,'World position')
    xyz=node('SeparateXYZ',-1180,180,'Travel axes')
    link(geo.outputs['Position'],xyz.inputs[0])
    travel=node('Value',-1180,-75,'Ground travel').outputs[0]
    for f in [1,*range(INTRO+1,INTRO+26,2)]:
        travel.default_value=distance(f)
        travel.keyframe_insert(data_path='default_value',frame=f)
    longitudinal=mathnode('SUBTRACT',xyz.outputs['Y'],travel,-985,-20)
    # A low-contrast grid has exactly the same velocity as the foot plants.
    run=mathnode('PINGPONG',longitudinal,1.25,-805,-75)
    lane=mathnode('PINGPONG',xyz.outputs['X'],1.95,-805,150)
    edge=mathnode('MINIMUM',run,lane,-615,135)
    falloff=mathnode('MULTIPLY',edge,33,-425,135)
    seam=mathnode('SUBTRACT',1,falloff,-235,135);seam.node.use_clamp=True
    opacity=node('Value',-235,-70,'Fade to studio').outputs[0]
    for f,val in [(1,.72),(INTRO+5,.72),(INTRO+25,0)]:
        opacity.default_value=val
        opacity.keyframe_insert(data_path='default_value',frame=f)
    for curve in tree.animation_data.action.fcurves:
        for key in curve.keyframe_points:key.interpolation='LINEAR'
    alpha=mathnode('MULTIPLY',seam,opacity,-40,135)
    tile=nodes.get('Principled BSDF');tile.location=(-50,-145)
    gap=node('BsdfDiffuse',235,-195,'Recess')
    gap.inputs['Color'].default_value=(.22,.245,.285,1)
    mix=node('MixShader',450,115,'Track seams')
    link(alpha,mix.inputs[0]);link(tile.outputs[0],mix.inputs[1]);link(gap.outputs[0],mix.inputs[2])
    out=nodes.get('Material Output');out.location=(645,115)
    link(mix.outputs[0],out.inputs['Surface'])

def ground(s):
    me=bpy.data.meshes.new('Photographic sweep')
    me.from_pydata([(-140,-140,-.008),(140,-140,-.008),(140,140,-.008),(-140,140,-.008)],[],[(0,1,2,3)])
    ob=bpy.data.objects.new('Studio floor • render only',me)
    s.camera.users_collection[0].objects.link(ob)
    m=bpy.data.materials.new('Porcelain cyclorama');m.use_nodes=True
    n=m.node_tree.nodes;ln=m.node_tree.links
    bs=n.get('Principled BSDF')
    bs.inputs['Base Color'].default_value=(.60,.628,.691,1)
    bs.inputs['Roughness'].default_value=.84
    bs.inputs['Emission Color'].default_value=(.29,.31,.36,1)
    bs.inputs['Emission Strength'].default_value=1.0
    me.materials.append(m)
    ob.hide_select=True;ob.hide_set(True)
    ob.visible_glossy=False;ob.visible_diffuse=False
    return ob
def basics(s):
    setup(s,48)
    ground(s)
    for ob in s.camera.users_collection[0].objects:ob.hide_set(True)
    s.camera.data.lens=76
    s.camera.data.passepartout_alpha=1
    s.render.filepath='//frames/ninja-'
    s.render.image_settings.color_mode='RGB'
    s.render.use_file_extension=True
    s.render.film_transparent=False
    s.render.use_persistent_data=True
def view(s,height=4.75,dist=15.3,ray=(.38,-1,.167)):
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='VIEW_3D':
                v3=area.spaces.active
                v3.region_3d.view_distance=dist
                v3.region_3d.view_location=(0,0,height)
                v3.region_3d.view_rotation=(-V(ray)).to_track_quat('-Z','Y')
                v3.region_3d.view_perspective='ORTHO'
                v3.overlay.show_overlays=False
                v3.shading.type='SOLID';v3.shading.light='STUDIO'
                v3.shading.studio_light='paint.sl'
                v3.shading.color_type='MATERIAL'
                v3.shading.show_cavity=True;v3.shading.cavity_type='WORLD'
                v3.shading.curvature_ridge_factor=1.25
                v3.shading.show_specular_highlight=True
                v3.shading.cavity_ridge_factor=.6;v3.shading.cavity_valley_factor=1.1
                v3.shading.background_type='VIEWPORT'
                v3.shading.background_color=(.19,.20,.225)
                v3.clip_end=1000
    s.display.matcap_ssao_distance=.10
    s.display.matcap_ssao_samples=16
def shot(s):
    c=s.camera
    track(s)
    # The charge crosses the lens from the Ape side to the Wolf side.
    # Braking settles into the fixed assembly origin before the torso rises.
    intro=[
        (1,(0,.36,2.59),(-.65,-1,.46),18.6),
        (31,(0,.45,2.58),(-.36,-1,.275),18.29),
        (63,(0,.41,2.57),(.05,-1,.181),17.9),
        (91,(0,.38,2.59),(.43,-1,.307),18.3),
        (109,(0,.24,2.63),(.38,-1,.352),18.25),
        (121,(0,0,2.8),(.20,-1,.294),18.13)]
    assembly=[
        (40,(0,0,3.7),(.018,-1,.254),18.08),(75,(0,0,5.14),(-.405,-1,.203),19.65),
        (106,(0,0,5.65),(-.287,-1,.255),20.04),
        (130,(0,0,5.57),(.01,-1,.23),19.76),(182,(0,0,5.55),(-.32,-1,.12),19.65),
        (213,(0,0,5.56),(-.07,-1,.085),19.5),(230,(0,0,5.48),(.12,-1,.1),18.97),
        (253,(0,0,4.76),(.35,-1,.16),17.45),(265,(0,0,4.76),(.49,-1,.182),17.25)]
    for f,at,ray,sz in intro+[(INTRO+f,*key) for f,*key in assembly]:
        aim(s,at,ray,sz,1680,1120)
        c.keyframe_insert(data_path='location',frame=f)
        c.keyframe_insert(data_path='rotation_euler',frame=f)
        c.data.keyframe_insert(data_path='ortho_scale',frame=f)
def still(s,f,ray,at,sz,w,h,samples,path):
    s.frame_set(f);aim(s,at,ray,sz,w,h);s.eevee.taa_render_samples=samples;s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGB';snap(s,path)
def board(s,rig,quality=False):
    for obj in bpy.context.scene.objects:
        if obj.type=='MESH' and obj.parent:obj.hide_render=True
    for n,root in parts.items():
        for child in root.children_recursive:
            if child.type=='MESH' and child.parent not in rig.gloves.values():child.hide_render=False
        s.frame_set(INTRO+25)
        root.location=rig.base[n][0]
        root.rotation_quaternion=rig.base[n][1]
        bpy.context.view_layer.update()
        # Reposition lights for the individual unit, fixed camera scale per object.
        ray={'Ape':(.53,-1,.2),'Bear':(.92,-1,.37),'Frog':(.81,-1,.32),'Crane':(.84,-1,.45),'Wolf':(1.39,-1,.45)}[n]
        frame(s,root,ray,900 if quality else 640,850 if quality else 595)
        s.eevee.taa_render_samples=24 if quality else 8
        snap(s,'tests/Unit-'+n+'.png')
        for child in root.children_recursive:
            if child.type=='MESH':child.hide_render=True
    for obj in bpy.context.scene.objects:
        if obj.type=='MESH' and obj.parent:obj.hide_render=False
    s.frame_set(LAST)

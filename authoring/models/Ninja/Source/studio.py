from kit import *
from pathlib import Path
def setup(s,samples=5):
    s.render.engine='BLENDER_EEVEE_NEXT'
    s.eevee.taa_render_samples=samples
    s.render.resolution_percentage=100
    s.render.image_settings.file_format='PNG';s.render.image_settings.color_mode='RGBA'
    s.view_settings.view_transform='Khronos PBR Neutral'
    s.view_settings.look='None'
    world=s.world=bpy.data.worlds.new('Softbox studio')
    world.use_nodes=True
    w=world.node_tree
    bg=w.nodes['Background']
    # Neutral fill keeps the studio portable
    bg.inputs[0].default_value=(.55,.59,.67,1)
    bg.inputs[1].default_value=.74
    world.cycles.sampling_method='NONE'
    path=w.nodes.new('ShaderNodeLightPath');path.location=(-260,-260)
    mix=w.nodes.new('ShaderNodeMixShader');mix.location=(320,210)
    cam=w.nodes.new('ShaderNodeBackground');cam.location=(25,-80);cam.inputs[0].default_value=(.91,.94,1,1)
    w.nodes['World Output'].location=(580,240)
    w.links.new(path.outputs[0],mix.inputs[0]);w.links.new(bg.outputs[0],mix.inputs[1]);w.links.new(cam.outputs[0],mix.inputs[2])
    w.links.new(mix.outputs[0],w.nodes['World Output'].inputs[0])
    coll=bpy.data.collections.new('Studio');s.collection.children.link(coll)
    def soft(name,loc,energy,size,h,col):
        l=bpy.data.lights.new(name,'AREA');l.shape='RECTANGLE';l.size=size;l.size_y=h;l.energy=energy;l.color=col
        o=bpy.data.objects.new(name,l);coll.objects.link(o);o.location=loc;o.rotation_euler=(V((0,0,5))-V(loc)).to_track_quat('-Z','Y').to_euler()
    soft('Key',(-6,-7,13),980,5,6,(1,.94,.85));soft('Strip',(6,-3,7),475,2,9,(.84,.9,1))
    soft('Rim',(2,4,13),1500,5,3,(.88,.94,1));soft('Bounce',(-3,-6,1),155,3,5,(1,.94,.88))
    c=bpy.data.cameras.new('Product');o=bpy.data.objects.new('Product',c);coll.objects.link(o);s.camera=o;c.type='ORTHO'
    return o
def aim(s,at,ray,size,w,h):
    o=s.camera;o.location=V(at)+V(ray).normalized()*33
    o.rotation_euler=(-V(ray)).to_track_quat('-Z','Y').to_euler();o.data.ortho_scale=size
    s.render.resolution_x=w;s.render.resolution_y=h
def snap(s,f):
    s.render.filepath=os.path.abspath(f);bpy.ops.render.render(write_still=True)
def frame(s,root,ray=(.55,-1,.25),w=650,h=650):
    rot=(-V(ray)).to_track_quat('-Z','Y')
    ps=[rot.inverted()@(o.matrix_world@v.co) for o in root.children_recursive if o.type=='MESH' and not o.hide_render for v in o.data.vertices]
    lo=V(tuple(map(min,zip(*ps))));hi=V(tuple(map(max,zip(*ps))))
    scale=max((hi-lo).x/w,(hi-lo).y/h)*max(w,h)*1.115
    aim(s,rot@((lo+hi)*.5),ray,scale,w,h)

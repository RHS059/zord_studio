"""Editable dual-take Blender source, with movable, named rigid castings."""
from rig import *

def save(path,clips):
 sc=bpy.context.scene
 sc.name='Dragonzord'
 sc.frame_start=1
 sc.frame_end=631
 sc.render.fps=30
 sc.render.fps_base=1
 sc.render.engine='BLENDER_EEVEE_NEXT'
 sc.eevee.taa_render_samples=16
 sc.render.resolution_percentage=100
 sc.render.resolution_x=1600
 sc.render.resolution_y=1440
 sc.view_settings.look='AgX - Medium High Contrast'
 sc.world=bpy.data.worlds.new('Gray studio')
 sc.world.color=(.21,.239,.291)
 for frame,label in ((1,'Fighting • start'),(32,'Open waist'),(91,'Retract'),(151,'Lower jaw'),(192,'Face seated'),(211,'Dock'),(301,'Fighting • end'),
                     (331,'Mega • start'),(362,'Open waist'),(421,'Retract'),(481,'Open frame'),(541,'Dock'),(631,'Mega • end')):
  sc.timeline_markers.new(label,frame=frame)
 initial=pose('Dragonzord',0)
 for o,(pos,q) in initial.items():
  o.location=pos
  o.rotation_quaternion=q
  for name in ('range','animal_rotation','slide'):
   if name in o:del o[name]
  action=None
  for k,field in enumerate(('location','rotation_quaternion')):
   fc=clips['Fighting'][o][k]
   mc=clips['Mega'][o][k]
   if not (fc or mc): continue
   rest=initial[o][k]
   chart=list(fc if fc else [(1,rest),(301,rest)])
   chart+=[(330,chart[-1][1])]
   chart+=[(330+frame,val) for frame,val in (mc or [(1,rest),(301,rest)])]
   for axis in range(len(rest)):
    if all(abs(v[axis]-rest[axis])<1e-7 for _,v in chart):continue
    if action is None:
     action=bpy.data.actions.new('Fighting + Mega • '+o.name)
     o.animation_data_create()
     o.animation_data.action=action
    curve=action.fcurves.new(field,index=axis)
    pts=curve.keyframe_points
    pts.add(len(chart))
    pts.foreach_set('co',[q for f,v in chart for q in (float(f),float(v[axis]))])
    for kf in pts:kf.interpolation='CONSTANT' if int(kf.co.x)==330 else 'LINEAR'
    curve.update()
 # The position of the rig at origin is constant across both takes.
 c=bpy.data.collections.new('Studio')
 sc.collection.children.link(c)
 look=V((.55,.19,6.47))
 def direct(data,pos):
  o=bpy.data.objects.new(data.name,data)
  c.objects.link(o)
  o.location=pos
  o.rotation_euler=(look-V(pos)).to_track_quat('-Z','Y').to_euler()
  return o
 lens=bpy.data.cameras.new('Full figure')
 lens.lens=53
 sc.camera=direct(lens,(12.31,-23.34,11.26))
 for group,pos,value,wd,ht,rgb in [
 ('Main',(-6,-7,12),1850,6,8,(1,.93,.83)),
 ('Bounce',(7,-9,6),1420,4,9,(.78,.87,1)),
 ('Backlight',(-7,3,10),1620,5,9,(.63,.81,1)),
 ('Top strip',(3,3,14),2220,3,8,(1,.87,.72))]:
  l=bpy.data.lights.new(group,'AREA')
  l.shape='RECTANGLE'
  l.energy=value
  l.size=wd
  l.size_y=ht
  l.color=rgb
  direct(l,pos)
 sc.frame_set(1)
 bpy.context.view_layer.update()
 for a in bpy.context.screen.areas:
  if a.type=='VIEW_3D':
   space=a.spaces.active
   space.overlay.show_extras=False
   space.overlay.show_relationship_lines=False
   space.overlay.show_floor=False
   space.overlay.show_axis_x=False
   space.overlay.show_axis_y=False
   space.overlay.show_cursor=False
   space.region_3d.view_location=(0,.6,5)
   space.region_3d.view_distance=16.4
   space.region_3d.view_rotation=(V((0,.6,5))-V((10,-19,9))).to_track_quat('-Z','Y')
   space.shading.type='SOLID'
   space.shading.studio_light='paint.sl'
   space.shading.color_type='MATERIAL'
   space.shading.show_cavity=True
   space.shading.cavity_type='BOTH'
   space.shading.show_specular_highlight=True
 bpy.context.preferences.filepaths.save_version=0
 bpy.ops.wm.save_as_mainfile(filepath=str(path/'Dragonzord.blend'),compress=True)

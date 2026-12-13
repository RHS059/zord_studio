from pathlib import Path
p=Path(__file__).resolve().parent
src=(p.parent/'Tiger'/'render.py').read_text()
exec(src.split("render(193,'Crown'")[0])
scene.world=bpy.data.worlds.new('White room')
scene.world.color=(.69,.74,.86);scene.eevee.taa_render_samples=4 if proof else 8;scene.view_settings.look='AgX - Medium High Contrast'
render(1,'Front',(0,-1,.01),580,.82)
render(1,'Back',(0,1,.008),550,.84)
render(1,'Hero',(.53,-1,.147),640,.84)
render(1,'Head',(.35,-1,.047),590,1.22,(0,-.41,10.107),3.28)
render(1,'Arm',(-1,-.18,.11),450,.68)

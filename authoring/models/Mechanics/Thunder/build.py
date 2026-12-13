"""Blender 4.3+. Run with -- Classic or -- Modern.
Modern also produces the same machine in the glossy Enamel livery.
"""
import sys,os,importlib,math
from pathlib import Path
base=Path(__file__).resolve().parent
sys.path.insert(0,str(base))
import kit,glb,proof,surfaces,redmotion
from kit import *
from mathutils import Quaternion
import numpy as np
END=361
skin='Modern' if modern else 'Classic'
out=base/skin
if 'test' in sys.argv:out=base.parent.parent/'tests7'/'thunder'/skin
rawPalette=kit.pal.copy()
class Enamel:
    """Do not overwrite the UV charts from the field armor."""
    EMISSIVE=(.21,.006,.013)
    @staticmethod
    def textures(key):
        if key in ('void','emerald'):return {}
        coat,metal,rough=rawPalette[key.partition(' • ')[0]]
        rgb=list(bytes.fromhex(coat))
        def flat(pixel):return surfaces.png(np.tile(pixel,(4,4,1)))
        result={'Color':flat(rgb),'Roughness and metal':flat([255,round(rough*255),round(metal*255*.91)])}
        if key.endswith(' • plating'):result['Normal']=flat([128,128,255])
        return result

def make():
    clean()
    if modern:
        kit.pal.update(surfaces.PALETTE)
        surfaces.PALETTE.update(kit.pal)
        kit.surface_artist=surfaces
    for mod in ('dragon','boots','firebird','lion'):
        if 'test' in sys.argv and not (base/(mod+'.py')).is_file():continue
        module=importlib.import_module(mod)
        if 'test' in sys.argv and not hasattr(module,'build'):continue
        module.build()
    import detail
    detail.build()
    bpy.context.view_layer.update()
    if modern and 'draft' not in sys.argv:surfaces.finish()
    # Retain a separately editable mesh for each casting in the blend file.
    # The GLB exporter batches the same castings by moving hinge and material.
    for name,p in parts.items():
        print('PART',name,stats(p),flush=True)
    return proof.setup()

def descendants(root):
    yield root
    for ob in root.children:
        if ob.type=='EMPTY':yield from descendants(ob)
def capture(groups):
    return {j:(j.location.copy(),j.rotation_euler.to_quaternion()) for j in groups}
def ease(x):
    x=min(1,max(x,0));return x*x*(3-2*x)
def ramp(t,a,b):return ease((t-a)/(b-a))
def arc(t,a,b):return sin(pi*ramp(t,a,b))
def station(root):
    lo,hi=bounds(root.children_recursive)
    return V((-(hi.x+lo.x)/2,-(hi.y+lo.y)/2,-lo.z))

def timeline(groups,formation):
    # Time is in seconds; each stage latches before the next stage arrives.
    periods=dict(Dragon=(.91,4.45),Unicorn=(3.88,5.39),Griffin=(4.01,5.53),Firebird=(6.72,8.12),Lion=(7.85,11.42))
    samples={j:[[],[]] for j in groups}
    sets={p:list(descendants(p)) for p in parts.values()}
    dragon=redmotion.Rig(sets[parts['Dragon']])
    for frame in range(1,END+1):
        t=(frame-1)/30
        for n,p in parts.items():
            a,b=periods[n]
            step=(t-a)/(b-a)
            if n=='Dragon':
                motions=dragon.pose(step,ramp(t,4.55,5.47),ramp(t,4.57,5.46))
            for j in sets[p]:
                f=1-ramp(step,*j['range'])
                loc=V(j['rest'])+f*V(j['slide'])
                ang=V(j['animal_rotation'])*f+V(j.get('bind_pose',(0,0,0)))
                if j.name.startswith('Lion • Paw '):
                    # Keep the two shield prongs outside the opposing
                    # tracks as the legs roll through a half-turn.
                    loc.x+=float(j.name.split()[-1])*(1.48*arc(step,.16,.72)+1.8*ramp(step,.29,.53)*(1-ramp(step,.764,.872)))
                if j.name.startswith('Lion • Gauntlet'):
                    # Hands enter the open bore on axis from below, never
                    # through a sidewall or a belt wing.
                    sign=float(j.name.split()[-1])
                    travel=2.54*ramp(t,8.51,9.243)*(1-ramp(t,10.535,11.29))
                    loc.z-=travel*cos(radians(11.6))
                    loc.x+=travel*sin(radians(11.6))*sign
                if n=='Dragon':
                    loc,q=motions[j]
                    ang=q.to_euler('XYZ')
                    if j['stage']=='shoulder':
                        # Hold both fists outside the folding Firebird primaries.
                        ang.y-=radians(j['side']*25)*ramp(t,6.49,7.48)*(1-ramp(t,8.25,9.18))
                if j is p:
                    if n=='Dragon':
                        fly=1-ramp(t,.76,4.5)
                        loc+=formation[n]*fly+V((0,0,.39*arc(t,1.32,2.93)))
                        ang.z+=radians(-10)*fly
                        loc.z+=3.82*ramp(t,1.83,3.96)*(1-ramp(t,5.49,6.97))
                        loc.z+=.077*arc(t,6.95,7.34)
                    elif n in ('Unicorn','Griffin'):
                        lag=.14 if n=='Griffin' else 0
                        loc+=formation[n]*(1-ramp(t,3.4+lag,5.43+lag))
                        loc.z+=.76*arc(t,3.91+lag,5.39+lag)
                        if n=='Griffin':
                            # Approach from ahead of the ankle, then slide
                            # back into the original boot seat after clearance.
                            loc.y-=1.18*ramp(t,4.25,4.68)*(1-ramp(t,4.80,5.35))
                        ang.z+=radians(14 if n=='Griffin' else -17)*(1-ramp(t,3.76+lag,5.36+lag))
                    elif n=='Firebird':
                        loc+=formation[n]*(1-ramp(t,4.54,7.5))
                        loc.y+=3.3*arc(t,4.72,7.5)
                        # Wait behind the raised hatch until the neck is clear.
                        loc.y+=2.41*ramp(t,5.21,6.55)*(1-ramp(t,7.42,7.96))
                        glide=1-ramp(t,4.59,6.78)
                        ang.x+=radians(22)*glide
                        ang.y-=radians(14)*glide
                        loc.z+=.293*sin(t*1.9)*glide
                        loc.z+=1.2*arc(t,5.71,7.5)-.217*arc(t,7.44,8.13)
                    elif n=='Lion':
                        ang.x=j['animal_rotation'][0]*(1-ramp(t,7.85,9.18))
                        drift=1-ramp(t,6.71,10.49)
                        approach=formation[n]*drift
                        approach.x=formation[n].x*(1-ramp(t,6.71,9.61))
                        approach.z=formation[n].z*(1-ramp(t,6.71,9.63))
                        loc+=approach
                        loc.y-=3.6*arc(t,6.81,10.49)
                        loc.z+=2.47*arc(t,7.14,9.54)
                        ang.z+=radians(-17)*(1-ramp(t,6.65,8.77))
                if j.name.startswith('Lion • Crown'):
                    loc.z+=2.37*ramp(t,7.87,8.62)*(1-ramp(t,10.97,11.45))
                q=Euler(tuple(ang),'XYZ').to_quaternion()
                old=samples[j][1]
                if old and old[-1][1].dot(q)<0:q.negate()
                samples[j][0].append((frame,loc))
                samples[j][1].append((frame,q))
    def reduce(track):
        output=[]
        def diff(a,b):return max(abs(i-j) for i,j in zip(a[1],b[1]))>2e-6
        for i,P in enumerate(track):
            if i in (0,len(track)-1) or diff(P,track[i+1]) or diff(P,track[i-1]):output.append(P)
        return output if len(output)>2 or diff(*output) else []
    return {j:[reduce(z) for z in data] for j,data in samples.items()}

def keyframes(scene,samples):
    scene.frame_start=1;scene.frame_end=END;scene.render.fps=30
    for time,label in [(0,'Five Thunderzords'),(1,'Red Dragon deploys'),(4.43,'Warrior'),(5.62,'Unicorn + Griffin'),(6.95,'Frame dock'),(8.19,'Firebird'),(10.5,'Lion'),(11.42,'Crown'),(12,'Thunder Megazord')]:
        scene.timeline_markers.new(label,frame=1+round(time*30))
    for j,(pos,rot) in samples.items():
        j.rotation_mode='QUATERNION'
        if not (pos or rot):continue
        ac=bpy.data.actions.new('Combine / '+j.name)
        j.animation_data_create().action=ac
        for key,data,d in [('location',pos,3),('rotation_quaternion',rot,4)]:
            if not data:continue
            for i in range(d):
                fc=ac.fcurves.new(data_path=key,index=i)
                fc.keyframe_points.add(len(data))
                fc.keyframe_points.foreach_set('co',[v for f,value in data for v in (f,value[i])])
                for p in fc.keyframe_points:p.interpolation='LINEAR'
                fc.update()
    scene.frame_set(END)

def export(path,groups,poses,meshes,animation=None):
    model=glb.Model()
    model.build(groups,poses,meshes,animation)
    path.parent.mkdir(exist_ok=True,parents=True)
    if path.name=='Dragon-Warrior.glb':model.doc['animations'][0]['name']='Dragon to Warrior'
    model.write(path)
    return model.count

def generate():
    scene=make()
    groups=[j for p in parts.values() for j in descendants(p)]
    meshes,polys,tris=glb.collect(groups)
    final=capture(groups)
    formation={};singles={}
    staging={'Dragon':(0,3.,5.2),'Lion':(6,-2,0),'Unicorn':(-5.,-2.3,0),'Griffin':(0,-2.8,0),'Firebird':(7.03,.61,6.432)}
    for name,p in parts.items():
        if name=='Dragon':
            formation[name]=V((-.86,1.11,1.58))
            continue
        jlist=list(descendants(p));pose(p,1.)
        shift=station(p)
        formation[name]=shift+V(staging[name])
        p.location+=shift
        singles[name]=(jlist,capture(jlist))
        pose(p,0.)
    # Build the self-contained reel in the very same frame as its static endpoints.
    solo=list(descendants(parts['Dragon']))
    reel=redmotion.Rig(solo)
    # The default assembled GLB opens on the last frame, including the seated hatch.
    final.update(reel.pose(1.,1.,1.))
    clips={j:([],[]) for j in solo}
    def center(mot):
        for j,(l,q) in mot.items():
            j.location=l;j.rotation_euler=q.to_euler()
        bpy.context.view_layer.update()
        return station(parts['Dragon'])
    d0=center(reel.pose(0))
    d1=center(reel.pose(1))
    for f in range(181):
        u=f/180
        mot=reel.pose(u)
        shift=d0.lerp(d1,ramp(u,.27,.626))
        shift.z+=1.04*arc(u,.009,.648)+.13*arc(u,.474,.632)
        for j,(l,q) in mot.items():
            if j==parts['Dragon']:l+=shift
            old=clips[j][1]
            if old and old[-1][1].dot(q)<0:q.negate()
            clips[j][0].append((f+1,l))
            clips[j][1].append((f+1,q))
        if f==0:singles['Dragon']=(solo,mot)
        if f==180:singles['Warrior']=(solo,mot)
    for j,(l,q) in final.items():
        j.location=l;j.rotation_euler=q.to_euler()
    bpy.context.view_layer.update()
    samples=timeline(groups,formation)
    for name in ([skin,'Enamel'] if modern else [skin]):
        dest=out.parent/name
        if name=='Enamel' or 'draft' in sys.argv:kit.surface_artist=Enamel
        tris=export(dest/'Thunder.glb',groups,final,meshes,samples)
        export(dest/'Individual'/'Dragon-Warrior.glb',solo,singles['Dragon'][1],meshes,clips)
        for part,(js,ps) in singles.items():
            export(dest/'Individual'/(part+'.glb'),js,ps,meshes)
        crown=bpy.data.objects.get('Lion • Crown')
        if crown:
            js=list(descendants(crown))
            ps=capture(js)
            ps[crown]=(crown.matrix_world.translation+station(crown),crown.rotation_euler.to_quaternion())
            export(dest/'Components'/'Helmet.glb',js,ps,meshes)
        if tris>100000 and 'draft' not in sys.argv:raise RuntimeError(f'Thunder exceeds 100000 triangles ({tris})')
    if 'site' in sys.argv:return
    if modern:kit.surface_artist=surfaces
    keyframes(scene,samples)
    import controls
    controls.install(scene);controls.camera(scene)
    scene.render.engine='BLENDER_EEVEE_NEXT'
    scene.eevee.taa_render_samples=48
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'Thunder.blend'),compress=True)
    if modern:
        # Same UVs and hierarchy as the weathered edition, clean toy paint.
        for ma in list(bpy.data.materials):
            key=ma.name.partition(' • ')[0]
            if key not in rawPalette:continue
            keyColor,metal,rough=rawPalette[key]
            tree=ma.node_tree
            for n in list(tree.nodes):
                if n.type not in ('BSDF_PRINCIPLED','OUTPUT_MATERIAL'):tree.nodes.remove(n)
            bs=tree.nodes.get('Principled BSDF')
            ma.diffuse_color=bs.inputs['Base Color'].default_value=color(keyColor)
            ma.metallic=bs.inputs['Metallic'].default_value=metal
            ma.roughness=bs.inputs['Roughness'].default_value=rough
            if key in ('red','blue','yellow','black','green','ruby'):
                bs.inputs['Coat Weight'].default_value=.24
                bs.inputs['Coat Roughness'].default_value=.15
            if key=='ruby':
                bs.inputs['Emission Color'].default_value=color('ff0012')
                bs.inputs['Emission Strength'].default_value=.3
        for im in list(bpy.data.images):
            if im.packed_file and not im.users:bpy.data.images.remove(im)
        bpy.ops.wm.save_as_mainfile(filepath=str(out.parent/'Enamel'/'Thunder.blend'),compress=True)
if __name__=='__main__':generate()

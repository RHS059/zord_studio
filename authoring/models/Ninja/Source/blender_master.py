"""Integrate the transformation keyframes and the manual posing workspace in one hierarchy."""
from kit import *
from motion import *
from showroom import *
import glb
import edition as ed
from frog_docking import pin_dock
import json
def snapshot():
    js=sum([list(getjoints(r)) for r in parts.values()],[])
    data,polys,tris=glb.collect(js);src=Rig(data)
    frames=[world(js,src.evaluate(f)) for f in range(1,LAST+1)]
    return src,js,frames
def add_driver(target,channel,index,expr,sources,rig):
    fc=target.driver_add(channel,index) if index>=0 else target.driver_add(channel)
    d=fc.driver;d.type='SCRIPTED'
    for i,name in enumerate(sources):
        var=d.variables.new();var.name='p'+str(i);var.type='SINGLE_PROP'
        var.targets[0].id=rig;var.targets[0].data_path='["'+name+'"]'
    d.expression=expr
    return d
def propset(rig,controls,signature):
    for key in list(rig.keys()):del rig[key]
    labels={}
    for i,c in enumerate(controls,1):
        name=f"{i:02}  "+c['group']+'  /  '+c['label']
        labels[c['key']]=name
        rig[name]=float(signature.get(c['key'],c['value']))
        rig.id_properties_ui(name).update(min=float(c['min']),max=float(c['max']),soft_min=float(c['min']),soft_max=float(c['max']),default=rig[name],precision=1,description=c['group']+' • '+c['label']+' ('+c['unit']+')')
    return labels
def build_master(ns,snap):
    s=ns['s'];rig=ns['rig'];moves=ns['moves'];controls=ns['controls'];js=ns['js'];rest=ns['rest']
    model=ns['model'];O=bpy.data.objects
    src,old,frames=snap
    reference={p['name']:world(js,{j:ns['values'](j,p['values']) for j in js}) for p in ns['presets']}
    labels=propset(rig,controls,ns['signature'])
    # Compensate transfer to the poseable hierarchy. Every animated body keeps its
    # original world motion, even where its parent also changes during docking.
    nodes={};tracks={};first={}
    for j in old:
        if j==model['Frog']:rel=[(V((0,.22,5.02)),Q())]*LAST
        elif j==model['Bear']:rel=[(V((0,0,6.2)),Q())]*LAST
        elif j in (model['Crane'],model['Ape'],model['Wolf']):
            off=V(tuple(model['Crane']['pivot']) if j==model['Crane'] else ((-1.91 if j==model['Ape'] else 1.91),0,7.68))-V(model['Bear']['pivot'])
            rel=[joinpose(w[model['Bear']],(off,Q())) for w in frames]
        else:rel=[w[j.parent] for w in frames]
        locs=[];rots=[]
        for w,parent in zip(frames,rel):
            v,q=tolocal(parent,w[j])
            if rots and q.dot(rots[-1])<0:q.negate()
            locs.append(v);rots.append(q)
        if moves[j]:
            carrier=bpy.data.objects.new('Fold  /  '+j.name,None)
            carrier.empty_display_type='PLAIN_AXES';carrier.empty_display_size=.09
            j.users_collection[0].objects.link(carrier)
            carrier.parent=j.parent;j.parent=carrier;j.location=(0,0,0)
            j.rotation_mode='XYZ';j.rotation_euler=(0,0,0)
        else:carrier=j
        if 'grasp' in j:
            # The fold carrier stores pivot position only. The visible joints
            # remain independently drivable, including through the release.
            rots=[Q()]*LAST
        nodes[j]=carrier
        tracks[carrier]=[reducekeys(locs,False),reducekeys(rots,True)]
        pin_dock(j,tracks[carrier])
        first[carrier]=(locs[0],rots[0])
    class Keys:pass
    keys=Keys();keys.rest=first
    apply_keys(s,keys,tracks)
    # A short final release activates the pose controls without altering the five individual units.
    ready=f'max(0,min(1,(frame-{LAST})/{POSE_AT-LAST}))'
    for j in js:
        if not moves[j]:continue
        j.rotation_mode='XYZ';j.rotation_euler=(0,0,0)
        if 'grasp' in j:
            # The hands are driven by a single closing motion followed by
            # a continuous release to per-finger controls at the same joints.
            # Blender's built-in lerp keeps these drivers script-free.
            finger,chop=moves[j]
            sources=[labels[finger['key']],labels[chop['key']]]
            for axis in range(3):
                f=radians(finger['r'][axis]);c=radians(chop['r'][axis])
                arc=radians(finger.get('arc',(0,0,0))[axis])
                if max(abs(f),abs(c),abs(arc))<1e-9:continue
                bend=f'{f:.9g}*p0+(1-.01*p0)*({c:.9g}*p1'
                if arc:bend+=f'+{arc*.04:.9g}*p0'
                bend+=')'
                phase='pi*min(1,max(0,(230-frame)/44,(frame-263)/28))'
                closing=f'{.5*radians(j["grasp"][axis]):.9g}*(1-cos({phase}))'
                # Only Ape closes into a fist in the signature animation.
                # 4*c*(1-c) = sin(phase)^2 for the half-cosine ease.
                if arc and j in src.arcs:closing+=f'+{arc:.9g}*pow(sin({phase}),2)'
                expr=f'lerp({closing},{bend},{ready})'
                assert len(expr)<=255,expr
                add_driver(j,'rotation_euler',axis,expr,sources,rig)
            continue
        for kind,path in [('r','rotation_euler'),('t','location')]:
            for axis in range(3):
                sources=[];terms=[]
                for m in moves[j]:
                    k=m['key'];a=m.get(kind,(0,0,0))[axis]
                    if abs(a)<.0000001:continue
                    sym='p'+str(len(sources));sources.append(labels[k])
                    if m.get('abs'):sym='abs('+sym+')'
                    coeff=a if kind=='t' else radians(a)
                    terms.append(f'{coeff:.10g}*{sym}')
                base=j.location[axis] if kind=='t' else 0
                lift=0
                if kind=='t' and axis==2:
                    if j==ns['spine']:lift=.073
                if not terms and not lift:continue
                if lift:terms.append(str(lift))
                exp=f'{base-lift:.10g}+'+ready+'*('+'+'.join(terms)+')'
                if kind=='t' and axis==2:
                    for m in moves[j]:
                        if 'travelLimit' in m:exp=f"max({base-m['travelLimit']:.10g},{exp})"
                add_driver(j,path,axis,exp,sources,rig)
    # Keep the optional display pair off for the whole transformation.
    rack=O.get('Ape / display props')
    if rack:
        for o in rack.children_recursive:
            if o.type=='MESH':o.hide_viewport=o.hide_render=True
    # Hide the late-deploying body bushings during transformation.
    # No meshes on the hands are hidden, substituted or scaled.
    def visible(mesh,expr):
        for channel in ['hide_viewport','hide_render']:
            add_driver(mesh,channel,-1,expr,[],rig)
    for o in model['Bear'].children:
        if o.type=='MESH' and o.name.startswith('Socket '):visible(o,f'frame <= {LAST}')
    for j in js:
        if j in old:continue
        for o in j.children:
            if o.type=='MESH':visible(o,f'frame <= {LAST}')
    s.name='Ninja Megazord'
    s.frame_end=POSE_AT
    s.timeline_markers.new(f'{len(MILESTONES)+1:02}   •   Pose controls',frame=POSE_AT)
    s.tool_settings.use_keyframe_insert_auto=False
    rig.name='Rig';rig.color=(1,.58,.045,1)
    s.frame_set(POSE_AT)
    bpy.context.view_layer.update()
    # Save an optional action of the sample poses, separate from manual control.
    demo=bpy.data.actions.new('Examples  /  Five poses')
    demo.use_fake_user=True
    for k,name in labels.items():
        f=demo.fcurves.new(data_path='["'+name+'"]')
        for h,p in enumerate(ns['presets']+[ns['presets'][0]]):
            f.keyframe_points.insert(frame=POSE_AT+48*h,value=p['values'].get(k,0))
    guide=bpy.data.texts.new('START HERE')
    if ed.modern:
        hand_motion='Watch the hands open and close from 187 to 291.'
        hand_controls="""The five articulated digits on each hand use percentages.
Open a hand by zeroing its five fingers and Chop. For a fist, set all five fingers to 100.
For a chop, set Chop to 100 with fingers at zero. Curling a digit overrides its alignment.
The default has the Ape fist on the right and the Wolf chop on the left.
An inward wrist turn adds up to 5.72 degrees of shoulder clearance at the hip.
For direct knuckle edits, select the relevant MCP, PIP, DIP or thumb axis and key an
undriven rotation channel or mute the corresponding driver before editing."""
    else:
        hand_motion='The two silver covers release from Bear and dock over the animal heads.'
        hand_controls="""The original Ape fist and Wolf chop are rigid covers.
Turn the arms or bend the elbows to move them with the corresponding animal heads."""
    guide.write(f"""NINJA MEGAZORD  /  Five-unit model

Frames 1 to {INTRO+1} show the five Zords in motion. The group slows by frame {INTRO+25}.
Frames {INTRO+25} to {LAST} show the transformation. {hand_motion}
Frames {LAST+1} to {POSE_AT} release the articulated joints. The default view is frame {POSE_AT}.
Use camera view (Numpad 0) to see the opening tracking shot. The ground scrolls
beneath the moving Zords in a render, with all five tracks sharing one origin.
Use Material Preview or Rendered shading to see the surface details.

To pose, stay at frame {POSE_AT} or later. Select Rig, then open Object Properties > Custom Properties.
{hand_controls}
Hip height is in centimeters. Other controls use degrees.
Use the property fields as normal Blender animation channels. Hover and press I to key them.
Use the optional action Examples / Five poses on Rig from frames {POSE_AT} to {POSE_AT+240} to preview
the presets. Extend the end frame to {POSE_AT+240} before playback. The action is not active by default.
Press Home in the timeline to fit the range. Toggle overlays to inspect pivot axes.
Each Zord has its own collection and named, rigid part hierarchy. The camera and softboxes
are hidden in the viewport. The studio floor is excluded from all model counts.
The motion is for digital use. Some internal housings and bearings occupy the same space.
The pose controls use forward kinematics. There is no automatic ground or self-collision constraint.
""")
    basics(s);shot(s);view(s,4.88,15.6)
    s.camera.data.ortho_scale=19.55;s.camera.data.keyframe_insert(data_path='ortho_scale',frame=POSE_AT)
    for obj in s.objects:obj.select_set(False)
    rig.select_set(True);bpy.context.view_layer.objects.active=rig
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type=='PROPERTIES':
                try:area.spaces.active.context='OBJECT'
                except Exception:pass
    s.frame_set(POSE_AT);bpy.context.view_layer.update()
    # Compare to independent original master locations and quaternions.
    for frame in (1,23,51,82,INTRO+1,INTRO+25,INTRO+44,INTRO+74,INTRO+100,INTRO+164,INTRO+192,INTRO+224,LAST):
        s.frame_set(frame)
        deltas=[]
        for j in old:
            mat=j.matrix_world;target=frames[frame-1][j]
            deltas.append(((mat.translation-target[0]).length,j.name))
        print('Motion error',frame,max(deltas),flush=True)
    for p in ns['presets']:
        for k,n in labels.items():rig[n]=float(p['values'].get(k,0))
        rig.update_tag();s.frame_set(POSE_AT);bpy.context.view_layer.update()
        dst=reference[p['name']]
        print('Posing error',p['name'],max(((j.matrix_world.translation-dst[j][0]).length,j.name) for j in js),flush=True)
    for k,n in labels.items():rig[n]=float(ns['signature'].get(k,0.0))
    rig.update_tag();s.frame_set(POSE_AT);bpy.context.view_layer.update()
    bad=[(o.name,c.data_path,c.driver.expression) for o in s.objects if o.animation_data for c in o.animation_data.drivers if not c.driver.is_valid]
    print('Driver errors',len(bad),bad[:3],flush=True)
    assert not bad,bad[:3]
    assert all(c.driver.is_simple_expression for o in s.objects if o.animation_data for c in o.animation_data.drivers)
    s.render.filepath='//frames/Ninja-'
    bpy.context.preferences.filepaths.save_version=0
    bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath(ed.folder+'/'+ed.asset+'.blend'),compress=True)

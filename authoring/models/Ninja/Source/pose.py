"""Hard surface articulation for the combined Zords. All dimensions are in asset units."""
import os,sys,importlib,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from kit import *
from motion import *
from showroom import *
import glb,coupling
import kit
import master_elbow
args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
import edition as ed
clean();ed.finish()
s=bpy.context.scene
for name in ('frog','bear','ape','wolf','crane'):
    r=ed.module(name).build()
coupling.improve();ed.budget()
model=parts.copy()
if "master" in args:
    import blender_master
    snapshot=blender_master.snapshot()
O=bpy.data.objects
controls=[];moves=defaultdict(list)
def param(name,label,group,lo,hi,unit='°',value=0):
    controls.append(dict(key=name,label=label,group=group,min=lo,max=hi,unit=unit,value=value))
    return name
def drive(j,key,r=None,t=None,ab=False,fade=None,arc=None):
    m=dict(key=key)
    if r is not None:m['r']=list(r)
    if t is not None:m['t']=list(t)
    if ab:m['abs']=True
    if fade:m['fade']=fade
    if arc is not None:m['arc']=list(arc)
    moves[j].append(m)
def rp(o,p):
    o.parent=p;o.location=V(o['pivot'])-V(p['pivot']);o['rest']=list(o.location)
def J(p,n,c):return joint(p,n,c)
rig=J(None,'Rig',(0,0,0));rig.users_collection[0].name='01   •   Pose controls'
rig.empty_display_type='CIRCLE';rig.empty_display_size=1.65;rig.show_in_front=True
for n,r in model.items():
    coll=r.users_collection[0]
    coll.name='0'+str(list(model).index(n)+2)+'   •   '+coll.name
# Hip carrier, variable stance depth and leg bearings
hips=J(rig,'Pelvis',(0,.22,5.02));rp(model['Frog'],hips)
body=model['Bear']
y=param('neckYaw','Turn','Head',-68,68)
pitch=param('neckPitch','Look down','Head',-28,30)
tilt=param('neckTilt','Tilt','Head',-24,24)
rock=param('rock','Hip rock','Body',-14,14)
bend=param('bend','Spine bend','Body',-21,25)
lean=param('lean','Side bend','Body',-15,15)
twist=param('twist','Twist','Body',-42,42)
height=param('height','Hip height','Body',-180,65,'cm')
drive(hips,rock,(0,1,0));drive(hips,height,t=(0,0,.01))
# Oscillating lumbar stack between the pelvis shell and the torso.
def post(base,n,z,offset,radius,types,piv,slopes,rest):
    root=J(base,n,(0,offset,z+rest))
    for k,amt in slopes:drive(root,k,t=(0,0,amt),ab=True)
    for i,(t,width,h,m) in enumerate(types):
        u=J(base,n+' • band '+str(i+1),(0,offset,z+rest*t))
        for k,amt in slopes:drive(u,k,t=(0,0,t*amt),ab=True)
        from mechanical import ring
        ri=radius*types[i+1][1]+.004 if i+1<len(types) else radius*.63
        ring(u,n+' • race',m,(0,offset,z+rest*t),ri,radius*width,h,'Z',16)
    return root
# A sliding collar opens as the chest bends.
spine=post(hips,'Lumbar slider',6.2,0,.545,
   [(.04,1,.25,'black'),(.30,.914,.26,'steel'),(.58,.824,.27,'rubber'),(.86,.751,.265,'dark')],0,[(bend,.0185),(lean,.014)],.073)
sp=J(spine,'Torso gimbal',(0,0,6.273))
rp(body,sp)
body.location.z+=.073;body['rest']=list(body.location)
# Use the saddle coordinates in the bind pose. The body moves with the gimbal.
drive(sp,bend,(1,0,0));drive(sp,lean,(0,1,0));drive(sp,twist,(0,0,1))
import neck as neck_mount
pivot=neck_mount.mount(body,model["Crane"],pitch,tilt,y,drive,rp)
# Physical shoulder bushings and independent arm mechanisms. Classic covers are rigid.
for side,sig,n in [('R',-1,'Ape'),('L',1,'Wolf')]:
    word='Right' if sig<0 else 'Left'
    ar=word+' arm';leg=word+' leg';hnd=word+' hand'
    main=model[n]
    forward=param('swing'+side,'Reach',ar,-41,125)
    raiseOut=param('out'+side,'Raise sideways',ar,0,108)
    turn=param('turn'+side,'Arm twist',ar,-85,85)
    flex=param('elbow'+side,'Elbow',ar,0,95)
    if ed.modern:
        wr=param('roll'+side,'Wrist turn',hnd,-88,88)
        wb=param('wrist'+side,'Wrist bend',hnd,-28,28)
        wc=param('side'+side,'Wrist tilt',hnd,-18,18)
    carriage=J(body,'Shoulder '+side,(sig*1.91,0,7.68))
    rp(main,carriage)
    drive(carriage,forward,(-1,0,0));drive(carriage,raiseOut,(0,-sig,0))
    if ed.modern:
        # The thumb follows the hip on an inward wrist roll. A cam clears the
        # forearm by at most 5.72 degrees without changing the zero position.
        drive(carriage,wr,(0,-sig*.0325,0),ab=True)
        drive(carriage,wr,(0, sig*.0325,0))
    drive(carriage,raiseOut,t=(sig*.0045,0,.0015),ab=True)
    drive(carriage,turn,t=(sig*.0056,0,0),ab=True)
    drive(carriage,forward,t=(sig*.00085,0,0),ab=True)
    rot=J(carriage,'Bicep '+side,(sig*1.91,0,7.68));rp(main,rot)
    drive(rot,turn,(0,0,sig))
    shaft=J(body,'Shoulder spindle '+side,(sig*1.5,0,7.68))
    for key,slope in [(raiseOut,.0045),(turn,.0056),(forward,.00085)]:
        drive(shaft,key,t=(sig*.48*slope,0,0),ab=True)
    from mechanical import ring
    ring(body,'Socket '+side,'dark',(sig*1.566,0,7.68),.173,.219,.658,'X',16)
    # The Ape's two half sleeves close on a .15 pin, as on Bear in Combine.
    radius=.15 if side=='R' else .167
    cyl(shaft,'Slide '+side,'steel',(sig*1.872,0,7.68),radius,1.09,'X',16,.013)
    ring(carriage,'Shoulder ball '+side,'rubber',(sig*1.974,0,7.68),.183,.311,.249,'X',16)
    # Each combined elbow has two bearings driven by one total angle.
    proximal,distal=master_elbow.split(-1.)
    drive(O[n+' master'],flex,(proximal,0,0))
    drive(O[n+' elbow'],flex,(distal,0,0))
    if n=='Ape':
        # The red armor clears the link on two telescoping rails. Each
        # sleeve travels its own fraction of the 0.19 stroke per rail.
        from ape_hinge import DRAW
        for carrier in (main,O['Ape elbow']):
            for slide in carrier.children:
                if 'draw' in slide:
                    drive(slide,flex,t=(0,0,-DRAW*slide['draw']))
    if ed.modern:
        # The same hand that traveled from Bear remains on its wrist block.
        wrist=O['Wrist '+side]
        # Two coaxial gimbals keep the concealed head seated in the shell.
        insert=O['Crown spindle R' if side=='R' else 'Helmet carrier L']
        for gimbal in (wrist,insert,O['Seal carrier '+side]):
            drive(gimbal,wr,(0,0,sig));drive(gimbal,wb,(0,sig,0));drive(gimbal,wc,(1,0,0))
            # An axial cam draws the glove clear before its lip can meet the cuff.
            drive(gimbal,wb,t=(0,0,-.0092 if side=='R' else -.012),ab=True)
            drive(gimbal,wc,t=(0,0,-.0085 if side=='R' else -.0186),ab=True)
            if side=='L':
                # The wolf's flared ears sweep beside a sprung collar. The
                # end-stop prevents simultaneous controls overextending it.
                drive(gimbal,wr,t=(0,0,-.0005),ab=True)
                moves[gimbal][-1]['travelLimit']=.48
        chop=param('chop'+side,'Chop',hnd,0,100,'%')
        digits=['thumb','index','middle','ring','little']
        curls={f:param(f+'Curl'+side,f.capitalize(),hnd,0,100,'%') for f in digits}
        for k in getjoints(wrist):
            if 'curl' not in k:continue
            key=curls[k.name.lower().split()[0]]
            # Each digit overrides just its own alignment when curling away from chop.
            drive(k,key,r=V(k['curl'])*.01,arc=k.get('arc'))
            drive(k,chop,r=V(k['chop'])*.01,fade=key)
    hip=O['Hip • '+side];knee=O['Knee • '+side];ankle=O['Ankle • '+side]
    rp(O['Forelimb • '+side],hip)
    drive(hip,param('leg'+side,'Hip flex',leg,-26,61),(-1,0,0))
    drive(hip,param('splay'+side,'Side lift',leg,-5,40),(0,-sig,0))
    drive(hip,param('thigh'+side,'Thigh twist',leg,-21,21),(0,0,sig))
    drive(knee,param('knee'+side,'Knee bend',leg,0,96),(1,0,0))
    drive(ankle,param('ankle'+side,'Ankle pitch',leg,-30,27),(1,0,0))
    # Let the inner heel carrier slide below the cam lips during toe lift.
    drive(ankle, "ankle"+side, t=(0,0,.005))
    drive(ankle, "ankle"+side, t=(0,0,-.005),ab=True)
    drive(ankle,param('bank'+side,'Ankle roll',leg,-17,17),(0,1,0))
def fists(v):
    return {k['key']:v for k in controls if 'Curl' in k['key']}
signature={k:v for k,v in fists(100).items() if k.endswith('R')}
if ed.modern:signature['chopL']=100
presets=[
    {'name':'Neutral','values':dict(signature)},
    {'name':'Guard','values':dict(bend=9,neckPitch=-8,neckYaw=-16,twist=18,legL=26,legR=9,kneeL=29,kneeR=27,ankleL=-3,ankleR=-18,splayR=8,splayL=6,bankR=-8,bankL=6,swingL=25,swingR=13,outR=13,outL=9,turnR=-29,turnL=-21,elbowR=95,elbowL=85,**fists(100))},
    {'name':'Stride','values':dict(swingR=32,outL=8,outR=8,swingL=-21,elbowR=50,elbowL=21,legL=31,legR=-15,kneeL=16,kneeR=26,ankleL=15,ankleR=-24,bend=7,twist=15,neckYaw=-11,neckPitch=-7,**fists(39))},
    {'name':'Crouch','values':dict(bend=19,neckPitch=-26,neckYaw=23,neckTilt=-8,twist=-14,splayL=9,splayR=9,bankL=9,bankR=-9,legL=53,legR=53,kneeL=80,kneeR=80,ankleL=-27,ankleR=-27,swingR=20,outR=21,elbowR=33,swingL=-12,outL=24,elbowL=72,turnL=-16,**fists(68))},
    {'name':'Wave','values':dict(neckTilt=-8,neckYaw=23,neckPitch=-6,swingR=8,turnR=79,outR=76,elbowR=91,rollR=4,swingL=-10,outL=10,elbowL=20,twist=-12,lean=5,**{k['key']:35 for k in controls if 'Curl' in k['key'] and k['key'].endswith('L')})}
]
if not ed.modern:presets[-1]['values'].pop('rollR')
js=list(getjoints(rig))
from wolf_hinge import park_foreleg
rest={j:park_foreleg(j,V(j.location),Q(),LAST) for j in js}
def values(j,ctrl):
    if 'paw_fold' in j or 'paw_rail' in j:return rest[j]
    loc=rest[j][0].copy();angles=V()
    for m in moves[j]:
        t=ctrl.get(m['key'],0)
        if m.get('abs'):t=abs(t)
        if 'fade' in m:t*=1-ctrl.get(m['fade'],0)*.01
        if 't' in m:loc+=V(m['t'])*t
        if 'r' in m:angles+=V(m['r'])*t
        if 'arc' in m:angles+=V(m['arc'])*(.04*t*(1-.01*t))
        if 'travelLimit' in m:loc.z=max(loc.z,rest[j][0].z-m['travelLimit'])
    return (loc,rq(angles*radians(1)))
def setcontrols(ctrl):
    setpose({j:values(j,ctrl) for j in js})
data,polys,tris=glb.collect(js)
for p in presets:
    ctrl=p['values'];ws=world(js,{j:values(j,ctrl) for j in js})
    lo=100
    for side in ['L','R']:
        j=O['Ankle • '+side];v,q=ws[j]
        for verts,idx in data[j].values():
            co=verts[:,:3][:,[0,2,1]]*[1,-1,1]
            lo=min(lo,float((co@np.array(q.to_matrix()).T+np.array(v))[:,2].min()))
    ctrl['height']=round(-lo*100,1)
print('BUDGET',sum(polys.values()),sum(tris.values()),len(js),'joints',flush=True)
def toextras(m):
    d=m.copy()
    for k in ['r','t','arc']:
        if k in d:d[k]=glb.xyz(d[k])
    return d
gl=glb.Model();gl.build(js,rest,data)
for j,i in gl.nodes.items():
    ex=gl.doc['nodes'][i].get('extras',{})
    if moves[j]:ex['motion']=[toextras(m) for m in moves[j]]
    if j==rig:ex['pose']={'controls':controls,'presets':presets}
    if ex:gl.doc['nodes'][i]['extras']=ex
gl.write(ed.folder+'/Poser.glb')
states=[('open',{}),('signature',signature)] if ed.modern else [('signature',{})]
for state,ctrl in states:
    t=glb.Model()
    t.build(js,{j:values(j,ctrl) for j in js},data)
    t.write(ed.folder+'/'+ed.asset+'-'+state+'.glb')
json.dump(dict(triangles=sum(tris.values()),polygons=sum(polys.values()),controllers=len(controls),presets=presets),open(ed.folder+'/pose-count.json','w'))
if 'test' in args:
    basics(s);s.eevee.taa_render_samples=14
    for p in presets[::-1]:
        setcontrols(p['values'])
        aim(s,(0,0,4.84+p['values']['height']*.005),(.34,-1,.16),11.6 if p['name']=='Wave' else 11,850,920)
        snap(s,'tests/'+p['name']+'.png')
if 'master' in args:
    blender_master.build_master(globals(),snapshot)

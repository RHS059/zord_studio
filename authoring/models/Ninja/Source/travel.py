"""Both rear feet use a fixed eccentric on the forward end of the heel.
The knee unfolds on the end of its drawbar before the slide retracts.
"""
from kit import *

def fit(root,modern):
    import mechanical as mc
    for s,side in [(1,'L'),(-1,'R')]:
        hip=bpy.data.objects['Hip • '+side];knee=bpy.data.objects['Knee • '+side];ankle=bpy.data.objects['Ankle • '+side]
        ext=.817 if modern else .937
        knee['slide']=[s*ext,0.,0.]
        lift=.184
        hip['slide']=list(V(hip['slide'])+V((0,0,lift)))
        ankle['slide']=[0.,0.,0.]
        seat=.254 if modern else .194
        reach=1.31 if modern else 1.44
        # An inboard crank carries the full-width guide pin. Its upper
        # return is above the rotating drum even in the deep animal fold.
        web=[(seat-.038,3.161),(seat-.035,3.752),(.476,3.939),(.662,3.917),(.662,3.813),(.492,3.808),(seat+.038,3.699),(seat+.038,3.161)]
        prism(hip,'Knee • drawbar return','dark',[(s*x,z) for x,z in web],-.093,.093,'Y',.009)
        cyl(hip,'Knee • crank eye','steel',(s*seat,0,3.18),.137,.081,'X',16,.009)
        cyl(hip,'Knee • travel pin','dark',(s*(seat+reach)/2,0,3.18),.103,reach-seat,'X',18,.006)
        mc.bore(cyl(knee,'Knee • lateral travel','dark',(s*reach*.5,0,3.18),.111,reach+.034,'X',18),
            [o for o in mc.geo(knee) if o.name.startswith(('Knee •','Bearing seat','Inboard hinge','Inboard lock','Spindle','Cap •','Greave • body','Greave • flowing shell'))])
        mc.ring(knee,'Knee • sliding ferrule','steel',(s*(.396 if modern else .31),0,3.18),.108,.142,.044,'X',16)
        # Thick cheeks carry the heel spindle along its curved draw, at
        # running clearance from the end cap of the existing axle.
        x=abs(ankle['pivot'][0])
        path=[(-.24,1.119),(-.225,.838),(-.303,.604),(-.379,.552),(-.49,.571),(-.544,.695),(-.55,1.053)]
        for k in [-1,1]:
            u=s*x+k*.439
            prism(knee,'Ankle • cam guide','dark',path,u,u+k*.032,'X',.007)

def align(u):
    for side in 'LR':
        knee=bpy.data.objects['Knee • '+side]
        ankle=bpy.data.objects['Ankle • '+side]
        v,q=u[knee]
        # Slide on the extended pin before the crossing of the fold.
        t=min(1,max(0,abs(q.to_euler().x)/radians(92)))
        v.x=knee['rest'][0]+knee['slide'][0]*t*t*(3-2*t)
        u[knee]=(v,q)
        _,r=u[ankle]
        eccentric=V((0,-.472,-.129))
        u[ankle]=(V(ankle['rest'])+eccentric-r@eccentric,r)

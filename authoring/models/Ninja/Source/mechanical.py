"""Bind-space machining. Parts keep identical topology and size in every pose."""
from kit import *
import kit

def geo(p,deep=False):
    return [o for o in (p.children_recursive if deep else p.children) if o.type=='MESH']
def anchor(o):return V(o.parent['pivot'])+o.location
def mapv(o,fn):
    a=anchor(o)
    for v in o.data.vertices:v.co=V(fn(*(v.co+a)))-a
def repivot(j,p):
    delta=V(p)-V(j['pivot'])
    j.location+=delta
    j['pivot']=list(p)
    j['rest']=list(j.location)
    for ob in j.children:
        ob.location-=delta
        if ob.type=='EMPTY':ob['rest']=list(ob.location)

def bore(tool,stock):
    # Keep the original outer bevels. Boolean the bore before generating
    # the high-resolution surface atlas so its walls get real UVs too.
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    def bounds(o):return [tuple(f(v.co[i] for v in o.data.vertices)+anchor(o)[i] for i in range(3)) for f in (min,max)]
    lo,hi=bounds(tool)
    for o in stock:
        if o==tool:continue
        a,b=bounds(o)
        if any(b[i]<lo[i] or a[i]>hi[i] for i in range(3)): continue
        bo=o.modifiers.new('Socket clearance','BOOLEAN')
        bo.operation='DIFFERENCE';bo.solver='EXACT';bo.object=tool
        dg.update()
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        o.modifiers.clear()
        if not me.polygons:
            bpy.data.objects.remove(o,do_unlink=True)
            continue
        if kit.surface_artist:
            for layer in list(me.uv_layers):me.uv_layers.remove(layer)
            kit.surface_artist.uv(me,o.data.materials[0].name)
        o.data=me
    bpy.data.objects.remove(tool,do_unlink=True)

def ring(p,n,m,c,ri,ro,length,axis='X',v=20):
    basis=matxyz(rot={'X':(0,90,0),'Y':(-90,0,0),'Z':(0,0,0)}[axis])
    k=min(.012,(ro-ri)*.23,length*.12)
    l=length*.5
    pts=[(-l,ri+k),(-l,ro-k),(-l+k,ro),(l-k,ro),(l,ro-k),(l,ri+k),(l-k,ri),(-l+k,ri)]
    vl=[V(c)+basis@V((r*cos(2*pi*i/v),r*sin(2*pi*i/v),z)) for z,r in pts for i in range(v)]
    return mesh(p,n,m,vl,[(a*v+i,a*v+(i+1)%v,(a+1)%len(pts)*v+(i+1)%v,(a+1)%len(pts)*v+i) for a in range(len(pts)) for i in range(v)],smooth=True)

def bear(root,modern):
    carriage=bpy.data.objects['Bear • slide carriage'];face=bpy.data.objects['Bear • face slide']
    # Open, waisted double rail. The rear web and outer rim are left intact.
    def waist(x,y,z):return (x*(1-.282*max(0,min(1,(7.65-z)/1.24))),y,z)
    tool=box(root,'Draw clearance','dark',(0,-.266,7.124),(1.647,1.698,1.71),.032)
    mapv(tool,waist)
    bore(tool,[o for o in geo(root) if o.name.startswith(('Cast chassis','Seat • frog','Saddle • crane','Brace','Contact seam'))])
    # A smaller recessed track inside the carriage receives the face slide.
    # Re-cut the endwall and body, leaving a lip just behind the gold trim.
    for o in geo(carriage):
        if o.name.startswith('Face cradle'):
            mapv(o,lambda x,y,z: (x,-.425+.14*(y+.65),z))
        if o.name.startswith(('Sliding shoulder casing','Slide bridge','Slide track')):
            mapv(o,lambda x,y,z:(x,y+max(0,.30-y)*.486,z))
        if o.name.startswith(('Strip light','Recess')):o.location.y+=.399
    # Guided central tongue remains engaged throughout the .37-unit stroke.
    cut=box(carriage,'Throat pocket','black',(0,-.239,7.143),(.494,1.162,.589),.032)
    bore(cut,[o for o in geo(carriage) if o.name.startswith(('Face cradle','Slide bridge','Sliding shoulder casing'))])
    box(face,'Bearer • head tongue','dark',(0,-.358,7.143),(.456,1.243,.537),.046,2)
    for s in [-1,1]:
        rail=box(carriage,'Bearer • guide lip','black',(s*.747,-.688,7.151),(.083,.689,1.36),.021,2)
        mapv(rail,waist)
        box(carriage,'Bearer • overhead rail','dark',(s*.27,-.682,7.966),(.083,.717,.05),.014)

    for sign in (-1,1):
        # In the docked position the entire foreleg has a longitudinal
        # bay. Only the narrow outer sill remains continuous at this height.
        channel=box(root,'Folded foreleg bay','dark',(sign*.609,.093,6.908),(.532,1.467,1.019),.098,2)
        bore(channel,[o for o in geo(carriage)+geo(root) if o.name.startswith(('Sliding shoulder casing','Face cradle','Cast chassis','Bearer • guide lip'))])
        cut=cyl(root,'Upper arm return','black',(sign*.606,-.54,7.029 if modern else 6.946),.413,.468,'X',20,.013)
        bore(cut,[o for o in geo(carriage)+geo(face) if o.name.startswith(('Upper face','Face cradle','Sliding shoulder casing','Bearer • guide lip'))])

    # The jaw folds into an open pocket below an offset throat plate.
    for o in geo(face):
        if o.name.startswith('Throat'):
            mapv(o,lambda x,y,z:(x,-1.070+(y+1.33)*.22,z))
        if o.name.startswith('Lower mask'):
            mapv(o,lambda x,y,z:(x,y+max(0,-y-.97)*min(1,max(0,(z-6.34)/.22))*.854,z))
        if o.name.startswith(('Upper face','Armored brow')):
            # Inset the sliding flanks behind the projecting brow.
            mapv(o,lambda x,y,z:(x*(1-.136*min(1,max(0,(y+1.33)/.36))),y-min(1,max(0,(y+1.21)/.54))*.086,z-.061*max(0,min(1,(z-7.61)/.28))))
    for o in geo(carriage):
        if o.name.startswith('Bearer • guide lip'):
            mapv(o,lambda x,y,z: (x+.041*copysign(1,x),-.39+(y+.34)*.374,7.57+(z-7.57)*.57))
        if o.name.startswith(('Sliding shoulder casing','Recess','Strip light')):
            mapv(o,lambda x,y,z:(x,y-max(0,y-.29)*.512,z))
        if o.name.startswith(('Helmet trim','Bearer • overhead rail')):o.location.z+=.048
    # The inside shoulder wall stands outside the deployed ankle and sole.
    for o in geo(root,True):
        if o.name.startswith('Shoulder casting'):
            mapv(o,lambda x,y,z:(copysign(abs(x)+max(0,1.223-abs(x))*(.502 if modern else .146),x),y,z))
    # A bevel around the cheek receives the mandible and hinge bearing.
    bore(box(face,'Jaw sweep','black',(0,-1.57,6.887),(1.094,.905,.456),.025,2),
         [o for o in geo(face) if o.name.startswith(('Throat','Lower mask','Upper face'))])

    for o in geo(face):
        if o.name.startswith('Lower mask'):
            mapv(o,lambda x,y,z:(x*.81,y-.51*max(0,y+.76),z))
        if o.name.startswith('Bearer • head tongue'):
            mapv(o,lambda x,y,z:(x*.9,y,7.143+(z-7.143)*.77))
    for o in geo(carriage):
        if o.name.startswith(('Sliding shoulder casing','Recess','Strip light')):
            mapv(o,lambda x,y,z:(x*(.87 if modern else .91),y,z-.057*max(0,z-7.3)))
        if o.name.startswith(('Helmet cheek','Cheek trim')):
            mapv(o,lambda x,y,z:(x,y-.22*max(0,y+1.115),z))
    for o in geo(root,True):
        if o.name.startswith('Inboard spindle'):
            mapv(o,lambda x,y,z:(copysign(1.016-(1.016-abs(x))*.424,x),y,z))
    for s in (-1,1):
        # Curved relief follows the rotating mouth rail pin.
        bore(cyl(face,'Bit boss return','dark',(s*.60,-1.223,7.092),.133,.315,'X',16),
             [o for o in geo(face) if o.name.startswith('Upper face')])
    # The fixed collar leaves a continuous slot for the yellow leg modules.
    for o in geo(root):
        if o.name.startswith(('Gorget','Abutment')):
            mapv(o,lambda x,y,z:(copysign(abs(x)+max(0.,.974-abs(x))*.801,x),y,z))
    for o in geo(carriage):
        if o.name.startswith('Slide bridge'):
            mapv(o,lambda x,y,z:(x,y,z-max(0,z-7.571)*.704))
        if o.name.startswith('Slide track'):
            mapv(o,lambda x,y,z:(x,y,z-.229))
    if not modern:
        for s in (-1,1):
            bore(box(carriage,'Cheek • leg recess','black',(s*.871,-.905,6.822),(.413,.441,1.041),.053),
                 [o for o in geo(carriage) if o.name.startswith(('Helmet cheek','Cheek trim','Bearer • guide lip'))])
            bore(box(root,'Shoe enclosure','black',(s*.611,.124,6.86),(.594,1.75,1.152),.037),[o for o in geo(root) if o.name.startswith('Cast chassis')])

def arm(root,modern):
    ape=root.name=='Ape'
    j=bpy.data.objects[root.name+' elbow']
    members=set(geo(j,True))
    # Keep the arm's rest silhouette. Replace solid nested plugs with the
    # same pin centre on the yokes, forearm spindle, flanges and caps.
    upper=[o for o in geo(root,True) if o not in members]
    lower=list(members)
    px=V(j['pivot']).x;py=((- .439 if modern else -.528) if ape else (-.408 if modern else -.49))
    pz=6.212 if ape else 6.321
    repivot(j,(px,py,pz))
    for f,L in [(True,upper),(False,lower)]:
        for o in list(L):
            if o.name.startswith(('Elbow •','Elbow spool','Flexion ','Inboard yoke','Outboard yoke','Hex key','Pivot seat')):
                L.remove(o)
                bpy.data.objects.remove(o,do_unlink=True)
                continue
            if f:
                # Shorten only the bottom return of the upper casting.
                low=6.049 if ape else 6.16
                if o.name.startswith('Sash • circular'):o.location.z+=.112
                elif o.name.startswith('Sash • center'):o.location.z+=.108
                else:
                    mapv(o,lambda x,y,z:(x,y,z+max(0,pz+.524-z)*(.311 if ape else .307)))
            else:
                # The folded wolf paws slide out on their existing carriers.
                # Keep the open animal endpoint unchanged.
                if o.parent.name.startswith(('Foreleg ','Carpal hinge')):continue
                if o.parent.name.startswith('Telescoping cuff'):
                    mapv(o,lambda x,y,z:(x,y,z-.411*max(0,z-5.863)))
                elif o.parent.name.startswith(('Ape elbow','Ape / dorsal hatch','Wolf elbow')):
                    mapv(o,lambda x,y,z:(x,y,z-.205*max(0,z-5.895)))
    if not ape:
        for leg in j.children:
            if leg.type=='EMPTY' and leg.name.startswith('Foreleg '):
                leg.location.z-=.247
                leg['rest']=list(leg.location)
                leg['slide']=list(V(leg['slide'])+V((0,0,.247)))
    # Two bearing cheeks support the rotating pin, with a small shadow line.
    sign=-1 if ape else 1
    width=(.354 if modern else .42) if ape else (.414 if modern else .511)
    center=V((px+(0 if ape else .055),py,pz))
    shaft=.141 if modern else .159
    # Sink the Ape's front cap behind the white piping. The gold belt
    # and split upper shell remain on opposite sides of the working joint.
    front=(.201 if modern else .277) if ape else width
    span=front+width
    axis=center+V(((width-front)*.5,0,0))
    for off,reach in [(-1,front),(1,width)]:
        x=center.x+off*(reach-.061)
        up=box(root,'Elbow upright','gold' if ape else 'navy',(x,py+.074,pz+.144),(.112,.216,.255),.024,2)
        upper.append(up)
        # Keep the moving bracket forward of the folded Ape's left bracer.
        if ape and off==1:x=center.x-.060
        low=box(j,'Forearm return','red' if ape else 'blue',(x,py+.077,pz-.146),(.111,.212,.255),.023,2)
        lower.append(low)
    depth=front+.099 if ape else .812
    pocket=center+V(((.812-depth)*.5,0,0))
    bore(cyl(root,'Bushing clearance','black',pocket,shaft+.009,.812+depth,'X',20),upper)
    bore(cyl(root,'Rim clearance','black',pocket,.211,.812+depth,'X',20),lower)
    cyl(j,'Elbow spindle','steel',axis,shaft,span+.013,'X',20,.009)
    box(j,'Spindle foot','dark',center+V((-.094 if ape else 0,.067,-.178)),
        (.184 if ape else .42,.194,.211),.023)
    for off,reach in [(-1,front),(1,width)]:
        cc=center+V((off*(reach+.025),0,0))
        ring(root,'Elbow • rolled eye','gold' if ape else 'blue',cc,shaft+.0035,.198,.091)
        cyl(j,'Elbow • axle','steel',cc,.103,.119,'X',16,.006)
        cyl(j,'Elbow • flush lock','dark',cc+V((off*.057,0,0)),.065,.016,'X',6,.003)

    if modern and ape:
        # Deep, broad helmet pocket inside the folded forearm. The head
        # slides down along the open lower slot when the hatch is raised.
        bore(box(j,'Helmet travel','dark',(-2.059,0,5.233),(.739,.721,1.018),.114,2),
             [o for o in geo(j) if o.name.startswith(('Pectoral shell','Hatch • interior','Hatch • lintel','Hatch • sill'))])
        # Compliant pads on the floor of the existing receiving cup.
        for sign in (-1,1):
            box(bpy.data.objects['Wrist R'],'Crown stop','rubber',(-2.277,sign*.143,4.81),(.104,.108,.034),.007)
    elif modern:
        cuff=bpy.data.objects['Telescoping cuff']
        bore(cyl(j,'Blue spindle well','dark',(2.08,0,5.438),.289,1.024,'Z',18,.009),
             [o for o in geo(cuff)+geo(j) if o.name.startswith(('Lower cuff','Wrist keel','Spine liner','Wrist fairing','Cranial collar','Shoulder axle','Forearm • outer shell'))])
        box(bpy.data.objects['Wrist L'],'Muzzle stop','rubber',(2.249,0,4.358),(.024,.088,.092),.006)

    if ape:
        # Each calf now travels over an actual cored sleeve. The slider has
        # a guide section below the opening in the lower leg.
        for s,side in [(1,'R'),(-1,'L')]:
            shin=bpy.data.objects['Ape / shin '+side]
            hip=bpy.data.objects['Ape / hip '+side]
            shape=next(o for o in geo(hip) if o.name.startswith('Satin piston'))
            xx,yy,zz=anchor(shape)
            pts=[v.co+anchor(shape) for v in shape.data.vertices]
            xx,yy=[(max(p[k] for p in pts)+min(p[k] for p in pts))*.5 for k in (0,1)]
            for o in geo(hip):
                if o.name.startswith(('Satin piston','Shrouded piston','Piston guide','Calf • slide','Calf • inset')):
                    mapv(o,lambda x,y,z:(xx+(x-xx)*.715,yy+(y-yy)*.715,z-max(0,z-7.15)*(.23 if modern else .46)))
            bore(cyl(shin,'Calf • piston race','dark',(xx,yy,7.121),.220 if modern else .250,1.014,'Z',16,.011),[o for o in geo(shin) if o.name.startswith(('Scarlet greave','Greave • lip','Greave • collar inset','Patellar rim','Knee recess'))])
            a=bpy.data.objects['Ape / shoulder '+side]
            b=bpy.data.objects['Ape / forearm '+side]
            shape=next(o for o in geo(a) if o.name.startswith('Upper piston'))
            pts=[v.co+anchor(shape) for v in shape.data.vertices]
            xx,yy=[(max(p[k] for p in pts)+min(p[k] for p in pts))*.5 for k in (0,1)]
            for o in geo(a):
                if o.name.startswith('Upper piston'):
                    mapv(o,lambda x,y,z:(xx+(x-xx)*.66,yy+(y-yy)*.66,z+.012))
            for o in geo(b):
                if o.name.startswith(('Vambrace','Bracelet')):
                    mapv(o,lambda x,y,z:(x,y,z+.155*min(1,max(0,(5.96-z)/.34))))
            bore(cyl(b,'Forearm • slide race','dark',(xx,yy,5.714),.112 if modern else .127,.57,'Z',14,.009),[o for o in geo(b) if o.name.startswith(('Vambrace','Bracelet'))])
    elif modern:
        # The two fixed shoulder shafts now run in longitudinal recesses
        # in the moving cuff. The outer cheek remains continuous.
        cuff=bpy.data.objects['Telescoping cuff']
        for o in geo(j):
            if o.name.startswith('Shoulder axle'):
                mapv(o,lambda x,y,z:(x, y*.72, z))
        bore(box(cuff,'Axle shoe clearance','navy',(1.88,0,5.937),(.597,.552,.863),.057),
             [o for o in geo(cuff) if o.name.startswith(('Lower cuff','Cranial collar','Wrist keel','Spine liner','Wrist fairing','Forearm • outer shell'))])

    if not ape and not modern:
        # Replace solid buried shoulder disks by inboard plugs. Each moving
        # front leg carries its outer drum down the travel groove in the blue
        # cuff. Open opposed recesses for the folded wrist and cheek.
        for o in geo(j):
            if o.name.startswith('Shoulder axle'):
                mapv(o,lambda x,y,z:(1.84+(x-1.84)*.56,copysign(.083+(abs(y)-.29)*.365,y),5.80+(z-5.80)*.655))
            if o.name.startswith('Cranial collar'):
                mapv(o,lambda x,y,z:(x,y,z+.093*min(1,max(0,(5.37-z)/.225))))
        for sign in [-1,1]:
            bore(box(j,'Foreleg • runway','blue',(1.767,.30*sign,5.707),(.628,.444,.934),.07,2),
                 [o for o in geo(j) if o.name.startswith(('Wrist keel','Lower cuff','Cranial collar','Wrist fairing','Spine liner'))])
            bore(box(j,'Ear dock','blue',(2.358,.301*sign,5.102),(.495,.302,.262),.042),
                 [o for o in geo(j) if o.name.startswith(('Lower cuff','Cranial collar','Wrist fairing'))])

    import mantle
    mantle.install(root,j,modern)

def frog(root,modern):
    import travel
    # Two separate chambers sit between the thighs. The transverse slide
    # goes through the body, and a second journal runs through each hip.
    for o in geo(root):
        if o.name.startswith('Central carrier'):mapv(o,lambda x,y,z:(x*.732,y,z))
        if o.name.startswith('Pelvic transverse'):mapv(o,lambda x,y,z:(x*.559,y,z))
    bore(cyl(root,'Pelvic rail clearance','dark',(0,.33,5.01),.217,1.88,'X',16),
         [o for o in geo(root) if o.name.startswith(('Central carrier','Pelvic transverse'))])
    for side in 'LR':
        hip=bpy.data.objects['Hip • '+side];knee=bpy.data.objects['Knee • '+side]
        c=V(knee['pivot'])
        bore(cyl(root,'Trunnion clearance','dark',(0,-.437,4.807),.181,1.472,'X',18),
             [o for o in geo(hip) if o.name.startswith(('Pelvic bearing','Thigh • arc shield','Thigh • shell'))])
        for o in geo(hip):
            if o.name.startswith(('Knee • barrel','Knee • hinge','Knee • locking drum')):
                o.location+=V(hip['pivot'])-c;o.parent=knee
            elif o.name.startswith(('Knee • clevis','Thigh • shell','Thigh • arc shield')):
                # Lift the lower apron away from the rotating greave.
                base=min(v.co.z for v in o.data.vertices)+anchor(o).z
                target=c.z+(.47 if modern else .52)
                if base<target:mapv(o,lambda x,y,z: (x,y,z+max(0,c.z+1.19-z)*(target-base)/(c.z+1.19-base)))
        # Arced seat under the thigh to clear the heel of the shin in flexion.
        bore(cyl(hip,'Knee clearance','black',c,.517 if modern else .56,1.74,'X',24),
             [o for o in geo(hip) if o.name.startswith(('Thigh','Knee'))])

        # A pair of replaceable, curved bearing shoes supports the knee
        # drum. Both races remain in the upper casting while the drum rolls.
        radius=.4815 if modern else .537
        for direction in [-1,1]:
            x=c.x+direction*.158
            arc=[(r*sin(i*.058),c.z+r*cos(i*.058))
                 for r,steps in [(radius,range(-5,4)),(radius+.094,range(3,-6,-1))] for i in steps]
            prism(hip,'Knee • bearing shoe','dark',arc,x-.053,x+.053,'X',.003)
        # Relief approximates the swept profile of the shin throughout
        # the 96-degree bend, retaining front plating and stepped knee cap.
        z=c.z
        aperture=[(.122,z+.52),(.157,z+.435),(.231,z+.397),(.321,z+.329),(.393,z+.238),(.44,z+.135),(.458,z),(.365,z-.718),(.625,z-.876),(1,z-.895),(1,z+.52)]
        bore(prism(knee,'Greave return','black',aperture,c.x-.711,c.x+.711,'X',.027),
             [o for o in geo(knee) if o.name.startswith(('Greave • flowing shell','Greave • body'))])
        if modern:
            for o in geo(knee):
                if o.name.startswith('Rear vents'):mapv(o,lambda x,y,z:(x,y-.048,z-.168))
        else:
            for o in geo(knee):
                if o.name.startswith('Rear vents'):
                    mapv(o,lambda x,y,z:(x,.55+(y-.78)*.604,z-.419))
            box(knee,'Vent • bed','dark',(.916 if side=='L' else -.916,.375,2.433),(.538,.19,.143),.012)
        ankle=bpy.data.objects['Ankle • '+side]
        x,y,z=V(ankle['pivot'])
        bore(prism(knee,'Ankle relief','dark',[(-.675,z-.811),(-.563,z-.279),(-.387,z+.08),(-.258,z+.277),(0,z+.374),(.264,z+.28),(.394,z+.113),(.537,z-.34),(.588,z-.811)],x-.439,x+.439,'X',.036),
             [o for o in geo(knee) if o.name.startswith(('Greave • flowing shell','Greave • body','Bearing seat','Inboard hinge'))])
        # A transverse sliding spindle fits through the ankle cups. The
        # cut spherical end gives the spindle room to bank under load.
        stem=V((x,0,z))
        cyl(ankle,'Heel axle','dark',stem,.082,.87,'X',16,.007)
        for sign in (-1,1):
            cyl(ankle,'Heel pin collar','steel',stem+V((sign*.395,0,0)),.118,.064,'X',16,.006)
        if not modern:
            for o in geo(ankle):
                if o.name.startswith('Heel • rocker'):mapv(o,lambda x,y,z:(x,y,z-.039))
        if modern:
            # Limit the last few millimeters of the heel rocker to fit.
            for o in geo(ankle):
                if o.name.startswith('Heel • pin'):mapv(o,lambda x,y,z:(x,y,z-.011))
    slide=bpy.data.objects['Crown slide']
    jaw=bpy.data.objects['Mouth hinge']
    hinge=bpy.data.objects['Dorsal hinge']
    # Empty the underside of the mouth to accept the pelvic crosspiece.
    for o in geo(slide):
        if o.name.startswith('Mouth • recess'):mapv(o,lambda x,y,z:(x,y,5.628-.236*(5.629-z)))
    bore(box(jaw,'Pelvic return','black',(0,.237,5.045),(1.784,1.602,.757),.214,2),geo(jaw))
    for o in geo(hinge):
        if o.name.startswith(('Bridge','Extending chassis')):
            mapv(o,lambda x,y,z:(x*.63,.33+(y-.33)*.627,z))
    bore(box(slide,'Crown travel','black',(0,.318,5.572),(.661,.493,1.265),.049),
         [o for o in geo(slide)+geo(jaw) if o.name.startswith(('Crown • double','Mouth • recess','Chrome jaw','Lower jaw','Crown shell','Upper jaw'))])
    bore(box(root,'Dorsal return','black',(0,.127,5.25),(.655,.911,.902),.057),
         [o for o in geo(root) if o.name.startswith(('Central carrier','Pelvic transverse','Pelvic yoke'))])

    # Rear lip hinge. The opening rotation now lowers the entire jaw.
    repivot(jaw,(0,.962,5.565))
    for o in geo(jaw):
        if o.name.startswith('Chin fin'):
            mapv(o,lambda x,y,z:(x,y,z-max(0,z-5.48)*.268))
    # Exposed trunnions sit in a split socket set into the aft jaw return.
    for sign in (-1,1):
        bore(cyl(jaw,'Journal clearance','black',(sign*.633,.962,5.565),.061,.092,'X',14),[o for o in geo(jaw) if o.name.startswith('Lower jaw')])
        cyl(jaw,'Mandible • pivot','steel',(sign*.568,.962,5.565),.022,.192,'X',12)
        ring(slide,'Mandible • journal','dark',(sign*.633,.962,5.565),.026,.052,.06,v=12)
        box(slide,'Mandible • keeper','black',(sign*.633,.966,5.625),(.07,.061,.052),.009)

    # The bridge sweeps through a central gap. Preserve both outer bosses.
    bore(box(root,'Saddle swing','black',(0,-.136,5.12),(.663,1.634,.997),.036),
         [o for o in geo(root) if o.name.startswith(('Pelvic yoke','Central carrier','Pelvic transverse','Forward trunnion'))])
    # Front return in the lower cup for the drawing tongue.
    bore(box(jaw,'Lower jaw stem channel','dark',(0,.096,5.275),(.668,.886,.72),.036),[o for o in geo(jaw) if o.name.startswith('Lower jaw')])
    # Continue the existing guide into the rear deck for the swept arc.
    bore(box(slide,'Stem arc','black',(0,.814,5.685),(.656,.886,1.65),.021),
         [o for o in geo(slide)+geo(jaw) if o.name.startswith(('Lower jaw','Mouth • recess','Chrome jaw','Crown • double','Upper jaw'))])
    for s in [-1,1]:
        # Lateral notches receive the two arm pivots without clipping the chin.
        bore(box(jaw,'Glenoid sweep','black',(.753*s,-.681,5.137),(.701,.597,.85),.062),[o for o in geo(jaw) if o.name.startswith('Lower jaw')])
        side='L' if s==1 else 'R'
        fore=bpy.data.objects['Forelimb • '+side]
        for o in geo(fore):
            if o.name.startswith('Upper limb • gauntlet'):
                mapv(o,lambda x,y,z:(x,y-max(0,y+.84)*.668,z))
    travel.fit(root,modern)

def crane(root,modern):
    lift=bpy.data.objects['Crane socket slide']
    lift['slide']=[0.,0.,.428]
    lift['range']=[.921,.995]
    # A swept cavity for the retracted receiver, behind the visor rails.
    bore(box(root,'Lift channel','black',(0,-.025,8.617),(.579,.501,.561),.007),
         [o for o in geo(root) if o.name.startswith(('Dorsal chassis','Port swept mantle','Starboard swept mantle','Slide rail'))])
    face=bpy.data.objects['Visor slide']
    # Two spring shoes guide the slide into the jaw bezel.
    for sign in [-1,1]:
        box(face,'Visor shoe','dark',(sign*.232,-.357,8.367 if modern else 8.354),(.019,.052,.013),.002)

def apply(root,modern):
    if root.name=='Crane':crane(root,modern)
    if root.name=='Bear':bear(root,modern)
    if root.name in ('Ape','Wolf'):arm(root,modern)
    if root.name=='Frog':frog(root,modern)

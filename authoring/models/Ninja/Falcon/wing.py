"""Falcon • two rigid folding spars and a rotating primary fan per wing.
All station dimensions use the flight datum. The hinge line is on the dorsal skin.
"""
from math import pi, sin, cos
from mathutils import Vector
import bpy, bmesh

# Flight datum. Each station lies on the design trace of the top silhouette.
# Shoulder line at x=.68, break in the strip at x=1.94, hinge at x=3.67.
def station(x):
    if x<1.942:return x+.382*max(0.,min(1.,(x-.756)/.765))
    if x<2.736:return x+.382+.288*(x-1.942)/.794
    return x+.670
def wings(api):
    fine = api.modern
    for s,side in ((1,'L'),(-1,'R')):
        arm=api.shoulder[s]
        fold=api.pivot('Fold.'+side,(s*station(3.),-1.28,.405),arm)
        sweep=api.pivot('Sweep.'+side,(s*4.956,-.104,.345),fold)
        bpy.context.view_layer.update()
        parent=arm
        def lump(name,vs,fs,mat,bev=0,rounds=1,soft=False,stationed=False):
            # Thickness and bevel widths are defined after spacing the plates.
            if not stationed:vs=[(station(x),y,z) for x,y,z in vs]
            mesh=bpy.data.meshes.new(name)
            mesh.from_pydata([(x*s,y,z) for x,y,z in vs],[],fs)
            bm=bmesh.new()
            bm.from_mesh(mesh)
            bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
            if bev>0:
                bmesh.ops.bevel(bm,geom=list(bm.edges),offset=bev,segments=rounds,affect='EDGES',clamp_overlap=True)
            bm.normal_update()
            for f in bm.faces: f.smooth=soft
            if soft:
                for e in bm.edges: e.smooth=e.calc_face_angle(0)<.70
            bm.to_mesh(mesh); bm.free()
            mesh.materials.append(api.mats[mat])
            ob=bpy.data.objects.new(name+'.'+side,mesh)
            bpy.context.collection.objects.link(ob)
            ob.parent=parent
            ob.location=-parent.matrix_world.translation
            return ob
        def plate(name,xy,z,h,mat='white',b=0,n=1):
            k=len(xy)
            v=[(x,y,a) for a in (z,z+h) for x,y in xy]
            f=[tuple(range(k)),tuple(range(k,2*k))]+[(i,(i+1)%k,k+(i+1)%k,k+i) for i in range(k)]
            return lump(name,v,f,mat,b,n)
        def rect(n,x0,x1,y0,y1,z,h,m='white',b=0):
            plate(n,[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z,h,m,b)
        def barrel(name,c,profile,mat,axis='z',sides=12):
            xx,yy,zz=c
            v=[]; f=[]
            for dist,r in profile:
                for i in range(sides):
                    a=i*2*pi/sides
                    b=r*cos(a); d=r*sin(a)
                    x,y,z={'z':(b,d,dist),'x':(dist,b,d),'y':(b,dist,d)}[axis]
                    # Preserve every radial cross-section and circular fastener.
                    u=station(xx+x) if name=='Silver quill' else station(xx)+x
                    v.append((u,yy+y,zz+z))
            for a in range(len(profile)-1):
                for i in range(sides):
                    u=a*sides+i; w=a*sides+(i+1)%sides
                    f.append((u,w,w+sides,u+sides))
            f+=[tuple(range(sides)),tuple(range(len(v)-sides,len(v)))]
            lump(name,v,f,mat,soft=True,stationed=True)
        def screw(x,y,z,d=-1,r=.069):
            barrel('Retainer',(x,y,z),[(-.008*d,r),(.009*d,r),(.017*d,r*.78)],'steel','z',10)
            barrel('Hex key',(x,y,z),[(.014*d,r*.38),(.019*d,r*.38)],'dark','z',6)
        def slats(x0,x1,y,z,num,w,dy,mat='black'):
            for i in range(num):
                rect('Flute',x0,x1,y+i*dy,y+i*dy+w,z,.009,mat)
        # Cambered leading edge, laminated white shell, dark separation line.
        a=[(.61,-1.064),(1.015,-1.064),(1.505,-1.743),(2.90,-1.743),(2.968,-1.59),(2.968,-.46),(1.745,-.46),(1.115,.37),(.718,.37),(.609,.237)]
        plate('Scapula',a,-.061,.378,'white',.05,2)
        # Thin black edgebands flank the continuous ribbed fascia.
        def fascia(key,lo,hi,z,depth,m):
            plate(key,[(.608,lo+.432),(1.062,lo+.432),(1.431,lo),(2.966,lo),(2.966,hi),(1.57,hi),(1.208,hi+.448),(.608,hi+.46)],z,depth,m,.005)
        fascia('Enamel separation',-1.184,-.735,.31,.023,'black')
        fascia('Gold fascia',-1.137,-.785,.329,.029,'gold')
        for j in range(30):
            x=1.677+.0425*j
            rect('Rib recess',x,x+.029,-1.142,-.775,.355,.009,'black')
        # Polished return at the root of the enamel band.
        plate('Root step',[(.621,-.752),(.695,-.752),(.695,-.266),(.621,-.266)],.348,.024,'steel',.005)
        for i in (0,1):
            rect('Root finger',.69,.905,-.64+i*.189,-.573+i*.189,.355,.009,'inset',.003)
        # Centerline landing pads align with the recessed trim rails.
        rect('Airfoil lip',1.733,2.948,-1.73,-1.667,.296,.078,'white',.007)
        for x in [1.788,2.630]:
            rect('Trim key',x,x+.131,-.807,-.449,.31,.026,'ivory',.006)
            barrel('Strip cap',(x+.065,-.56,.339),[(-.013,.048),(.004,.048),(.019,.039)],'brass',sides=10)
            screw(x+.065,-.557,.352,1,.039)
        # Recessed leading edge strap and hinge.
        plate('Leading seam',[(1.49,-1.438),(1.571,-1.647),(2.884,-1.647),(2.884,-1.222),(1.56,-1.222)],.312,.029,'ivory',.009)
        rect('Intake',1.818,2.873,-1.575,-1.235,.332,.021,'steel',.01)
        rect('Pocket floor',1.91,2.883,-1.519,-1.265,.349,.017,'ivory',.007)
        plate('Cross rail',[(1.524,-1.729),(2.887,-1.729),(2.943,-1.572),(1.915,-1.572),(1.891,-1.246),(1.611,-1.246),(1.472,-1.427)],.33,.105,'white',.022,2)
        rect('Outer stop',2.743,2.898,-1.642,-1.233,.343,.086,'white',.014)
        barrel('Joint rim',(1.586,-1.671,.354),[(-.378,.137),(-.325,.158),(.043,.16),(.093,.144)],'white','z',24)
        screw(1.586,-1.671,.448,1,.087)
        # Solid outer casing around the pivot, following the toy’s recessed line.
        plate('Axial shroud',[(.641,-1.068),(1.011,-1.068),(1.366,-1.538),(1.637,-1.56),(1.621,-1.361),(1.126,-.792),(.641,-.792)],.309,.089,'white',.032,2)
        plate('Shank',[(.622,-.199),(1.151,-.201),(1.693,-.723),(1.949,-.723),(1.872,-.504),(1.147,.333),(.714,.333)],.3,.071,'white',.026)
        rect('Shank slit',.902,.984,.001,.196,.367,.012,'black')
        # Shoulder swivel cover + underside access hatch.
        barrel('Shoulder link',(.689,-.33,.15),[(-.46,.207),(.38,.207)],'ivory','y')
        for y in (-.825,.05):
            barrel('Thrust cap',(.74,y,.15),[(-.038,.151),(.036,.151)],'steel','y')
        plate('Elbow pocket',[(.664,-.924),(1.29,-.924),(1.45,-.711),(1.45,.268),(.733,.268),(.664,.08)],-.122,.072,'ivory',.018)
        slats(.82,1.226,-.579,-.129,3,.082,.155)
        for x,y,z in ((1.21,-.743,-.122),(1.217,.11,-.122),(2.04,-1.554,-.065),(2.26,-.798,-.065),(2.827,-.798,-.065),(2.817,-1.566,-.065)):
            screw(x,y,z)
        rect('Hatch recess',2.278,2.677,-1.437,-1.024,-.081,.023,'steel',.009)
        rect('Wing access',2.31,2.645,-1.416,-1.057,-.102,.038,'ivory',.013)
        # Feather blades project from the rear edge. Overlap inboard to outboard.
        def feather(x0,x1,x2,x3,y0,y1,depth,z=.06):
            vs=[(x0,y0,z),(x1,y0,z),(x3,y1-.029,z-.061),(x2,y1,z-.061),
                (x0,y0,z+depth),(x1,y0,z+depth),(x3,y1-.029,z+.034),(x2,y1,z+.034)]
            lump('Primary vane',vs,[(0,1,2,3),(4,5,6,7),(0,4,5,1),(1,5,6,2),(2,6,7,3),(3,7,4,0)],'dark',.018)
            if fine:
                plate('Vane inlay',[(x2+.024,y1-.047),(x3-.024,y1-.078),(x3-.035,y1-.116),(x2+.025,y1-.088)],z+.033,.014,'brass')
        for j in range(5):
            x=1.44+j*.307
            feather(x,x+(.259 if j==4 else .307),1.441+j*.316,1.754+j*.303,-.86,.284-.008*j,.159,.07+j*.007)
            for k in range(3):
                i=1.76+j*.248+k*.083
                plate('Louvres',[(i,-.63),(i+.031,-.63),(i-.115,.189),(i-.152,.227)],.165+j*.006,.057,'steel',.011)
        # Dorsal hinge, protruding axle and independent articulated saddle.
        barrel('Outer elbow pin',(3,-1.28,.405),[(-.56,.057),(.592,.057)],'steel','y')
        for st,en in [(-.505,-.298),(.197,.48)]:
            barrel('Wing knuckle',(3,-1.28,.405),[(st,.098),(st+.026,.124),(en-.026,.124),(en,.098)],'ivory','y')
            rect('Fork lug',2.761,3.014,-1.28+st,-1.28+en,.259,.186,'white',.024)
        parent=fold
        barrel('Hinge boss',(3,-1.28,.405),[(-.277,.096),(-.253,.117),(.14,.117),(.174,.096)],'white','y')
        rect('Fork riser',2.943,3.018,-1.529,-1.125,-.337,.773,'white',.035)
        # Beyond the fold, stations follow the drawing directly.
        def outplate(name,points,*args):plate(name,[(x-.67,y) for x,y in points],*args)
        def outpost(name,xy,*args,**kw):
            x,y,z=xy
            barrel(name,(x-.67,y,z),*args,**kw)
        outplate('Folding plate',[(3.67,-1.536),(3.903,-1.536),(5.144,-.184),(5.121,-.01),(4.956,.064),(4.803,-.009),(3.802,-1.077),(3.67,-1.077)],-.393,.112,'white',.022)
        pivot=(4.956,-.104,.00)
        outpost('Turntable',pivot,[(-.377,.159),(-.336,.174),(-.264,.174),(-.132,.166),(-.123,.158)],'ivory')
        outpost('Bearing lip',pivot,[(-.277,.172),(-.263,.172),(-.245,.154)],'steel')
        parent=api.pivot('Riser_'+side,(s*4.956,-.104,.345),fold)
        bpy.context.view_layer.update()
        outpost('Sliding sleeve',pivot,[(-.557,.123),(-.547,.13),(.136,.13),(.147,.124)],'silver',sides=24)
        outpost('Foot keeper',pivot,[(-.566,.123),(-.551,.132),(-.535,.131)],'dark',sides=24)
        parent=sweep
        outpost('Wing lift slide',pivot,[(-.434,.079),(-.407,.102),(.25,.102),(.315,.082)],'steel')
        outpost('Wing flange',pivot,[(.227,.121),(.273,.159),(.307,.146)],'white')
        screw(4.956-.67,-.104,.303,1,.071)
        outplate('Transfer box',[(4.817,-.636),(5.128,-.557),(5.11,-.03),(4.972,.024),(4.827,-.02)],-.043,.281,'white',.025)
        outplate('Metacarpus',[(3.762,-1.736),(4.122,-1.736),(4.436,-.871),(4.958,-.38),(4.745,-.378),(3.76,-.465)],-.07,.358,'white',.024)
        # Four chromed feather shafts are visible through both faces of the triangular cut-out.
        # The grey ends remain visible beyond the taper of the trim with the red caps off.
        for j in range(4):
            y=-1.539+j*.398
            x=6.606-.218*j
            c=(x,y,.146)
            outpost('Polished quill',c,[(3.875+.276*j-x,.152),(3.914+.276*j-x,.194),(-.48,.194),(-.41,.166),(-.062,.166),(-.018,.166),(0,.153)],'steel','x',20)
            outpost('Grey cuff',c,[(-.443,.147),(-.381,.176),(-.341,.178),(-.034,.178),(-.016,.168)],'steel','x',20)
            outpost('Recessed ring',c,[(-.027,.169),(-.006,.169),(.006,.162),(.012,.15)],'dark','x',20)
            outpost('Shadowed face',c,[(.01,.148),(.018,.136)],'black','x',20)
            parent=api.pivot('Tip_'+side+'_'+str(j+1),(s*(x+.016),y,.146),sweep)
            parent['detachable']=True
            bpy.context.view_layer.update()
            outpost('Vermilion cap',c,[(.022,.118),(.035,.144),(.084,.149),(.265,.143),(.398,.122),(.45,.105),(.481,.082),(.487,.067)],'red','x',20)
            outpost('Charcoal roundel',c,[(.486,.063),(.488,.048)],'inset','x',16)
            parent=sweep
            if fine:
                outpost('Fillet',c,[(-.206,.175),(-.195,.179),(-.176,.179),(-.166,.175)],'dark','x',18)
                outpost('Bright cuff',c,[(-.106,.177),(-.097,.181),(-.082,.181),(-.071,.175)],'steel','x',18)
        # Cambered leading edge and two nearly parallel chevrons top and bottom.
        outplate('Leading edge',[(3.718,-1.735),(4.209,-1.884),(4.682,-1.884),(5.611,-1.705),(5.959,-1.705),(6.101,-1.857),(6.282,-1.857),(6.42,-1.728),(6.417,-1.663),(4.508,-1.663),(4.13,-1.279),(3.739,-1.403)],-.079,.431,'white',.022,2)
        for d in (1,-1):
            outplate('Shoulder rise',[(3.744,-1.715),(4.105,-1.851),(4.406,-1.869),(4.499,-1.698),(4.122,-1.202),(3.744,-1.168)],.22 if d==1 else -.105,.138,'white',.019)
        outplate('Outer chassis',[(3.706,-1.159),(4.13,-1.159),(5.02,-.218),(5.396,-.253),(5.126,.329),(4.929,.329),(4.001,-.46),(3.722,-.46)],-.123,.479,'white',.027,2)
        outplate('Outer bow',[(4.93,.235),(6.025,-1.749),(6.098,-1.904),(6.31,-1.904),(6.334,-1.707),(5.287,.235),(5.117,.334)],-.147,.579,'white',.023,2)
        def vtrim(cut,d):
            if cut:
                path=[(3.704,-1.134),(4.091,-1.134),(5.047,-.143),(6.075,-1.749),(6.211,-1.749),(5.113,.077),(4.924,.077),(4.025,-.788),(3.704,-.788)]
            else:
                path=[(3.684,-1.176),(4.105,-1.176),(5.037,-.195),(6.043,-1.768),(6.255,-1.768),(5.147,.128),(4.901,.128),(4.004,-.741),(3.684,-.741)]
            z=(.464 if cut else .434) if d>0 else (-.218 if cut else -.19)
            outplate('Gilt chevron' if cut else 'Black trim',path,z,.036,'gold' if cut else 'black',.008)
        for d in (1,-1):
            outplate('Gilt bed',[(3.686,-1.168),(4.134,-1.168),(5.054,-.192),(5.298,-.146),(5.082,.179),(4.891,.179),(4.006,-.72),(3.69,-.72)],.288 if d==1 else -.169,.162,'white',.023)
            vtrim(0,d);vtrim(1,d)
            outplate('Inset lozenge',[(4.873,-.123),(5.149,-.123),(5.022,.068)],.499 if d==1 else -.233,.016,'jade',.005)
        outplate('Wing shoe',[(4.826,.177),(4.915,.285),(5.093,.455),(5.308,.336),(5.541,-.122),(5.345,-.177),(5.039,.053)],-.078,.41,'white',.022)
        for j in range(5):
            x=3.041+j*.246
            feather(x,x+.248,3.041+j*.251,3.292+j*.251,-.704,.286-.007*j,.159,.095+j*.008)
        screw(3.209,-1.563,-.07);screw(3.276,-.769,-.07)
        screw(6.254-.67,-1.818,.429,1,.057)
        screw(5.07-.67,.222,.431,1,.061)
        for j in range(2):
            x=4.56-.67+j*.092
            rect('Crest stripe',x,x+.046,-1.868,-1.721,.349,.012,'black')
        if fine:
            parent=arm
            for x in [1.725,2.612]:
                rect('Gilded slot',x,x+.046,-.645,-.497,.314,.021,'brass',.006)
            parent=sweep
            outpost('Radial boss',(4.21,-.75,-.06),[(-.073,.179),(-.043,.188),(.04,.188)],'steel')
            outpost('Nickel cap',(4.21,-.75,-.06),[(-.084,.116),(-.065,.127)],'ivory')

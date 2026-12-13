"""Machine the longitudinal breast pocket and coaxial wing lift sockets at bind.
Only the rigid parts move when the selected pose changes.
"""
import bpy
def bore(tools, stock):
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    for tool in tools:
        lo,hi=[tuple(f(v.co[i] for v in tool.data.vertices) for i in range(3)) for f in (min,max)]
        for o in stock:
            if o.type!='MESH' or o in tools: continue
            if any(max(v.co[i] for v in o.data.vertices)<lo[i] or min(v.co[i] for v in o.data.vertices)>hi[i] for i in range(3)): continue
            bo=o.modifiers.new('Socket clearance','BOOLEAN')
            bo.operation='DIFFERENCE';bo.solver='EXACT';bo.object=tool
            dg.update()
            cut=bpy.data.meshes.new_from_object(o.evaluated_get(dg))
            o.modifiers.remove(bo)
            if not cut.polygons:bpy.data.objects.remove(o,do_unlink=True)
            else:o.data=cut
        bpy.data.objects.remove(tool,do_unlink=True)
def seat(a):
    # Gradual relief along the concealed draw. Leave the throat cover full.
    for o in a.neck.children:
        if o.type!='MESH':continue
        for v in o.data.vertices:
            c=v.co; t=max(0,min(1,(c.y+2.23)/.73))
            c.x*=1-.20*t
            c.z=.06+(c.z-.06)*(1-.19*t)
    cavity=a.body(a.root,a.white,[(-2.16,.075,.425,.479),(-1.71,.069,.411,.456),(-1.48,.068,.401,.437),(-1.02,.073,.398,.414),(-.684,.069,.396,.398)],28,.68,'Sleeve clearance')
    bore([cavity],list(a.root.children))
    for s,side in a.both():
        f=a.nodes['Fold'+side]
        # Sweep shaft slides vertically inside a fixed, stepped seat.
        x=s*4.956;y=-.104
        cut=a.rod(f,a.steel,(x,y,-.42),(x,y,.425),.110,n=24)
        bore([cut],list(f.children))
        # A through shoulder socket keeps its cylindrical journal clear.
        socket=a.rod(a.root,a.dark,(s*.689,-.828,.15),(s*.689,.089,.15),.212,n=24)
        bore([socket],list(a.root.children))
    # Bronze spigot rides inside the breast receiver to carry the free end
    # of the neck. The pin is between the two shells, clear of the lip.
    a.body(a.neck,a.brass,[(-1.468,.059,.376,.361),(-1.443,.061,.397,.375),(-1.411,.061,.397,.375),(-1.387,.060,.371,.37)],28,.75,'Neck draw band')
    a.body(a.root,a.dark,[(-1.432,.059,.410,.422),(-1.376,.059,.439,.433)],28,.74,'Neck receiver')
    cut=a.body(a.root,a.dark,[(-1.462,.059,.398,.405),(-1.351,.059,.398,.405)],28,.74,'Neck seat')
    bore([cut],[o for o in a.root.children if o.name.startswith('Neck receiver')])
    # The head sweeps into an open saddle above the forward neck.
    cutter=a.body(a.neck,a.dark,[(-2.68,.212,.318,.242),(-2.435,.233,.313,.227),(-2.255,.293,.258,.171),(-2.013,.439,.139,.104)],18,.72,'Cranial socket')
    bore([cutter],[o for o in a.neck.children if o.name.startswith('Hull')])

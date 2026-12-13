"""Low-relief machining on the modern chassis and interchangeable hands.

Every recess is cut into an existing profile. Wrist controls, finger axes,
telescoping surfaces and shoulder interfaces remain in the original pose.
"""
from kit import *

def _sections(ob, n):
    verts=ob.data.vertices
    assert len(verts)%n==0,ob.name
    return [[v.co.copy() for v in verts[i:i+n]] for i in range(0,len(verts),n)]

def _loft(ob,sections,smooth=False):
    """Replace the mesh only. Local origin and hierarchy remain unchanged."""
    old=ob.data
    n=len(sections[0]);m=n*(len(sections)-1)
    faces=[tuple(range(n-1,-1,-1)),tuple(range(m,m+n))]
    for i in range(m):
        k=i+1 if (i+1)%n else i+1-n
        faces.append((i,k,k+n,i+n))
    vs=[p for row in sections for p in row]
    temp=make(ob.parent,ob.name.split('.')[0],old.materials[0].name.partition(' • ')[0],
              vs,faces,smooth=smooth,center=(0,0,0))
    ob.data=temp.data
    bpy.data.objects.remove(temp,do_unlink=True)
    if old.users==0:bpy.data.meshes.remove(old)

def _joint(ob,large):
    # Turn a pair of reliefs into the flexion spindle. The wide section
    # sits centrally under the notched plate in both the open and closed fist.
    lo,hi=_sections(ob,8)
    ends= [(0,1),(.16,1),(.226,.797),(.29,1)] if large else [(0,1),(.205,.78),(.275,1)]
    rows=[]
    for t,factor in ends+[(1-t,factor) for t,factor in reversed(ends)]:
        row=[a.lerp(b,t) for a,b in zip(lo,hi)]
        center=sum(row,V())/8
        rows.append([center.lerp(p,factor) for p in row])
    _loft(ob,rows,True)
    # Hard edges across the grooves, curved shading around the bearing.
    for e in ob.data.edges:e.use_edge_sharp=e.vertices[0]//8==e.vertices[1]//8
    ob.data.update()

def _scale(ob,side):
    # The untouched envelope of the forging defines the maximum plate height.
    # Recess the backing face, then key the nickel scale into that pocket.
    rows=_sections(ob,8)
    outward=V((-1 if side=='R' else 1,0,0))
    if ob.parent.name.startswith('Thumb'):outward=V((0,-1,0))
    i=max(range(0,8,2),key=lambda k:(rows[1][k]+rows[1][k+1]).dot(outward))
    a,b=rows[1][i:i+2];c,d=rows[2][i:i+2]
    normal=(b-a).cross(c-a).normalized()
    if normal.dot(outward)<0:normal.negate()
    for j in [8+i,9+i,16+i,17+i]:ob.data.vertices[j].co-=normal*.012
    ob.data.update()
    profile=[(.02,.02),(.245,.02),(.28,.125),(.72,.125),(.755,.02),(.98,.02),
             (.98,.98),(.755,.98),(.72,.862),(.28,.862),(.245,.98),(.02,.98)]
    center=V(ob.parent['pivot'])+ob.location
    vs=[center+a.lerp(b,x).lerp(c.lerp(d,x),y)-depth*normal
        for depth in (.0007,.018) for x,y in profile]
    mesh(ob.parent,'Finger • strike plate','steel',vs,loftfaces(len(profile)))

def hands(side):
    for ob in list(bpy.data.objects['Wrist '+side].children_recursive):
        if ob.type!='MESH':continue
        axis=ob.parent.name.split()[-2]
        if axis not in ('MCP','PIP'):continue
        if ob.name.startswith('Flex bearing') and not ob.parent.name.startswith('Thumb'):
            _joint(ob,axis=='MCP')
        if ob.name.startswith('Phalanx'):_scale(ob,side)

def _score(ob,n,grooves,smooth):
    """Sink a transverse seam across one piece of an extruded shell."""
    rows=_sections(ob,n)
    seq=[];score_rings=set()
    for i,row in enumerate(rows):
        seq.append(row)
        if i not in grooves:continue
        fraction,width,depth=grooves[i]
        for t,k in [(fraction-width,1),(fraction,1-depth),(fraction+width,1)]:
            r=[a.lerp(b,t) for a,b in zip(row,rows[i+1])]
            center=sum(r,V())/len(r)
            score_rings.add(len(seq))
            seq.append([center.lerp(p,k) for p in r])
    _loft(ob,seq,smooth)
    if smooth:
        for e in ob.data.edges:
            if e.vertices[0]//n==e.vertices[1]//n:
                if e.vertices[0]//n in score_rings:e.use_edge_sharp=True
        ob.data.update()

def _shin(ob):
    # Longitudinal seams converge into the shield and kick out at the ankle.
    # Only the front half of this red shell is cut. Its gilt seat stays intact.
    rows=[]
    for r,fraction in zip(_sections(ob,6),(.35,.53,.56,.64,.44,.39)):
        line=[]
        for j,t in [(0,fraction),(1,1-fraction)]:
            line.append(r[j])
            for s,z in ((-.04,0),(0,.015),(.04,0)):
                line.append(r[j].lerp(r[j+1],t+s)+V((0,z,0)))
        rows.append(line+r[2:])
    _loft(ob,rows)

def apply():
    for ob in list(bpy.context.scene.objects):
        if ob.type!='MESH':continue
        name=ob.name.split('.')[0]
        if name=='Shin • lacquer':_shin(ob)
        elif name=='Collar • curved bezel':
            _score(ob,6,{2:(.64,.044,.27),4:(.62,.026,.27)},True)
        elif name=='Lower cuff':
            _score(ob,12,{3:(.63,.045,.086)},True)
        elif name=='Brow inlay':
            _score(ob,4,{1:(.63,.047,.20)},False)

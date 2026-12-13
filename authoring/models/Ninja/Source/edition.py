import os,sys,importlib
from kit import *
import kit
modern='modern' in sys.argv
folder='modern' if modern else 'out'
asset='Ninja-Modern' if modern else 'Ninja-Megazord'
def module(name):
    return importlib.import_module(name+'_modern' if modern else name)
def finish():
    if not modern:return
    import surfaces
    kit.surface_artist=surfaces
    kit.pal.update(surfaces.PALETTE)
def budget():
    import mechanical
    if modern:
        import detail
        detail.apply()
    for root in parts.values():mechanical.apply(root,modern)
    import arm_returns,arm_uv
    arms=(parts['Ape'],parts['Wolf'])
    arm_returns.prepare(*arms,modern)
    if not modern:
        arm_returns.finish(*arms,modern)
        arm_uv.finish(arms)
        return
    bpy.context.view_layer.update()
    # The hand plates get their own atlas before the larger arm plates.
    kit.surface_artist.hands()
    kit.surface_artist.finish()
    arm_returns.finish(*arms,modern)
    arm_uv.finish(arms)
    # Keep small-radius edge detail on the silhouette. Simplify interior hardware first.
    bpy.context.view_layer.update()
    dg=bpy.context.evaluated_depsgraph_get()
    # Both arm castings have authored bevels. Reserve their own geometry
    # so revisions to either cannot simplify the other Zords or the gloves.
    # Wolf formerly used 16k of the 80k shared triangle allowance.
    core_limit=64000
    castings=set()
    for part in ('Ape','Wolf'):
        glove=bpy.data.objects[part+' glove']
        castings.update(set(parts[part].children_recursive)-set(glove.children_recursive))
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH' and o not in castings and not o.get('cap_uv')]
    count={o:len(o.evaluated_get(dg).data.loop_triangles) for o in meshes}
    total=sum(count.values())
    print('Modern core excluding arm castings',total,flush=True)
    if total<core_limit:return
    def cost(o):
        bv=o.modifiers[0]
        name=o.name.lower()
        enclosed=any(k in name for k in ['axle','inside','inner','hinge','chassis','carrier','rear','hidden','grasp','tenon','socket','stud','claw','boss','clip','screw','link','shaft','spindle','barrel','detent'])
        return (bv.width*(.22 if enclosed else 1)/bv.segments)
    cands=[o for o in meshes if o.modifiers and o.modifiers[0].type=='BEVEL']
    for o in sorted(cands,key=cost):
        if total<core_limit:break
        v=o.modifiers[0]
        keep=len(o.data.loop_triangles)
        if v.segments>1:
            total-=int(.68*(count[o]-keep)*(v.segments-1)/v.segments);v.segments=1
        else:
            total-=count[o]-keep
            for m in list(o.modifiers):o.modifiers.remove(m)
    bpy.context.view_layer.update()


def wolf_glove(elbow,pivot):
    """Index the entire blue head into the hollow shell without moving its ears."""
    # Raise the end of the arm, retaining the original distance from
    # the elbow to the animal's snout. The head never retracts or scales.
    center=V((2.08,0,5.275))
    axis=V((0,0,.255))
    cuff=joint(elbow,'Telescoping cuff',center,shift=(0,0,-.303),interval=(.48,.9))
    # The fixed plates over the elbow remain on the upper mounting.
    for o in list(elbow.children):
        if o.type!='MESH':continue
        if not o.name.startswith(('Lower cuff','Wrist fairing','Cranial collar','Wrist keel',
          'Spine liner','Shoulder louver','Forearm •','Wrist • lip','Wrist • spline')):continue
        o.parent=cuff
        o.location+=V(elbow['pivot'])-center+V((0,0,.303))
    spin=joint(elbow,'Helmet carrier L',center)
    head=bpy.data.objects['Wolf head']
    head.parent=spin
    head.location=V(head['pivot'])-center
    head['rest']=list(head.location)
    # Fix each pinna in its actual running pose after edition-specific
    # tailoring. No folding, scaling or deformation of any ear component.
    for ear in list(head.children):
        if ear.type=='EMPTY' and ear.name.startswith('Pinna slide'):
            ear.location+=V(ear['slide'])
            ear['pivot']=list(V(ear['pivot'])+V(ear['slide']))
            ear['rest']=list(ear.location)
            ear['slide']=[0.,0.,0.]
            ear.name='Pinna seat '+('L' if ear.location.y>0 else 'R')
    # A recessed flanged bearing drives the complete head and its surrounding
    # shell together. The collar travels with them as the wrist bends.
    seal=joint(elbow,'Seal carrier L',center)
    r=.271 if modern else .32
    cyl(seal,'Wrist • sliding bearing','dark',center+V((0,0,.271)),r,.538,'Z',16)
    # Narrow bearing nose seats flush against the skull’s rear plane.
    cyl(seal,'Wrist • coupling shaft','dark',center+V((0,0,-.1035)),.088 if modern else .108,.22298,'Z',12)
    cyl(seal,'Wrist • flanged seat','rubber',center+V((0,0,.055)),r+.028,.054,'Z',16)
    cyl(seal,'Wrist • rotor','steel',center+V((0,0,.104)),r+.009,.024,'Z',16)
    # Construct from the common glove datum, then move the docking carrier
    # and its bind pivots to the raised registration plane as a rigid group.
    carrier=joint(elbow,'Wolf glove',pivot)
    wrist=module('hands').build(carrier,'L')
    carrier.location+=axis
    carrier['rest']=list(carrier.location)
    for node in [carrier,*carrier.children_recursive]:
        if node.type=='EMPTY':
            node['pivot']=list(V(node['pivot'])+axis)
        if 'curl' in node:node['grasp']=list(node['chop'])
    return wrist


def gauntlet(elbow,animal,pivot):
    """A single moving gauntlet rides the Bear and connects to this forearm."""
    if animal=='Wolf':return wolf_glove(elbow,pivot)
    ape=animal=='Ape'
    side='R' if ape else 'L'
    head=bpy.data.objects['Ape / head' if ape else 'Wolf head']
    # Keep the original animal head on the arm. A short axial stroke seats
    # the exposed crest / muzzle in the upper pocket of the moving shell.
    # Its bearing is concentric with the glove, retaining the same clearance
    # as the wrist rolls. In animal mode the head still has its own pivot.
    center=(-1.98,0,5.10) if ape else (2.08,0,5.02)
    spindle=joint(elbow,'Helmet carrier '+side,center)
    rise=V((-.095,0,.507) if ape else (-.05,0,.718))
    head.parent=spindle
    head.location=V(head['pivot'])-V(center)+rise
    head['rest']=list(head.location)
    head['slide']=list(-rise)
    head['range']=[.57,.97] if ape else [.49,.95]
    for node in [head,*head.children_recursive]:
        if node.type=='EMPTY':
            node['pivot']=list(V(node['pivot'])+rise)
    # The distal jaw or crown has a coaxial swivel. The upper mask and
    # cheek fins remain seated inside the animal chest while the rigid
    # terminal section follows the glove through each wrist turn.
    insert=joint(head,'Crown spindle '+side,center)
    movable=('Crown','Band') if ape else ('Upper muzzle','Nasal crest','Nose','Upper canine','Mandible')
    for piece in list(head.children):
        if piece is insert or not piece.name.startswith(movable):continue
        piece.parent=insert
        piece.location+=V(head['pivot'])-V(center)
        if piece.type=='EMPTY':piece['rest']=list(piece.location)
    # Extending bellows around the lower helmet. This dark liner stays
    # with the forearm and does not obstruct the opening of either glove.
    boot=joint(elbow,'Seal carrier '+side,center,shift=(0,0,.23),interval=(.44,.95))
    dim=1 if not modern else (.858 if ape else .84)
    rows=[(0,.994),(.036,1),(.053,.965),(.077,1),(.194,1),(.25,.94),(.314,.929),(.461,.884),(.461,.845),(.20,.932),(.06,.922),(0,.954)]
    def sleeve(name,material,profile):
        # Transition between the wide stowed helmet and narrow projecting key.
        stations=[]
        for z,k in profile:
            if ape:
                w=.38+.015*min(1,z*3);cx=-.089;h=.389
            else:
                w=.335+.086*min(1,z*3);cx=-.06+.02*min(1,z*4);h=.266+.119*min(1,z*3)
            w*=dim*k;h*=dim*k
            stations.append([V(center)+V((cx+w*x,h*y,z)) for x,y in (
                (1,.5),(.72,.91),(.3,1),(-.3,1),(-.72,.91),(-1,.5),
                (-1,-.5),(-.72,-.91),(-.3,-1),(.3,-1),(.72,-.91),(1,-.5))])
        n=12
        indices=[(i*n+j,i*n+(j+1)%n,(i+1)*n+(j+1)%n,(i+1)*n+j)
             for i in range(len(profile)-1) for j in range(n)]
        base=n*(len(profile)-1)
        indices.extend((base+j,base+(j+1)%n,(j+1)%n,j) for j in range(n))
        mesh(boot,name,material,[v for row in stations for v in row],indices,smooth=True)
    # On the Ape the sliding helmet carrier now closes the entire
    # throat. Retain a narrow sprung ring around the crown coupling.
    if ape:
        boot['slide']=list(-rise)
        boot['range']=list(head['range'])
        ring=V(center)+V((-.095,0,-.116))
        from mechanical import ring as seal_ring
        seal_ring(boot,'Wrist • gaiter','rubber',ring,.018,.046,.014,'Z',28)
    else:
        sleeve("Wrist • gaiter","rubber",rows)
    # The docking carrier drives the choreography. The swivel beneath it is
    # an independent joint and all fifteen finger pivots are preserved.
    carrier=joint(elbow,animal+' glove',pivot)
    wrist=module('hands').build(carrier,side)
    for node in wrist.children_recursive:
        if 'curl' not in node:continue
        node['grasp']=list(node['curl'] if ape else node['chop'])
    return wrist

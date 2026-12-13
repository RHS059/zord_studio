"""The square riser stays with Bear. Crane docks around it, from above."""
from kit import box, joint, V, bpy, mesh

DECK=8.006
RIM=8.074
PIVOT=RIM+.298
SHAFT=.188


def raise_origin(root,z):
    """Locate the swivel center inside the cutout, keeping the outer panels in place."""
    d=V((0,0,z-root['pivot'][2]))
    root.location+=d
    root['pivot']=list(root.location)
    root['rest']=list(root.location)
    for child in root.children:
        child.location-=d
        if child.type=='EMPTY':child['rest']=list(child.location)


def interior(root):
    # Open well, with chamfered inboard cheeks instead of a plate across the base.
    # The rear and side returns lead the eye to the high socket in the roof.
    from kit import prism
    for s in (-1,1):
        wall=[(.371,.047),(.304,.179),(.275,.303),(.274,.451),(.321,.451),(.402,.068)]
        prism(root,'Socket sidewall','rubber',[(s*x,RIM+z) for x,z in wall],-.302,.298,'Y',.004)
        bevel=[(.371,.048),(.321,.149),(.327,.155),(.383,.054)]
        prism(root,'Rim chamfer','steel',[(s*x,RIM+z) for x,z in bevel],-.312,.302,'Y',.002)
    rear=[(.356,.087),(.249,.273),(.223,.42),(.338,.42),(.402,.107)]
    prism(root,'Socket rear wall','rubber',[(y,RIM+z) for y,z in rear],-.304,.304,'X',.005)
    # This little carrier tucks into the overhead slot before the face moves
    # back during the bird fold. Its open central recess receives the peg tip.
    lift=joint(root,'Crane socket slide',(0,0,PIVOT),shift=(0,0,.338),interval=(.635,.766))
    box(lift,'Swivel bridge','black',(0,-.029,PIVOT+.052),(.558,.473,.04),.007)
    for s in (-1,1):
        box(lift,'Keyway cheek','dark',(s*.225,-.021,PIVOT+.009),(.104,.434,.061),.006)
        box(lift,'Keyway end','dark',(0,s*.19,PIVOT+.009),(.346,.034,.061),.006)
        box(lift,'Socket guide','steel',(s*.253,-.033,PIVOT+.019),(.04,.354,.029),.003)
    raise_origin(root,PIVOT)


def riser(bear):
    # The exposed surface of Bear is flat. Nothing rotates on top of it.
    box(bear,'Saddle fascia','black',(0,0,DECK-.033),(1.476,1.238,.066),.026,2)
    for s in (-1,1):
        box(bear,'Guide cheek','dark',(s*.137,0,DECK+.002),(.06,.32,.025),.004)
        box(bear,'Guide end','dark',(0,s*.134,DECK+.002),(.214,.052,.025),.004)
    post=joint(bear,'Square neck post',(0,0,PIVOT),shift=(0,0,DECK-PIVOT-.044),interval=(.72,.975))
    # Include the retracted post in the Bear's collection, even when the last
    # unit to be generated was Crane.
    for c in list(post.users_collection):c.objects.unlink(post)
    bear.users_collection[0].objects.link(post)
    # The square shaft has a short shoulder concealed inside the keyway.
    # Relief on the last section clears the roof when all three axes turn.
    rings=[(-.689,SHAFT/2),(-.118,SHAFT/2),(-.082,.057),(-.051,.057),(-.018,.015),(.0285,.007)]
    verts=[(x,y,PIVOT+z) for z,r in rings for x,y in ((-r,-r),(r,-r),(r,r),(-r,r))]
    n=len(verts)
    faces=[(3,2,1,0),tuple(range(n-4,n))]
    for i in range(n-4):
        j=i+1 if i%4<3 else i-3
        faces.append((i,j,j+4,i+4))
    mesh(post,'Square neck peg','steel',verts,faces,.005,2)
    return post


def mount(body,crane,pitch,tilt,y,drive,rp):
    center=tuple(crane['pivot'])
    # Distinct from the folding post so the arriving Crane never inherits
    # retraction into Bear. The two carriers travel together during posing.
    seat=joint(body,'Neck seat',center)
    post=bpy.data.objects['Square neck post']
    for j in (seat,post):
        for key,k in ((pitch,.0055),(tilt,.0027)):
            drive(j,key,t=(0,0,k),ab=True)
    swivel=joint(seat,'Neck gimbal',center)
    rp(crane,swivel)
    drive(swivel,y,(0,0,1))
    drive(swivel,pitch,(1,0,0))
    drive(swivel,tilt,(0,1,0))
    return swivel

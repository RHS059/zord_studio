"""Cobalt wolf. Orthographic tracing plane is x (dorsal) / t (rostral).
All transformations are rigid. Wrist accessory has its own mount."""
from kit import ball, joint, material, mesh
from wolf_body import P, build_body, disk, loft, plate
from wolf_face import head

def glove(root):
    shell=joint(root,'Wolf glove',P(499,502),interval=(.84,1))
    # formed hollow shell, chamfered cheeks with angled proximal cuff
    # x,t,y in portrait projection, yz tilt is built into section stations
    contour=[(0,-.54),(0,.54),(.06,.88),(.18,1),(.76,1),(.94,.76),(1,.39),(1,-.39),(.94,-.76),(.76,-1),(.18,-1),(.06,-.88)]
    rows=[(496,483,486,442,546,50),(498,485,488,442,550,52),(507,495,498,445,549,53),(537,521,516,452,539,45),(558,544,548,460,532,32),(563,549,552,466,527,26),(590,594,594,482,521,18),(594,598,598,485,517,16)]
    def ring(row,th=0):
        a,b,c,x,X,w=row
        return [(x+th+(X-x-th*2)*u, a+(b-a)*(u/.54) if u<.54 else b+(c-b)*((u-.54)/.46),v*(w-th)) for u,v in contour]
    rings=[ring(r) for r in rows]
    rings.extend(ring(r,3) for r in reversed(rows[:-1]))
    # Reverse the inner end and bridge around the cuff. Outer nose is closed.
    N=len(contour); L=len(rings)
    fs=[]
    for i in range(L):
        if i==len(rows)-1:continue
        for k in range(N):
            h=(i+1)%L
            fs.append((i*N+k,i*N+(k+1)%N,h*N+(k+1)%N,h*N+k))
    fs += [tuple(range(N*g,N*(g+1))) for g in (len(rows)-1,len(rows))]
    mesh(shell,'Gauntlet shell','silver',[P(*v) for row in rings for v in row],fs,0,1,True)
    for s in (-1,1):
        f=[(462,486),(499,443),(511,444),(539,459),(547,470),(545,503),(528,546),(493,543),(482,507)]
        loft(shell,'Gauntlet cheek','silver',[[(x,t,(sg+max(0,485-t)*.45)*s) for x,t in f] for sg in [47.5,53]],1.75,False)
        disk(shell,'Gauntlet socket','navy',502,500,s*53,21.5,4,0,18)
        disk(shell,'Glove shield','blue',502,500,s*55,20.3,4,1.7,22)
        ball(shell,'Ion cap','blue',P(502,500,s*56),(.395,.395,.118),16,5,(90,0,0))
        plate(shell,'Glove jaw','steel',[(446,494),(457,486),(465,490),(479,509),(492,563),(469,554)],s*34,s*43,1.7)
        plate(shell,'Glove plate seam','dark',[(461,487),(465,483),(487,507),(493,543),(528,546),(527,548),(490,546),(484,509)],s*51,s*53.2,0)
        plate(shell,'Glove jaw bevel','silver',[(450,499),(458,496),(475,512),(485,557),(472,552)],s*39,s*44,1)
        plate(shell,'Glove jaw relief','dark',[(457,501),(469,505),(477,533),(465,528)],s*43,s*44.75,0)
    return shell

def coat(root):
    # Keep Classic's brighter pigment. Broaden reflections on large castings
    # without changing shared materials, the travelling glove or the lamps.
    finishes={'blue':(.23,.27),'navy':(.25,.33),'silver':(.94,.30),
              'steel':(.92,.36),'gold':(.92,.285),'dark':(.78,.40)}
    for obj in root.children_recursive:
        if obj.type!='MESH':continue
        key=obj.data.materials[0].name
        if key not in finishes:continue
        finish=material(key+' • Wolf')
        bs=finish.node_tree.nodes.get('Principled BSDF')
        metal,rough=finishes[key]
        finish.metallic=bs.inputs['Metallic'].default_value=metal
        finish.roughness=bs.inputs['Roughness'].default_value=rough
        obj.data.materials[0]=finish

def build():
    root=joint(None,'Wolf',P(431,212),rot=(-90,-90,0))
    elbow=joint(root,'Wolf elbow',P(488,353))
    build_body(root,elbow,modern=False)
    head(joint(elbow,'Wolf head',(2.08,0,5.02)),modern=False)
    coat(root)
    glove(elbow)
    return root

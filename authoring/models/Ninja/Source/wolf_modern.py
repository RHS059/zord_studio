"""Ninja wolf • slimline castings and floating cuffs. Orthographic tracing plane is x (dorsal) / t (rostral).
All transformations are rigid. The muzzle slots into the hollow glove."""
from kit import Vector, bpy, joint, pose
from wolf_body import P, build_body
from wolf_face import head

def build():
    root=joint(None,'Wolf',P(431,212),rot=(-90,-90,0))
    elbow=joint(root,'Wolf elbow',P(488,353,-29))
    build_body(root,elbow,modern=True)
    head(joint(elbow,'Wolf head',(2.08,0,5.02)),modern=True)
    tailor(root)
    import edition as ed
    ed.gauntlet(elbow, "Wolf", P(499,502))
    return root


def tailor(root):
    # Forge the casting to a narrower contour. All dimensions are baked
    # into the vertices before bevels, with unit scales at every joint.
    def fade(a,b,t):
        z=max(0.,min(1.,(t-a)/(b-a)))
        return z*z*(3.-2.*z)
    def contour(v):
        x,y,z=v;t=980-z*100.
        c=1.40+.52*fade(232,349,t)+.16*fade(358,466,t)
        w=.886-.106*fade(221,347,t)-.043*fade(391,471,t)+.068*fade(475,551,t)
        d=.818-.045*fade(307,451,t)
        return Vector((c+(x-c)*w,y*d,z))
    nodes=[root]+list(root.children_recursive)
    joints=[o for o in nodes if o.type=='EMPTY']
    original={o:Vector(o['pivot']) for o in joints}
    new={o:contour(original[o]) for o in joints}
    new[root]=original[root]
    for o in nodes:
        if o.type!='MESH':continue
        n=o.name.split('.')[0]
        old=original[o.parent]+o.location
        fixed=n in ('Shoulder receiver','Shoulder ferrule','Receiver base','Bicep clevis','Carpal seat')
        target=old.copy() if fixed else contour(old)
        centered=None
        if n in ('Socket','Signet rim','Signet well','Wolf crest','Sigil keyline','Sigil frame','Sigil field','Wolf glyph','Triangular boss','Reflected field'):
            centered=P(499,195)
        if n in ('Shield rivet base','Shield rivet'):centered=P(471,244)
        if n in ('Patella','Piston rim','Piston well','Hub'):centered=P(460,276)
        if n in ('Shoulder coupler','Shoulder drum','Shoulder rim','Piston seal','Piston face','Shoulder axle'):centered=P(476,400)
        if n in ('Carpal joint','Carpal bearing','Carpal hub','Carpal insert'):centered=P(440,341)
        if 'limb_center' in o:centered=P(*o['limb_center'])
        for v in o.data.vertices:
            pos=old+v.co
            point=pos.copy() if fixed else contour(pos)
            if centered is not None:
                centered=Vector(centered);c=contour(centered);scale=contour(centered+Vector((1,0,0))).x-c.x
                point.x=c.x+(pos.x-centered.x)*scale
                point.z=c.z+(pos.z-centered.z)*scale
            v.co=point-target
        o.location=target-new[o.parent]
        o.data.update()
    for j in joints:
        j.location=new[j]-new[j.parent] if j.parent else new[j]
        j['pivot']=list(new[j]);j['rest']=list(j.location)
        j['slide']=list(Vector(j['slide'])*.8)
    # Set the extension of each hydraulic lower leg to a common stance.
    pose(root,1)
    deps=bpy.context.evaluated_depsgraph_get()
    for j in joints:
        if not j.name.startswith(('Rear hock','Carpal hinge')):continue
        lo=min((o.matrix_world@v.co).z for o in j.children if o.type=='MESH' for v in o.evaluated_get(deps).data.vertices)
        delta=j.parent.matrix_world.to_quaternion().inverted()@Vector((0,0,6.61-lo))
        j['slide']=list(Vector(j['slide'])+delta)
    pose(root,0)

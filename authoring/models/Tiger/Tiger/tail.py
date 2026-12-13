"""The same detachable gold toy part is carried from rump to hand."""
def make_tail(base):
    p=pivot('Gold_tail',(0,1.65,3.75),base)
    p.rotation_mode='QUATERNION'
    def pt(x,y,z=0):return (x,1.65+y,3.75+z)

    rod(p,gold,pt(0,-.63),pt(0,.643),.119,n=14,b=.009)
    for y in (-.608,-.536,-.454,.406,.48):
        rod(p,brass,pt(0,y),pt(0,y+.046),.136 if y==-.454 else .151,n=14,b=.006)
    # Oval white disk with matching red cabochons on either side.
    rod(p,white,pt(-.071,.521),pt(.071,.521),.337,n=24,b=.017)
    for s,a in both():
        rod(p,silver,pt(.063*s,.521),pt(.103*s,.521),.232,n=20,b=.008)
        globe(p,red,pt(.103*s,.521),(.09,.184,.184))
    # Shallow compound curve with broad feather-like cross ridges.
    stations=[(.718,.091,-.108),(.993,.103,-.153),(1.396,.083,-.225),(1.836,.053,-.308),(2.278,.036,-.365),(2.714,.052,-.399),(3.139,.105,-.403),(3.545,.203,-.371),(3.987,.331,-.266),(4.282,.324,-.132),(4.685,.27,.101),(4.791,.241,.208)]
    rails=[]
    for i,(y,top,bot) in enumerate(stations):
        w=.096 if i<8 else max(.028,.096-.019*(i-8))
        rails.append([pt(x*w,y,z*(top-bot)+bot) for x,z in ((-.58,0),(.58,0),(1,.12),(1,.892),(.66,1),(-.66,1),(-1,.892),(-1,.12))])
    sweep(p,gold,rails,b=.008)
    for i in range(1,9):
        y,hi,lo=stations[i];y2,_,lo2=stations[i-1]
        a=pt(0,y,hi);b=pt(0,y-.23,(lo2+lo)*.5)
        rod(p,brass,a,b,.041,n=8)
        for s,t in both():
            rod(p,gold,(.114*s,a[1],a[2]),(.104*s,b[1],b[2]),.026,n=8)
            if modern:
                rod(p,brass,(.097*s,a[1]-.055,a[2]-.038),(.097*s,b[1]-.03,b[2]+.03),.014,n=6)
    for s,t in both():
        ch=[(y+1.65,z+3.75) for y,z in [(3.917,.267),(4.603,.225),(4.241,-.064),(3.744,-.19)]]
        side(p,brass,ch,.098*s,.043,.008)
        ch=[(y+1.65,z+3.75) for y,z in [(3.947,.208),(4.495,.202),(4.199,-.024),(3.804,-.131)]]
        side(p,gold,ch,.106*s,.043,.006)
    for o in p.children:
        if o.type!="MESH":continue
        for v in o.data.vertices:
            v.co.y+=.141*max(0,min(1,(v.co.y-1.661)/.115,(4.515-v.co.y)/1.048))
            if v.co.y > .88:v.co.y=.88+.917*(v.co.y-.88)
            if v.co.y>.19:v.co.y+=.357
    return p

def animate_tail(tail,f,step):
    from mathutils import Euler
    # Swing the tail clear of the chassis before the hip cradle turns.
    wr=nodes['Wrist_R']
    to_base=base.matrix_world.inverted()@wr.matrix_world
    dest=to_base@Vector((0,0,-.452))
    qEnd=to_base.to_quaternion()@Quaternion((0,0,1),pi)
    def key(x,y,z,rx,rz):
        return Vector((x,y,z-5.02)),Euler((radians(rx),0,radians(rz)),'XYZ').to_quaternion()
    states=[(1,key(0,2.08,3.849,0,0)),(24,key(0,2.08,3.849,0,0)),
            (33,key(0,3.046,3.849,0,0)),(39,key(-.08,3.1,4.61,12,15)),(71,key(-3.97,1.665,5.86,31,83)),
            (99,key(-4.945,-1.675,5.887,49,131)),(130,key(-4.25,-3.813,5.69,32,154)),
            (155,(dest+qEnd@Vector((0,.872,0)),qEnd)),(173,(dest,qEnd)),(193,(dest,qEnd))]
    for i in range(1,len(states)):
        f0,(v0,q0)=states[i-1];f1,(v1,q1)=states[i]
        if f<=f1:
            t=step(f0,f1)
            tail.location=to_base.inverted()@v0.lerp(v1,t)
            tail.rotation_quaternion=to_base.to_quaternion().inverted()@q0.slerp(q1,t)
            return

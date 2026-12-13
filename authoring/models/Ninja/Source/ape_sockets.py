"""The Ape's upper and lower armor around the two elbow inserts."""
from math import cos, sin, radians
from ape import xyz, q, profile
from kit import mesh


def shells(fork, bend, u, v, k, top, bottom):
    """Wrap each block on its own hinge. Both hinge axes lie forward of v."""
    for parent, label, z, sign, length in (
            (fork, 'Bicep socket', top, 1, .153),
            (bend, 'Bracer socket', bottom, -1, .090)):
        # The bore passes over the plug. The lip rolls over its near face,
        # keeping the slot in shadow through the full range of flexion.
        # Put more stations at the shoulders of the scallop. Their inner
        # widths clear the link even when both hinges turn 70 degrees.
        quarter=[(0,-.023,.101),(16,-.024,.101),(27,-.013,.107),
                 (34,.021,.115),(40,.050,.119),(64,.053,.107),(90,.053,.101)]
        count=24
        verts=[]
        for i in range(count):
            angle,rim,inner=quarter[min(i%12,12-i%12)]
            a=radians(angle)
            x=cos(a) if i<6 or i>18 else -cos(a)
            y=sin(a) if i<12 else -sin(a)
            # The rectangular dark tongue passes through the inner return.
            slot=min(.034/max(abs(x),.001),
                     (.065 if y<0 else .058)/(k*max(abs(y),.001)))
            section=[
                (.102,length),(.125,length),(.131,length-.006),
                (.131,.064),(.129,rim+.004),(.124,rim),
                (inner+.004,rim),(inner,rim+.003),
                (inner,.057),(.098,.058),
                (slot+.003,.058),(slot,.059),(slot,.061),
                (.102,.061)]
            for r,t in section:
                verts.append(xyz(u+x*k*r,v+y*k*r,z+sign*t))
        n=len(section)
        faces=[]
        for i in range(count):
            start=i*n
            nxt=((i+1)%count)*n
            for j in range(n):
                h=(j+1)%n
                faces.append((start+j,start+h,nxt+h,nxt+j))
        mesh(parent,label+' • wrap','black',verts,faces,smooth=True)


def bracer(roll, u, v, z, k):
    """The bracer and both bands turn as one below the second socket."""
    def layer(name,material,section):
        return profile(roll,name,material,u,v,z,[(k*r,d) for r,d in section],
                       'Z',24,-1)

    # A sloped shoulder leaves room for the return of the upper piston.
    # The inner wall is a continuous guide for the retracting wrist.
    layer('Bracer • collar','gold',[
        (.104,.179),(.155,.179),(.211,.189),(.219,.195),
        (.222,.214),(.232,.239),(.217,.239),(.214,.195),
        (.209,.1935),(.002,.1935),(.002,.1915),(.104,.1915)])
    layer('Bracer • chase','brass',[
        (.218,.239),(.232,.239),(.235,.246),(.218,.246)])
    layer('Bracer • scarlet shell','red',[
        (.217,.244),(.232,.244),(.241,.252),(.241,.278),
        (.230,.438),(.226,.469),(.213,.469)])
    layer('Bracer • lower seat','wine',[
        (.213,.460),(.229,.460),(.230,.470),(.213,.470)])
    layer('Cuff','gold',[
        (.213,.469),(.229,.469),(.235,.475),(.233,.514),
        (.227,.521),(.213,.521)])
    for sidewall in (-1,1):
        q(roll,'Bracer • joint','wine',(u+sidewall*.233*k,v,z-.354),
          (.010*k,.022*k,.170),.003)

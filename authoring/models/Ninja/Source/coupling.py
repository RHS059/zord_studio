from kit import *
from neck import riser
# Lower registration shoes and a flat upper saddle.
def improve():
    bear=parts['Bear']
    for n in ['Seat • frog','Lock tongue','Key slot','Saddle • crane']:
        o=bpy.data.objects.get(n)
        if o:bpy.data.objects.remove(o,do_unlink=True)
    box(bear,'Seat • frog','rubber',(0,.04,6.283),(1.32,1.124,.119),.033)
    for s in (-1,1):
        box(bear,'Rail • limit','dark',(s*.309,-.066,6.229),(.188,.571,.039),.012)
    # Keep the outer shoulder bracing below the head.
    for o in bear.children_recursive:
        if o.type!='MESH':continue
        z=o.parent['pivot'][2]+o.location.z
        for v in o.data.vertices:
            h=v.co.z+z
            if h>7.81:
                v.co.z-=max(0,(h-7.81)*.438,h-8.021) if 'modern' not in sys.argv else max(0,h-8.021)
        o.data.update()
    riser(bear)

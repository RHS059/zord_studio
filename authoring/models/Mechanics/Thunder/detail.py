"""Finish smaller fittings after all five component designs are assembled."""
from kit import *

def build():
    crown=bpy.data.objects.get('Lion • Crown')
    if crown:
        # Upper and lower catches are inside the helmet. Its throat remains open.
        for s in (-1,1):
            box(crown,'Crown • inner catch','dark',(s*.564,.033,8.634),(.097,.224,.167),.011)
            box(crown,'Crown • inside stop','black',(s*.558,.031,8.561),(.114,.247,.036),.004)
            if modern:
                for x,z in [(.686,8.852),(.548,8.476),(.752,8.971)]:
                    y=-.801+(x-.27)*.64-.054
                    cyl(crown,'Cheek fastener','pyrite',(s*x,y,z),.017,.036,'Y',6)
                for k in range(3):
                    t=.79+.07*k
                    box(crown,'Crown • exhaust','void',(s*.89*sin(t),.976*cos(t),8.426),(.021,.034,.106),rot=(0,0,90-s*degrees(t)))
    if not modern:return
    if "Lion" not in parts:return
    lion=parts['Lion']
    for s in [-1,1]:
        hand=bpy.data.objects['Lion • Gauntlet '+str(s)]
        paw=bpy.data.objects['Lion • Paw '+str(s)]
        x=s*2.195
        # Bevels terminate in a recessed concentric ring just above the wrist.
        # Bead and spanner recess on the outside of the cuff.
        for t in [-1,1]:
            for u in [-1,1]:
                cyl(hand,'Vambrace • stud','dark',(x+.196*u,t*.574,5.924),.035,.032,'Y',6)
                cyl(hand,'Wrist • lathe','steel',(x+.184*u,t*.57,5.273),.025,.039,'Y',6)
            for x1,z1 in [(2.231,8.307),(1.913,6.52),(2.916,6.626),(2.982,6.239)]:
                cyl(paw,'Shield • machine pin','pyrite' if z1>6.4 else 'steel',(x1*s,t*.761,z1),.021,.03,'Y',6)
            for k in range(5):
                a=(-53+26*k)*pi/180
                cyl(paw,'Shield • index','dark',(s*(2.286+.356*sin(a)),t*.786,6.172+.356*cos(a)),.018,.041,'Y',6)
        for k in range(4):
            z=7.07+k*.14
            x2=2.89-.091*(z-6.97)
            box(paw,'Shield • air vent','void',(s*x2,0,z),(.048,.774,.062),0,rot=(0,-s*5,0))
            box(paw,'Shield • louvre','dark',(s*(x2+.026),0,z-.018),(.018,.692,.021))
        for k in range(3):
            x=1.08+.089*k;y=-1.638+.036*k
            cyl(lion,'Cuirass • seal','pyrite',(s*x,y,7.717+.044*k),.022,.04,'Y',6)
    # Black dial recessed in a second mounting rim for the emerald.
    for k in range(12):
        t=2*pi*k/12.
        if k%3==0:continue
        x,z=sin(t)*.659,7.21+cos(t)*.659
        cyl(lion,'Bezel • socket','brass',(x,-1.842,z),.026,.021,'Y',6)
        cyl(lion,'Bezel • fastener','palegold',(x,-1.852,z),.014,.016,'Y',6)

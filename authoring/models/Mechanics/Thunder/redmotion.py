"""Rigid forward kinematics for the inverted folding core and removable face pieces."""
from kit import *
from mathutils import Quaternion
def Q(ax,degs):return Quaternion({'X':(1,0,0),'Y':(0,1,0),'Z':(0,0,1)}[ax],radians(degs))
def ramp(t,a,b):
    f=min(1,max(0,(t-a)/(b-a)))
    return f*f*(3-2*f)
class Rig:
    def __init__(self,joints):
        self.joints=joints
        self.attach={}
        self.pose(0,init=True)
    def pose(self,u,armor=0,legarmor=0,init=False):
        R=lambda a,b:ramp(u,a,b)
        roll=Q('Y',180*(1-R(.396,.634)))
        body={};table={};hard={}
        for ob in self.joints:
            t=ob['stage'];s=ob['side'];b=ob.get('branch',0)
            l=V(ob['rest']);q=Quaternion()
            if t=='core':q=roll
            elif t=='hip':
                a=(3 if s>0 else 50)
                q=Q('Y',-s*a*(1-R(.152,.351)))@Q('Z',-s*90*(1-R(.321,.55)))
                l.x+=s*(legarmor*.30+.18*(1-R(.34,.526)))
                l.z-=.183*(1-R(.204,.356)) if s<0 else 0
            elif t=='knee':
                q=Q('X',(68.2 if s>0 else 37)*(1-R(.1,.264)))
            elif t=='shoe':
                l.y-=.023*legarmor
                l.z-=(.236 if s<0 else 0)*(1-R(.535,.619))
                q=Q('X',(-51 if s>0 else 126)*(1-R(.477,.621)))
            elif t=='toe_slide':
                l.y+=.66*(legarmor+(1-legarmor)*(1-R(.478,.621) if s>0 else 0))
            elif t in ('helmet','lift_lower','lift_upper'):
                stroke=(1.325-.125*armor)*R(.65,.75)
                l.z+=stroke-1.20 if t=='helmet' else stroke*(1 if t=='lift_lower' else 2)/3
            elif t=='slide':l.z+=.648*(1-R(.76,.87))
            elif t=='hatch':q=Q('X',270*(1-R(.535,.659)))
            elif t=='tongue':
                q=Q('X',-90*(1-R(.548,.632)))
            elif t=='guide':
                l.x+=s*(.19*armor+.143*(1-R(.272,.386)))
            elif t=='shoulder':
                q=Q('Y',s*(6*(1-R(.19,.35))-11.6*armor))
                l.x+=s*(.397*armor+.224*(1-R(.272,.386)))
                l.z-=.071*R(.21,.39)*(1-armor)
            elif t=='fork':
                f=1-R(.21,.394)
                l.y+=b*(.058+.271*f)
                if modern:
                    # First free the interlocking tabs along their axis.
                    separate=b*.078*R(.297,.35)*(1-R(.394,.445))
                    l.y+=separate
                    # Follow the local hand axis while the forearm is pitched.
                    l.z-=separate*tan(radians(13))
                q=Q('Z',s*b*39*f)@Q('Y',-s*(89 if b<0 else 80)*f)
            elif t=='elbow':
                f=1-R(.171,.351)
                q=Q('Y',s*(48 if b<0 else 3)*f)@Q('X',-13*(1-f)*(1-armor))
                # Resolve the two halves onto a common elbow axis in Warrior.
                l.y-=b*.058
            elif t=='wrist':
                q=Q('Y',s*9*(1-R(.139,.32)))@Q('X',-b*14*(1-R(.145,.28)))

            elif t=='finger':
                blend=R(.274,.381) if 'Thumb' in ob.name else R(.15,.296)
                deg=ob['angle_Claw']*(1-blend)+ob['angle_Fist']*blend
                if 'Thumb' in ob.name:
                    # Open the thumb away from the path of the curling index.
                    key=ob.name.split('Thumb')[-1].split('.')[0]
                    deg+={'Lift':-30,'Swing':25,'Tip':-48,'Roll':-30}[key]*R(.10,.19)*(1-R(.316,.411))
                q=Quaternion(V(ob['joint_axis']),radians(deg))
            elif t=='claw':
                q=Q('Y',-s*41*(1-R(.127,.28)))
            elif t=='antler':q=Q('X',142*(1-R(.674,.827))-5*R(.672,.857)*(1-armor))
            elif t=='jaw':q=Q('X',29*(1-R(.627,.809)))
            elif t=='fin':q=Q('X',-27*(1-R(.644,.766)))@Q('Z',36*(1-R(.644,.766)))
            if t in ('mask','apron'):
                if t=='mask':
                    q=Q('X',5.0*(1-armor))
                    l.y-=.412-.197*armor
                hard[t]=ob
            body[ob]=(l,q)
            if t=='core':table[ob]=Matrix.Identity(4)
            else:table[ob]=table[ob.parent]@Matrix.LocRotScale(l,q,None)
            if init and t=='shoe':
                name='mask' if s>0 else 'apron'
                pos=roll@table[ob].translation
                pos+=V((-.921,-.186,.32)) if s>0 else V((.041,0,-.933))
                orient=Q('Y',90*s)@Q('Z',-90*s)
                if s>0:orient=Q('Z',20)@Q('Y',-9)@orient
                self.attach[name]=(pos,orient)
        for name,ob in hard.items():
            s=-1 if name=='mask' else 1
            end,q=body[ob]
            release=R(.007,.104)
            pos,ori=self.attach[name]
            if name=='apron':end.y-=.042*(1-armor)
            # Loose parts remain independent of the core during the turnover.
            point=pos+V((s*.662,-.164,.073))*release
            hover=V((s*3.81,-2.04,1.14 if s<0 else -.37))
            point=point.lerp(hover,R(.109,.446))
            point=point.lerp(end+V((0,-1.32,0)),R(.598,.834 if s<0 else .865))
            point=point.lerp(end,R(.837 if s<0 else .871,.96 if s<0 else .99))
            q=ori.slerp(q,R(.145,.828))
            body[ob]=(roll.inverted()@point,roll.inverted()@q)
        return body

"""Dragonzord rigid body chain. Design space is Z up, -Y facing."""
from kit import *
from mathutils import Quaternion
joints={}
HAND=.85
sides=[(-1,'_R'),(1,'_L')]
digits=['Thumb','Index','Middle','Ring','Little']
lengths=[1.38,1.27,1.12,1.02,.93,2.26]
def j(n,parent,p):
 o=joint(joints[parent] if parent else None,n,p)
 o.rotation_mode='QUATERNION'
 joints[n]=o
 return o
def ctr(n):return V(joints[n]['pivot'])
def Q(a,d):return Quaternion({'X':(1,0,0),'Y':(0,1,0),'Z':(0,0,1)}[a],radians(d))
def weight(t,a,b):
 k=max(0,min(1,(t-a)/(b-a)))
 return k*k*(3-2*k)
def skeleton():
 joints.clear()
 j('Dragonzord',None,(0,0,0))
 j('Pelvis','Dragonzord',(0,0,4.92))
 j('Waist','Pelvis',(0,0,5.44))
 j('Neck','Waist',(0,.13,7.78))
 j('Head','Neck',(0,-.153,8.49))
 j('Crown','Head',(0,.665,8.422))
 j('Crest','Crown',(0,0,9.35))
 j('Hatch','Crown',(0,.71,8.715))
 j('Jaw','Head',(0,-.801,8.436))
 j('Breast','Waist',(0,-1.35,6.34))
 for s,a in sides:
  j('Split'+a,'Waist',(.53*s,.08,7.715))
  j('Crank'+a,'Split'+a,(1.281*s,-.643,5.62))
  j('RunnerBase'+a,'Split'+a,(1.281*s,-.643,5.62))
  j('Mantle'+a,'Split'+a,(1.281*s,-.248,6.08))
  j('Runner'+a,'Mantle'+a,(1.746*s,.162,6.634))
  j('Carriage'+a,'Mantle'+a,(1.746*s,.162,6.634))
  j('Shoulder'+a,'Carriage'+a,(1.746*s,.162,6.634))
  j('Elbow'+a,'Shoulder'+a,(1.746*s,.162,7.474))
  j('Forearm'+a,'Elbow'+a,(1.746*s,.162,7.768))
  j('Wrist'+a,'Forearm'+a,(1.746*s,.162,8.406))
  for i,d in enumerate(digits):
   x,y,z=ctr('Wrist'+a)+HAND*(V((-s*.173,.367,.238)) if i==0 else V((0,.329-(i-1)*.22,.819)))
   j(d+a,'Wrist'+a,(x,y,z))
   j(d+'Tip'+a,d+a,(x,y,z+(.455 if i==0 else .388)*HAND))
   if i:j(d+'Distal'+a,d+'Tip'+a,(x,y,z+.673*HAND))
  j('Belt'+a,'Pelvis',(.784*s,.07,5.418))
  j('Hip'+a,'Belt'+a,(1.065*s,-.04,4.695))
  j('Door'+a,'Hip'+a,(1.065*s,-.774,4.228))
  j('Knee'+a,'Hip'+a,(1.065*s,-.217,2.789))
  j('ShoeLink'+a,'Knee'+a,(1.065*s,.532,1.918))
  j('Ankle'+a,'ShoeLink'+a,(1.065*s,.02,.942))
  j('Toe'+a,'Ankle'+a,(1.065*s,-.889,.574))
 y=1.431
 for i,l in enumerate(lengths):
  j('Tail_%02d'%(i+1),'Pelvis' if i==0 else 'Tail_%02d'%i,(0,y,4.713))
  y+=l
 for i,n in enumerate(('Blue','Yellow','Black_L','Black_R','Black_Back','Red','Pink','Red_Head')):
  j('Dino_'+n,'Dragonzord',((-1 if i in (1,3,5) else 1)*({1:51,3:42,5:33}.get(i,35+i*4)),(-10 if i==5 else 0),2))
def pose(mode,t):
 f=lambda a,b: weight(t,a,b)
 P={n:[V(g['rest']),Quaternion()] for n,g in joints.items()}
 def T(n,v):P[n][0]+=V(v)
 def R(n,q):P[n][1]=q
 def A(n,x=0,y=0,z=0):R(n,Q('Z',z)@Q('Y',y)@Q('X',x))
 mega=mode=='Mega'
 release=f(.05,.8)
 pull=f(1.,1.88);apart=f(.42,1.3)-f(2.,3.)
 fold=f(3.,4.77);lock=f(5,6.94);arms=f(2.65,4.62)
 lift=f(2.6,6.91)
 join=f(7.02,9.)
 settle=f(9.,10.)
 # Body level changes independently from the hip and knee motions.
 T('Pelvis',(0,0,-.001+lift*(2.335 if mega else .914)+.4*(lift-settle)))
 # The visor and chin are machined into the top face of the mandible.
 # No counter-rotation, translation, masking trick, or second reveal hinge.
 A('Jaw',9*(1-f(.07,.81))+(0 if mega else 90*f(4.95,6.37)))
 A('Crest',72*lock if mega else 0)
 T('Crest',(0,.292*f(4.83,5.56),.493*f(4.77,5.64) if mega else 0))
 A('Hatch',98*lock if mega else 0)
 T('Hatch',(0,.146*f(4.82,5.31) if mega else 0,0))
 for s,a in sides:
  # Open shells at the neck. The rear link swings out with the hip.
  gap=1.12*apart
  span=90*lock if mega else 0
  A('Split'+a,0,-s*span,47*s*apart)
  T('Split'+a,(s*(gap+(.653*lock if mega else 0)),0,0))
  belt=ctr('Belt'+a)-ctr('Split'+a)
  off=Q('Y',-s*span)@belt-belt
  T('Belt'+a,off+V((s*(gap+(.924*lock if mega else 0)),0,-.58*lock-.136*sin(pi*lock) if mega else 0)))
  A('Belt'+a,0,0,47*s*apart)
  A('Hip'+a,0,-s*(12.7*(1-fold)+1.8*fold),s*4*(1-fold))
  A('Door'+a,-69*(f(2.735,3.35)-(.5*f(4.012,4.224)+.308*f(4.347,4.51)+.192*f(4.637,4.898))))
  T('Door'+a,(0,-.435*fold,.092*fold+.36*(f(4.04,4.246)-f(4.51,4.795))))
  A('Knee'+a,-178*fold)
  T('Knee'+a,(0,.114*fold,.05*fold))
  swing=103.2*f(3.045,4.537)
  A('ShoeLink'+a,swing)
  A('Ankle'+a,88*fold-swing,12.7*s*(1-fold))
  A('Toe'+a,-88*f(3.4,4.31))
  # The shoulder assemblies are the two halves of the gold chest.
  if not mega:
   swing=f(5.41,6.94)
   A('Mantle'+a,0,0,-90*s*swing)
   travel=.64*f(4.86,5.44)+.35*sin(pi*swing)
   A('Crank'+a,0,0,90*s*swing)
   T('Crank'+a,(0,-travel,0))
   T('RunnerBase'+a,(0,-travel,0))
   T('Mantle'+a,(-s*.395*sin(.5*pi*swing),-travel-.395*(1-cos(.5*pi*swing)),0))
  # The rigid arm folds outside the pocket. A carriage then draws the
  # folded elbow and fist aft. No link is scaled at any stage.
  reach=f(2.82,3.81)
  rack=f(3.82,4.85)
  close=f(2.61,3.51)
  T('Runner'+a,(0,-.845*(1-rack),0))
  T('Carriage'+a,(0,-1.69*(1-rack),0))
  A('Shoulder'+a,70+65*reach,0,s*26*(1-reach))
  A('Elbow'+a,21-126*reach)
  R('Wrist'+a,Q('X',-3-57*f(3.29,3.81))@Q('Z',-s*(12+78*f(2.82,3.26))))
  for i,d in enumerate(digits):
   if i:
    close=f(2.61,3.51)
    spread=(2.5-i)*-3.6*(1-close)
    R(d+a,Q('X',spread)@Q('Y',-s*(5+79*close)))
    A(d+'Tip'+a,0,-s*(7+87*close))
    A(d+'Distal'+a,0,-s*(5+70*close))
   else:
    close=f(2.61,3.52)
    R(d+a,Q('X',-9-53*f(2.61,3.04)+28*f(3.47,3.79))@Q('Y',-s*(12+53*close))@Q('Z',s*(7+89*close)))
    A(d+'Tip'+a,0,-s*(6+69*f(3.43,3.79)))
 # Release the breast assembly and tail. Both are separate pieces.
 tray=f(1.86,4.91)
 T('Breast',((19 if mega else 5.28)*tray,-(4.62*pull)+(2.825 if mega else 3.151)*f(3.37,4.91),(-2.7 if mega else -4.902)*tray))
 R('Breast',Q('Z',-18*sin(pi*tray)))
 tail=f(.87,4.82)
 T('Tail_01',((25 if mega else 5.28)*tail,1.42*release+(2.71 if mega else -5.769)*f(2.957,4.86),(-2.2 if mega else -1.69)*tail+(0 if mega else .764*(f(3.33,4.38)-f(4.57,5.446)))))
 angles=[-44,-6,10,26,33,33]
 for i,v in enumerate(angles):A('Tail_%02d'%(i+1),v*(1-tail)+(90 if not i else 0)*tail)
 for n,c in blocks(mega).items():
  ob='Dino_'+n
  if not mega and n in ('Pink','Red','Red_Head'):continue
  p=P[ob][0];end=V(c[0]);idx=0 if n in ('Red','Pink','Black_Back') else .34 if n in ('Blue','Yellow') else .54
  # Red center and yellow/blue blocks enter beneath the raised yoke.
  direct=f(6.75+idx,8.48+idx)
  depth=end.y
  level=end.z
  if n=='Red_Head': depth+=3.62*(1-f(9.,9.71))
  if n=='Red': level-=.649*(1-f(8.364,8.612))
  if n in ('Blue','Yellow'): direct=f(7.65,9.)
  d=f(.162,2.5)
  P[ob][0]=V((p.x+(end.x-p.x)*direct,depth*d,p.z+(level-p.z)*d))
 return {joints[n]:v for n,v in P.items()}
def blocks(mega):
 data={}
 for s,a in sides:
  data['Yellow' if s==-1 else 'Blue']=((s*1.185,-.28,1.68),(1.966,2.191,3.36))
  data['Black'+a]=((s*(2.805 if not mega else 2.446),.211 if not mega else .058,5.985 if not mega else 5.23),(1.464,1.96,3.64))
 data['Black_Back']=((0,1.818 if not mega else 1.6445,7.01 if not mega else 6.54),(4.22,1.213,1.55))
 data['Red']=((0,.0,5.465),(3.428,2.076,4.21))
 data['Red_Head']=((0,.034,8.762),(1.518,1.103,2.384))
 data['Pink']=((0,-1.341,6.27),(3.804,.574,1.314))
 if not mega:
  for n in ('Red','Pink','Red_Head'):data[n]=(ctr('Dino_'+n).to_tuple(),data[n][1])
 return data

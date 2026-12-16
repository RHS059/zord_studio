import bpy as b,bmesh,math,os
from mathutils import Vector as V,Matrix
from math import sin,cos,pi
b.ops.wm.read_factory_settings(use_empty=True)
S=b.context.scene
def mat(n,c,m=.4,r=.28,e=0):
 a=b.data.materials.new(n);a.use_nodes=True;p=a.node_tree.nodes.get('Principled BSDF').inputs
 v=[(int(c[i:i+2],16)/255)**2.2 for i in (0,2,4)]+[1]
 for key,val in [('Base Color',v),('Metallic',m),('Roughness',r),('Emission Color',v),('Emission Strength',e)]:p[key].default_value=val
 a.diffuse_color=v;return a
R=mat('Vermilion','c50e23',.35,.22);D=mat('Oxblood','620f24');K=mat('Carbon','191d26');G=mat('Graphite','434853',.7);A=mat('Titanium','b7bfc9',.73);W=mat('Platinum','eef1f5',.68,.21);Y=mat('Amber','ffb83b',.48);B=mat('Optic','00ccff',.2,.17,1.3);E=mat('Sensor','00ccff',.3,.2,.6)
joints=[];parts={}
def joint(n,p,parent=None):
 global J
 J=b.data.objects.new(n,None);S.collection.objects.link(J);J.empty_display_size=.13;J.parent=parent;J.location=V(p)-parts[parent] if parent else p;parts[J]=V(p);joints.append(J);return J
def mesh(v,f,m,d):
 g=b.data.meshes.new(J.name);g.from_pydata([V(p)-parts[J] for p in v],[],f);bm=bmesh.new();bm.from_mesh(g);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 if d:bmesh.ops.bevel(bm,geom=list(bm.edges),offset=d,segments=1 if d<.016 else 2,affect='EDGES',clamp_overlap=True)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(g);bm.free();g.update();g.materials.append(m);o=b.data.objects.new(J.name+' / '+m.name,g);S.collection.objects.link(o);o.parent=J;return o
def loft(rows,m,d=.018):
 n=len(rows[0]);v=sum(rows,[]);l=len(v)-n
 return mesh(v,[list(range(n)),list(range(l,l+n))]+[(i+j,i+(j+1)%n,i+n+(j+1)%n,i+n+j) for i in range(0,l,n) for j in range(n)],m,d)
def hull(m,*rows,x=0,d=.025):
 return loft([[(x+a*w/2,y+c*h/2,z) for a,c in [(-.68,-1),(.68,-1),(1,-.68),(1,.68),(.68,1),(-.68,1),(-1,.68),(-1,-.68)]] for z,y,w,h in rows],m,d)
def side(m,x,w,pts,d=.015):return loft([[(i,-f,z) for f,z in pts] for i in (x-w/2,x+w/2)],m,d)
def front(m,y,w,pts,d=.012):return loft([[(x,i,z) for x,z in pts] for i in (y-w/2,y+w/2)],m,d)
def box(m,x,y,z,w,h,t,d=.02):return side(m,x,w,[(-y+i*h/2,z+j*t/2) for i,j in [(-1,-1),(1,-1),(1,1),(-1,1)]],d)
def pin(m,x,y,z,r,w,axis=0,n=20,d=.01,r2=None):
 a=V((x,y,z));u=V.Identity if False else Matrix.Identity(3);return loft([[a+u[axis]*k*w/2+(u[(axis+1)%3]*cos(i*2*pi/n)+u[(axis+2)%3]*sin(i*2*pi/n))*rad for i in range(n)] for k,rad in [(-1,r),(1,r if r2 is None else r2)]],m,d)
def hub(x,y,z,r,s):
 for a,t,m in [(1,0,K),(.86,.035,A),(.65,.057,G),(.48,.073,W),(.21,.085,G)]:pin(m,x+s*t,y,z,r*a,.055 if not t else .027,n=8 if a==.21 else 20)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"master.py")).read())
root=joint('Tyrannosaurus',(0,0,0))
hip=joint('Pelvis',(0,0,3.23),root)
hull(K,(2.68,.04,.86,.76),(3.33,0,1.56,1.18),(3.76,0,1.42,1.08))
hull(R,(3.62,0,1.94,1.32),(3.82,0,1.94,1.32),(3.91,0,1.68,1.12))
box(K,0,-.655,3.76,.74,.14,.3);box(E,0,-.733,3.77,.49,.032,.105)
sp=joint('Spine',(0,0,3.9),hip)
hull(K,(3.85,0,1.48,1.07),(4.45,0,1.67,1.35),(5.47,0,1.83,1.39),(5.62,0,1.5,1.17))
box(A,0,-.595,4.18,.74,.11,.5)
for s in [-1,1]:
 box(G,s*.425,.68,4.61,.54,.16,.73);box(A,s*.425,.771,4.61,.415,.05,.58)
 for i in range(6):box(K,s*.425,.8,4.43+.074*i,.3,.02,.04,.005)
ch=joint('Chest hinge',(0,-.635,4.35),sp)
hull(A,(4.32,-.55,1.14,.48),(4.75,-.574,1.68,.87),(5.35,-.54,1.83,.95),(5.61,-.41,1.52,.68))
for s in [-1,1]:
 front(D,-.883,.302,[(s*f,z) for f,z in [(.353,5.32),(.917,5.472),(.957,5.002),(.383,4.761)]],.033)
 front(R,-1.004,.132,[(s*f,z) for f,z in [(.36,5.315),(.952,5.519),(.883,5.096),(.37,4.886)]],.031)
 front(Y,-1.065,.036,[(s*f,z) for f,z in [(.373,5.041),(.842,5.22),(.826,5.144),(.373,4.961)]])
 front(A,-.993,.115,[(s*f,z) for f,z in [(.103,4.714),(.853,4.971),(.639,4.578),(.227,4.396)]])
box(G,0,-1.016,5.1,.726,.075,.72);box(D,0,-1.058,4.92,.63,.03,.25)
front(Y,-1.089,.061,[(-.293,5.46),(.293,5.46),(.293,5.11),(.181,5.015),(.116,5.015),(.116,5.316),(.086,5.316),(.086,4.824),(-.086,4.824),(-.086,5.316),(-.116,5.316),(-.116,5.015),(-.181,5.015),(-.293,5.11)])
front(R,-.981,.065,[(-.285,4.706),(.285,4.706),(.2,4.48),(-.2,4.48)])
cuts=0
def cut(o,c):
 global cuts
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.to_mesh(o.data);bm.free()
 b.context.view_layer.update()
 mod=o.modifiers.new('Machined recess','BOOLEAN');mod.object=c;mod.operation='DIFFERENCE';mod.solver='EXACT'
 dg=b.context.evaluated_depsgraph_get();new=b.data.meshes.new_from_object(o.evaluated_get(dg))
 assert len(new.polygons)>0 and len(new.vertices)!=len(o.data.vertices),o.name
 o.modifiers.clear();o.data=new;b.data.objects.remove(c,do_unlink=True);cuts+=1
def bevel(o,d=.006):
 a=o.modifiers.new('Cut edge','BEVEL');a.width=d;a.segments=1;a.limit_method='ANGLE'
neck=joint('Neck',(0,0,5.61),sp)
pin(K,0,0,5.65,.58,.22,2)
hull(R,(5.64,0,1.41,1.18),(5.84,-.005,1.18,1.06),(6.42,-.04,.97,.89))
head=joint('Skull',(0,0,6.36),neck)
hull(D,(6.05,.1,.94,.72),(6.53,.06,1.13,.98),(6.75,.05,.9,.79))
def muzzle(m,rows,d=.015):
 return loft([[(x*w/2,-f,z+t*h) for x,t in [(-.78,0),(.78,0),(1,.2),(1,.69),(.67,1),(-.67,1),(-1,.69),(-1,.2)]] for f,z,w,h in rows],m,d)
muzzle(R,[(-.34,6.34,1,.27),(.25,6.3,1.22,.53),(.72,6.286,1.09,.45),(1.27,6.26,.9,.315),(1.59,6.235,.743,.206)])
muzzle(W,[(.38,6.236,1.11,.096),(1.28,6.185,.88,.092),(1.57,6.17,.72,.08)])
muzzle(K,[(.32,6.21,.86,.075),(1.49,6.15,.59,.08)])
muzzle(A,[(-.39,6.52,.64,.145),(.17,6.77,.67,.106),(.71,6.67,.48,.088),(1.07,6.6,.28,.045)])
crest=side(R,0,.19,[(-.42,6.67),(-.19,6.925),(.68,6.991),(.52,6.826),(.06,6.789)],.022)
for f in [.13,.267]:cut(crest,box(K,0,-f,6.995,.28,.062,.176,0))
for s in [-1,1]:
 side(R,s*.43,.21,[(-.59,6.17),(-.7,6.32),(-.58,6.77),(-.27,6.85),(-.09,6.51),(-.22,6.12)])
 o=side(R,s*.596,.23,[(-.42,6.59),(-.16,6.82),(.26,6.74),(.42,6.48),(.25,6.02),(-.19,6.06)],.033)
 for i in range(3):cut(o,box(K,s*.715,-.007+i*.083,6.755-i*.018,.128,.036,.187,0))
 cut(o,pin(K,s*.711,-.045,6.394,.207,.1,d=0));bevel(o)
 pin(D,s*.675,-.045,6.394,.198,.032);pin(R,s*.71,-.045,6.394,.153,.09,n=12);pin(R,s*.758,-.045,6.394,.109,.034,n=12)
 side(W,s*.715,.022,[(-.277,6.32),(-.14,6.117),(.186,6.094),(.215,6.176),(-.102,6.198),(-.236,6.375)],.006)
 for matl,x,pts in [(K,.529,[(.278,6.708),(.474,6.759),(.854,6.595),(.54,6.496),(.363,6.513)]),(B,.564,[(.366,6.659),(.493,6.695),(.749,6.599),(.55,6.547),(.424,6.561)])]:side(matl,s*x,.087,pts,.014)
 side(R,s*.483,.172,[(.295,6.714),(.47,6.8),(.94,6.601),(.788,6.602),(.469,6.728)],.01)
 side(R,s*.439,.095,[(.77,6.48),(.92,6.559),(1.293,6.438),(1.355,6.289),(.875,6.33)])
 side(K,s*.412,.035,[(1.365,6.414),(1.494,6.392),(1.473,6.343),(1.392,6.354)],.005)
 for i,f in enumerate([.735,.958,1.149,1.325,1.495]):
  h=[.084,.153,.12,.111,.156][i]
  z=6.242-.05*f
  side(W,s*(.489-.11*f),.085,[(f-.071,z),(f+.066,z),(f-.035,z-h-.039)],.005)
 # crown, the rearward crest repeats the tapered silhouette of the tail
 side(D,s*.482,.25,[(-.16,6.7),(-.36,6.86),(-.97,7.02),(-1.328,7.28),(-1.084,6.852),(-.354,6.397)])
 side(R,s*.54,.175,[(-.193,6.68),(-.405,6.922),(-1.06,7.108),(-1.384,7.366),(-1.228,7.024),(-.338,6.502)])
 side(Y,s*.636,.036,[(-.351,6.747),(-.99,7.034),(-1.201,7.202),(-1.092,6.989),(-.48,6.657)])
 side(R,s*.507,.21,[(-.463,6.643),(-1.059,6.686),(-.712,6.429),(-.36,6.252)])
 pin(K,s*.779,-.045,6.394,.114,.032,n=12)
 pin(Y,s*.801,-.045,6.394,.077,.03,n=10)
 side(K,s*.438,.087,[(.891,6.398),(1.301,6.36),(1.239,6.458),(.944,6.52)])
 for j in range(3):
  f=.964+j*.093
  side(Y,s*.485,.019,[(f,6.419-j*.012),(f+.046,6.419-j*.012),(f+.009,6.494-j*.017),(f-.03,6.494-j*.017)],.003)
jaw=joint('Mandible',(0,-.245,6.32),head)
muzzle(W,[(.17,6.045,.91,.285),(.536,5.926,1,.223),(1.14,5.786,.807,.142),(1.482,5.75,.65,.102)])
muzzle(G,[(.42,6.071,.91,.089),(1.18,5.886,.76,.055),(1.467,5.824,.616,.049)],.007)
for s in [-1,1]:
 pin(A,s*.158,-.81,6.048,.108,.64,1,12);pin(G,s*.158,-1.137,6.048,.076,.021,1,12)
 for f in [.834,1.039,1.231,1.405]:
  z=6.27-.267*f
  side(W,s*(.468-.133*f),.065,[(f-.059,z-.028),(f+.058,z-.028),(f-.027,z+.074)],.005)
 side(A,s*.418,.096,[(.237,6.212),(.93,5.912),(.651,5.987),(.258,6.03)])
for s,label in [(-1,'R'),(1,'L')]:
 x=s*1.196
 sh=joint('Shoulder.'+label,(s*.88,0,5.12),sp)
 o=side(R,x,.677,[(-.657,4.775),(-.657,5.572),(.326,5.572),(.61,5.47),(.61,4.795),(.38,4.697),(-.5,4.697)],.045)
 cut(o,pin(K,s*1.52,0,4.728,.318,.421,d=0))
 for z in [5.064,5.218]:cut(o,box(K,x,.664,z,.8,.212,.069,0))
 for i in range(3):
  y=.179+i*.148;cut(o,box(K,s*1.497,y,5.53,.21,.074,.323,0));box(D,s*1.398,y,5.437,.021,.073,.135,.002)
 cut(o,box(K,s*1.53,-.25,5.287,.15,.19,.263,0));box(G,s*1.47,-.25,5.28,.035,.165,.234)
 # Winged shoulder covers with working hot air outlets
 cap=side(D,s*1.461,.394,[(-.91,5.778),(-.531,5.272),(.423,5.018),(.713,5.441),(.549,5.617),(-.237,5.754)],.026)
 side(R,s*1.315,.693,[(-1.02,5.854),(-.519,5.423),(.653,5.32),(.727,5.509),(.458,5.703),(-.262,5.76)],.027)
 side(K,s*1.668,.047,[(-.523,5.525),(-.084,5.182),(.348,5.146),(.452,5.38)])
 for j in range(4):
  f=.382-j*.162;z=5.194+j*.026
  side(Y,s*1.702,.043,[(f-.092,z),(f-.032,z),(f-.154,z+.165),(f-.219,z+.172)],.006)
 for j in range(3):cut(cap,box(K,s*1.671,-.561+j*.132,5.199+j*.026,.127,.061,.157,0))
 arm=joint('Upper arm.'+label,(x,0,4.767),sh)
 pin(A,x,0,4.767,.273,.757);hub(s*1.57,0,4.767,.232,s)
 side(A,x,.353,[(-.22,4.75),(.181,4.812),(.374,4.336),(.01,4.311)],.034)
 side(G,x+s*.177,.035,[(-.12,4.586),(.132,4.577),(.272,4.388),(.085,4.362)])
 elbow=master_joint('Elbow.'+label,(x,-.274,4.12),arm)
 side(W,x,.386,[(.469,4.221),(.578,4.347),(1.017,4.301),(1.109,4.09),(.611,3.953),(.465,3.984)],.035)
 side(R,x,.426,[(.529,4.209),(.431,4.442),(.946,4.358),(1.051,4.178),(.637,4.114)])
 side(Y,x+s*.22,.032,[(.63,4.284),(.973,4.26),(.768,4.192)])
 hand=joint('Wrist.'+label,(x,-1.038,4.184),elbow)
 pin(A,x,-1.038,4.184,.161,.417);hub(x+s*.21,-1.038,4.184,.101,s)
 side(G,x,.414,[(.976,4.234),(1.262,4.47),(1.402,4.3),(1.122,4.082)])
 for k in [-1,0,1]:
  side(Y,x+k*.154,.126,[(1.126,4.311),(1.324,4.558),(1.535,4.467),(1.576,4.252),(1.538,4.051),(1.448,4.359),(1.356,4.383),(1.245,4.256)],.014)
 side(Y,x,.157,[(1.121,4.175),(1.203,3.919),(1.422,3.944),(1.3,4.014),(1.3,4.252)])
 x=s*.995
 thigh=joint('Hip.'+label,(x,0,3.222),hip)
 pin(K,s*.812,0,3.202,.48,.604)
 hull(R,(2.802,-.147,.925,1.11),(3.129,-.047,1.09,1.39),(3.49,.007,.984,1.107),(3.626,0,.747,.79),x=x)
 side(A,x,.25,[(.414,3.621),(.593,3.458),(.68,3.322),(.69,3.146),(.617,3.108),(.354,3.486)])
 side(R,s*1.55,.2,[(-.476,3.371),(-.233,3.651),(.283,3.651),(.603,3.145),(.462,2.89),(-.44,2.945)],.032)
 side(K,s*1.656,.029,[(-.35,3.355),(-.192,3.551),(.227,3.551),(.469,3.144),(.362,3.014),(-.27,3.044)])
 side(Y,s*1.678,.022,[(-.186,3.466),(.158,3.466),(.33,3.159),(.236,3.114),(.044,3.292),(.147,3.119),(.003,3.115)],.004)
 hull(G,(1.996,-.38,.65,.7),(2.739,-.161,1.01,1.19),(2.88,-.134,.919,1.08),x=x)
 hull(A,(2,-.441,.823,.796),(2.489,-.279,1.085,1.265),(2.819,-.181,1.097,1.226),x=x)
 o=side(W,s*1.48,.254,[(-.435,2.755),(.872,2.755),(1.058,2.293),(.932,1.941),(.622,1.817),(.241,1.83),(-.196,2.078)],.037)
 for i in range(3):cut(o,box(K,s*1.574,.35-i*.136,2.751,.19,.064,.331,0))
 cut(o,box(K,s*1.624,-.408,2.427,.122,.633,.373,.018))
 box(A,s*1.573,-.408,2.427,.041,.582,.321)
 for f in [.19,.618]:pin(G,s*1.595,-f,2.43,.03,.012,n=8,d=.002)
 cut(o,box(K,s*1.611,-.673,2.149,.119,.674,.045,0))
 for z in [2.311,2.449]:cut(o,box(K,s*1.48,.413,z,.331,.277,.067,0))
 for z in [2.309,2.448]:cut(o,box(K,s*1.48,-1.064,z,.304,.254,.055,0))
 box(K,x,-.851,2.444,.208,.124,.656)
 for t in [-1,1]:box(W,x+t*.222,-.837,2.542,.238,.172,.48)
 shin=master_joint('Knee.'+label,(x,-.457,1.667),thigh)
 # Full flanged shanks, vented outer braces and three individual climbing toes
 calf=side(R,x,.844,[(.718,1.351),(.723,1.182),(.468,.927),(.261,.472),(-.31,.451),(-.496,1.012),(-.061,1.332)],.035)
 for z in [.824,.941]:cut(calf,box(K,x,.46,z,.961,.218,.048,0))
 side(D,x,.616,[(.718,1.3),(.834,1.311),(.761,1.101),(.428,.815),(.306,.554),(.237,.554)])
 side(Y,x,.361,[(.81,1.292),(.765,1.154),(.586,1.014),(.788,1.301)])
 side(G,x+s*.403,.11,[(-.391,.848),(-.274,.544),(.242,.529),(.573,1.206),(.162,1.334)])
 plate=side(A,x+s*.471,.14,[(.705,1.367),(.188,1.249),(-.293,.701),(-.199,.458),(.136,.45),(.323,.881),(.708,1.176)],.025)
 for z in [1.199,1.294]:cut(plate,box(K,x+s*.523,-.675,z,.207,.173,.049,0))
 side(W,x+s*.55,.062,[(.204,1.104),(.422,1.167),(.151,.782),(-.037,.722)])
 side(D,x+s*.404,.194,[(.149,1.278),(-.588,1.197),(-.411,.772),(-.224,.688)],.024)
 for i in range(3):
  z=.873+.088*i
  side(Y,x+s*.508,.038,[(-.289,z),(-.169+.071*i,z),(-.133+.068*i,z+.039),(-.342,z+.039)],.004)
 foot=joint('Ankle.'+label,(x,0,.483),shin)
 pin(D,x,0,.478,.26,1.117);hub(x+s*.567,0,.478,.23,s)
 side(K,x,1.036,[(-.67,.004),(.784,.004),(.719,.323),(-.55,.33)])
 side(R,x,1.108,[(-.598,.048),(-.497,.314),(-.166,.487),(.564,.406),(.976,.114),(.862,.041)],.038)
 side(A,x,.896,[(-.975,.024),(-.642,.351),(-.382,.376),(-.418,.029)])
 side(W,x,1.22,[(-.721,.523),(-.326,.193),(-.19,.016),(.638,.02),(.434,.367),(.267,.525),(.136,.261),(-.218,.33)],.026)
 side(G,x+s*.608,.069,[(-.49,.426),(-.116,.051),(.322,.076),(.143,.239)])
 side(Y,x+s*.648,.024,[(-.297,.289),(-.109,.106),(.155,.127)],.004)
 for k in [-1,0,1]:
  f=1.653-.225*abs(k);tx=x+k*.438
  side(G,tx,.396,[(.355,.009),(.346,.357),(.646,.523),(f-.347,.309),(f-.264,.004)],.027)
  side(W,tx,.417,[(.329,.383),(.539,.594),(.721,.586),(f-.371,.362),(f-.294,.157),(.837,.332),(.544,.223)],.032)
  hull(Y,(.004,-(f-.321),.383,.641),(.111,-(f-.342),.369,.539),(.334,-(f-.511),.289,.294),x=tx,d=.017)
prev=hip
path=[(.321,3.097,.836),(1.446,2.553,1.054),(2.449,1.646,.953),(3.471,.981,.8),(4.487,.717,.702),(5.539,.757,.602),(6.39,1.088,.485),(7.082,1.661,.333),(7.617,2.597,.042)]
for i,((y,z,w),(u,v,h)) in enumerate(zip(path,path[1:])):
 prev=joint('Tail.%02d'%(i+1),(0,y,z),prev)
 a=V((0,y,z));l=V((0,u-y,v-z));n=V((0,-l.z,l.y)).normalized()
 pin(G,0,y,z,w*.425,w*.858,n=14)
 def ring(t):
  c=a+l*t;q=(w*(1-t)+h*t)*.5
  return [c+n*k*q+V((j*q,0,0)) for j,k in [(-.65,1),(.65,1),(1,.61),(1,-.61),(.65,-1),(-.65,-1),(-1,-.61),(-1,.61)]]
 o=loft([ring(.045),ring(.93 if i<7 else 1)],R,.016 if i<5 else .007)
 if i<6:
  for t in [.243,.39]:
   c=a+l*t+n*((1-t)*w+t*h)*.498
   cut(o,loft([[c+l.normalized()*q+n*k+V((j,0,0)) for q,k in [(-.03,-.085),(.03,-.085),(.03,.1),(-.03,.1)]] for j in [-w,w]],K,0))
  bevel(o)
 for s in [-1,1]:
  for m,t,r,off in [(K,.117,.25,.001),(A,.178,.159,.017)]:
   def edge(f,k,j):
    q=(w*(1-f)+h*f)*.5
    return a+l*f+n*k*q*2+V((s*(q+off+j),0,0))
   loft([[edge(f,k,j) for f,k in [(t,-r),(.964-t,-r),(.964-t,r),(t,r)]] for j in [-.012,.012]],m,.004)
 # Chevron spines follow each section
 if i<7:
  for m,r,shape in [(D,.185,[(.119,.372),(.31,.592),(.943,.785),(.684,.381)]),(R,.142,[(.207,.481),(.34,.671),(.993,.823),(.615,.455)]),(Y,.153,[(.311,.594),(.398,.67),(.899,.776),(.511,.621)])]:
   loft([[a+l*t+n*k*w+V((j*r*w,0,0)) for t,k in shape] for j in [-1,1]],m,.01)
  for sign in [-1,1]:
   pin(Y,sign*w*.465,y,z,w*.095,w*.09,0,10,.004)
jaw.rotation_euler.x=.105
# A hunting stance baked into the rest geometry to keep the motion axes canonical
b.context.view_layer.update()
center=V((0,0,3.9))
T=Matrix.Translation
def turn(p,deg):return T(p)@Matrix.Rotation(math.radians(deg),4,'X')@T(-p)
stance=turn(center,21)
skull=stance@turn(parts[head],-23)@T(parts[head])@Matrix.Scale(1.1,4)@T(-parts[head])
poses={}
for j in joints:
 tr=poses.get(j.parent,Matrix.Identity(4))
 if j==sp:tr=stance
 if j==head:tr=skull
 if j.name.startswith('Upper arm'):tr=stance@turn(parts[j],-17)
 poses[j]=tr
 pos=tr@parts[j];j.location=pos-(poses[j.parent]@parts[j.parent] if j.parent else V((0,0,0)))
 for mo in j.children:
  if mo.type=='MESH':mo.data.transform(tr.to_3x3().to_4x4())
print('Boolean cuts',cuts,flush=True)
b.context.view_layer.update()
for o in list(S.objects):
 if o.type!='MESH':continue
 if o.modifiers:
  g=b.data.meshes.new_from_object(o.evaluated_get(b.context.evaluated_depsgraph_get()));o.modifiers.clear();o.data=g
 bm=bmesh.new();bm.from_mesh(o.data)
 if any(not e.is_manifold for e in bm.edges):print('OPEN',o.name)
 bm.free()
for j in joints:
 obs=[p for p in j.children if p.type=='MESH']
 if not obs:continue
 for p in obs:p.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join();obs[0].name=j.name+' shell';b.ops.object.select_all(action='DESELECT')
print('Triangles',sum(len(p.vertices)-2 for o in S.objects if o.type=='MESH' for p in o.data.polygons),flush=True)
b.ops.outliner.orphans_purge(do_recursive=True)
b.ops.export_scene.gltf(filepath=os.path.abspath('T-Rex-B.glb'),export_animations=False,export_yup=True)
S.world=b.data.worlds.new('Studio');S.world.color=(.21,.24,.31)
def aim(o,t):o.rotation_euler=(V(t)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size,color in [((4,-6,10),740,5,(1,.91,.84)),((-5,-3,6),450,4,(.74,.84,1)),((1,5,8),1380,4,(.82,.91,1)),((0,-5,2),120,4,(1,1,1))]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;aim(o,(0,0,3.6))
b.ops.object.camera_add();cam=b.context.object;S.camera=cam;cam.data.type='ORTHO'
S.render.engine='BLENDER_EEVEE_NEXT';S.eevee.taa_render_samples=5;S.render.film_transparent=True;S.view_settings.look='AgX - Medium High Contrast'
for name,pos,t,scale,rx,ry in [('Hero',(12,-12,5.6), (0,1.87,3.4),10.04,1040,920),('Side',(15,1,3.5),(0,2.47,3.5),11.33,1100,820),('Head',(10,-8,8),(0,-1.3,6.17),3.8,900,670),('Back',(-12,10,7),(0,2.3,3.39),10.38,1040,940)]:
 cam.location=pos;aim(cam,t);cam.data.ortho_scale=scale;S.render.resolution_x=rx;S.render.resolution_y=ry
 if name=='Hero':
  for area in b.context.screen.areas:
   if area.type=='VIEW_3D':
    area.spaces.active.region_3d.view_perspective='CAMERA';area.spaces.active.overlay.show_overlays=False;area.spaces.active.shading.color_type='MATERIAL'
  b.ops.wm.save_as_mainfile(filepath=os.path.abspath('T-Rex-B.blend'),compress=True)
 S.render.filepath=os.path.abspath(name+'.png');b.ops.render.render(write_still=True)

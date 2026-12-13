"""Castings and fittings. All dimensions use the absolute design pose,
then kit.make expresses the solid in the local frame of its moving pin.
"""
from rig import *
pal.update(black=('14161d',.42,.2),noir=('08090b',.28,.15),gold=('fdda72',.86,.19),silver=('dee0e5',.79,.208),steel=('959ead',.8,.264),green=('009657',.37,.21),emerald=('00583e',.56,.24),ruby=('cf0017',.55,.18),yellow=('ffd22c',.14,.21),blue=('1971ef',.19,.29),brass=('b5862d',.82,.32),dark=('353b42',.51,.24))
def part(n):return joints[n]
def mirror(pts):return pts+[(-x,z)for x,z in pts[::-1]if x]
def plate(p,n,m,pts,y,d=.021,b=0,s=1):
 return prism(p,n,m,[(x*s,z)for x,z in pts],y,y-d,'Y',b)
def flank(p,n,m,pts,x,d=.022,b=0):
 return prism(p,n,m,pts,x,x+copysign(d,x),'X',b)
def mapped(p,n,m,pts,project,t=.012,b=0):
 return mesh(p,n,m,[project(u,v,h)for h in (0,t)for u,v in pts],loftfaces(len(pts)),b)
def ring(p,n,m,c,r1,r2,l,axis='Y',sides=20):
 # A through bored ring with chamfers on both exposed edges.
 x,y,z=c;rr=min((r2-r1)*.24,.017,l*.21)
 rows=[]
 for d,r in [(-l*.5,r1),(-l*.5,r2-rr),(-l*.5+rr,r2),(l*.5-rr,r2),(l*.5,r2-rr),(l*.5,r1)]:
  row=[]
  for i in range(sides):
   a=i*tau/sides;u,v=r*sin(a),r*cos(a)
   row.append((x+d,y+u,z+v) if axis=='X' else (x+u,y+d,z+v) if axis=='Y' else (x+u,y+v,z+d))
  rows+=row
 fs=[]
 for k in range(6):
  for i in range(sides):
   a=k*sides+i;b=k*sides+(i+1)%sides
   fs.append((a,b,(b+sides)%len(rows),(a+sides)%len(rows)))
 return mesh(p,n,m,rows,fs,0,1,True)
def line(p,n,m,path,r=.01,taper=.002,sides=6):
 vs=[]
 for i,v in enumerate(path):
  tangent=V(path[min(len(path)-1,i+1)])-V(path[max(0,i-1)])
  q=tangent.to_track_quat('Z','Y')
  w=r+(taper-r)*i/(len(path)-1)
  vs.append([V(v)+q@V((w*cos(t*tau/sides),w*sin(t*tau/sides),0))for t in range(sides)])
 return loft(p,n,m,vs,0,1,True)
def gem(p,n,c,r):
 x,y,z=c
 cyl(p,n+' • bedding','void',(x,y+.025,z),r*1.22,.085,'Y',16,.009)
 ring(p,n+' • rim','silver',(x,y,z),r*.86,r*1.17,.049,'Y',16)
 ball(p,n+' • ruby','ruby',(x,y-.016,z),(r*2,r*1.41,r*2),18,8)
def medallion(p,n,pts,project,col='gold'):
 # raised leaf with a sharp medial ridge
 k=len(pts);f=[project(*q,.008) for q in pts]
 f.append(project(sum(u for u,v in pts)/k,sum(v for u,v in pts)/k,.064))
 return mesh(p,n,col,f,[tuple(range(k))]+[(a,(a+1)%k,k)for a in range(k)],.003)
def head():
 n=part('Neck');base=part('Head');p=part('Crown');j=part('Jaw');a=part('Crest')
 box(n,'Head cradle','black',(0,.304,7.906),(.934,.729,.445),.067)
 ring(n,'Nape • bearing','dark',(0,.022,8.269),.29,.378,.296,'Z',22)
 ring(base,'Nape • inner seat','noir',(0,.022,8.388),.201,.282,.205,'Z')
 cyl(n,'Neck • transfer shaft','dark',(0,.132,7.762),.081,.929,'X',16,.011)
 # Angled side plates recede from the silver jaws. Brass scroll on a recessed green panel.
 for s in (-1,1):
  ring(n,'Neck • sliding collar','black',(s*.367,.132,7.762),.086,.112,.112,'X',16)
  cyl(n,'Neck • extension cap','steel',(s*.445,.132,7.762),.098,.04,'X',16,.006)
  b=s*.688
  cyl(n,'Hood • trunnion','black',(b,-.72,7.781),.20,.442,'Y',24,.017)
  ring(n,'Hood • brass bearing',( 'dark'),(b,-.968,7.781),.108,.185,.073,'Y',20)
  cyl(n,'Hood • core','gold',(b,-.971,7.781),.104,.05,'Y',20,.006)
  ring(n,'Hood • tapered return','black',(b,-.557,7.781),.144,.196,.097,'Y',18)
  cheek=[(-.923,7.936),(-.793,8.282),(-.658,8.375),(-.65,8.524),(-.46,8.742),(-.069,8.433),(.76,8.223),(.922,7.98),(-.462,7.971)]
  flank(n,'Hood • cheek casting','black',cheek,.476*s,.261,.025)
  flank(n,'Hood • escutcheon','gold',[(-.88,7.965),(-.708,8.415),(-.474,8.672),(-.428,7.959)],.735*s,.016,.004)
  flank(n,'Hood • emerald field','green',[(-.839,7.996),(-.685,8.399),(-.497,8.593),(-.465,7.996)],.75*s,.014)
  motif=[(-.68,8.061),(-.653,8.15),(-.779,8.134),(-.713,8.192),(-.672,8.186),(-.706,8.33),(-.634,8.264),(-.622,8.386),(-.567,8.473),(-.581,8.253),(-.524,8.353),(-.548,8.172),(-.503,8.142),(-.58,8.149),(-.555,8.074),(-.619,8.125)]
  flank(n,'Hood • seal', 'gold',motif,.764*s,.012)
  flank(p,'Head • temple','black',[(-.522,8.783),(-.766,9.073),(-.84,9.353),(-.193,9.603),(.372,9.504),(.666,8.706),(.686,8.568),(-.097,8.516)],s*.426,.197,.021)
  flank(p,'Head • cheek recess','noir',[(-.631,9.226),(-.501,8.774),(.444,8.737),(.128,9.379)],.622*s,.009,.003)
  flank(p,'Head • side relief','black',[(-.61,9.204),(-.48,8.797),(.413,8.758),(.113,9.35)],.63*s,.012,.004)
  flank(p,'Head • temple return','black',[(-.259,8.682),(.445,8.688),(.595,8.576),(-.13,8.561)],.622*s,.013,.008)
  flank(base,'Hood • cradle','dark',[(-.606,8.411),(-.573,8.312),(.46,8.29),(.562,8.343),(.581,8.403),(.541,8.424),(-.559,8.422)],s*.388,.068,.012)
  ring(base,'Mandible • pivot seat','black',(.502*s,-.801,8.436),.07,.118,.075,'X',14)
  flank(base,'Mandible • clevis foot','dark',[(-.716,8.355),(-.706,8.51),(-.57,8.562),(-.499,8.355)],.461*s,.009,.007)
  cyl(j,'Jaw • pivot','steel',(.47*s,-.801,8.436),.066,.18,'X',14,.005)
  cyl(j,'Jaw • keeper','dark',(.561*s,-.801,8.436),.045,.019,'X',8)
 # Real muzzle with tapered forward ridges and sockets under a heavy brow.
 def crown_split(name,rings):
  for side in (-1,1):
   strips=[]
   for x,y,z,w,d,c in rings:
    t=d*.5;b=w*.5
    strips.append([(u*side,v+y,z) for u,v in [(.091,-t),(b-c,-t),(b,-t+c),(b,t-c),(b-c,t),(.091,t)]])
   loft(p,name,'black',strips,.014)
 crown_split('Skull • nape',[(0,.594,8.563,.941,.266,.091),(0,.597,8.956,1.049,.29,.071),(0,.258,9.515,1.013,.438,.096)])
 for s in (-1,1):
  ring(base,'Brow • rear clevis','dark',(.483*s,.665,8.422),.062,.127,.182,'X',16)
  ring(p,'Brow • flanged seat','dark',(.625*s,.665,8.422),.048,.093,.038,'X',14)
  cyl(p,'Brow • pin','steel',(.509*s,.665,8.422),.056,.282,'X',16,.004)
 crown_split('Skull • crown',[(0,-.341,9.136,1.296,1.76,.133),(0,-.386,9.356,1.306,1.759,.187),(0,-.395,9.53,1.123,1.436,.169),(0,-.385,9.611,.834,.961,.189)])
 box(p,'Skull • slot floor','noir',(0,.066,8.76),(.263,.811,.162),.011)
 box(p,'Skull • forehead bridge','black',(0,-.916,9.311),(.272,.346,.335),.019)
 # arched brow overhanging the sunken red eyes
 brow=[(-.619,-.738,9.205),(-.56,-1.127,9.18),(-.244,-1.303,9.119),(0,-1.343,9.115),(.244,-1.303,9.119),(.56,-1.127,9.18),(.619,-.738,9.205),(.48,-.613,9.244),(-.48,-.613,9.244)]
 loft(p,'Visor • cowl','noir',[brow,[(x,y-.049,z+.124) for x,y,z in brow],[(x*.9,y+.208,z+.331)for x,y,z in brow]],.018)
 plate(p,'Visor • central keystone','void',mirror([(0,9.103),(.231,9.113),(.161,9.27),(0,9.276)]),-1.293,.098,.009)
 mapped(p,'Helmet • golden key','gold',mirror([(0,0),(.219,0),(.235,.155),(.18,.227),(0,.251)]),lambda x,u,d:(x,-1.232+u-.9*d,9.378+u*.619-.033*abs(x)+d),.029,.006)
 crest=[(-.478,9.639),(-.647,9.866),(-.438,9.865),(.274,9.775),(.907,9.793),(1.603,10.08),(1.627,10.025),(1.296,9.596),(.599,9.236),(.348,8.882),(.101,9.306)]
 prism(a,'Crest • blade spine','silver',crest,-.053,.053,'X',.013)
 for s in (-1,1):
  flank(a,'Crest • bezel','gold',[(.038,9.502),(.863,9.682),(1.546,10.005),(1.281,9.636),(.557,9.282),(.365,8.979)],s*.051,.013)
  flank(a,'Crest • green tablet','green',[(.082,9.49),(.869,9.664),(1.491,9.959),(1.265,9.657),(.545,9.311),(.37,9.031)],s*.064,.011)
  flame=[(.301,9.328),(.444,9.414),(.271,9.462),(.485,9.486),(.63,9.45),(.767,9.549),(.553,9.533),(.861,9.609),(1.143,9.734),(1.012,9.604),(1.357,9.84),(1.214,9.663),(.873,9.537),(.926,9.617),(.691,9.438),(.614,9.442),(.468,9.379),(.399,9.191),(.389,9.307)]
  flank(a,'Crest • dragon marking','gold',flame,.075*s,.009)
  # Two dark trim grooves follow the contours of the crown plate.
  for q in range(2):
   u=.314-.114*q
   flank(p,'Head • intake','noir',[(u,8.879),(u-.044,8.879),(u-.167,9.128),(u-.126,9.144)],.641*s,.013,.003)
  # A convex lens, recessed into black surrounds on both the front and flank.
  def lens(x,z,d):return (s*x,-1.166+.482*x-d,z)
  mapped(p,'Visor • orbit','void',[(.024,8.946),(.509,8.963),(.523,9.173),(.023,9.137)],lens,.012)
  mapped(p,'Visor • eye','ruby',[(.244,9.088),(.412,8.99),(.462,8.995),(.48,9.118),(.421,9.125)],lens,.029,.006)
 # Long tapered bridge with a visible step between the tear duct and snout.
 def sec(y,w,lo,top,corner):
  return [(x,y,z) for x,z in [(-w+corner,lo),(w-corner,lo),(w,lo+.04),(w,top-.067),(w-corner,top),(-w+corner,top),(-w,top-.067),(-w,lo+.04)]]
 loft(p,'Muzzle • upper silver','silver',[sec(y,w,l,t,c)for y,w,l,t,c in [
  (-1.646,.235,8.604,8.755,.043),(-1.571,.339,8.566,8.816,.055),(-1.196,.441,8.57,8.902,.058),(-.96,.513,8.69,8.923,.088),(-.698,.568,8.698,9.191,.094),(-.482,.44,8.569,9.151,.118)]],.018)
 for i in range(4):
  y=-1.547+i*.108
  box(p,'Muzzle • step','silver',(0,y,8.812+.025*i),(.223+.018*i,.14,.046),.008,rot=(11,0,0))
 box(p,'Muzzle • eye divider','noir',(0,-1.065,9.061),(.16,.221,.169),.028)
 box(p,'Muzzle • bridge','steel',(0,-1.599,8.728),(.213,.125,.148),.019)
 # A tapered mandible with a deep recessed palate. Face plates share
 # its local frame: the open jaw is the visor, cheeks and chin.
 for s in (-1,1):
  for k in range(5):
   x=(.2+.041*k)*s;y=-1.544+.12*k;z=8.59+.10*min(1,max(0,k-3))
   rod(p,'Jaw • upper fang','silver',(x,y,z),(x,y,z-(.112 if k in (0,4) else .088)),.051,7,0,.014)
   rod(j,'Jaw • lower fang','silver',((.251+.038*k)*s,y+.064,8.412),((.251+.038*k)*s,y+.064,8.481+.005*k),.038,7,0,.007)
  for i in range(2):
   rod(p,'Jaw • incisor','steel',(s*(.049+.084*i),-1.541,8.621),(s*(.049+.084*i),-1.541,8.495),.047,6,0,.008)
   rod(j,'Jaw • incisor','silver',(s*(.055+.087*i),-1.516,8.407),(s*(.055+.087*i),-1.516,8.47),.036,6,0,.007)
  box(j,'Chin • dart','steel',(s*.122,-1.543,8.257),(.089,.091,.141),.008)
 loft(j,'Jaw • silver case','silver',[sec(y,w,l,t,c)for y,w,l,t,c in [(-1.564,.248,8.238,8.408,.06),(-1.485,.318,8.23,8.411,.047),(-1.23,.37,8.253,8.412,.055),(-.884,.459,8.271,8.413,.045),(-.811,.464,8.3,8.413,.047),(-.735,.403,8.349,8.474,.052)]],.009)
 # The eight-sided bed seats the angular red glass and the silver lower face.
 def facet(n,m,pts,lo,hi,b=0):
  return prism(j,'Palate • '+n,m,pts,lo,hi,'Z',b)
 facet('inset','noir',mirror([(0,-1.496),(.174,-1.496),(.296,-1.283),(.372,-1.046),(.38,-.831),(.315,-.76),(0,-.76)]),8.41,8.435,.008)
 def surface(u,w,depth,z0):
  return [(x,u,z)for x,z in [(-w,z0),(w,z0),(w,z0+.02),(w*.76,depth-.032),(w*.37,depth-.007),(0,depth),(-w*.37,depth-.007),(-w*.76,depth-.032),(-w,z0+.02)]]
 loft(j,'Palate • silver face','silver',[surface(u,w,d,8.433)for u,w,d in [(-1.478,.12,8.484),(-1.434,.177,8.507),(-1.312,.231,8.499),(-1.197,.271,8.499),(-1.139,.267,8.493)]],0,1,True)
 facet('lip seam','noir',[(0,-1.344),(.106,-1.333),(.097,-1.352),(0,-1.365),(-.097,-1.352),(-.106,-1.333)],8.49,8.51)
 facet('lower lip','steel',[(-.082,-1.366),(.082,-1.366),(.05,-1.385),(-.05,-1.385)],8.498,8.516,.003)
 facet('nose','steel',[(0,-1.312),(.047,-1.298),(.026,-1.201),(-.026,-1.201),(-.047,-1.298)],8.496,8.531,.005)
 loft(j,'Palate • red visor','ruby',[surface(u,w,d,8.435)for u,w,d in [(-1.217,.154,8.524),(-1.16,.256,8.535),(-1.051,.304,8.545),(-.847,.341,8.576),(-.79,.327,8.564)]],0,1,True)
 facet('dark chevron','black',mirror([(0,-1.045),(.192,-.842),(.211,-.783),(0,-.783)]),8.525,8.577,.003)
 facet('brow','gold',mirror([(0,-1.061),(.216,-.833),(.193,-.802),(0,-.994)]),8.56,8.589,.004)
 ball(j,'Palate • emerald seal','green',(0,-.893,8.576),(.105,.105,.043),12,6)
 box(p,'Jaw • throat','wine',(0,-.642,8.727),(.795,.107,.323),.036)
 h=part('Hatch')
 box(h,'Nape • release panel','black',(0,.814,8.45),(.657,.155,.537),.039)
 cyl(h,'Nape • catch','dark',(0,.888,8.497),.134,.113,'Y',16,.01)
def mantle(s,a):
 p=part('Mantle'+a)
 # Convex golden shoulder shell. Its leading edge becomes the exact
 # centerline return when the two castings close into the breastplate.
 def outer(u):return 2.398-.006*u-.008*u*u-.78*max(0,u-1.53)**2
 def P(u,z,d=0):return (s*(outer(u)+d),u-1.12,z)
 def edge(u):return 5.394+.248*u+.153*u*u
 def lip(u):return 6.955+.361*u+.158*u*u
 rows=[]
 for k in range(19):
  u=2.055*k/18
  rows.append([P(u,z,h)for z,h in [(edge(u)+.101,-.082),(edge(u),-.052),(edge(u)+.065,.018),(lip(u)-.041,.018),(lip(u),-.031),(lip(u)-.021,-.088)]])
 loft(p,'Mantle • deep shell','gold',rows,0,1,True)
 # Linear guide with a pair of grooved trunnion channels and a moving drawbar.
 for r in (-1,1):
  x=(1.746+.468*r)*s
  for offs in [-.147,.147]:
   box(p,'Shoulder • carriage rail','dark',(x,-.33,6.634+offs),(.055,1.356,.035),.006)
  box(p,'Shoulder • backing','black',(x+.034*r*s,-.33,6.634),(.016,1.36,.317),.004)
  for offs in [-.097,.097]:
   box(part('Runner'+a),'Shoulder • middle way','dark',(x,.017,6.634+offs),(.048,.806,.053),.007)
  box(part('Carriage'+a),'Shoulder • slide','black',(x,.341,6.634),(.043,.306,.136),.006)
 # The hand cavity has a black lining, gold returns and top and bottom sills.
 rows=[]
 for k in range(13):
  u=2.027*k/12
  rows.append([P(u,z,h)for z,h in [(edge(u)+.156,-.085),(edge(u)+.193,-.115),(lip(u)-.132,-.115),(lip(u)-.111,-.079)]])
 loft(p,'Mantle • lined return','noir',rows,0,1,True)
 # gold central upward arrow from two half shells
 for key,m,depth,delta in [('rim','brass',-.097,.0),('flat','gold',-.065,.02)]:
  mapped(p,'Mantle • crown '+key,m,[(.012,6.674),(.014,7.586),(.125,7.515),(.53,6.992),(.445,6.704)],lambda u,z,d:P(u,z,depth+d),.073)
 # long swept-back upper point
 rows=[]
 for y,w,z in [(.298,.607,7.472),(.412,.545,7.876),(.53,.306,8.19),(.724,.17,8.318),(.827,.052,8.396)]:
  rows.append(octo(s*(1.945-.126*(z-7.4)),y,z,w*.46,w,min(.036,w*.136)))
 loft(p,'Mantle • swept spur','palegold',rows,.009,1,True)
 # Vertical through-pin on an opposed crank. The octagonal pedestal
 # supports the hollow shoulder box at the base of the new arm bay.
 x=1.281*s
 z=5.612
 q=part('Crank'+a)
 rn=part('RunnerBase'+a)
 g=part('Split'+a)
 # Box-to-rail gusset keeps the rack and rear flange bolted to the split shell.
 box(g,'Mantle • fixed-way heel','black',(1.149*s,.217,5.618),(.179,.19,.181),.014)
 box(g,'Mantle • fixed-way floor','black',(x,-.24,z-.158),(.182,1.118,.033),.004)
 for d in (-1,1):
  box(g,'Mantle • guide','dark',(x+d*.072,-.24,z-.099),(.029,1.118,.095),.006)
 box(rn,'Mantle • moving way','dark',(x,-.291,z-.098),(.11,.842,.074),.008)
 cyl(rn,'Mantle • rack shoe','steel',(x,-.643,z-.051),.051,.041,'Z',12)
 box(q,'Mantle • crank','black',(x,-.4455,z+.009),(.13,.396,.067),.012)
 for u in [-.643,-.248]:
  cyl(q,'Mantle • spindle','dark',(x,u,z+.007),.068,.073,'Z',12,.004)
 cyl(q,'Mantle • vertical axle','steel',(x,-.248,z+.094),.043,.135,'Z',14)
 ring(p,'Mantle • bearing','dark',(x,-.248,z+.111),.045,.093,.106,'Z',14)
 box(p,'Mantle • anchor','black',(x+s*.129,-.248,z+.114),(.137,.13,.084),.012)
 # fixed upper ram and the lower box hook meet the arm bearing
 hull(p,'Mantle • lower support','black',[(1.749*s,-.247,5.672,.712,1.477,.161),(1.741*s,-.102,5.693,.772,1.505,.131),(1.736*s,.019,5.751,.66,1.221,.112)],.019)
 # near and far cheeks are a U-section, with actual open cavity facing forward
 for r in (-1,1):
  x=(1.731+.569*r)*s
  flank(p,'Mantle • side rail','gold',[(-1.029,5.808),(-1.032,6.194),(-.831,6.293),(-.823,6.723),(-.976,6.892),(-.986,7.505),(-.858,7.584),(-.699,7.585),(-.698,6.071),(-.427,5.836)],x,.078,.015)
  flank(p,'Mantle • rail liner','black',[(-1.,5.93),(-.921,6.176),(-.819,6.299),(-.817,6.762),(-.932,6.954),(-.961,7.299),(-.908,7.414),(-.737,7.44),(-.712,6.119)],x,.021,.007)
 box(p,'Mantle • top rail','gold',(1.772*s,-.849,7.641),(1.202,.38,.146),.052)
 box(p,'Mantle • lower rail','gold',(1.778*s,-.922,5.664),(1.189,.262,.186),.059)
 box(p,'Mantle • black back','black',(1.659*s,.578,6.827),(.507,.208,1.944),.127)
 box(p,'Mantle • rear bulkhead','black',(1.785*s,.531,5.802),(.589,.185,.274),.022)
 # Recessed black lining behind the folded hand. The stationary ribs
 # terminate in the shadow of the back casting, behind the slide travel.
 box(p,'Mantle • ribbed back','black',(1.78*s,.688,6.708),(.856,.15,1.848),.036)
 for k in range(6):
  box(p,'Mantle • pocket rib','dark',(1.978*s,.612,6.072+.23*k),(.292,.072,.05),.007)
 for v in (1.228,2.319):
  for z in (5.687,7.643):
   cyl(p,'Mantle • recessed screw','brass',(v*s,-1.046 if z>7 else -1.062,z),.051,.039,'Y',12,.004)
   cyl(p,'Mantle • fixing key','noir',(v*s,-1.069 if z>7 else -1.085,z),.024,.01,'Y',6)
 # A curled fire pattern across a curved enamel band.
 for k in [0,1]:
  rows=[]
  for i in range(25):
   u=.009+k*.023+(1.973-.06*k)*i/24
   center=lip(u)-.373
   w=.299-.033*k
   h=.011+.019*k
   rows.append([P(u,z,d) for z,d in [(center-w,h),(center-w,h+.022),(center+w,h+.022),(center+w,h)]])
  loft(p,'Mantle • inlay',['palegold','green'][k],rows,0,1,True)
 def stripe(u,v,t):return P(u,lip(u)-.373+v,.051+t)
 plume=[(.06,-.213),(.185,-.051),(.249,-.042),(.194,-.144),(.384,-.045),(.528,-.066),(.386,-.195),(.643,-.082),(.781,-.021),(.913,-.053),(.854,-.166),(1.019,-.087),(1.06,.007),(.988,.068),(1.12,.06),(1.242,.108),(1.228,.178),(1.087,.122),(.851,.151),(.672,.106),(.607,.128),(.584,.212),(.532,.132),(.561,.048),(.432,.023),(.29,.06),(.427,.181),(.187,.117),(.065,.032),(.243,.012)]
 # Subdivide the drawn band into overlapping filigree strips to follow the surface.
 def stroke(name,pts,scale=1):
  rr=[]
  for k,(u,v,w) in enumerate(pts):
   left=pts[max(k-1,0)];right=pts[min(k+1,len(pts)-1)]
   dy=right[1]-left[1];dx=right[0]-left[0];l=hypot(dx,dy)
   rr.append([stripe(u-r*w*dy/l,v+r*w*dx/l,depth) for r,depth in [(scale,-.003),(-scale,-.003),(-scale,.015),(scale,.015)]])
  loft(p,name,'gold',rr,0,1,True)
 stroke('Mantle • main plume',[(.06,-.193,.003),(.187,-.04,.044),(.269,.016,.057),(.452,.004,.061),(.57,.021,.065),(.694,.062,.075),(.844,.058,.053),(1.019,.012,.047),(1.23,.056,.034),(1.378,.044,.024),(1.511,-.046,.027),(1.57,-.114,.004)])
 for pts in [
 [(.243,.005,.045),(.157,.044,.038),(.068,.041,.008)],[(.214,.026,.045),(.327,.127,.048),(.452,.196,.003)],[(.456,.017,.047),(.31,-.067,.044),(.206,-.143,.004)],
 [(.631,.057,.064),(.457,-.112,.044),(.36,-.185,.002)],[(.638,.012,.034),(.548,.122,.031),(.603,.202,.002)],[(.79,.053,.046),(.703,-.07,.051),(.548,-.138,.003)],
 [(.983,.025,.039),(.975,-.092,.049),(.878,-.139,.02),(.838,-.106,.008)],
 [(1.054,.02,.043),(1.103,.12,.039),(1.221,.18,.03),(1.289,.165,.005)],
 [(1.257,.029,.032),(1.167,-.075,.036),(1.2,-.164,.037),(1.268,-.174,.024),(1.307,-.115,.016),(1.285,-.085,.007)],
 [(1.394,.038,.036),(1.496,.124,.042),(1.603,.166,.025),(1.664,.13,.015),(1.629,.067,.023),(1.57,.058,.005)],
 [(1.423,.003,.033),(1.515,-.102,.047),(1.636,-.16,.035),(1.748,-.09,.035),(1.866,.133,.049),(1.892,.197,.002)],
 [(1.694,-.126,.041),(1.688,-.02,.03),(1.761,.047,.023),(1.822,.031,.009)]]:stroke('Mantle • curl',pts)
 for u in [.169,.536]:
  z=edge(u)+.215
  flank(p,'Mantle • depression','brass',[(u-1.189,z-.065),(u-1.193,z+.12),(u-1.064,z+.084),(u-1.041,z-.044),(u-1.088,z-.099)],s*(outer(u)+.006),.026,.009)
  cyl(p,'Mantle • pin','noir',P(u,z,.04),.047,.036,'X',12)
 for k in [0,1]:
  flank(p,'Mantle • rib socket','noir',[(-1.127,5.818+k*.186),(-1.129,5.984+k*.186),(-.916,5.975+k*.186),(-.926,5.816+k*.186)],2.399*s,.018)
def hand(s,a):
 # Rigid trunnion, outside clevis cheeks and offset forearm turntable.
 upper=part('Shoulder'+a);e=part('Elbow'+a)
 x=1.746*s;y=.162;z=6.634;z1=7.474
 c=part('Carriage'+a)
 # Raised trunnion on a swivelling saddle below the axis. Contact is
 # tangential, allowing both the outward yaw and upward pitch.
 for d in [-1,1]:
  ring(c,'Shoulder • slide bearing','steel',(x+d*.468,y,z),.038,.067,.048,'X',14)
  cyl(c,'Shoulder • stub pin','steel',(x+d*.438,y,z),.036,.106,'X',12)
  prism(c,'Shoulder • saddle cheek','black',[(y-.052,z-.034),(y-.048,z-.31),(y+.121,z-.309),(y+.081,z+.018),(y,z+.052)],x+.39*d,x+.433*d,'X',.008)
 box(c,'Shoulder • bridge','black',(x,y+.079,z-.332),(.855,.168,.098),.015)
 cyl(c,'Shoulder • yaw ring','dark',(x,y,z-.274),.061,.021,'Z',14)
 cyl(upper,'Shoulder • black universal','black',(x,y,z),.263,.579,'X',24,.011)
 # The arm is a deep, tapered casting with a real fork around the drum.
 hull(upper,'Arm • bicep','black',[(x,y+.053,z+.141,.502,.288,.079),(x,y+.106,z+.262,.688,.421,.112),(x,y,z+.432,.674,.588,.1),(x,y,z+.552,.586,.386,.068)],.013)
 for d in (-1,1):
  ring(upper,'Shoulder • carriage race','dark',(x+.306*d,y,z),.094,.192,.066,'X',12)
  cyl(upper,'Shoulder • carriage stop','noir',(x+.334*d,y,z),.114,.038,'X',12)
  prism(upper,'Arm • yoke','black',[(y-.202,z+.345),(y+.214,z+.343),(y+.184,z+.495),(y+.125,z+.752),(y-.107,z+.741),(y-.163,z+.609)],x+.225*d,x+.349*d,'X',.009)
  ring(upper,'Arm • trunnion','black',(x+.281*d,y,z1),.091,.238,.124,'X',16)
  ring(upper,'Arm • recessed race','dark',(x+.346*d,y,z1),.091,.159,.018,'X',12)
  cyl(e,'Arm • axial head','steel',(x+.365*d,y,z1),.098,.019,'X',10)
  cyl(e,'Arm • recessed key','black',(x+.376*d,y,z1),.066,.009,'X',6)
 cyl(e,'Arm • cross pin','steel',(x,y,z1),.087,.723,'X',14)
 cyl(e,'Arm • elbow drum','noir',(x,y,z1),.258,.417,'X',18,.008)
 cyl(e,'Arm • pitch deck','black',(x,y,z1+.199),.18,.152,'Z',14,.009)
 cyl(e,'Arm • spindle','steel',(x,y,z1+.277),.145,.099,'Z',14)
 ring(e,'Arm • rotating bearing','dark',(x,y,z1+.263),.148,.199,.042,'Z',14)
 # Inner elbow guard ends short of the rotating cuff.
 prism(e,'Arm • elbow guard','black',[(y-.179,z1-.06),(y-.241,z1-.029),(y-.284,z1+.114),(y-.251,z1+.276),(y-.197,z1+.276),(y-.127,z1+.164)],x-.197,x+.197,'X',.011)
 for d in [-1,1]:
  cyl(upper,'Arm • raised shoulder hub','black',(x+.355*d,y,z),.084,.012,'X',12)
  cyl(upper,'Arm • recessed screw','dark',(x+.364*d,y,z),.054,.009,'X',8)
  cyl(upper,'Arm • drive recess','noir',(x+.371*d,y,z),.027,.006,'X',6)
  cyl(e,'Arm • cross key','dark',(x+.383*d,y,z1),.042,.009,'X',6)
  pts=[(y-.123,z+.39),(y+.134,z+.39),(y+.107,z+.532),(y+.05,z+.583),(y-.077,z+.576)]
  prism(upper,'Arm • bicep inlay','noir',pts,x+.349*d,x+.357*d,'X',.003)
  for v in [.418,.466,.514]:
   box(upper,'Arm • bicep grille','dark',(x+.358*d,y,z+v),(.009,.156,.022))
 e=part('Forearm'+a)
 ring(e,'Arm • turntable','noir',(x,y,z1+.314),.149,.21,.046,'Z',14)
 # Heavy black armour terminated in a sloping cuff. The small flats leave
 # room for the mating fork at full retraction.
 hull(e,'Arm • bracer','black',[(x,y,z1+.328,.509,.431,.073),(x,y,z1+.404,.778,.689,.113),(x,y,z1+.731,.801,.698,.117),(x,y,z1+.777,.722,.638,.102)],.011)
 hull(e,'Arm • gauntlet return','noir',[(x,y,z1+.777,.701,.611,.107),(x,y,z1+.796,.685,.594,.083)],.005)
 for d in (-1,1):
  def inset(name,m,pts,depth,t):
   mapped(e,'Arm • '+name,m,pts,lambda v,u,b:(x+d*(.389+.03516*(u-.404)+depth+b),y+v,z1+u),t)
  inset('stepped recess','noir',[(-.114,.473),(.129,.473),(.164,.511),(.164,.663),(-.159,.663),(-.159,.502)],0,.007)
  inset('return panel','dark',[(-.1,.487),(.118,.487),(.144,.517),(.144,.602),(-.143,.602),(-.143,.515)],.007,.006)
  for v in [-.084,0,.084]:
   inset('angled louvre','black',[(v-.017,.511),(v+.024,.576),(v+.056,.576),(v+.015,.511)],.013,.009)
 for d in [-1,1]:
  def surf(u,v,b):return (x+u,y+d*(.345+.013*(v-.404)+b),z1+v)
  mapped(e,'Arm • gauntlet face','noir',[(-.189,.426),(.196,.426),(.247,.478),(.247,.692),(.202,.724),(-.218,.724),(-.248,.699),(-.248,.497)],surf,.012)
  mapped(e,'Arm • gauntlet ridge','black',[(-.173,.449),(.177,.449),(.227,.493),(.227,.601),(-.228,.601),(-.228,.511)],lambda u,v,b:surf(u,v,b+.012),.022,.005)
  for k in (-1,1):
   cyl(e,'Arm • fastener','dark',(x+k*.162,y+d*.386,z1+.522),.034,.018,'Y',10)
   cyl(e,'Arm • socket','noir',(x+k*.162,y+d*.396,z1+.522),.019,.005,'Y',6)
  mapped(e,'Arm • cuff lip','dark',[(-.201,.648),(.201,.648),(.201,.677),(-.201,.677)],lambda u,v,b:surf(u,v,b+.012),.014)
 ring(e,'Arm • cuff','black',(x,y,z1+.806),.09,.208,.02,'Z',14)
 ring(e,'Arm • wrist seat','dark',(x,y,z1+.818),.09,.135,.008,'Z',14)
def trunk(s,a):
 p=part('Split'+a)
 # Shoulder spindle is bedded in a ring with caps on BOTH cheeks.
 x=.685*s
 cyl(p,'Body • neck bearing','black',(x,.222,7.722),.218,1.347,'Y',18,.011)
 ring(p,'Body • neck support','dark',(x,.851,7.759),.117,.214,.097)
 cyl(p,'Body • neck pin','steel',(x,.877,7.759),.108,.079,'Y',16,.009)
 # Rear casing with separate recessed sockets at the spine
 # The inside corners of the two saddles relieve the swept belt envelope.
 # Both the shell and its rear panel share the same bevel over the waist.
 def shoe(row):
  x,y,z,w,d,r=row
  return [(u,v,z+.52*max(0,1-abs(u)/.54) if z<5.9 else z) for u,v,_ in octo(*row)]
 loft(p,'Body • back case','black',[shoe(r) for r in [(s*.612,.39,5.577,1.192,1.183,.112),(s*.611,.407,5.735,1.211,1.271,.123),(s*.611,.37,7.521,1.211,1.224,.143),(s*.803,.276,7.658,.8,.819,.134)]],.018)
 plate(p,'Body • back panel','noir',[(.024,6.125),(.528,5.64),(.734,5.64),(.734,7.481),(.024,7.481)],1.131,.229,.043,s)
 for z in [6.071,7.003]:
  ring(p,'Body • rear socket','dark',(.352*s,1.145,z),.221,.302,.102)
  cyl(p,'Body • bearing cup','void',(.352*s,1.157,z),.219,.036,'Y',16)
  cyl(p,'Body • lock','black',(.352*s,1.186,z),.162,.03,'Y',16,.009)
 for k in range(6):box(p,'Body • raised fin','dark',(s*.971,.991,6.198+.143*k),(.384,.113,.044),.006)
 # recess behind the detachable silver breastplate
 hull(p,'Body • vertical register','black',[(s*.798,-.35,5.563,.62,1.15,.097),(s*.827,-.348,5.753,.61,1.234,.097),(s*.824,-.354,7.483,.614,1.218,.098),(s*.79,-.257,7.553,.558,1.131,.153)],.013)
 box(p,'Body • saddle','dark',(s*.832,-.959,6.561),(.472,.124,1.734),.034)
 box(p,'Body • inner surface','noir',(s*.832,-1.019,6.561),(.404,.062,1.64),.018)
 plate(p,'Body • flame','gold',[(.807,5.834),(.845,6.262),(.923,6.434),(.934,6.697),(.857,6.83),(.734,6.843),(.667,6.733),(.751,6.66),(.769,6.757),(.831,6.762),(.858,6.65),(.779,6.53),(.685,6.289),(.705,6.011),(.754,6.24)],-1.049,.017,.003,s)
 plate(p,'Body • moon','gold',[(.642,7.184),(.708,7.087),(.819,7.064),(.947,7.19),(.89,7.011),(.762,6.989),(.661,7.067)],-1.049,.016,.004,s)
 cyl(p,'Body • shoulder swivel','dark',(s*1.155,-.271,6.056),.183,.288,'X',20,.014)
 ring(p,'Body • wing lock','black',(s*1.215,-.245,6.065),.076,.119,.185,'Z',18)
def chest():
 p=part('Breast')
 # Thick quarter-dome casing, stepped metallic flange and front cap
 z0=6.403
 def disk(n,m,pairs,seg=44):
  loft(p,n,m,[[(r*sin(t*tau/seg),y,z0+r*cos(t*tau/seg)) for t in range(seg)] for y,r in pairs],0,1,True)
 disk('Shield • drum','silver',[(-.858,.516),(-1.023,.569),(-1.143,.898),(-1.194,1.061),(-1.379,1.053),(-1.622,.968),(-1.806,.834),(-1.838,.75)],40)
 disk('Shield • black return','black',[(-.914,.554),(-.773,.501),(-.567,.349)])
 ring(p,'Shield • chased edge','steel',(0,-1.815,z0),.722,.846,.081,'Y',44)
 ring(p,'Shield • rim','palegold',(0,-1.872,z0),.683,.758,.112,'Y',44)
 disk('Shield • lens','gold',[(-1.849,.701),(-1.941,.713),(-2.035,.618),(-2.122,.49),(-2.188,.309),(-2.22,.119)],48)
 gem(p,'Shield • center',(0,-2.216,z0),.104)
 for i in range(5):
  t=tau*i/5;u,v=sin(t),cos(t)
  gem(p,'Shield • satellite',(u*.764,-1.883,z0+v*.764),.118)
  line(p,'Shield • bevel','brass',[(u*r,y,z0+v*r) for r,y in [(.126,-2.221),(.301,-2.189),(.482,-2.123),(.615,-2.04)]],.009,.005)
 # Fine concentric tool marks on the outer breast drum.
 for k in range(10):
  angle=(k+.5)*pi/5
  u,w=sin(angle),cos(angle)
  cyl(p,'Shield • screw seat','dark',(.794*u,-1.857,z0+.794*w),.022,.015,'Y',10)
  cyl(p,'Shield • key','steel',(.794*u,-1.867,z0+.794*w),.013,.008,'Y',6)
 # Black triangular inserts carry the gold fire curls, separated by a real step
 for s in (-1,1):
  def wing(x,z,d):return (s*x,-1.735+.577*(x-.57)-d,z)
  mapped(p,'Shield • rising wing','silver',[(.453,7.137),(1.814,7.61),(1.832,7.037),(.787,6.472)],wing,.057,.014)
  mapped(p,'Shield • wing pocket','noir',[(.563,7.111),(1.741,7.497),(1.753,7.112),(.844,6.614)],wing,.075,.008)
  flame=[(.778,7.035),(.835,7.123),(.991,7.126),(1.098,7.046),(1.376,7.199),(1.594,7.318),(1.454,7.166),(1.637,7.23),(1.364,7.047),(1.569,7.086),(1.298,6.926),(1.084,6.93),(.999,7.042),(.924,7.076),(.85,7.029),(.885,6.982),(.951,7.014),(.919,6.951),(.834,6.96)]
  mapped(p,'Shield • wing enamel','gold',flame,wing,.092)
  mapped(p,'Shield • wing accent','palegold',[(.967,6.816),(1.145,6.859),(1.068,6.817),(.973,6.792)],wing,.092)
  for z in [6.292,6.421]:
   line(p,'Shield • panel line','steel',[(s*r,y,z)for r,y in [(.808,-1.819),(.968,-1.617),(1.056,-1.37),(1.086,-1.15)]],.012,.005)
 # Upper silver throat sockets into the neck between the trunnions.
 def ladder(z):return (-1.738+(z-6.982)*.779,.494-(z-6.982)*.167)
 hull(p,'Shield • throat','silver',[(0,y+.243,z,2*w+.218,.489,.061)for z in (6.997,7.411,7.901,8.142)for y,w in [ladder(z)]],.016)
 for i in range(6):
  z=7.056+i*.179
  rows=[]
  for h in [z,z+.154]:
   y,w=ladder(h)
   rows.append([(-w,y+.067,h),(-w,y-.028,h),(0,y-.066,h),(w,y-.028,h),(w,y+.067,h)])
  loft(p,'Shield • throat scale','green',rows,.011)
 # Hanging guard and raised Z key.
 box(p,'Shield • hidden lug','black',(0,-1.316,5.472),(.449,.14,.431),.081)
 hull(p,'Shield • lower guard','black',[(0,-1.236,4.006,.412,.419,.082),(0,-1.453,4.552,.866,.404,.094),(0,-1.519,5.076,1.073,.387,.127),(0,-1.535,5.558,.515,.365,.086)],.024)
 face=mirror([(0,4.594),(.292,4.594),(.483,4.938),(.312,5.227),(0,5.227)])
 plate(p,'Guard • bezel','gold',face,-1.621,.116,.018)
 plate(p,'Guard • field','green',[(x*.91,4.91+(z-4.91)*.899)for x,z in face],-1.721,.039,.007)
 plate(p,'Guard • Z','palegold',[(.236,5.096),(-.203,5.096),(-.276,4.992),(-.199,5.021),(.063,5.021),(-.249,4.766),(.202,4.766),(.27,4.864),(.195,4.823),(-.084,4.823)],-1.756,.032,.007)
 plate(p,'Guard • keel','gold',mirror([(0,4.071),(.161,4.071),(.277,4.571),(0,4.57)]),-1.411,.229,.009)
 plate(p,'Guard • keel channel','black',mirror([(0,4.132),(.031,4.132),(.104,4.387),(.073,4.433),(0,4.433)]),-1.638,.019)
 gem(p,'Guard • stud',(0,-1.656,4.543),.072)
def build():
 head();chest();tail()
 for s,a in sides:
  trunk(s,a);mantle(s,a);hand(s,a);legs(s,a)
def legs(s,a):
 p=part('Belt'+a);hip=part('Hip'+a);knee=part('Knee'+a);door=part('Door'+a);ankle=part('Ankle'+a);toe=part('Toe'+a)
 x=s*1.065
 def half(z,w,d):return [(s*u,y,z)for u,y in [(.016,-d),(.773*w,-d),(.952*w,-d*.766),(w,-d*.392),(w,d*.451),(.806*w,d*.872),(max(.071,.076*w),d),(.016,d*.97)]]
 loft(p,'Pelvis • half shell','silver',[half(*row)for row in [(4.185,.121,.775),(4.287,.144,.857),(4.739,.167,.95),(4.9,1.306,1.123),(5.277,1.398,1.137),(5.433,1.27,1.09)]],.028)
 loft(p,'Waist • swivel half','black',[half(*r)for r in [(5.371,1.241,1.035),(5.443,1.169,1.015),(5.497,1.151,.99)]],.017)
 # Ribbon curves around the hip on a continuous string of local planes
 def B(u,t,d):
  y=-1.136+.422*max(u-.955,0)+1.19*max(u-1.138,0)+2.56*max(u-1.26,0)
  return (s*(u+(.94 if u>1.12 else 0)*d),y-d,5.206-.131*max(1-u,0)+t)
 for i,m in enumerate(['brass','palegold','green']):
  rows=[]
  for u in (.028,.185,.402,.65,.94,1.07,1.143,1.246,1.294,1.344):
   w=.148-.021*i;h=.024*i
   rows.append([B(u,v,d)for v,d in [(-w,h-.035),(w,h-.035),(w,h+.016),(-w,h+.016)]])
  loft(p,'Belt • ribbon',m,rows)
 # Delicate curls along the enamel ribbon
 for i in range(4):
  pos=.086+i*.29
  line(p,'Belt • thread','gold',[B(pos+t,.039*sin(2*pi*t/.29),.069)for t in [0,.032,.085,.134,.188,.235,.291]],.018,.009,5)
  line(p,'Belt • curl','palegold',[B(pos+t,v,.069)for t,v in [(.099,.018),(.169,.065),(.216,.069),(.223,.036),(.194,.021)]],.014,.007,5)
 flank(p,'Belt • side edge','palegold',[(-.539,5.054),(.474,5.043),(.433,5.306),(-.491,5.311)],s*1.359,.031)
 flank(p,'Belt • side field','green',[(-.535,5.076),(.461,5.071),(.417,5.282),(-.485,5.283)],s*1.387,.022)
 line(p,'Belt • gold filigree','gold',[(1.412*s,-.524+i*.061,5.173+.044*sin(i*.884))for i in range(16)],.019,.011)
 gem(p,'Hip • lens',(.746*s,-1.104,4.892),.081)
 ring(p,'Tail • latch','dark',(.396*s,1.196,4.77),.077,.108,.617,'Y',14)
 # Main coxa bearing, flanged attachment on each side of the armature.
 ring(p,'Hip • seat','dark',(x,-.058,4.826),.257,.396,.151,'Z')
 for r in (-1,1):
  center=x+.798*r
  prism(hip,'Thigh • cheek','black', [(-.697,2.925),(-.685,4.035),(-.346,4.513),(.27,4.572),(.731,4.234),(.859,3.555),(.684,3.002),(.02,2.753),(-.508,2.703)], center,center+.079*r,'X',.024)
  cyl(hip,'Hip • ball side','black',(x+.774*r,-.042,4.335),.153,.172,'X',18,.018)
  cyl(hip,'Knee • support','black',(x+.775*r,-.217,2.789),.267,.158,'X',18,.012)
  cyl(hip,'Knee • aligned pin','dark',(x+.864*r,-.217,2.789),.139,.073,'X',16,.011)
  ring(hip,'Knee • inset','steel',(x+.866*r,-.217,2.789),.147,.213,.047,'X',16)
  # apron edge protects the shutter recess
  box(hip,'Thigh • guide','black',(x+r*.817,-.652,3.598),(.111,.111,1.282),.023)
 box(hip,'Thigh • bridge','black',(x,.89,3.681),(1.705,.171,1.482),.054)
 box(hip,'Thigh • back ribs','noir',(x,.927,3.744),(1.432,.147,.882),.052)
 box(hip,'Thigh • top seat','black',(x+.192*s,-.046,4.618),(.994,.717,.103),.043)
 cyl(hip,'Hip • inner insert','steel',(x,-.061,4.723),.202,.184,'Z',18,.013)
 flank(hip,'Thigh • badge outer','dark',[(-.69,3.984),(.083,4.51),(.675,4.18),(.398,3.385),(-.382,3.297)],x+s*.847,.047,.013)
 flank(hip,'Thigh • badge bevel','gold',[(-.594,3.961),(.068,4.403),(.586,4.138),(.347,3.457),(-.326,3.38)],x+s*.891,.022,.012)
 flank(hip,'Thigh • emerald inlay','emerald',[(-.556,3.958),(.063,4.361),(.543,4.121),(.316,3.493),(-.291,3.415)],x+s*.911,.019)
 def emblem(u,v,h):return (s*(1.99+h),u,3.821+v)
 for k in [-1,1]:
  medallion(hip,'Thigh • side leaf',[(k*.013,-.208),(k*.171,-.153),(k*.337,.182),(k*.086,.011)],emblem)
 medallion(hip,'Thigh • center leaf',[(0,-.237),(-.11,-.025),(.062,.357),(.113,.053)],emblem)
 # Hinged thigh panel with a recessed window and twin return channels.
 box(door,'Thigh • shutter','noir',(x,-.865,3.623),(1.068,.216,1.371),.066)
 for r in [-1,1]:
  plate(door,'Thigh • sill','silver',[(x+r*.47,4.273),(x+r*.567,4.155),(x+r*.532,3.004),(x+r*.373,3.059),(x+r*.346,4.229)],-.951,.127,.017)
  box(door,'Thigh • surround','steel',(x+r*.394,-1.043,3.617),(.05,.104,.902),.013)
  cyl(door,'Thigh • upper axle','steel',(x+.428*r,-.774,4.228),.058,.676,'X',14,.009)
  cyl(hip,'Thigh • support','black',(x+.814*r,-.774,4.228),.09,.09,'X',14,.012)
  # Two-stage slider running along the gate aperture, with rounded
  # stops at both ends and a vertical bearing at the outside return.
  prism(hip,'Thigh • gate runner','dark',[(-.712,4.15),(-.694,4.272),(-1.16,4.376),(-1.16,4.674),(-1.226,4.674),(-1.226,4.275)],x+r*.772,x+r*.838,'X',.013)
  cyl(door,'Thigh • guided roller','steel',(x+.72*r,-.774,4.228),.092,.07,'X',12,.008)
 plate(door,'Thigh • slide','silver',[(x-.433,3.569),(x+.433,3.569),(x+.428,3.004),(x-.428,3.004)],-.96,.13,.016)
 box(door,'Thigh • top rail','silver',(x,-.971,4.174),(.925,.164,.144),.021)
 box(door,'Thigh • latch','silver',(x,-1.033,4.143),(.183,.197,.291),.037)
 box(door,'Thigh • insert','dark',(x,-.971,3.873),(.631,.049,.381),.023)
 # Inset double knee hinge with a concentric axle and capsule cheeks.
 cyl(knee,'Knee • upper hinge','dark',(x,-.217,2.804),.334,1.086,'X',20,.012)
 cyl(knee,'Knee • axial bar','black',(x,-.217,2.789),.31,1.193,'X',18,.008)
 for r in [-1,1]:
  ring(knee,'Knee • socket','steel',(x+r*.593,-.217,2.789),.125,.267,.159,'X',14)
  cyl(knee,'Knee • pin','silver',(x+r*.637,-.217,2.789),.114,.109,'X',14,.009)
  flank(knee,'Knee • linkage','dark',[(-.563,2.132),(-.386,2.794),(-.072,2.937),(.569,2.796),(.654,2.47),(.185,2.119)],x+r*.36,.19,.023)
  cyl(knee,'Knee • offset','steel',(x+r*.49,.521,2.62),.192,.331,'X',14,.019)
  cyl(knee,'Knee • inner pin','silver',(x+r*.643,.521,2.62),.109,.089,'X',14,.013)
 hull(knee,'Shin • upper drum','black',[(x,-.236,2.141,1.331,1.212,.134),(x,-.201,2.412,1.268,1.268,.181),(x,-.228,2.779,.979,.974,.137)],.017)
 hull(knee,'Shin • greave','silver',[(x,.031,1.228,1.071,.916,.176),(x,-.005,1.326,1.221,1.007,.149),(x,-.145,1.781,1.492,1.519,.135),(x,-.205,2.054,1.487,1.521,.143),(x,-.19,2.313,1.371,1.335,.153)],.026)
 box(knee,'Shin • upper plate','steel',(x,-.893,1.985),(1.375,.203,.617),.035)
 box(knee,'Shin • border','palegold',(x,-1.005,1.986),(1.274,.082,.554),.025)
 box(knee,'Shin • enamel','green',(x,-1.061,1.982),(1.221,.063,.507),.022)
 for r in (-1,1):
  medallion(knee,'Shin • flame',[(r*.022,-.176),(r*.191,-.121),(r*.329,.142),(r*.138,.051)],lambda u,v,d:(x+u,-1.083-d,1.986+v))
  flank(knee,'Shin • side enamel','green',[(-.818,1.798),(-.319,1.834),(-.341,2.186),(-.775,2.203)],x+.732*r,.019,.006)
  cyl(knee,'Shin • rear hinge',( 'silver'),(x+.494*r,.532,1.918),.307,.378,'X',20,.016)
  ring(knee,'Shin • socket','steel',(x+.683*r,.532,1.918),.107,.229,.092,'X')
  cyl(knee,'Shin • cap','silver',(x+.7*r,.532,1.918),.093,.07,'X',14,.009)
 medallion(knee,'Shin • leaf',[(.016,-.163),(-.116,.009),(.027,.224),(.138,.014)],lambda u,v,d:(x+u,-1.084-d,1.986+v))
 hull(knee,'Shin • lower buckle','silver',[(x,-.637,1.199,.247,.148,.062),(x,-.759,1.421,.688,.219,.092),(x,-.751,1.739,.913,.364,.116)],.03)
 link=part('ShoeLink'+a)
 # A pair of load-bearing bars swing the entire shoe outward while
 # keeping the ankle attached and free for three-axis articulation.
 for r in (-1,1):
  xpos=x+r*.822
  outline=[(.443,1.998),(.632,1.952),(.638,1.809),(.184,.905),(.044,.799),(-.123,.902),(-.117,1.029),(.331,1.891)]
  prism(link,'Shin • swing bar','silver',outline,xpos-.052,xpos+.052,'X',.014)
  prism(link,'Shin • inset','dark',[(.425,1.791),(.481,1.796),(.114,1.072),(.037,1.073)],xpos+r*.049,xpos+r*.056,'X',.003)
  cyl(link,'Shin • pivot boss','steel',(xpos,.02,.942),.119,.136,'X',16,.011)
  ring(link,'Shin • retainer','silver',(xpos+.068*r,.02,.942),.056,.109,.046,'X',16)
  cyl(link,'Shin • head','dark',(xpos+.07*r,.02,.942),.05,.044,'X',12)
  cyl(link,'Shin • ankle brace','steel',(x+.59*r,.02,.942),.045,.488,'X',12,.004)
  cyl(knee,'Shin • pivot spacer','steel',(x+.751*r,.532,1.918),.067,.032,'X',12,.004)
 ball(ankle,'Ankle • ball','dark',(x,.02,.939),(.685,.696,.562),18,8)
 ring(ankle,'Ankle • recessed seat','silver',(x,.004,.729),.375,.539,.096,'Z',22)
 # A silver boot with two separate rear rails either side of the deep notch.
 hull(ankle,'Foot • platform','silver',[(x,-.088,.009,1.891,1.341,.119),(x,-.088,.071,1.927,1.337,.158),(x,-.084,.536,1.876,1.258,.216),(x,-.091,.75,.933,1.155,.192)],.019)
 for r in (-1,1):
  prism(ankle,'Foot • heel rail','silver',[(.236,.035),(1.342,.035),(1.456,.391),(1.421,.501),(.416,.731)],x+r*.523,x+r*.839,'X',.023)
  flank(ankle,'Foot • intaglio','noir',[(-.814,.141),(-.762,.312),(-.402,.491),(.061,.475),(.073,.135)],x+r*.947,.033,.007)
  cyl(ankle,'Foot • heel lock','steel',(x+r*.685,1.112,.546),.061,.067,'Z',12)
 cyl(toe,'Foot • toe hinge','dark',(x,-.889,.574),.086,1.817,'X',16,.009)
 for r in (-1,1):
  prism(ankle,'Foot • toe axle cheeks','steel',[(-.978,.577),(-.926,.661),(-.842,.657),(-.357,.492),(-.444,.331),(-.924,.486)],x+r*.913,x+r*.954,'X',.009)
 for i in [-1,0,1]:
  x1=x+i*.609
  rows=[]
  for y,top,w in [(-.854,.707,.231),(-1.091,.732,.293),(-1.454,.594,.297),(-1.703,.362,.278),(-1.86,.064,.249)]:
   rows.append([(x1+u,y+abs(i)*.048,z)for u,z in [(-w,.027),(w,.027),(w,top*.647),(.768*w,top*.911),(.362*w,top),(-.362*w,top),(-.768*w,top*.911),(-w,top*.647)]])
  loft(toe,'Foot • silver toe', 'silver',rows,.013,1,True)
 # Underside is deliberately finished for the two combined modes.
 box(ankle,'Foot • rear tread','steel',(x,-.085,.042),(1.746,1.325,.115),.028)
 box(ankle,'Foot • medallion rim','palegold',(x,-.118,.013),(1.535,1.253,.101),.043)
 box(ankle,'Foot • medallion','green',(x,-.126,-.018),(1.451,1.2,.078),.039)
 prism(ankle,'Foot • gold Z','gold',[(x+u,-v-.179)for u,v in [(-.516,.341),(.535,.341),(-.17,-.188),(.362,-.188),(.451,-.071),(.559,-.319),(-.543,-.319),(.153,.18),(-.389,.18),(-.468,.058)]],-.054,-.089,'Z',.011)
 for r in [-1,1]:
  for k in [-1,1]:
   line(ankle,'Foot • leaf','gold',[(x+r*u,-.183+k*v,-.064)for u,v in [(.061,.451),(.195,.476),(.24,.521),(.338,.499),(.427,.467),(.493,.473)]],.024,.013)
   cyl(ankle,'Foot • fastener','steel',(x+r*.799,-.116+k*.579,-.022),.044,.067,'Z',12,.007)
def tail():
 for i,l in enumerate(lengths):
  p=part('Tail_%02d'%(i+1))
  _,y,z=ctr(p.name)
  r=[.591,.51,.448,.394,.355,.399][i]
  # Rigid collars with cylinder-to-sphere clearances at each link.
  ball(p,'Tail • ball','dark',(0,y,z),((.979 if i<5 and i else .866 if i else .965)*r,(.975 if i<5 and i else .868 if i else .973)*r,(.979 if i<5 and i else .866 if i else .965)*r),16,9)
  cyl(p,'Tail • neck','silver',(0,y+.211*r,z),r*.484,.658*r,'Y',18,.009)
  ring(p,'Tail • socket','steel',(0,y+.376*r,z),r*.487,r*.83,r*.202,'Y',16)
  if i==5:
   # The taper terminates in four bent, swept flutes.
   cyl(p,'Tail • point','silver',(0,y+l*.542,z),r,l*.913,'Y',20,.005,1,.018)
   for k in range(6):
    u=k*pi/3
    rows=[]
    for t in [0,.27,.48,.669,.84,.939,.995]:
     phi=u+.799*t
     rr=r*(1-t)
     rows.append([(sin(phi+da)*(rr*scale+.008),y+l*(.082+.918*t),z+cos(phi+da)*(rr*scale+.008))for da,scale in [(-.272,.945),(-.084,1.245),(.08,1.232),(.264,.936)]])
    loft(p,'Tail • blade rib','silver',rows)
   for k,t in enumerate([.248,.413,.561,.706,.832]):
    cyl(p,'Tail • land','steel',(0,y+t*l,z),(1.0-t)*r*1.13,.016,'Y',18)
   continue
  jointdepth=([.51,.448,.394,.355,.399][i]*(.434 if i==4 else .4875)+.0025)/r
  rows=[]
  for h,f in [(.42*r,.714),(.59*r,.945),(.686*r,1.),(l-.639*r,.951),(l-.535*r,.764),(l-jointdepth*r,.684)]:
   rows.append([(r*f*sin(k*tau/20),y+h,z+r*f*cos(k*tau/20))for k in range(20)])
  loft(p,'Tail • armored link','silver',rows,.009,1,True)
  for h,f in [(.622*r,.965),(l-.599*r,.945)]:
   cyl(p,'Tail • ring','steel',(0,y+h,z),f*r,.059,'Y',20,.008)
   cyl(p,'Tail • rim','silver',(0,y+h,z),(f+.023)*r,.037,'Y',20,.006)
  for k in range(6):
   angle=60*k;u=r*sin(radians(angle));v=r*cos(radians(angle))
   box(p,'Tail • cover',( 'silver'),(.967*u,y+l*.5,z+.967*v),(.489*r,l-1.08*r,.103*r),.007,rot=(0,angle,0))
   if k in (2,4):
    box(p,'Tail • register','emerald',(1.019*u,y+l*.5,z+1.019*v),(.167*r,l-1.18*r,.035*r),.003,rot=(0,angle,0))
  ring(p,'Tail • return','steel',(0,y+l-.391*r,z),r*.569,r*.739,r*.471,'Y',14)
  ring(p,'Tail • coupling','dark',(0,y+l-.216*r,z),r*.57,r*.693,.058,'Y',14)

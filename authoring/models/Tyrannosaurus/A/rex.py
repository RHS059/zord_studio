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
R=mat('Vermilion','da1221',.35,.22);D=mat('Oxblood','830e1b');K=mat('Carbon','191d26');G=mat('Graphite','434853',.7);A=mat('Titanium','b7bfc9',.73);W=mat('Platinum','eef1f5',.68,.21);Y=mat('Amber','ffb510',.48);B=mat('Optic','008bff',.2,.17,1.3);E=mat('Sensor','00d78b',.3,.2,.6)
joints=[];parts={}
def joint(n,p,parent=None):
 global J
 J=b.data.objects.new(n,None);S.collection.objects.link(J);J.empty_display_size=.13;J.parent=parent;J.location=V(p)-parts[parent] if parent else p;parts[J]=V(p);joints.append(J);return J
def mesh(v,f,m,d):
 g=b.data.meshes.new(J.name);g.from_pydata([V(p)-parts[J] for p in v],[],f);bm=bmesh.new();bm.from_mesh(g);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.normal_update()
 if d:
  # Only bevel structural corners. Leave curved walls and rail loops intact.
  sel=[e for e in bm.edges if e.calc_face_angle(0)>math.radians(48)]
  if sel:
   bevel_result=bmesh.ops.bevel(bm,geom=sel,offset=d,segments=4 if d>=.029 else (3 if d>=.015 else 2),affect='EDGES',clamp_overlap=True)

   # Mark Sharp at each panel-to-fillet transition, never across arc segments.
   bevel_faces=set(bevel_result['faces'])
   for e in bm.edges:
    if sum(f in bevel_faces for f in e.link_faces)==1:e.smooth=False
  # Do not keep a local bevel if Blender has folded a narrow corner.
  from mathutils.bvhtree import BVHTree
  bm.faces.index_update();bm.faces.ensure_lookup_table()
  tree=BVHTree.FromBMesh(bm)
  if any(i<j and not set(bm.faces[i].verts).intersection(bm.faces[j].verts) for i,j in tree.overlap(tree)):
   bm.clear();bm.from_mesh(g)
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
 a=V((x,y,z));u=V.Identity if False else Matrix.Identity(3);o=loft([[a+u[axis]*k*w/2+(u[(axis+1)%3]*cos(i*2*pi/n)+u[(axis+2)%3]*sin(i*2*pi/n))*rad for i in range(n)] for k,rad in [(-1,r),(1,r if r2 is None else r2)]],m,d)
 o['turned']=True
 return o
def hub(x,y,z,r,s):
 for a,t,m in [(1,0,K),(.86,.035,A),(.65,.057,G),(.48,.073,W),(.21,.085,G)]:pin(m,x+s*t,y,z,r*a,.055 if not t else .027,n=8 if a==.21 else 20)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),"master.py")).read())
root=joint('Tyrannosaurus',(0,0,0))
hip=joint('Pelvis',(0,0,3.23),root)
cuts=0
def cut(o,c):
 global cuts
 bm=bmesh.new();bm.from_mesh(o.data);bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>4] if o.get("femur") else list(bm.faces));bm.to_mesh(o.data);bm.free()
 b.context.view_layer.update()
 mod=o.modifiers.new('Machined recess','BOOLEAN');mod.object=c;mod.operation='DIFFERENCE';mod.solver='EXACT'
 dg=b.context.evaluated_depsgraph_get();new=b.data.meshes.new_from_object(o.evaluated_get(dg))
 assert len(new.polygons)>0 and len(new.vertices)!=len(o.data.vertices),o.name
 o.modifiers.clear();o.data=new;b.data.objects.remove(c,do_unlink=True);cuts+=1
def bevel(o,d=.006):
 a=o.modifiers.new('Cut edge','BEVEL');a.width=d;a.segments=1;a.limit_method='ANGLE'
# Waist rim and rear spinal tongue. The lower hinge belongs to tail link 01.
# Two blind counterbores leave an intact central web between the rotating pins.
pelvis_casting=hull(K,(2.53,-.02,.57,.67),(2.67,0,.72,.93),(3.39,0,.76,1.02),(3.805,0,.802,.97))
for sign in (-1,1):
 cut(pelvis_casting,pin(K,sign*.403,0,3.31,.368,.268,n=40,d=0))
# Continuous eight-sided sash. Extrude the red flanks into the black
# return above the waist. The angled flanks clear both pivot sockets.
def dino_belt():
 q=[(.284,.606),(.482,.58),(.65,.519),(.686,.38),(.685,-.279),(.574,-.536),(.282,-.568)]
 outlines=q+[(-u,f) for u,f in q[::-1]]
 rows=[[(w*u,-f*w,z-.023*max(0,abs(u)-.32)) for u,f in outlines] for w,z in [(.98,3.772),(1,3.783),(1,3.945),(.989,3.959),(.834,4.021),(.819,4.028)]]
 belt=loft(rows,K,0)
 belt.data.materials.append(R)
 for p in belt.data.polygons:
  if p.index>1:
   row,k=divmod(p.index-2,len(outlines))
   if row<3 and k!=13:p.material_index=1
 belt['snout']=True
dino_belt()
# Rear central black spine extending down flush with the pivot collar.
side(K,0,.429,[(-.468,3.767),(-.624,3.767),(-.659,3.678),(-.659,2.813),(-.615,2.747),(-.537,2.754),(-.407,3.229)],.014)
# Connected inset loops. Each step extrudes the previous rim; no buried panels.
def stepped_panel(cx,cz,steps):
 verts=[];faces=[];palette=[];indices=[]
 def face(ids,mat):
  if mat not in palette:palette.append(mat)
  indices.append(palette.index(mat));faces.append(ids)
 def ring(y,w,h,mat,bottom=None,z=0):
  start=len(verts);b0=w if bottom is None else bottom
  verts.extend([(cx+sx*(w if sz>0 else b0)*.5,y,cz+z+sz*h*.5) for sx,sz in [(-1,-1),(1,-1),(1,1),(-1,1)]])
  if start==0:face([0,3,2,1],mat)
  else:
   for j in range(4):
    a=start+j;b=start+(j+1)%4
    face([a-4,b-4,b,a],mat)
  return list(range(start,start+4))
 for step in steps:r=ring(*step)
 face(r,steps[-1][3])
 o=mesh(verts,faces,palette[0],0)
 for material in palette[1:]:o.data.materials.append(material)
 for poly,index in zip(o.data.polygons,indices):poly.material_index=index
 bevel(o,.004)
 return o
# Recessed green lens and a stepped black latch, matching the tank block.
emerald=mat('Green enamel','055837',.5,.23,.01)
stepped_panel(0,3.897,[(-.487,.526,.214,K),(-.616,.594,.30,K),(-.69,.594,.3,K),(-.707,.571,.275,G),(-.707,.485,.202,K),(-.685,.466,.183,K),(-.685,.433,.151,G),(-.679,.417,.133,emerald)])
def latch_loop(z,w,f,b,c):
 return [(i*w,-(f*(1-j)+b*j),z) for i,j in [(-1+c,0),(1-c,0),(1,c*.4),(1,1-c),(1-c,1),(-1+c,1),(-1,1-c),(-1,c*.4)]]
latch=loft([latch_loop(*r) for r in [
 (2.769,.219,.64,.322,.065),(2.792,.246,.679,.322,.06),
 (3.065,.288,.821,.322,.044),(3.488,.297,.821,.322,.044),
 (3.503,.282,.803,.322,.042),(3.507,.235,.668,.322,.06),
 (3.521,.235,.656,.322,.06),(3.57,.235,.656,.322,.06),
 (3.58,.199,.661,.322,.057),(3.597,.185,.714,.322,.044),
 (3.721,.191,.715,.322,.044),(3.739,.206,.671,.322,.05),
 (3.756,.214,.646,.322,.05)]],K,0)
latch['snout']=True
# Side stamps. One connected shell: perimeter wall, inset loop and raised face.
def inlay_cut(item,tool,tone):
 # Boolean cavity receives its own material directly on the floor and returns.
 ids=list(item.data.materials)
 if tone not in ids:item.data.materials.append(tone);ids.append(tone)
 tool.data.materials.clear()
 for matl in ids:tool.data.materials.append(matl)
 for poly in tool.data.polygons:poly.material_index=ids.index(tone)
 cut(item,tool)
def leg_die(m,x,s,rows,d,accent=None):
 rings=[[(x+s*u,-f,z) for f,z in outline] for u,outline in rows]
 assert len({len(q) for q in rings})==1
 obj=loft(rings,m,0 if len(rows)==6 else d)
 if accent:
  tone,lo,hi=accent
  obj.data.materials.append(tone)
  for face in obj.data.polygons:
   if lo<s*(face.center.x+parts[J].x-x)<hi:face.material_index=1
 return obj
for s,label in [(-1,'R'),(1,'L')]:
 x=s*.801
 thigh=joint('Hip.'+label,(x,0,3.31),hip)
 pin(K,s*.395,0,3.31,.361,.235)
 # A single shell from the pivot seat to the trapezoid. Each closed loop
 # carries the lower lip, crown, rear cheek and bottom fold together.
 def hip_form():
  base=[(.463,2.987),(.536,3.007),(.592,3.039),(.601,3.08),(.602,3.102),
        (.6,3.111),(.598,3.119),(.6,3.127),(.609,3.134),
        (.61,3.158),(.608,3.255),(.605,3.288),(.583,3.436),(.552,3.501),
        (.508,3.521),(.459,3.546),(.382,3.574),(.219,3.592),(.098,3.597),
        (-.106,3.609),(-.237,3.607),(-.372,3.571),(-.465,3.537),
        (-.524,3.462),(-.541,3.408),(-.551,3.331),(-.553,3.311),(-.553,3.3),
        (-.553,3.259),(-.549,3.19),(-.547,3.157),(-.537,3.136),(-.48,3.01),(-.441,2.987)]
  # Form shallow, sharp extrusions on selected contiguous quad patches.
  verts=[];faces=[];tones=[]
  def face(ids,tone=R):
   faces.append(ids);tones.append(tone)
  n=len(base)
  def loop(u,outline,tone=R):
   i=len(verts)
   verts.extend([(x+s*u,-f,z) for f,z in outline])
   if not i:face(list(range(n-1,-1,-1)));return
   for k in range(n):
    j=i+k;l=i+(k+1)%n
    face([j-n,l-n,l,j],tone if tone!=R or k not in (0,1,2,3,4,31,32,33) or u>.36 else D)
  cols=[-.39,-.354,-.31,-.145,-.127,-.108,-.09,-.071,.061,.08,.099,.119,.14,.158,.218,.318,.34,.36]
  for u in cols:
   inset=.04 if u<-.355 else 0
   outline=[]
   t=(u+.39)/.75
   for k,(f,z) in enumerate(base):
    # Sweep the outside edge upward around the hip axle. Keep the
    # shallow landing inside the silver rim tangent to the thigh.
    rise=min(1,max(0,(z-2.987)/.115))*.134*t
    w=1-.074*(1-t)-.075*max(0,(t-.85)/.15)
    reach=f*w if k<18 else f
    if k<18 and u<-.3:reach-=.021
    outline.append((reach*(1-inset),z+rise+inset*(3.325-z)))
   loop(u,outline)
  # Bend five support loops with the pressed line, keeping the silver rim
  # and arch topology continuous through both changes of direction.
  for k,(mid,z,taper) in enumerate([(-.341,3.162,.145),(-.229,3.214,.047),(-.212,3.247,.003),(-.212,3.467,.003),(-.013,3.566,.008),(.009,3.617,.01),(.028,3.63,.02),(.016,3.63,.02),(-.008,3.63,.02)],9):
   for j in range(1,17):
    if j<5:v=-.39+(mid+.368)*(j/4)
    elif j>7:v=mid+.022+(.36-mid-.022)*(j-8)/9
    else:v=mid+.009*(j-6)
    i=j*n+k
    u0=cols[j];_,y,h=verts[i]
    y0=base[k][0]
    w=1-.074*(1-(v+.39)/.75)-.075*max(0,((v+.39)/.75-.85)/.15)
    verts[i]=(x+s*v,-y0*w+(.009 if j==6 else 0),h+.134*(v-u0)/.75)
   for j in (5,6):tones[1+j*n+k]=D
  # Roll the shoulder of the hip up and out. Seven columns by ten
  # rows carry the recessed emblem continuously through the fold.
  col=[-1,-.84,-.41,-.316,.316,.41,.84,1]
  row=[0,.036,.142,.292,.345,.413,.435,.48,.52,.943,1]
  border=([(j,0) for j in range(4,7)]+[(7,j) for j in range(10)]+
          [(j,10) for j in range(7,0,-1)]+[(0,j) for j in range(10,0,-1)]+[(j,0) for j in range(4)])
  # Jamb has a double ledge above the front arch, with a low rear sweep.
  outer=[(.32,3.004),(.378,3.005),(.414,3.029),(.425,3.071),(.425,3.146),
    (.419,3.173),(.397,3.225),(.372,3.237),(.371,3.36),(.371,3.41),
    (.371,3.435),(.384,3.451),(.404,3.466),(.402,3.695),(.334,3.746),
    (.239,3.758),(.131,3.765),(.031,3.769),(-.079,3.767),(-.203,3.764),(-.303,3.738),
    (-.374,3.694),(-.391,3.611),(-.405,3.539),(-.418,3.454),(-.425,3.427),
    (-.431,3.399),(-.437,3.351),(-.444,3.292),(-.451,3.236),(-.455,3.16),
    (-.45,3.074),(-.441,3.038),(-.398,3.004)]
  def stamp(i,j,d):
   t=row[j];u=col[i] if j>5 else [-1,-.84,-.34,-.124,.124,.34,.84,1][i];f=u*(.155+.033*t)-.02+.048*t
   return .624-.081*max(0,.52-t)-.151*max(0,t-.52)-.014*abs(u)+d,f,3.135+.558*t
  def bridge(coords,mat):
   start=len(verts);verts.extend([(x+s*u,-f,z) for u,f,z in coords])
   for i in range(n):
    a=start+i;b=start+(i+1)%n
    face([a-n,b-n,b,a],mat)
  def shoulder(scale,depth,k):
   return [(depth+k*(.112-.25*abs(z-3.42)-.113*abs(f)-.179*max(0,z-3.5)),f*scale*(1.06-.865*max(0,3.479-z)),3.39+(z-3.39)*scale) for f,z in outer]
  bridge(shoulder(.96,.378,0),R)
  bridge(shoulder(1,.407,0),R)
  bridge(shoulder(1,.442,.18),R)
  bridge(shoulder(.971,.451,.18),D)
  bridge(shoulder(.971,.463,.18),D)
  bridge(shoulder(.949,.472,.23),G)
  bridge(shoulder(.954,.495,.56),A)
  bridge(shoulder(.929,.512,.62),W)
  # Carries the high ridge around toward each inner waist of the silver return.
  bridge([(u-.015,f*1.16,z+.076*(z-3.41)) for u,f,z in (stamp(i,j,0) for i,j in border)],A)
  bridge([stamp(i,j,0) for i,j in border],W)
  bridge([stamp(i,j,-.018) for i,j in border],G)
  if s<0:
   # Right thigh. Follow the curved field, including the sharp mid-height fold.
   # Three routed gold paths share their boundary loops with the ribbed black field.
   from mathutils.geometry import delaunay_2d_cdt
   uv=[((f+.02-.048*t)/(.155+.033*t)*.5+.5,t) for i,j in border for _,f,_ in [stamp(i,j,0)] for t in [row[j]]]
   edges=[(k,(k+1)%n) for k in range(n)]
   def point(u,v):
    uv.append((u,v));return len(uv)-1
   def line(u,v,r,t):edges.append((point(u,v),point(r,t)))
   marks=[
    [(.205,.94),(.403,.867),(.387,.726),(.406,.61),(.481,.495),(.35,.526),(.36,.424),(.44,.326),(.237,.402),(.166,.515),(.143,.63),(.384,.558),(.259,.72),(.215,.834)],
    [(.435,.854),(.809,.744),(.788,.593),(.792,.411),(.675,.443),(.662,.348),(.721,.237),(.491,.302),(.419,.402),(.392,.503),(.536,.46),(.458,.628),(.426,.74)],
    [(.123,.397),(.449,.28),(.361,.29),(.473,.206),(.618,.063),(.451,.105),(.279,.18),(.168,.282)],
   ]
   paths=[[point(u,t) for u,t in path] for path in marks]
   line(.005,.52,.995,.52)
   for k in range(15):
    t=.0635*k+.049
    for d in (0,.008,.018):line(.044,t+d,.956,t+d)
   pts,_,tris,orig,_,owner=delaunay_2d_cdt([V(q) for q in uv],edges,paths,0,1e-6)
   def mapped(pt,depth):
    u=pt.x*2-1;t=pt.y
    f=u*(.155+.033*t)-.02+.048*t
    h=.624-.081*max(0,.52-t)-.151*max(0,t-.52)-.014*abs(u)
    verts.append((x+s*(h+depth),-f,3.135+.558*t))
    return len(verts)-1
   baseidx=len(verts)-n
   field={};gold={};rim={}
   for i,pt in enumerate(pts):
    ids=[id for id in orig[i] if id<n]
    if ids:field[i]=baseidx+ids[0]
   for tri,entry in zip(tris,owner):
    cx=sum(pts[k].x for k in tri)/3;cy=sum(pts[k].y for k in tri)/3
    entry=any(sum((y0>cy)!=(y1>cy) and cx<(x1-x0)*(cy-y0)/(y1-y0)+x0 for (x0,y0),(x1,y1) in zip(path,path[1:]+path[:1]))%2 for path in marks)
    if entry:
     for k in tri:
      if k not in gold:gold[k]=mapped(pts[k],-.005)
     face([gold[k] for k in tri],Y)
     for u,v in zip(tri,tri[1:]+tri[:1]):
      if (v,u) in rim:del rim[v,u]
      else:rim[u,v]=1
    else:
     for k in tri:
      if k not in field:
       r=(pts[k].y-.049)/.0635
       field[k]=mapped(pts[k],-.0215 if abs(r-round(r)-.126)<.007 else -.018)
     face([field[k] for k in tri],K)
   for u,v in rim:face([field[u],field[v],gold[v],gold[u]],Y)
  else:
   grid={ij:len(verts)-n+r for r,ij in enumerate(border)}
   for j in range(1,10):
    for i in range(1,7):
     u,f,z=stamp(i,j,-.018);grid[i,j]=len(verts);verts.append((x+s*u,-f,z))
   for j in range(10):
    for i in range(7):
     ii=i if s<0 else 6-i
     glyph=(j==8 and i==3) or (j in (1,4) and i in range(1,6)) or (j in (2,3) and ii in (1,2)) or (j==2 and ii in (4,5))
     face([grid[i,j],grid[i+1,j],grid[i+1,j+1],grid[i,j+1]],Y if glyph else (R if j==6 and i in range(1,6) else K))
  def patch(js,step,floor,wall):
   # Keep every internal loop. Only the boundary generates return faces.
   mask=[1+j*n+k for j,k in js]
   border={};mapping={}
   for i in mask:
    ring=faces[i]
    for a,b in zip(ring,ring[1:]+ring[:1]):
     if (b,a) in border:del border[b,a]
     else:border[a,b]=True
   for a,b in border:
    if a not in mapping:
     vx,vy,vz=verts[a];mapping[a]=len(verts);verts.append((vx,vy+step,vz))
   for i in mask:
    faces[i]=[mapping.get(j,j) for j in faces[i]];tones[i]=floor
    for j in faces[i]:
     if j not in mapping.values():
      vx,vy,vz=verts[j];verts[j]=(vx,vy+step,vz);mapping[j]=j
   for a,b in border:face([a,b,mapping[b],mapping[a]],wall)
  for j in range(len(cols)-1):
   for k in range(7):
    tones[1+j*n+k]=A if k<2 else (W if k<5 else G)
  patch([(j,k) for j in range(2,12) for k in range(24,28) if k>=26 or j>=10],-.021,W,D)
  patch([(14,25)],-.022,D,D)
  o=mesh(verts,faces,R,0)
  palette=[R,D,W,G,A,Y,K]
  for tone in palette[1:]:o.data.materials.append(tone)
  for p,tone in zip(o.data.polygons,tones):p.material_index=palette.index(tone)
  o['snout']=True
 hip_form()

 # One continuous leg casing. Each transverse station follows the folded
 # track, the reverse curve over the drum and the upswept rear shoulder.
 def femur():
  outline=[(-.462,2.935),(-.402,2.972),(.024,2.981),(.464,2.983),
   (.609,2.969),(.643,2.942),(.718,2.531),(.711,2.493),(.659,2.435),(.64,2.415),
   (.644,2.38),(.663,2.195),(.666,2.168),(.675,2.093),(.676,2.064),
   (.66,1.949),(.616,1.874),(.538,1.803),(.472,1.828),(.405,1.853),
   (.328,1.861),(.258,1.853),(.183,1.822),(.126,1.797),(.048,1.837),
   (-.082,1.964),(-.218,2.192),(-.338,2.451),(-.416,2.676),(-.466,2.886)]
  rows=[];tone=[]
  def loop(u,shrink,track,accent):
   row=[]
   for j,(f,z) in enumerate(outline):
    k=max(0,min(1,(2.51-z)/.72))
    q=max(0,min(1,(2.35-z)/.49))
    # The outer roll pulls the casing inward at both ends.
    h=(1-.153*k)
    f1=f+(.07+.193*k-f)*shrink
    z1=z+(2.48-z)*shrink*.72
    if 4<=j<=16:
     f1-=track*(.082 if j<=7 else .093 if j in (8,9,12,13) else .014)
     f1-=.026*(1-abs(u)/.4) if j in (8,9) else 0
    if z1>2.90:z1-=.010
    if j in range(17,25):
     z1+=.044*max(0,1-abs(u)/.276)
     if abs(u)>.135:
      r=.286
      target=1.55+math.sqrt(max(.023,r*r-(.943*f1-.32)**2))
      z1+=min(1,(abs(u)-.135)/.18)*(target-z1)
    row.append((x+s*u*h,-f1,z1))
   rows.append(row);tone.append(accent)
  for st in [(-.399,.18,0,A),(-.392,.115,0,A),(-.363,.058,0,A),
   (-.322,.015,0,W),(-.263,.003,0,W),(-.182,0,0,W),(-.156,0,.08,W),(-.147,0,1,G),
   (-.127,0,1,G),(.125,0,1,G),(.14,0,1,G),(.149,0,.08,G),(.168,0,0,W),
   (.258,.003,0,W),(.332,.022,0,W),(.371,.067,0,A),(.405,.119,0,A),(.426,.167,0,W)]:
   loop(*st)
  # Step through the flank into an inclined hatch. The top edge follows
  # the upper crease and the lower rim rolls away over the knee.
  lip=[(-.311,2.766),(-.276,2.79),(.02,2.818),(.369,2.848),
       (.407,2.843),(.425,2.82),(.454,2.621),(.457,2.567),(.46,2.515),(.459,2.486),
       (.457,2.453),(.449,2.399),(.438,2.351),(.425,2.321),(.411,2.296),
       (.393,2.28),(.365,2.27),(.337,2.265),(.298,2.263),(.263,2.262),
       (.209,2.261),(.149,2.26),(.082,2.259),(.017,2.258),(-.047,2.257),
       (-.127,2.258),(-.174,2.281),(-.215,2.364),(-.265,2.562),(-.307,2.719)]
  for u,scale,matl in [(.444,1.013,W),(.443,.992,G),(.434,.981,G),(.434,.954,G),(.51,.954,A),(.524,.925,W)]:
   row=[]
   for f,z in lip:
    f=.075+(f-.075)*scale;z=2.555+(z-2.555)*scale
    row.append((x+s*(u+.086*(z-2.555)),-f,z))
   rows.append(row);tone.append(matl)
  shell=loft(rows,W,0);palette=[W,A,G,K]
  for m in palette[1:]:shell.data.materials.append(m)
  for q in shell.data.polygons:
   if q.index<2:continue
   i,j=divmod(q.index-2,len(outline))
   color=tone[i+1]
   if 7<=i<=9 and j in range(4,16):color=K if j in (6,7,8,9,11,12,13) else G if j in (4,5) else W
   if i<17 and j==8:color=G
   q.material_index=palette.index(color)
  shell['femur']=True
  return shell
 hatch=femur()
 groove=[(-.32,2.421),(-.068,2.421),(-.026,2.389),(.277,2.389),(.316,2.421),(.55,2.421),(.55,2.4),(.324,2.4),(.286,2.368),(-.034,2.368),(-.076,2.4),(-.32,2.4)]
 inlay_cut(hatch,side(K,x+s*.532,.097,groove,0),G)
 for f,d in [(-.121,-1),(.319,1)]:
  slot=[(f+d*a,2.552+z) for a,z in [(-.025,.014),(-.013,.026),(.025,-.014),(.013,-.026)]]
  inlay_cut(hatch,side(K,x+s*.53,.046,slot,0),G)
 # Cross cuts through the access panel. Fold the ends back toward the shell,
 # including the screw pockets, their returns and the stepped lower seam.
 bm=bmesh.new();bm.from_mesh(hatch.data)
 def depth(v):return v.co.x*s-.086*(v.co.z+parts[J].z-2.555)
 for line in (-.163,.350):
  bmesh.ops.bisect_plane(bm,geom=[e for e in bm.edges if max(depth(v) for v in e.verts)>.466]+[f for f in bm.faces if max(depth(v) for v in f.verts)>.466],plane_co=V((0,-line,0)),plane_no=V((0,1,0)),dist=.000001)
 for v in bm.verts:
  f=-v.co.y;z=v.co.z+parts[J].z
  gain=max(0,min(1,(depth(v)-.447)/.033))
  v.co.x+=s*gain*(.022-.131*(z-2.555)-.245*max(0,-.163-f)-.32*max(0,f-.35))
 bm.normal_update();bm.to_mesh(hatch.data);bm.free()
 hatch['snout']=True
 shin=master_joint('Knee.'+label,(x,-.32,1.55),thigh)
 # The stock master is the entire knee. Its sides and recessed access
 # caps stay clear of cosmetic covers and separate axle pieces.
 J=shin
 shin_wall=[(.528,1.324),(.547,1.209),(.351,.967),(.263,.682),(.079,.62),(-.125,.636),(-.141,.831),(-.162,1.016),(-.128,1.174),(.22,1.327)]
 shin_edge=[(.475,1.284),(.48,1.202),(.301,.981),(.211,.702),(.079,.676),(-.074,.702),(-.081,.828),(-.124,.996),(-.08,1.146),(.205,1.281)]
 shin_lid=[(.426,1.244),(.43,1.205),(.257,.989),(.175,.736),(.079,.717),(-.023,.736),(-.033,.846),(-.077,.986),(-.024,1.119),(.207,1.246)]
 leg_die(R,x,s,[(-.249,shin_wall),(.198,shin_wall),(.198,shin_edge),(.226,shin_edge),(.226,shin_lid),(.251,shin_lid)],.009,(D,.199,.231))

 foot=joint('Ankle.'+label,(x,0,.51),shin)
 pin(D,x-s*.086,0,.51,.183,.650)
 pin(R,x+s*.244,0,.51,.142,.071,d=.011)
 side(A,x,.741,[(-.546,.014),(-.412,.148),(-.353,.201),(-.286,.336),(.616,.363),(.66,.193),(.64,.014)],.019)
 sole=[(-.377,.482),(-.143,.012),(.539,.011),(.651,.381),(.403,.449)]
 sill=[(-.295,.419),(-.118,.046),(.14,.045),(.313,.415),(.196,.39)]
 wedge=[(-.248,.369),(-.095,.075),(.116,.073),(.224,.281),(.198,.273)]
 leg_die(A,x,s,[(-.389,sole),(.389,sole),(.389,sill),(.414,sill),(.414,wedge),(.39,wedge)],.006,(W,.39,.413))
 for h in [-1,0,1]:
  # Curved segmented toes from progressively tapered sections.
  f=1.027-.057*abs(h)
  rails=[]
  for y,w,t in [(.545,.104,.318),(.665,.111,.339),(f-.203,.115,.291),(f-.088,.108,.184),(f-.021,.102,.103),(f,.096,.045)]:
   rails.append([(x+h*.264+w*k,-y,.004+v*t) for k,v in [(-1,0),(1,0),(1,.82),(.81,.959),(.54,1),(-.54,1),(-.81,.959),(-1,.82)]])
  loft(rails,W,.006)

 # Fit shell width separately from the unmodified production hinge.
 for obj in list(S.objects):
  if obj.type!='MESH' or obj.name.startswith('Master •'):continue
  if obj.parent not in [thigh,foot,shin]: continue
  for v in obj.data.vertices:
   if obj.parent==thigh:
    v.co.x*=.91
    v.co.y*=.943
   if obj.parent==foot:v.co.x*=.91;v.co.y*=.867
 # Machine a shoulder against each end of the master link.
 for obj in list(S.objects):
  if obj.type!='MESH' or obj.name.startswith('Master •') or obj.parent not in [thigh,shin]:continue
  zlo,zhi= [fun(parts[obj.parent].z+v.co.z for v in obj.data.vertices) for fun in (min,max)]
  if (obj.parent==thigh and zlo<1.831 and 'Titanium' in obj.name) or (obj.parent==shin and zhi>1.285):
   for v in obj.data.vertices:
    if obj.parent==thigh and v.co.z+parts[thigh].z<1.838:v.co.z=1.837-parts[thigh].z+(v.co.z+parts[thigh].z-1.838)*.12
    if obj.parent==shin and v.co.z+parts[shin].z>1.254:v.co.z=1.254-parts[shin].z+(v.co.z+parts[shin].z-1.254)*.245

 # Set a splayed stance with the toe ramps turned outward. All shift offsets
 # are transverse; master links translate rigidly with their seats.
 kneeOut=.119*s
 ankleOut=.228*s
 master=shin.parent
 master.location.x+=kneeOut
 foot.location.x+=ankleOut-kneeOut
 for obj in list(S.objects):
  if obj.type!='MESH' or obj.parent not in (thigh,shin,foot):continue
  for point in obj.data.vertices:
   v=point.co
   height=v.z+parts[obj.parent].z
   if obj.parent==thigh:
    gain=1.0 if obj.name.startswith('Master •') else max(0,min(1,(3.06-height)/1.22))
    v.x+=kneeOut*gain
   elif obj.parent==shin:
    if not obj.name.startswith('Master •'):
     gain=max(0,min(1,(1.29-height)/.598))
     v.x+=.004*s*gain
     v.y+=.049*gain
   elif obj.parent==foot:
    if obj.name.find("Vermilion")==-1 and obj.name.find("Oxblood")==-1:
     v.rotate(Matrix.Rotation(.106*s,3,'Z'))
    # Keep the sole offset at the hinge. The drum stays concentric.
    if obj.name.find("Vermilion")==-1 and obj.name.find("Oxblood")==-1:v.y+=.049
 # Counterbore the shank at the foot pivot with a running clearance.
 J=shin
 for body in list(shin.children):
  if body.type=='MESH' and not body.name.startswith('Master •'):
   cut(body,pin(K,x+ankleOut-kneeOut,0,.51,.19,.86,n=40,d=0))

 # Recess the femur on the line traced by the folded calf, leaving
 # two closed cheeks and the shoulder of the sliding carriage.
 J=thigh
 rail_x=x+kneeOut
 chute=[(-.238,1.411),(1.123,1.411),(1.123,2.728),(.444,2.728),(-.15,2.122)]
 inlay_cut(hatch,side(G,rail_x,.522,chute,0),G)
 # Paired front shutters run on a transverse rail just above the
 # knee pocket. Their stepped upper faces meet at a recessed stripe.
 side(G,rail_x,.914,[(.495,2.729),(.714,2.729),(.714,2.774),(.496,2.774)],.003)
 for h in [-1,1]:
  panel=joint(('ShutterIn.' if h<0 else 'ShutterOut.')+label,(rail_x,-.696,2.75),thigh)
  strips=[]
  for u,d,t in [(.003,.003,.023),(.011,0,.023),(.083,0,.023),(.092,0,.019),(.098,0,0),(.26,0,0),(.274,.004,0),(.28,.012,0)]:
   profile=[(.668,1.88),(.69-d,1.884),(.723-d,2.061),(.722-d,2.191),
            (.715-d,2.388),(.707-d,2.415),(.746-d-t,2.457),
            (.748-d-t,2.496),(.756-d-t,2.712),(.747-d-t,2.726),
            (.701,2.726),(.686,2.54),(.658,2.361),(.658,1.903)]
   strips.append([(rail_x+s*h*u,-f,z) for f,z in profile])
  guard=loft(strips,W,0)
  guard.data.materials.append(G);guard.data.materials.append(K)
  for face in list(guard.data.polygons)[2:]:
   col,k=divmod(face.index-2,len(profile))
   if k>=11:face.material_index=1
   if col<=2 and 5<=k<10:face.material_index=2
  guard['snout']=True
 # A separate carriage translates the upper insert, bridge and lower
 # insert as one unit. The two original knee axes remain independent.
 carriage=joint('Carriage.'+label,tuple(parts[master]+V((kneeOut,0,0))),thigh)
 for ob in list(thigh.children):
  if ob.type=='MESH' and ob.name.startswith('Master •'):
   for vert in ob.data.vertices:vert.co+=parts[thigh]-parts[carriage]
   ob.parent=carriage
 master.parent=carriage
 master.location=(0,0,0)
 J=carriage
 # The captive bearing sits above the unmodified insert. A central rocker
 # turns inside a clevis whose two cheeks straddle this carriage.
 axle=.202;top=2.29;span=.429
 hubf=.27673763036727905-.106;hubz=1.68314790725708+.28
 u=hubf-axle;v=hubz-top
 r=math.hypot(u,v)
 k=math.sqrt(span**2-r*r*.25)/r
 elbowf=axle+u*.5-v*k;elbowz=top+v*.5+u*k
 side(K,rail_x,.268,[(-.009,1.925),(.036,1.966),(.171,1.984),(.335,1.95),(.334,1.905),(.058,1.896)],.006)
 pin(G,rail_x,-hubf,hubz,.065,.352,n=24,d=.004)
 pin(A,rail_x,-hubf,hubz,.031,.458,n=20,d=.002)
 J=thigh
 for h in [-1,1]:
  pin(G,rail_x+h*.203,-axle,top,.077,.118,n=24,d=.005)
 pin(A,rail_x,-axle,top,.031,.434,n=20,d=.002)
 def strut(ax,az,bx,bz,offset,width,metal):
  co=(bx-ax)/span;si=(bz-az)/span
  rim=[]
  for p,u in [(span,0),(0,pi)]:
   for j in range(11):
    ang=u+(j-5)*pi/10
    r=.068
    w=p+r*cos(ang);h=r*sin(ang)
    rim.append((ax+co*w-si*h,az+si*w+co*h))
  bar=side(metal,rail_x+offset,width,rim,.005)
  cut(bar,pin(G,rail_x+offset,-ax,az,.034,width+.032,n=20,d=0))
  if offset:
   cut(bar,pin(G,rail_x+offset,-bx,bz,.034,width+.032,n=20,d=0))
 rocker=joint('Rocker.'+label,(rail_x,-axle,top),thigh)
 strut(axle,top,elbowf,elbowz,0,.286,G)
 pin(A,rail_x,-elbowf,elbowz,.031,.458,n=20,d=.002)
 clevis=joint('Clevis.'+label,(rail_x,-elbowf,elbowz),thigh)
 for h in [-1,1]:
  strut(elbowf,elbowz,hubf,hubz,.208*h,.058,A)
  for f,z in [(elbowf,elbowz),(hubf,hubz)]:
   pin(G,rail_x+.241*h,-f,z,.048,.012,n=20,d=.003)
   pin(W,rail_x+.249*h,-f,z,.024,.006,n=12,d=.001)
sp=joint('Spine',(0,0,3.9),hip)
waist=hull(K,(3.92,0,1.27,1.005),(4.34,0,1.365,1.121),(4.381,.02,1.175,1.112),(4.625,.04,1.153,1.217),d=.041)
# Clearance tunnel for the lower muzzle tray and its paired cheek rails.
# Preserve the back sill and the two outer guide walls.
cut(waist,box(K,0,-.133,4.606,1.056,1.076,.442,.005))
box(W,0,-.561,4.18,.675,.074,.399)
# Structural back wall with a clear forward head bay
# One continuous back wall: inset frame, return and dark rectangular service panel
rear_cover=stepped_panel(0,5.072,[
 (.4465,1.233,1.162,K),(.4835,1.307,1.236,K),
 (.6125,1.307,1.236,K),(.6495,1.233,1.162,K),
 (.6495,.909,.466,K,None,.128),(.634,.877,.434,G,None,.128),
 (.601,.877,.434,K,None,.128),(.601,.786,.353,K,None,.128),
 (.628,.786,.353,G,None,.128),(.634,.767,.336,G,None,.128),
 (.634,.724,.299,K,None,.128),(.622,.696,.271,K,None,.128)])
# Recessed service-panel seats in the black upper cover.
rear_cover.modifiers.clear()
for s in [-1,1]:
 cut(rear_cover,pin(K,s*.275,.623,5.14,.034,.055,1,12,0))
 cut(rear_cover,box(K,s*.214,.62,5.253,.155,.043,.024,0))
for s in [-1,1]:
 side(K,s*.665,.032,[(-.568,4.35),(-.62,5.62),(-.514,5.725),(.325,5.725),(.4,5.265),(.378,4.46)],.004)
 # Each cassette grows from one tapered base. Run the cuts for the
 # five paired gills through all rings to keep continuous quad strips.
 def vent_casting(cx):
  v=[];faces=[];ids=[];slots=[K,G,A,W];z0=4.619
  def face(pts,m):
   faces.append(pts);ids.append(slots.index(m))
  def surface(z):return .821+.504*z
  levels=[-1]+[(i*.34+d) for i in range(-2,3) for d in (-.087,.087)]+[1]
  last=None
  def band(w,h,offset,m,base=False,flutes=False):
   nonlocal last
   now=[]
   for t in levels:
    z=t*h
    y=(.555+.091*(1+t)/2 if base else surface(z)+offset)
    now.append([len(v),len(v)+1])
    v.extend((cx+sign*(w+.048*z),y,z0+z) for sign in (-1,1))
   for i in range(len(levels)-1):
    if last is None:
     face([*now[i],*now[i+1][::-1]],K)
     continue
    for k in [0,1]:
     loop=[last[i][k],now[i][k],now[i+1][k],last[i+1][k]]
     if not flutes or not i%2:
      face(loop,m);continue
     inner=[]
     for j in loop:
      x,y,z=v[j];inner.append(len(v));v.append((x,y-.027,z))
     for j in range(4):
      l=(j+1)%4
      face([loop[j],loop[l],inner[l],inner[j]],G)
     face(inner,K)
   if last is not None:
    for i in [0,-1]:face([*last[i],*now[i][::-1]],m)
   last=now
  band(.235,.307,0,K,True)
  band(.235,.307,-.014,G)
  band(.22,.294,0,G)
  band(.195,.276,0,K)
  band(.187,.266,-.008,K)
  band(.177,.255,-.008,G)
  band(.177,.255,.009,A)
  band(.163,.242,.023,W)
  band(.141,.219,.023,A)
  band(.135,.213,.019,A)
  band(.079,.154,-.034,A,flutes=True)
  band(.067,.145,-.034,G)
  band(.067,.145,-.015,A)
  band(.056,.133,-.006,W)
  band(.038,.118,-.006,A)
  band(.031,.109,-.018,G)
  for i in range(len(levels)-1):face([*last[i],*last[i+1][::-1]],A)
  o=mesh(v,faces,K,0)
  for m in slots[1:]:o.data.materials.append(m)
  for poly,idx in zip(o.data.polygons,ids):poly.material_index=idx
  o['snout']=True
 vent_casting(s*.282)
 # Twin slotted neck bearings. The full-width pivot rides up the slot
 # before the neck turns about it to fold into the breast compartment.
 guide=side(K,s*.67,.036,[(-.375,5.557),(-.315,6.035),(-.221,6.174),(-.145,6.214),(-.056,6.211),(.115,5.989),(.333,5.565)],.006)
 # The pivot rises from its forward cradle then settles into a rear
 # detent behind the chest. Both full-radius tracks share one apex.
 for fa,za,fb,zb,r in [(0,5.93,-.1903,5.98525,.080)]:
  travel=math.atan2(zb-za,fb-fa)
  slot=[(f+r*cos(a),z+r*sin(a)) for f,z,beta in [(fa,za,travel+pi*.5),(fb,zb,travel-pi*.5)] for a in [beta+i*pi/16 for i in range(17)]]
  cut(guide,side(K,s*.67,.06,slot,0))
 # Retractable guides run inside the two side walls.
 side(G,s*.676,.031,[(.247,4.42),(.559,4.42),(.535,4.585),(.49,4.646),(.247,4.645)],.008)
# Hull tray slides out of the waist to receive the muzzle.
tray=joint('Keel',(0,0,4.527),sp)
side(K,0,.995,[(-.143,4.433),(.335,4.396),(.57,4.47),(.597,4.58),(.572,4.668),(-.143,4.668)],.012)
for s in [-1,1]:
 side(G,s*.484,.067,[(-.143,4.512),(.561,4.512),(.555,5.025),(.254,5.169),(-.143,5.01)],.011)
for part in tray.children:part.data.transform(Matrix.Translation((0,.25,0)))
rack=joint('Breast slide',(0,0,4.527),sp)
for s in [-1,1]:
 side(K,s*.621,.046,[(-.274,4.432),(.727,4.432),(.737,4.603),(.473,4.709),(.40,5.335),(.092,5.335),(-.082,5.625),(-.196,5.625),(-.274,5.508)],.009)
 pin(G,s*.617,-.664,4.527,.093,.074,n=14)
ch=joint('Chest hinge',(0,-.664,4.527),rack)
# Deeply chamfered breast door with two inset red side panels
# Inlaid pectoral stripe, bounded by a shallow recess in the breast door.
# Breastplate. The front crown eases into a vertical flank; the stripe
# is recessed between return lips and stops at the two badge rails.
rows=[]
for z,half,reach,back in [(4.553,.508,.76,.43),(4.74,.608,.929,.43),(4.84,.657,.983,.435),(4.928,.679,.998,.447),(4.947,.679,.999,.447),(4.949,.68,1,.447),(4.964,.68,1,.447),(5.308,.695,1.002,.447),(5.326,.695,1.002,.447),(5.328,.695,1.002,.447),(5.405,.689,1,.447),(5.429,.68,.995,.447),(5.594,.627,.863,.411),(5.673,.594,.762,.393),(5.686,.584,.732,.393)]:
 row=[(.0,-reach,z),(.31,-reach,z)]
 for j in range(7):
  t=pi*j/12
  row.append((.386+(half-.386)*sin(t),-reach+.223*(1-cos(t)),z))
 row.extend([(half,-back-.035,z),(half-.035,-back,z)])
 rows.append(row+[(-x,y,k) for x,y,k in row[:0:-1]])
# Return each exterior loop along a recessed inner skin so that the
# folded cranial crest can pass behind the plate. Both shoulder flanges
# reduce in depth as the casting turns across the upper lip.
def hollow_plate(row):
 front=row[:9]
 outer=row[9:11]
 width=outer[-1][0]
 height=front[0][2]
 depth=front[0][1]
 rear=min(.805,-depth-.059)
 if height>5.52:rear=min(rear,.789-.80*(height-5.52))
 edge=min(width-.012,.589)
 return_leg=outer+[(edge,-min(rear-.033,.607),height),(min(.477,edge-.028),-rear+.024,height),(.38,-rear,height),(.0,-rear,height)]
 half=front+return_leg
 return half+ [(-x,y,z) for x,y,z in half[-2:0:-1]]
rows=[hollow_plate(row) for row in rows]
plate=loft(rows,A,0)
plate.data.materials.append(R)
plate.data.materials.append(G)
plate['fair']=True
# A profiled ring cutter follows the flank around both side returns.
# Its lower surface becomes the stripe itself. No separate red overlay.
for sign in [-1,1]:
 inner=[(.368,-.968)]
 for k in range(7):
  t=k*pi/12
  inner.append((.386+.268*sin(t),-.968+.194*(1-cos(t))))
 inner.append((.671,-.58))
 outer=[(.768,-.58),(.768,-1.082),(.368,-1.082)]
 die=loft([[(sign*u,v,z) for u,v in inner+outer] for z in [4.958,5.316]],R,0)
 cut(plate,die)
# Machine the center panel into the shield.
cut(plate,side(G,0,.543,[(1.102,4.89),(.933,4.89),(.933,5.375),(.832,5.548),(1.102,5.548)],.003))
cut(plate,loft([[ (x,-(.900+.78*(z-4.734))+offset,z) for x,z in [(-.205,4.806),(.205,4.806),(.152,4.663),(-.152,4.663)] ] for offset in (-.12,0)],G,0))
for q in plate.data.polygons:
 x,y,z=q.center+parts[ch]
 vs=[plate.data.vertices[j].co+parts[ch] for j in q.vertices]
 q.material_index=0
 if all(abs(v.x)>.3679 and v.y<-.5799 and 4.9579<v.z<5.3161 for v in vs):
  q.material_index=2 if z<4.96 or z>5.315 or abs(abs(x)-.368)<.0002 else 1
 if all(abs(v.x)<.272 and v.y<-.83 and 4.8899<v.z<5.5481 for v in vs):
  q.material_index=2 if abs(x)>.27 or z>5.374 or z<4.892 else 1
 if all(4.6629<v.z<4.8061 and abs(v.x)<.2051 and v.y<-.815 for v in vs):
  q.material_index=1 if abs(y+.900+.78*(z-4.734))<.001 else 2
for s in [-1,1]:
 side(W,s*.304,.058,[(.82,5.673),(.993,5.444),(1.014,5.397),(1.014,4.869),(.947,4.828),(.945,5.371),(.757,5.625)],.009)
for i in [-1,0,1]:
 x=.171*i
 bot=5.081 if i else 4.908
 side(Y,x,.158,[(.883,5.561),(.922,5.564),(.990,5.407),(.990,bot),(.897,bot),(.897,5.384),(.878,5.542)],.005)
def fair_shell(m,keys,r):
 # Tangent-continuous rounded rectangle rings, with rolled top and bottom rims.
 def row(z,y,w,h,inset):
  a=w/2-r;c=h/2-r;rr=r-inset
  return [(sx*a+rr*cos(t),y+sy*c+rr*sin(t),z) for j,(sx,sy) in enumerate(((1,1),(-1,1),(-1,-1),(1,-1))) for i in range(9) for t in [(j+i/8)*pi/2]]
 def sample(z):
  i=next(i for i in range(len(keys)-1) if keys[i+1][0]>=z-1e-7)
  a,b=keys[i:i+2];p=keys[max(0,i-1)];q=keys[min(len(keys)-1,i+2)]
  d=b[0]-a[0];t=(z-a[0])/d
  return [a[k]+(b[k]-a[k])*t*t*(3-2*t)+d*t*(1-t)*((1-t)*(b[k]-p[k])/(b[0]-p[0])-t*(q[k]-a[k])/(q[0]-a[0])) for k in (1,2,3)]
 lo,hi=keys[0][0],keys[-1][0];f=.017
 rows=[]
 for j in range(4):
  t=j*pi/8;rows.append(row(lo+f*(1-cos(t)),*sample(lo+f),f*(1-sin(t))))
 for j in range(21):
  z=lo+f+(hi-lo-2*f)*j/20;rows.append(row(z,*sample(z),0))
 for j in range(1,5):
  t=j*pi/8;rows.append(row(hi-f*(1-sin(t)),*sample(hi-f),f*(1-cos(t))))
 obj=loft(rows,m,0)
 obj['fair']=True
 # Pull two guards directly from the filleted helmet's side walls. Each
 # extruded loop retains the original perimeter at the base of the ridge.
 if J.name=='Helmet':
  g=obj.data;verts=[tuple(p.co+parts[J]) for p in g.vertices]
  faces=[];n=36;lo=9;hi=22
  for face in g.polygons:
   row,col=divmod(face.index-2,n)
   if lo<=row<hi and col in (17,35):continue
   faces.append(tuple(face.vertices))
  black=len(faces)
  for sign,col in ((1,35),(-1,17)):
   c=(col+1)%n
   ring=[j*n+col for j in range(lo,hi+1)]+[j*n+c for j in range(hi,lo-1,-1)]
   def border(v):
    top=v>=hi-lo
    u=v/(hi-lo)
    return 6.106+.508*u
   for xt,shrink in [(.397,0),(.406,.013)]:
    profile=[]
    for v in range(hi-lo+1):
     u=v/(hi-lo)
     z=border(v)+shrink*(1-2*u)
     profile.append((sign*xt,.352-.027*u+shrink,z))
    for v in range(hi-lo,-1,-1):
     u=v/(hi-lo)
     z=border(v)+shrink*(1-2*u)
     profile.append((sign*xt,.681+.018*u+.041*sin(pi*u)-shrink,z))
    if sign<0:profile=profile[::-1]
    rr=list(range(len(verts),len(verts)+len(profile)))
    verts.extend(profile)
    for k in range(len(rr)):faces.append((ring[k-1],ring[k],rr[k],rr[k-1]))
    ring=rr
   for k in range(hi-lo):faces.append((ring[k],ring[k+1],ring[-2-k],ring[-1-k]))
  b.data.objects.remove(obj,do_unlink=True)
  obj=mesh(verts,faces,m,0);obj.data.materials.append(R)
  for p in obj.data.polygons:
   if p.index>=black or p.center.z+6.24>6.115:p.material_index=1
  obj['fair']=True
neck=joint('Neck',(0,0,5.93),sp)
# Two outer trunnions carry the rotating rails. The stationary
# saddle spans the open center between them.
for s in (-1,1):
 pin(G,s*.611,0,5.93,.076,.168,n=24,d=.003)
 side(R,s*.581,.027,[(-.047,5.875),(.456,5.875),(.475,5.91),(.475,6.032),(.068,6.066),(-.057,6.014)],.004)
 # Retracting red throat flange runs inside the cheek guides.
 side(R,s*.49,.031,[(-.031,5.817),(.15,5.747),(.386,5.736),(.518,5.952),(.512,6.537),(.311,6.706),(-.016,6.451)],.008)
side(R,0,.956,[(.34,5.744),(.386,5.736),(.485,5.906),(.49,6.04),(.421,6.04),(.341,5.886)],.008)
J=sp
side(K,0,.556,[(-.552,5.644),(-.459,5.644),(-.251,5.911),(-.134,5.969),(.06,6.011),(.092,6.063),(-.377,6.063),(-.552,5.869)],.004)
J=neck

head=joint('Skull',(0,0,6.36),neck)
hull(D,(6.05,.012,.94,.29),(6.53,.012,1.13,.29),(6.75,.012,.9,.29))
def muzzle(m,rows,d=.015):
 return loft([[(x*w/2,-f,z+t*h) for x,t in [(-.78,0),(.78,0),(1,.2),(1,.69),(.67,1),(-.67,1),(-1,.69),(-1,.2)]] for f,z,w,h in rows],m,d)
# The skull, tooth ledge and upper palate share one longitudinal surface.
def bite(m,rows,lower=False):
 rings=[]
 for f,z,w,h in rows:
  if lower:
   section=[(-.74,0),(.74,0),(.95,.15),(1,.72),(.93,.86),(.78,.86),(.75,.95),(.64,1),(-.64,1),(-.75,.95),(-.78,.86),(-.93,.86),(-1,.72),(-.95,.15)]
  else:
   section=[(-.66,0),(.66,0),(.8,.018/h),(.9,.018/h),(.94,.034/h),(.94,.074/h),(.985,.078/h),(1,.092/h),(1,.66),(.68,1),(-.68,1),(-1,.66),(-1,.092/h),(-.985,.078/h),(-.94,.074/h),(-.94,.034/h),(-.9,.018/h),(-.8,.018/h)]
  rings.append([(x*w*.5,-f,z+h*t) for x,t in section])
 if lower:
  o=loft(rings,m,0)
 else:
  # Turn the lower lip across the nose, including the tooth rail and
  # underside bands. Fan the center of the nose out in plan.
  n=len(section);v=sum(rings,[]);last=len(v)-n
  fs=[list(range(n))]
  for i in range(0,last,n):
   for k in range(n):fs.append((i+k,i+(k+1)%n,i+n+(k+1)%n,i+n+k))
  cap=[]
  for j in range(9):
   idx=last+1+j
   xa,ya,za=v[idx]
   v[idx]=(xa,ya+.041,za)
   v[last+(n-j)%n]=(-xa,ya+.041,za)
   cap.append([last+(n-j)%n,len(v),len(v)+1,len(v)+2,idx])
   for t in (-.64,0,.64):
    v.append((xa*t,ya-.023+.05*t*t+(.014 if j<6 else 0),za+.014*(1-t*t)))
  fs[0]=list(range(n));first=len(fs)
  for j in range(8):
   for k in range(4):fs.append((cap[j][k],cap[j][k+1],cap[j+1][k+1],cap[j+1][k]))
  fs.append([last, last+1, cap[0][3],cap[0][2],cap[0][1]])
  fs.append([last+9,last+10,*cap[-1][1:4]])
  # Both edges of the tooth rail meet at the centerline. Share that tip.
  drop=cap[2][2]
  keep=cap[1][2]
  assert v[drop]==v[keep]
  del v[drop]
  fs=[list(dict.fromkeys(keep if i==drop else i-(i>drop) for i in face)) for face in fs]
  o=mesh(v,fs,m,0)
 o["snout"]=True
 o.data.materials.append(G if lower else W);o.data.materials.append(K)
 n=len(section)
 for p in o.data.polygons:
  if p.index<(2 if lower else 1):continue
  if not lower and p.index>=first:
   u=(p.index-first)//4
   p.material_index=1 if 1<=u<=4 else 0
   continue
  k=(p.index-(2 if lower else 1))%n
  if lower:p.material_index=int(5<=k<=9)
  else:p.material_index=2 if k in (17,0,1) else int(k in (2,3,4,5,12,13,14,15))
 return o
upper_jaw=bite(R,[(-.34,6.261,1,.349),(.25,6.219,1.22,.611),(.72,6.205,1.09,.531),(.96,6.194,1.011,.47),(.984,6.194,.973,.444),(1.01,6.193,.973,.442),(1.031,6.192,.989,.452),(1.27,6.179,.9,.396),(1.48,6.168,.805,.342),(1.59,6.154,.743,.287)])
# Paired shallow cheek panels, taper-matched to the muzzle.
for sign in [-1,1]:
 for outline,origin,xs,slope in [
  ([(.516,6.338),(.832,6.307),(.914,6.323),(.914,6.468),(.704,6.489),(.555,6.45)],.72,.545,.142),
  ([(1.068,6.312),(1.247,6.301),(1.3,6.321),(1.288,6.4),(1.127,6.455),(1.068,6.433)],1.27,.45,.192)]:
  die=loft([[(sign*(xs-slope*(f-origin)+off),-f,z) for f,z in outline] for off in (-.019,.052)],R,.004)
  cut(upper_jaw,die)
muzzle(W,[(-.39,6.52,.66,.145),(.17,6.745,1.03,.085),(.34,6.738,1.063,.092),(.55,6.724,1.055,.097),(.703,6.698,1.01,.109),(.81,6.676,.93,.097),(.912,6.649,.795,.084),(.966,6.628,.703,.073)],.014)
for s in [-1,1]:
 # Build cheek and latch as one surface, from outer lip into the socket
 # then back out over the boss. Each panel corner feeds four radial quads.
 profile=[(-.42,6.59),(-.16,6.82),(.26,6.74),(.42,6.48),(.25,6.02),(-.19,6.06)]
 ctr=V((.045,6.394))
 offsets=[V(a).lerp(V(b),t)-ctr for a,b in zip(profile,profile[1:]+profile[:1]) for t in (0,.25,.5,.75)]
 rings=[]
 for x,scale in [(.687,.91),(.692,1),(.701,1),(.705,.973),(.711,.91),(.711,.837),(.711,.768)]:
  rings.append([(s*x,-(ctr.x+v.x*scale),ctr.y+v.y*scale) for v in offsets])
 for x,r in [(.711,.216),(.703,.205),(.699,.205),(.699,.165),(.685,.153),(.74,.153),(.758,.139),(.758,.115),(.775,.098)]:
  rings.append([(s*x,-(.045+r*offsets[i].normalized().x),6.394+r*offsets[i].normalized().y) for i in range(24)])
 o=loft(rings,R,0)
 o.data.materials.append(D);o.data.materials.append(W)
 for poly in o.data.polygons:
  if poly.index<2:continue
  row,col=divmod(poly.index-2,24)
  if 8<=row<=10:poly.material_index=1
  if row==5 and 16<=col<22:poly.material_index=2
 for i in range(3):cut(o,box(K,s*.715,-.007+i*.083,6.755-i*.018,.128,.036,.187,0))
 # Recessed blue optic and swept red eyelid share a closed stack of rings.
 def eye_ring(x,scale):
  return [(s*x,-(.546+scale*(f-.546)),6.592+scale*(z-6.592)) for f,z in [(.313,6.62),(.355,6.692),(.455,6.714),(.575,6.702),(.714,6.65),(.819,6.576),(.72,6.517),(.516,6.49),(.402,6.5),(.337,6.549)]]
 lens=loft([eye_ring(x,t) for x,t in [(.412,1.105),(.566,1.11),(.61,1),(.623,.832),(.608,.735),(.595,.685),(.61,.551),(.623,.33)]],R,0)
 lens.data.materials.append(K);lens.data.materials.append(B)
 for q in lens.data.polygons:
  if q.index==1 or q.index>=52:q.material_index=2
  elif q.index>=32:q.material_index=1
 # Recessed nostril with rolled lip following the muzzle taper
 nose=loft([[(s*(x-.237*(f-1.42)),-(1.42+(f-1.42)*t),6.378+(z-6.378)*t) for f,z in [(1.35,6.414),(1.469,6.399),(1.49,6.378),(1.464,6.343),(1.39,6.354)]] for x,t in [(.378,1.1),(.429,1.1),(.437,.93),(.424,.69)]],R,0)
 nose.data.materials.append(K)
 for q in nose.data.polygons:
  if q.index==1 or q.index>=12:q.material_index=1
 for i in range(7):
  f=.751+i*.12;pin(W,s*(.512-.121*f),-f,6.226-.052*f-.002,.006,.108 if i in (1,5) else .094,2,7,0,.042)
for i in (-2,-1,0,1,2):
 pin(W,.107*i,-1.546+.009*abs(i),6.151,.005,.092,2,7,0,.047)
jaw=joint('Mandible',(0,-.21,6.378),head)
bite(W,[(.24,6.045,.91,.218),(.536,5.926,1,.265),(.888,5.842,.906,.205),(1.14,5.794,.807,.158),(1.36,5.763,.74,.135),(1.428,5.784,.665,.115),(1.478,5.820,.54,.101)],True)
for s in [-1,1]:
 pin(A,s*.158,-.81,5.946,.073,.64,1,12);pin(G,s*.158,-1.137,5.946,.054,.021,1,12)
 for i in range(6):
  f=.685+i*.14;pin(W,s*(.448-.145*f),-f,6.29-.268*f-.001,.037,.135,2,7,0,.005)
# Reprofile the skull in the transverse and longitudinal directions.
for node in [head,jaw]:
 for obj in node.children:
  if obj.type=='MESH':
   obj.data.transform(Matrix.Diagonal((.745,.803,.91,1.)))
   if node==head:obj.data.transform(Matrix.Translation((0,0,.054)))
# Rear helmet, brow and captive sliding horns
helm=joint('Helmet',(0,.38,6.24),neck)
# The helmet sits face-up behind the saurian optical block. Heights follow
# the centerline of the front portrait. Depth runs from the nape to the chin.
def headdress():
 def point(x,h,d):return (x,.058224+(0.002255968000*(411-h)),6.24+d)
 def sections(rings,colors,fair=True):
  o=loft(rings,colors[0],0);palette=[]
  for c in colors:
   if c not in palette:palette.append(c)
  for c in palette[1:]:o.data.materials.append(c)
  for p in o.data.polygons:
   j=(p.index-2)//len(rings[0]) if p.index>=2 else -p.index
   p.material_index=palette.index(colors[j])
  if fair:o['fair']=True
  return o
 # Front angles resolve the scallop in the brow and the two chin returns.
 ang=[0,.048,.092,.132,.167,.207,.268,.331,.398,.47,.54,.599,.651,.694,.733,.826,.919,1.01,1.104,1.198,1.292,1.39,1.485]+[pi/2+j*pi/40 for j in range(21)]
 angles=ang+[-f for f in ang[-2:0:-1]]
 # Skull and flared gorget with a rolled, bright hem. Below the eyes
 # the black shell folds inward, making a seat for the jaw guard.
 def shell(h,w,bk,depth,lip=0):
  ring=[]
  for a in angles:
   co=cos(a);u=abs(a)
   f=max(0,min(1,(.733-u)/.082))
   z=h-(6 if h>=399 else 0)*abs(sin(a))**2
   hx=w*sin(a)
   d=.224+co*(depth-.224 if co>=0 else .224-bk)
   if co<0:d-=.012*co*co*(1+co)*3.2
   if lip and co>0:
    hx*=1-lip*.305*f
    if u<.735:hx=math.copysign(abs(hx)*(1-lip)+lip*((.155 if u>.71 else .143) if u>.66 else .14*u/.651),a)
    d+=lip*(.405-d)*f
    if u<.66 and h==321:d=.49+.018*(1-u/.66)
    if .694<=u<=.734 and h>300:
     hx=math.copysign((.171 if u>.71 else .152)+.039*(1-lip),a)
     d=.508-.028*(1-lip)
    elif u>.734:d+=lip*.068*max(0,1-(u-.734)/.41)
   ring.append(point(hx,z,d))
  return ring
 rings=[shell(*v) for v in [
  (411,.338,-.14,.554,1),(408,.346,-.149,.562,1),(402,.346,-.149,.562,1),
  (399,.341,-.146,.557,1),(369,.311,-.124,.557,.95),(333,.271,-.113,.554,.93),(321,.264,-.112,.552,.88),
  (300,.251,-.111,.49,0),(274,.246,-.109,.451),(252,.246,-.109,.452),
  (216,.243,-.094,.46),(192,.233,-.082,.458),(181,.223,-.071,.455),
  (169,.207,-.056,.444),(159,.187,-.029,.43),(149,.159,.002,.411),
  (141,.13,.043,.38),(132,.097,.088,.346),(126,.059,.138,.295),(124,.019,.192,.25)]]
 skirt=sections(rings,[A,W,K]+[K]*(len(rings)-4))
 for p in skirt.data.polygons:
  if p.index<2:continue
  h,k=divmod(p.index-2,len(angles))
  if h<=5 and k in (13,len(angles)-14):p.material_index=1
 # Arch of the brow and the V of the white eye surround are part of the
 # same swept molding. The overshoot at the temples meets the horn roots.
 def brow(a):
  u=abs(a);c=cos(a);fl=max(0,c)
  toe=1-min(1,max(0,u/.414))**2
  start=188+3*(1-fl)+47*max(0,1-(u/.425)**2)**2
  edge=249+6*fl+27*max(0,1-u/.235)**2
  def pt(h,w,d):
   # The temple lip flares forward of the rail's end stop and meets
   # the horn's leading edge. Preserve the channel along the nape.
   lip=max(0,min(1,(c-.055)/.125,(.62-c)/.32))
   return point((w+(.295-w)*lip)*sin(a),h,.224+c*(d-.224 if c>0 else w+.09)+.029*max(0,1-u/.32)**2)
  return [pt(start+7,.22,.437),pt(start+1,.244,.507),pt(start,.25,.533),
          pt(start+4,.254,.538),pt(edge-5,.261,.56),pt(edge-1,.261,.555),
          pt(edge,.26,.55),pt(edge+10,.26,.556),pt(edge+10,.258,.554),
          pt(edge+16,.26,.542),pt(edge+17,.225,.432)]
 global red_band
 red_band=sections([list(k) for k in zip(*(brow(a) for a in angles))],[R,R,R,R,R,K,W,W,K,K])
 # Mouthless silver faceplate. The center ridge, lower bevel and jaw
 # returns use continuous horizontal loops with crisp facet normals.
 def chin(h,w,f,tip,turn):
  f+=.002
  w*=1.062
  left=[(0,f),(.59*w,f-.016),(.94*w,turn), (w,turn-.013),(w,.387)]
  return [point(x,h+tip*(abs(x)/w),d) for x,d in left+ [(-x,d) for x,d in reversed(left[1:])]]
 plate=sections([chin(*k) for k in [(408,.092,.523,-2,.485),(405,.104,.545,-3,.498),(395,.112,.564,-2,.507),(377,.12,.574,0,.508),(329,.154,.585,1,.51),(325,.156,.587,1,.511),(321,.153,.583,1,.508)]],[G,A,W,W,A,W],False)
 plate['snout']=True
 for sign in [-1,1]:
  # Cheekbone and central silver nose return.
  def cheek(j):
   t=j/16;f=.544-.087*t*t-.096*t**5
   xx=.231*t
   return [point(sign*xx,h,d) for h,d in [(255,.217),(255,f-.015),(270-12*t**4,f-.021),(304-42*t**5,f-.008),(319-53*t**6,f+.002),(326-53*t**6,f+.006),(327-53*t**6,.22)]]
  grid=[list(k) for k in zip(*(cheek(j) for j in range(17)))]
  # Solid loft along the width, with the two perimeter runs feeding the backing
  o=loft([cheek(j) for j in range(17)],R,0)
  o.data.materials.append(W);o.data.materials.append(K)
  for f in o.data.polygons:
   if f.index>1 and (f.index-2)%7==4:f.material_index=1
   elif f.index==1 or (f.index>1 and (f.index-2)%7 in (5,6)):f.material_index=2
  o['fair']=True
  # Almond lenses, rolled black seat and a convex yellow center.
  def lens(scale,extra):
   out=[]
   for j in range(32):
    a=j*pi/16;u=cos(a);v=sin(a)
    x=.12+.086*u*scale
    h=279+scale*(-6*u+v*(14.7-2*u))
    out.append(point(sign*x,h,.541-2.22*x*x+extra))
   return out
  sections([lens(q,d) for q,d in [(1.02,-.048),(1.17,-.017),(1.16,-.007),(1.04,.0),(.99,.001),(.955,.004),(.84,.008),(.57,.009),(.25,.011)]],[K,K,K,K,Y,Y,Y,Y])
 # Narrow nasal key.
 sections([[point(k*w,h,d) for k,d in [(-1,.53),(-1,f-.005),(0,f),(1,f-.005),(1,.53)]] for h,w,f in [(275,.008,.566),(289,.014,.563),(319,.021,.58),(325,.021,.581)]],[W,W,W],False)
 # Swept-back crest with a drawn-out forward point and slim beveled shoulders.
 def crest(h,w,front,back):
  w*=1.1; front-=.078*max(0,min(1,(96-h)/39));back-=.053*max(0,min(1,(96-h)/39))
  return [point(k*w,h,front+(back-front)*d) for k,d in [(-.81,0),(.81,0),(1,.043),(1,.949),(.78,1),(-.78,1),(-1,.949),(-1,.043)]]
 sections([crest(*v) for v in [(194,.017,.494,.391),(187,.03,.501,.355),(163,.056,.505,.172),(136,.055,.51,.041),(115,.051,.51,.067),(96,.047,.512,.117),(74,.041,.526,.194),(58,.039,.541,.282),(55,.039,.594,.294),(48,.038,.602,.321),(37,.034,.602,.403),(31,.029,.591,.489)]],[Y]*11)
headdress()
# One closed swept horn per side. The black and ivory stripes are
# recessed face loops of the same manifold, carried through the entire fold.
for s in [-1,1]:
 J=helm
 label='L' if s>0 else 'R'
 # The two recessed tracks wrap behind the nape and open along the brow.
 # The curl sits behind the helmet until the breastplate is locked.
 cx,cz=-.195,6.463
 phi=math.radians(-59)
 px,py,pz=cx+.472*cos(phi),.424,cz+.472*sin(phi)
 def sweep_guide(profile,lo,hi,n,m):
  return loft([[(s*(cx+r*cos(a)),py+h+.044*(1+a/math.radians(59)),cz+r*sin(a)) for r,h in profile]
               for a in [math.radians(lo+(hi-lo)*i/n) for i in range(n+1)]],m,0)
 rail=sweep_guide([(.418,-.032),(.482,-.032),(.486,-.027),(.486,-.011),(.482,-.011),(.482,-.021),(.462,-.021),(.462,.021),(.482,.021),(.482,.011),(.486,.011),(.486,.027),(.482,.032),(.418,.032)],-62,3,45,R)
 horn=joint('Horn.'+label,(s*px,py,pz),helm)
 J=horn
 shoe=sweep_guide([(.465,-.018),(.479,-.018),(.479,-.008),(.534,-.008),(.534,.008),(.479,.008),(.479,.018),(.465,.018)],-61,-57,4,G)
 # Matched cross sections of the inner hook, the brow stripe and the outer horn.
 # All pairs are image landmarks relative to the frontal 447px reference.
 guides=[
 (337,196,340,250,343,320,.100,.140,1.0),
 (343,193,348,246,351,317,.102,.149,1.0),
 (359,185,364,237,374,305,.107,.164,1.0),
 (371,177,379,228,400,288,.111,.173,.99),
 (378,170,388,220,419,273,.114,.175,.98),
 (381,166,393,212,427,265,.115,.173,.95),
 (381,161,397,202,431,252,.116,.170,.92),
 (380,149,400,185,434,228,.116,.162,.89),
 (379,134,401,165,435,199,.116,.150,.85),
 (377,121,400,148,435,167,.112,.137,.78),
 (373,111,397,136,431,146,.107,.123,.70),
 (368,102,390,123,419,127,.099,.100,.62),
 (362,94,379,106,405,108,.090,.077,.54),
 (356,86,366,90,381,85,.080,.049,.40),
 (356,85,363,81,371,76,.075,.026,.30)]
 rings=[]
 for ix,(u,v,bx,by,ox,oy,d,w,f) in enumerate(guides):
  a=V((u,v));c=V((bx,by));e=V((ox,oy))
  band=(e-c).normalized()*min(11.1*f,(e-c).length*.25)
  # Split the upper and lower facets at a shallow channel.
  def point(pt,depth):
   x=.265+(pt.x-337)*.00225
   x+=.045*max(0,min(1,(pt.y-275)/45))**2*max(0,1-(pt.x-343)/60)
   y=.414+(204-pt.y)*.001768
   radial=x+.033-cx
   tangent=6.455+.007+.70*depth-cz
   return (s*(cx+radial*cos(phi)-tangent*sin(phi)),y+.007+.079153-.044,cz+radial*sin(phi)+tangent*cos(phi))
  high=d-.007*f
  low=d-w
  rings.append([point(a,high-.014*f),point(a.lerp(c,.072),high),
   point(c,d),point(c+band*.10,d-.0025*f),
   point(c+band,d-.0025*f),point(c+band*2,d-.0025*f),
   point(c+band*2.1,d),point(e.lerp(c,.064),high-.016*f),
   point(e,high-.028*f),point(e.lerp(c,.064),low+.013*f),
   point(e.lerp(c,.22),low),point(a.lerp(c,.20),low),
   point(a,low+.014*f)])
 wing=loft(rings,R,0)
 wing.data.materials.append(W);wing.data.materials.append(K);wing.data.materials.append(D)
 for q in list(wing.data.polygons)[2:]:
  j=(q.index-2)%len(rings[0])
  q.material_index=1 if j in (2,3) else 2 if j in (4,5) else 3 if j in (9,10,11) else 0
 wing['fair']=True
 # Fuse each runner into the wing and the two track beds into the brow.
 for dest,stock_part in ((wing,shoe),(red_band,rail)):
  for raw in (stock_part,dest):
   bm=bmesh.new();bm.from_mesh(raw.data)
   bmesh.ops.triangulate(bm,faces=list(bm.faces));bm.to_mesh(raw.data);bm.free()
  b.context.view_layer.update()
  mod=dest.modifiers.new('Cast-in track','BOOLEAN')
  mod.object=stock_part;mod.operation='UNION';mod.solver='EXACT';mod.material_mode='TRANSFER'
  dest.data=b.data.meshes.new_from_object(dest.evaluated_get(b.context.evaluated_depsgraph_get()))
  dest.modifiers.clear();b.data.objects.remove(stock_part,do_unlink=True)
  cuts+=1
  bm=bmesh.new();bm.from_mesh(dest.data)
  bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00015)
  bmesh.ops.dissolve_limit(bm,angle_limit=.0005,verts=list(bm.verts),edges=list(bm.edges),delimit={'MATERIAL'})
  bmesh.ops.triangulate(bm,faces=list(bm.faces),ngon_method='BEAUTY')
  bm.to_mesh(dest.data);bm.free()

# Stepped die-turned arm caps. Extrude concentric rings through the socket.
def arm_cap(x,s,y,z,profile):
 o=loft([[(x+s*dx,y+r*cos(i*pi/16),z+r*sin(i*pi/16)) for i in range(32)] for dx,r,m in profile],profile[0][-1],0)
 o['turned']=True
 for matl in (K,A,G,W):
  if matl not in list(o.data.materials):o.data.materials.append(matl)
 for face in o.data.polygons:
  ix=(face.index-2)//32+1 if face.index>1 else -face.index
  face.material_index=list(o.data.materials).index(profile[ix][-1])
 return o
for s,label in [(-1,'R'),(1,'L')]:
 x=s*.954
 sh=joint('Shoulder.'+label,(s*.682,0,5.182),sp)
 boss=pin(K,s*.71,0,5.241,.246,.198)
 cut(boss,pin(K,x,0,4.855,.232,.8,n=40,d=0))
 # Continuous compound crown. Profiles sweep rearward, taper in plan
 # and roll down from the raised inboard spine to the outboard tooling face.
 def shoulder_section(u,offset):
  q=1-offset
  half=.428+.016*sin(pi*u)-.050*u**2
  yc=-.055+.084*u**1.5
  high=5.814-.076*u-.104*u*u
  qy=q*half
  def crown(t):
   return high-.014*t*t+.016*t-.015*(t**12)-offset*.434
  yz=[(-.884,4.824),(-.966,4.84),(-1,4.875),(-1,5.135),(-1,crown(-1)-.035),(-.995,crown(-1)-.015),(-.981,crown(-1)-.004)]
  # The mold parting line follows the curved roof and turns down the outside.
  for f,dep in [(-.952,0),(-.881,0),(-.766,0),(-.61,0),(-.47,0),(-.378,0),(-.326,0),(-.31,.008),(-.298,.018),(-.263,.018),(-.248,.008),(-.232,0),(-.18,0),(-.014,0),(.135,0),(.292,0),(.42,0),(.54,0),(.683,0),(.794,0),(.892,0),(.952,0)]:
   yz.append((f,crown(f)-dep))
  yz.extend([(.981,crown(1)-.004),(.995,crown(1)-.015),(1,crown(1)-.035),(1,5.102),(1,4.933),(.99,4.881),(.945,4.839),(.89,4.824)])
  return [(s*(.728+.452*u),yc+qy*f,z+max(0,5.13-z)*offset) for f,z in yz]
 crown_sections=[(0,.029),(.003,.018),(.011,.006),(.022,.001),(.032,0),(.162,0),(.27,0),(.39,0),(.50,0),(.60,0),(.70,0),(.80,0),(.878,0),(.968,0),(.98,.002),(.991,.007),(.998,.016),(1,.027)]
 o=loft([shoulder_section(u,d) for u,d in crown_sections],R,0)
 o['fair']=True
 cut(o,pin(K,x,0,4.855,.25,.55,n=40,d=0))
 # A shallow swept pocket on the underside clears the arm rail as
 # the forearm folds upward. Preserve the two outer cheek walls.
 cut(o,side(K,x,.365,[(.19,4.76),(.19,4.965),(.54,4.919),(.54,4.76)],0))
 # Through-running split and tool sockets. The lips taper into dark floors.
 cut(o,loft([[(s*xx,mid+dy,z) for dy,z in [(-.009,4.965),(.009,4.965),(.009,5.739),(-.009,5.739)]] for xx,mid in [(1.161,-.082),(1.21,-.061)]],K,0))
 for y,z,w,h,rnd in [(-.143,5.469,.105,.088,False),(.074,5.469,.099,.094,False),(-.143,5.232,.111,.084,False),(.074,5.232,.117,.117,True)]:
  yz=[(cos(i*pi/12),sin(i*pi/12)) for i in range(24)] if rnd else [(-1,-1),(1,-1),(1,1),(-1,1)]
  cut(o,loft([[(s*xx,y+u*w*k,z+v*h*k) for u,v in yz] for xx,k in [(1.106,.485),(1.202,.485)]],K,0))
 cut(o,box(K,s*1.18,.231,5.232,.033,.307,.016,0))
 # Recess flows into the large axle reveal, leaving the back face bright red.
 cut(o,pin(K,s*1.158,.218,5.066,.128,.145,n=40,d=0))
 for y in [-.213,.139]:
  cut(o,box(K,s*1.18,y,5.355,.022,.009,.621,0))
 # Rear maintenance door set below the curved return with an incised border.
 def rear_cutter(x0,x1,z0,z1,base):
  return loft([[(x+s*dx,fy+.076*dx,z) for dx,z in [(x0,z0),(x0,z1),(x1,z1),(x1,z0)]] for fy in (base,.484)],K,0)
 cut(o,rear_cutter(-.14,.119,4.93,5.586,.395))
 for dx in [-.14,.107]:
  cut(o,rear_cutter(dx,dx+.012,4.925,5.591,.381))
 for z in [4.93,5.574]:
  cut(o,rear_cutter(-.134,.115,z,z+.012,.3795))
 cut(o,rear_cutter(-.095,.065,4.96,5.002,.384))
 cut(o,rear_cutter(-.135,-.015,5.424,5.434,.382))
 cut(o,rear_cutter(-.096,-.084,5.475,5.581,.382))
 o.data.materials.append(D);o.data.materials.append(K)
 for poly in o.data.polygons:
  vx,vy,vz=poly.center+parts[sh]
  if abs(poly.normal.x)>.99999 and abs(abs(vx)-1.106)<.0001:poly.material_index=2
  elif (abs(poly.normal.x)>.99999 and (abs(abs(vx)-1.161)<.0001 or abs(abs(vx)-1.1635)<.0001 or abs(abs(vx)-1.169)<.0001)) or (abs(poly.normal.y)>.995 and abs(vy-.076*(abs(vx)-.954)-.381)<.0001):poly.material_index=1
 arm=joint('Upper arm.'+label,(x,0,4.855),sh)
 drum=arm_cap(x,s,0,4.855,[(-.242,.202,A),(-.227,.225,A),(.206,.225,A),(.228,.222,G),(.239,.207,G),(.239,.19,G),(.245,.185,W),(.263,.173,W),(.266,.084,W),(.258,.071,G),(.258,.052,A),(.28,.043,W)])
 for i in range(4):
  cut(drum,pin(K,x+s*.267,.119*cos(i*pi/2),4.855+.119*sin(i*pi/2),.021,.052,n=10,d=0))
 cut(drum,box(K,x+s*.28,0,4.855,.036,.083,.014,0))
 for poly in drum.data.polygons:
  if min(abs((poly.center+parts[arm]).x*s-.954-dx) for dx in [.241,.262])<.001:poly.material_index=list(drum.data.materials).index(G)
 armshape=[(-.177,4.813),(.137,4.897),(.296,4.336),(.014,4.311)]
 inset=[(-.094,4.696),(.128,4.69),(.255,4.36),(.061,4.351)]
 rail=loft([[(x+s*d,-u,z) for u,z in shape] for d,shape in [(-.155,armshape),(.155,armshape),(.155,inset),(.132,inset)]],A,.008)
 cut(rail,loft([[(x+dx,-(.137+(4.897-z)*.159/.561)+dy,z) for dx,z in [(-.014,4.716),(.014,4.716),(.014,4.366),(-.014,4.366)]] for dy in (-.04,.019)],G,0))
 rail.data.materials.append(G)
 for poly in rail.data.polygons:
  vx,vy,vz=poly.center+parts[arm]
  if (abs(vx*s-.954-.144)<.011 and abs(poly.normal.x)<.96) or abs(vy+.137+(4.897-vz)*.159/.561-.019)<.0001:poly.material_index=1
 elbow=master_joint('Elbow.'+label,(x,-.274,4.12),arm)
 # Flared forearm cheek surrounding the lower master pin with a flush socket.
 shoulderline=[(.49,4.214),(.573,4.304),(.74,4.306),(1.062,4.244),(1.067,4.064),(.818,3.999),(.594,3.965),(.49,3.993)]
 cheek=[(.241,4.188),(.513,4.29),(.714,4.29),(1.046,4.235),(1.047,4.074),(.814,4.014),(.507,3.965),(.245,4.004)]
 o=loft([[(x+s*d,-u,z) for u,z in shape] for d,shape in [(-.15,shoulderline),(.234,shoulderline),(.243,cheek),(.271,cheek)]],W,.012)
 arm_cap(x+s*.085,s,-.327,4.081,[(.178,.106,A),(.201,.106,A),(.211,.094,W),(.211,.06,W),(.203,.049,G),(.203,.037,G),(.215,.031,W)])
 for v in o.data.vertices:
  f=-(v.co+parts[elbow]).y
  v.co.y-=.138*max(0,min(1,(f-.55)/.45))
 hand=joint('Wrist.'+label,(x,-1.038,4.164),elbow)
 arm_cap(x,s,-1.038,4.164,[(-.158,.108,A),(-.142,.125,A),(.26,.125,A),(.281,.112,W),(.281,.075,W),(.272,.061,G),(.272,.043,G),(.293,.039,W)])
 side(G,x,.298,[(.976,4.198),(1.237,4.431),(1.36,4.298),(1.112,4.082)],.021)
 for k in [-1,0,1]:
  # Each knuckle narrows into a hooked talon, with a single continuous ridge.
  def digit(u,z,r,w):
   return [(x+k*.129+i*w,-u+j*r,z) for i,j in [(-.73,-1),(.73,-1),(1,-.73),(1,.73),(.73,1),(-.73,1),(-1,.73),(-1,-.73)]]
  loft([digit(1.372,4.477,.016,.036),digit(1.385,4.411,.108,.055),digit(1.447,4.346,.063,.05),digit(1.448,4.205,.047,.035),digit(1.396,4.148,.01,.023)],W,.004)
  side(A,x+k*.129,.117,[(1.089,4.271),(1.281,4.478),(1.381,4.452),(1.366,4.35),(1.249,4.211)],.012)
 side(A,x,.119,[(1.083,4.16),(1.144,3.948),(1.249,3.949),(1.351,4.012),(1.242,4.036),(1.214,4.191)],.013)
 hand.location.y-=.138
 sh.location.y-=.074
 for obj in sh.children:
  if obj.type=='MESH':
   offset=x-parts[sh].x
   obj.data.transform(Matrix.Translation((offset,0,0)) @ Matrix.Diagonal((.89,1.,1.,1.)) @ Matrix.Translation((-offset,0,0)))
head.location.z+=.054
# Keep the contour and make the inside of the door thinner.
for obj in ch.children:
 if obj.type!='MESH':continue
 for vert in obj.data.vertices:
  p=vert.co+parts[ch]
  if p.z>4.665 and p.y>-.758:
   vert.co.y-=.68*(p.y+.758)*max(0,min(1,(.678-abs(p.x))/.084))

# Rear hinge and eight rigid links. Positive Y rearward, sole at Z=.004.
prev=hip
tail_alloy=mat('Tail smoked steel','868d97',.51,.37)
# Y, Z, transverse width, local thickness
path=[(.344,3.07,.62,.64),(.567,2.591,.699,.762),(.829,2.014,.752,.84),(1.143,1.393,.736,.798),(1.677,.843,.669,.672),(2.364,.495,.546,.565),(3.089,.304,.426,.441),(3.764,.205,.32,.327),(4.75,.083,.051,.071)]
for i,((y,z,w,th),(u,v,h,th2)) in enumerate(zip(path,path[1:])):
 prev=joint('Tail.%02d'%(i+1),(0,y,z),prev)
 a=V((0,y,z));l=V((0,u-y,v-z));n=V((0,-l.z,l.y)).normalized()
 # Reserve .035 per side for the deep pocket plus taper allowance.
 inner_w=(w*.93 if i<2 else min(w-.108,w-.09-abs(w-h)*.60)) if i<7 else w-.1
 pin(D,0,y,z,th*.432,inner_w,n=20)
 if i in (0,1,4,6):
  for s in (-1,1):
   outer=w*.505
   inner=inner_w*.46
   pin(R,s*(outer+inner)/2,y,z,th*(.108 if i>=2 else .153),outer-inner,n=14,d=.006)
   pin(G,s*w*.505,y,z,th*.069,w*.02,n=10,d=.002)
 def edge(f,s,k,off=0):
  return a+l*f+n*k*((1-f)*th+f*th2)*.5+V((s*(((1-f)*w+f*h)*.5+off),0,0))
 def ring(f):
  dorsal=[(-.58,1),(-.535,1.075),(-.063,1.075),(-.045,.967),(.045,.967),(.063,1.075),(.535,1.075),(.58,1)] if i<4 else [(-.58,1),(.58,1)]
  return [edge(f,j,k) for j,k in dorsal+[(1,.53),(1,-.61),(.65,-1),(-.65,-1),(-1,-.61),(-1,.53)]]
 t0=[.09,.067,.081,.161,.129,.085,.086,.04][i]
 t1=[.933,.924,.816,.864,.902,.919,.951,1][i]
 o=loft([ring(t0),ring(t1)],R,.008 if i<4 else (.018 if i<6 else .009))
 o["shell"]=True
 if i in range(2,7):
  for s in (-1,1):
   def recess(m,margin,low,high,d):
    f=t0+margin;g=t1-margin
    return loft([[edge(f,s,-.44+margin,offset),edge(g,s,-.42+margin,offset),edge(g,s,.39-margin,offset),edge(f,s,.39-margin,offset)] for offset in [low,high]],m,d)
   # The shell owns both steps. No dark cuboid or floating pane inside.
   inlay_cut(o,recess(K,.052,-.015,.12,0),K)
   inlay_cut(o,recess(tail_alloy,.108,-.035,.093,0),tail_alloy)
 # Ground-contact roller beneath the penultimate joint, as on the toy.
 if i==6:
  pin(R,0,y+.016,.088,.084,.203,n=16,d=.008)
  for s in (-1,1):
   pin(D,s*.105,y+.016,.088,.042,.027,n=10,d=.004)


# Sharp rear opening. The silver eyes and flanking cheeks stay intact.
for part in list(head.children):
 if part.type!='MESH':continue
 vs=[p.co+parts[head] for p in part.data.vertices]
 if max(v.y for v in vs)<.002:continue
 if min(abs(v.x) for v in vs)>.33 and min(v.x for v in vs)*max(v.x for v in vs)>0:continue
 bm=bmesh.new();bm.from_mesh(part.data)
 bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),plane_co=(0,0,0),plane_no=(0,1,0),clear_outer=True,dist=.000001)
 edges=[e for e in bm.edges if e.is_boundary]
 if edges:bmesh.ops.holes_fill(bm,edges=edges,sides=0)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bm.to_mesh(part.data);bm.free()
J=head
for s in [-1,1]:
 side(R,s*.394,.046,[(-.288,6.065),(-.294,6.36),(-.286,6.743),(-.115,6.853),(.03,6.731),(.097,6.319),(.045,6.065)],.007)
# The head occupies its finished orientation on the chest. The cheek
# channels of the Tyrannosaurus retract as its snout turns downward.
J=head
for s in (-1,1):
 side(R,s*.539,.049,[(-.391,6.015),(-.35,5.993),(.046,5.993),(.09,6.144),(-.162,6.203),(-.391,6.066)],.005)
helm.parent=sp
helm.location=V((0,-.1197,6.38525))-parts[sp]
helm.rotation_euler.x=pi/2
head.location.y=-.745
for piece in list(helm.children):
 if piece.type!='MESH' or piece.data.materials[0]!=Y:continue
 piece.data.materials.append(R)
 for poly in piece.data.polygons:
  if poly.index==1 or poly.index>=2 and (poly.index-2)%8 in (3,4,5):poly.material_index=len(piece.data.materials)-1

J=head
for sign in (-1,1):
 side(R,sign*.343,.05,[(-.255,6.648),(-.166,6.844),(.404,6.844),(.625,6.784),(.465,6.742),(.04,6.68)],0)
J=joint('Crown' ,(0,0,6.858),head)
# Rolled inboard returns bridge the cheek channels. The tunnel clears
# the fixed gold crest along the full length of the sliding dorsal panel.
def cover(y,w,rise,fin):
 top=6.874+rise*.41
 arc=[(w,6.845),(w,6.854),(.915*w,6.872),(.834*w,6.877),
      (.795*w,6.877),(.766*w,6.883),(.424*w,top+.009),(.052,top+.01),
      (.042,top+.022+fin),(.031,top+.028+fin)]
 bottom=[(.34*w,top-.026),(.587*w,6.848+rise*.18),(.873*w,6.845)]
 path=arc+[(-x,z) for x,z in arc[::-1]]+[(-x,z) for x,z in bottom[::-1]]+bottom
 return [(x,y,z) for x,z in path]
lid=loft([cover(*r) for r in [
 (-.158,.348,.003,0),(-.107,.358,.027,0),(-.022,.355,.097,.004),
 (.04,.357,.112,.011),(.175,.357,.112,.031),(.37,.357,.112,.053),
 (.582,.36,.112,.064),(.746,.349,.112,.061),(.819,.236,.112,.052),
 (.89,.169,.112,.014),(.921,.137,.112,0)]],R,0)
lid.data.materials.append(W);lid.data.materials.append(K)
for face in lid.data.polygons:
 if face.index>=2:
  row,j=divmod(face.index-2,26)
  if row<8 and j<19:
   k=min(j,18-j)
   face.material_index=2 if k in (3,4) else 1 if k in (5,6) else 0
jaw.rotation_euler.x=.048
print('Boolean cuts',cuts,flush=True)
b.context.view_layer.update()
for o in list(S.objects):
 if o.type!='MESH':continue
 if o.modifiers:
  g=b.data.meshes.new_from_object(o.evaluated_get(b.context.evaluated_depsgraph_get()));o.modifiers.clear();o.data=g
 bm=bmesh.new();bm.from_mesh(o.data)
 # Close coincident tool seam vertices left by the rear vent cutter.
 if o.parent.name=='Spine':bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-6)
 if any(not e.is_manifold for e in bm.edges):print('OPEN',o.name)
 bm.normal_update()
 for face in bm.faces:face.smooth=True
 # Blender Mark Sharp is stored as the inverse of BMEdge.smooth.
 # Preserve fairings and turned surfaces. Crease the bite rails and
 # armor breaks, keeping bevel interiors smooth.
 for edge in bm.edges:
  if len(edge.link_faces)!=2:continue
  left,right=edge.link_faces
  angle=edge.calc_face_angle(0)
  if o.get('hip_shell') and (len(left.verts)>4 or len(right.verts)>4 or (max(abs(v.co.x) for v in edge.verts)>.406 and angle>math.radians(23))):
   edge.smooth=False
   continue
  if o.get('fair') or o.get('turned') or o.name.startswith('Master'):
   edge.smooth=angle<math.radians(53) and left.material_index==right.material_index
   continue
  limit=12 if o.get('snout') else 34
  if angle>=math.radians(limit) or left.material_index!=right.material_index:
   edge.smooth=False

 bm.to_mesh(o.data);bm.free()
 if not o.get('fair') and not o.parent.name.startswith(('Horn.', 'Wrist.')):
  # Bias normals toward molded flats. Keep the circular fillets continuous.
  w=o.modifiers.new('Surface normals','WEIGHTED_NORMAL');w.keep_sharp=True;w.weight=42;w.mode='FACE_AREA_WITH_ANGLE'
b.context.view_layer.update()
dg=b.context.evaluated_depsgraph_get()
baked=[(o,b.data.meshes.new_from_object(o.evaluated_get(dg))) for o in S.objects if o.type=='MESH' and o.modifiers]
for o,g in baked:o.modifiers.clear();o.data=g
for j in joints:
 obs=[p for p in j.children if p.type=='MESH']
 if not obs:continue
 for p in obs:p.select_set(True)
 b.context.view_layer.objects.active=obs[0];b.ops.object.join();obs[0].name=j.name+' shell';b.ops.object.select_all(action='DESELECT')
print('Marked sharp',sum(e.use_edge_sharp for o in S.objects if o.type=='MESH' for e in o.data.edges))
print('Triangles',sum(len(p.vertices)-2 for o in S.objects if o.type=='MESH' for p in o.data.polygons),flush=True)
b.ops.outliner.orphans_purge(do_recursive=True)
b.ops.export_scene.gltf(filepath=os.path.abspath('T-Rex-A.glb'),export_animations=False,export_yup=True)
S.world=b.data.worlds.new('Studio');S.world.color=(.21,.24,.31)
def aim(o,t):o.rotation_euler=(V(t)-o.location).to_track_quat('-Z','Y').to_euler()
for pos,power,size,color in [((4,-6,10),740,5,(1,.91,.84)),((-5,-3,6),450,4,(.74,.84,1)),((1,5,8),1380,4,(.82,.91,1)),((0,-5,2),120,4,(1,1,1))]:
 b.ops.object.light_add(type='AREA',location=pos);o=b.context.object;o.data.energy=power;o.data.size=size;o.data.color=color;aim(o,(0,0,3.6))
b.ops.object.camera_add();cam=b.context.object;S.camera=cam;cam.data.type='ORTHO'
S.render.engine='BLENDER_EEVEE_NEXT';S.eevee.taa_render_samples=5;S.render.film_transparent=True;S.view_settings.look='AgX - Medium High Contrast'
for name,pos,t,scale,rx,ry in [('Hero',(-12,-14,4.86), (0,1.14,3.5),7.75,860,900),('Side',(15,2.87,3.5),(0,2.87,3.5),9.66,1200,955),('Head',(10,-8,8),(0,-.46,6.26),3,900,570),('Back',(-12,10,7),(0,2.22,3.39),9.45,1180,1000)]:
 cam.location=pos;aim(cam,t);cam.data.ortho_scale=scale;S.render.resolution_x=rx;S.render.resolution_y=ry
 if name=='Hero':
  for area in b.context.screen.areas:
   if area.type=='VIEW_3D':
    area.spaces.active.region_3d.view_perspective='CAMERA';area.spaces.active.overlay.show_overlays=False;area.spaces.active.shading.color_type='MATERIAL'
  b.ops.wm.save_as_mainfile(filepath=os.path.abspath('T-Rex-A.blend'),compress=True)
 if os.getenv('CHECK_ONLY'):break
 S.render.filepath=os.path.abspath(name+'.png');b.ops.render.render(write_still=True)
# Retriangulate collinear Boolean rim ears by splitting the adjacent planar triangle.
import json,struct,numpy as np
def retriangulate(path):
 raw=bytearray(open(path,'rb').read())
 end=20+struct.unpack_from('<I',raw,12)[0];g=json.loads(raw[20:end])
 def data(i):
  a=g['accessors'][i];v=g['bufferViews'][a['bufferView']]
  return np.frombuffer(raw,{5121:'u1',5123:'u2',5125:'u4',5126:'f4'}[a['componentType']],count=a['count']*(3 if a['type']=='VEC3' else 1),offset=end+8+v.get('byteOffset',0)+a.get('byteOffset',0)).reshape((-1,3))
 for n in g['nodes']:
  if not n['name'].startswith('Hip.') or 'mesh' not in n:continue
  for p in g['meshes'][n['mesh']]['primitives']:
   vs=data(p['attributes']['POSITION'])
   tri=data(p['indices']);ps=vs[tri]
   cross=np.cross(ps[:,1]-ps[:,0],ps[:,2]-ps[:,0]); area=np.linalg.norm(cross,axis=1)
   for i in np.where(area==0)[0]:
    a,b,c=np.roll(tri[i],-np.argmax(np.linalg.norm(ps[i]-np.roll(ps[i],1,axis=0),axis=1)))
    j,=np.where((tri==a).any(axis=1)&(tri==c).any(axis=1)&(area>0))[0]
    d,=set(tri[j])-{a,c}
    for f in [(a,b,d),(b,c,d)]:
     x,y,z=vs[list(f)]
     assert np.dot(np.cross(y-x,z-x),cross[j])>0
    tri[i]=(a,b,d);tri[j]=(b,c,d)
 open(path,'wb').write(raw)
retriangulate('T-Rex-A.glb')

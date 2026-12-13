"""Build the Modern 4096-square PBR set by reprojecting vector edges from Blender.
Uses no raster input. The original material and UV layout need not change.
"""
from pathlib import Path
from PIL import Image
import json,sys,zlib
import numpy as np
from plate_finish import plate, engrave, finish
ROOT=Path(sys.argv[1]) if len(sys.argv)>1 else Path('../Ninja4K')
N=4096
src=json.loads((ROOT/'charts.json').read_text())
pal=src['palette']
charts=src['charts']
out=ROOT/'Maps'
out.mkdir(parents=True,exist_ok=True)
LAYOUT={
'Frog':(0,0,1520,1520),'Bear':(1520,0,1392,1392),'Hands':(2912,0,1184,1184),
'Ape':(0,1520,1456,1456),'Wolf':(1456,1520,1440,1440),'Crane':(2896,1520,1200,1200),
'rubber':(0,2976,656,640),'steel':(656,2976,608,640),'dark':(1264,2976,568,640),
'gold':(1832,2976,568,640),'silver':(2400,2976,552,640),'black':(2952,2976,552,640),
'ruby':(3504,2976,592,640)}
for i,k in enumerate(('brass','blue','yellow','red','ivory','wine','navy','white')):
 LAYOUT[k]=(i*512,3616,512,480)
# UV bounds for the machined parts, phalanges and Ape suit, with edge bleed margin.
extents={'dark': (-0.49, -0.47, 1.46, 1.48),
'rubber': (-1.38, -1.46, 1.87, 1.89),
'black': (-0.74, -0.27, 1.2, 1.33),
'steel': (-0.63, -0.74, 1.54, 1.53),
'ruby': (-0.11, -0.11, 1.11, 1.11),
'silver': (-0.51, -0.37, 1.49, 1.46),
'gold': (-0.74, -0.53, 1.38, 1.41),
'brass': (-0.64, -0.34, 1.28, 1.27),
'wine': (-0.28, -0.54, 1.33, 1.58),
'yellow': (0.1, -0.21, 1.29, 0.84),
'ivory': (-0.17, -0.17, 1.12, 1.18),
'white': (-0.47, -0.68, 1.5, 1.76),
'red': (-0.31, -0.33, 1.30, 1.37),
'navy': (-0.38, -0.27, 1.15, 1.37),
'blue': (-0.3, -0.27, 1.32, 1.27)}
def coord(name):
 x,y,w,h=LAYOUT[name]
 if name in charts:return {'offset':[x/N,y/N],'scale':[w/N,h/N]}
 x0,y0,x1,y1=extents.get(name,(0,0,1,1))
 s=min((w-28)/(x1-x0),(h-28)/(y1-y0))
 return {'offset':[(x+.5*(w-s*(x0+x1)))/N,(y+.5*(h-s*(y0+y1)))/N],'scale':[s/N]*2}
transforms={k:coord(k) for k in LAYOUT}
(ROOT/'UV-Transforms.json').write_text(json.dumps(transforms,indent=2))
def noise(rng,shape,dx=1,dy=None):
 h,w=shape
 nx=int(w/dx)+2;ny=int(h/(dy or dx))+2
 table=rng.standard_normal((ny,nx),dtype='f')
 x=np.arange(w,dtype='f')/dx;y=np.arange(h,dtype='f')/(dy or dx)
 i=x.astype('i');j=y.astype('i');a=(x-i).astype('f');b=(y-j).astype('f')[:,None]
 rows=table[:,i]*(1-a)+table[:,i+1]*a
 return rows[j]*(1-b)+rows[j+1]*b
def sat(a):return np.clip(a,0,1)
def ink(dst,p,q,reach):
 p,q=np.asarray(p),np.asarray(q)
 left,top=np.maximum(0,np.floor(np.minimum(p,q)-reach)).astype(int)
 right,bottom=np.minimum(dst.shape[::-1],np.ceil(np.maximum(p,q)+reach)).astype(int)
 if left>=right or top>=bottom:return
 u,v=q-p
 x=np.arange(left,right,dtype='f')+.5-p[0]
 y=np.arange(top,bottom,dtype='f')[:,None]+.5-p[1]
 t=sat((x*u+y*v)/max(.001,u*u+v*v))
 sub=dst[top:bottom,left:right]
 np.minimum(sub,np.hypot(x-u*t,y-v*t),out=sub)
def output(name,w,h):
 rng=np.random.default_rng(zlib.crc32(('Mk4/'+name).encode()))
 shape=h,w
 def z():return np.zeros(shape,'f')
 def f(s,b=None):return noise(rng,shape,s,b)
 pigment=np.zeros((h,w,3),'f')+np.array([51,55,62],'f')
 metal=z()+.64;rough=z()+.47
 edge=z();depth=z()
 if name=='ruby':
  # Concentric Fresnel rings and radial attenuation mapped to the lamp covers.
  t=transforms[name];xx,yy,_,_=LAYOUT[name]
  y,x=np.mgrid[:h,:w].astype('f')
  x=(x+xx+.5-t['offset'][0]*N)/(N*t['scale'][0])-.5
  y=(y+yy+.5-t['offset'][1]*N)/(N*t['scale'][1])-.5
  r=np.hypot(x,y);C=np.exp(-r*r*15);rings=np.cos(r*134.)*np.exp(-r*r*3)
  pigment[:]=np.stack((60+189*C+8*rings,4+19*C,14+18*C),axis=-1)
  emission=np.stack((242*np.exp(-r*r*6.)+8+9*rings,43*C+3*rings,51*C),axis=-1)
  packed=np.stack((z()+255,45+14*rings,z()+21),axis=-1)
  return pigment,packed,None,emission
 if name in charts:
  div={'Frog':1024,'Bear':768,'Wolf':768,'Ape':768,'Crane':512,'Hands':512}[name]
  scale=w/div
  for part,k,axis,bounds,lines in charts[name]:
   obj=np.array(bounds)*w
   left,top=np.maximum(0,np.floor(obj[0]-3.55*scale)).astype(int)
   right,bottom=np.minimum([w,h],np.ceil(obj[1]+3.55*scale)).astype(int)
   W,H=right-left,bottom-top
   if W<=0 or H<=0:continue
   sl=np.s_[top:bottom,left:right]
   material='silver' if name=='Hands' and 'Finger • strike' in part else k
   pigment[sl],metal[sl],rough[sl]=plate(part,material,pal)
   if name=='Wolf':
    # Cobalt paint catches the key light along each raised lip. The milled
    # plates keep their directional grain and a wider highlight.
    if material=='blue':rough[sl]=.36
    elif material=='navy':rough[sl]=.44
    elif material=='silver':rough[sl]+=.02
    elif material=='steel':rough[sl]+=.01
   dist=np.full((H,W),42.,'f')
   for seg in lines:
    p,q=np.asarray(seg,'f')*w-[left,top];ink(dist,p,q,2)
   # A continuous rounded pelvic dome has a chart boundary but no exposed
   # corner. The central polished inlay already has a separate physical edge.
   if not part.startswith(('Crown • double camber','Snout • center inlay')):
    edge[sl]=sat(1.08-dist*1.3)
   engrave(name,part,material,axis,depth[sl],dist,3.55*scale)
 else:
  pigment[:],metal[:],rough[:]=plate(name,name,pal)
  if name=='rubber':
   yy,xx=np.indices((h,w),dtype='f')
   depth-=sat(.93-abs((xx+yy*.7)%14-7)*.94)*.19
 dist=z()+3
 for _ in range(rng.poisson(h*w/1750)):
  p=rng.uniform([0,0],[w,h])
  a=rng.uniform(-.41,.41)
  v=np.array((np.cos(a),np.sin(a)))
  ink(dist,p,p+v*rng.uniform(4,22),1.2)
 cut=sat(.95-dist*1.72)
 grain,roll,mottle,streak=f(1),f(16,1),f(22),f(1.5,15)
 if name=='Wolf':
  # At full scale, large stripes read as fluting on the muzzle and hips.
  # Leave the fine rolling marks to the viewer's separate micrograin pass.
  roll*=.22
  mottle*=.64
  cut*=.72
 base,rm,norm=finish(pigment,metal,rough,edge,depth,cut,grain,roll,mottle,streak)
 return base,rm,norm,None
def generate():
 canvas=[np.zeros((N,N,3),'u1')for _ in range(4)]
 canvas[0][:]=[48,50,54];canvas[1][:]=[255,120,160];canvas[2][:]=[128,128,255]
 for name,(x,y,w,h) in LAYOUT.items():
  print(name,w,h,flush=True)
  for arr,dst in zip(output(name,w,h),canvas):
   if arr is not None:dst[y:y+h,x:x+w]=np.clip(np.rint(arr),0,255).astype('u1')
 for title,arr in zip(('BaseColor','RM','NormalGL','Emissive'),canvas):
  p=out/('T_Ninja_4K_'+title+'.png')
  Image.fromarray(arr).save(p,compress_level=5)
  print(title,p.stat().st_size,flush=True)
  if title=='NormalGL':
   arr[:,:,1]=255-arr[:,:,1]
   Image.fromarray(arr).save(out/'T_Ninja_4K_NormalDX.png',compress_level=5)
if __name__=='__main__':generate()

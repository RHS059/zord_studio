import * as T from 'three'
import {wolfLeap,isNinja} from './ninja-steps.js'

// Wolf's run crosses two levels of the established city. The roof ends at
// world Z -9.5, viaduct starts at -5 and the moving camera looks in from +X.
export function bridge(group,renderer,camera,model) {
 const legacy=viaduct(group,false),short=viaduct(group,true)
 return take=>{
  const wolf=take.id==='wolf-roar'||take.id==='wolf-bridge'
  legacy.visible=!isNinja(take)&&wolf
  short.visible=isNinja(take)&&(wolf||take.id==='wolf-run')
 }
}

function viaduct(group,ninja){
 const root=new T.Group()
 root.name=ninja?'Ninja viaduct and glass tower':'East viaduct and glass tower'
 group.add(root)
 const boxes=[],glass=[],mast=[],beacons=[]
 const V=(x,y,z)=>new T.Vector3(x,y,z)
 function box(x,y,z,w,h,d,color,batch=boxes,q=new T.Quaternion()){
  batch.push([new T.Matrix4().compose(V(x,y,z),q,V(w,h,d)),new T.Color(color)])
 }
 function strut(a,b,w,c,batch=boxes){
  const v=b.clone().sub(a),p=a.clone().lerp(b,.5),h=v.length()
  box(p.x,p.y,p.z,w,h,w,c,batch,new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize()))
 }
 // Recessed curtain wall and thin steel spandrels, visible on the pullback.
 box(-1,1.37,-12.5,5.25,12.9,5.92,0x24313c)
 const trim=0x485869,floor=0x333e47
 for(let i=0;i<20;i++){
  const y=7.32-.636*i
  box(-1,y,-12.5,5.31,.47,5.96,[0x354e63,0x314a5f,0x384f61,0x354858][i%4],glass)
  box(-1,y-.29,-12.5,5.36,.081,6,trim)
  box(-1,y+.27,-12.5,5.34,.04,5.99,0x202a31)
 }
 for(let i=-5;i<=5;i++){
  box(-1+.52*i,1.3,-9.51,.032,12.7,.051,floor)
  box(1.66,1.3,-12.5+.59*i,.04,12.7,.034,floor)
 }
 box(-1,7.84,-12.5,5.36,.25,6,0x414d59)
 box(-1,7.98,-12.5,5.4,.04,6.04,0x6f7b84)
 box(-1,7.70,-12.5,5.39,.04,6.035,0x181e24)
 // The visible truss sits below the deck. Run clear along its top.
 const silver=0xc0c4bf,blue=0x758897,deep=0x3d505d,white=0xb3b9bc
 const end=ninja?wolfLeap.edge:30,length=end+5
 const inset=ninja?.18:0,span=length-inset,middle=span/2-5
 box(-.44,3.925,middle,3.24,.15,span,0x63686b)
 box(-.44,3.50,middle,3.12,.74,span,0x6a7780)
 if(ninja)box(-.44,3.875,end-.09,3.24,.05,.18,0x45484c)
 for(const x of [-1.97,1.08]){
  for(const y of [3.17,3.86])box(x,y,middle,.22,.104,span,white)
  box(x,3.50,middle,.192,.58,span,blue)
  box(x,3.96,middle,.206,.069,span,silver)
  for(let i=0;i<Math.round(length/.7);i++){
   const n=Math.round(length/.7),dz=span/n,z=-5+dz*i,a=i%2===0
   strut(V(x+.10,a?3.195:3.84,z),V(x+.10,a?3.84:3.195,z+dz),.079,silver)
   if(i%2===0)box(x+.10,3.50,z,.065,.64,.074,deep)
   if(x>0){
    box(x+.143,a?3.23:3.79,z,.024,.14,.172,0x858f94)
    box(x+.16,a?3.23:3.79,z,.018,.055,.055,0x494f52)
   }
  }
 }
 for(let i=0;i<(ninja?9:44);i++){
  const z=-4.6+.8*i
  box(-.44,3.12,z,3.15,.115,.16,deep)
  if(i%2===0)box(-.77,4.003,z,.036,.005,.56,0xbbb496)
 }
 // Slender cable stays on the far side keep the running lane unobstructed.
 if(ninja){
  // Last expansion joint, bolted end beam and a contrasting edge.
  box(-.44,3.95,end-.09,3.24,.10,.18,0xe4b553)
  box(-.44,3.50,end-.09,3.24,.73,.18,deep)
  for(let i=0;i<8;i++)box(-1.88+.4*i,3.45,end+.002,.093,.093,.026,white)
 }
 for(const z of ninja?[-4.57,-1.28,2.17]:[-4.57,4.6,13.77,22.94,29.7]){
  box(-.61,2.94,z,3.22,.26,.64,0x878e91)
  box(-.61,3.10,z,3.18,.11,.60,deep)
  for(const x of [-1.76,.42]){
   box(x,-1.08,z,.72,7.91,.66,0x8f9699)
   box(x+.353,-1.08,z,.023,7.91,.38,0x788688)
   box(x,-4.7,z,1.14,.63,1.11,0x505f68)
   for(const sign of [-1,1]){
    const target=z+sign*.87
    if(target < -4.76 || target > end-.24)continue
    strut(V(x,2.02,z),V(x,2.89,target),.34,0x979da0)
    box(x,2.96,target,.55,.21,.46,0x737e7e)
    box(x,3.097,target,.43,.096,.28,deep)
   }
  }
  if(ninja?z!==-1.28:z<0||z>28)continue
  const x=-1.99
  box(x,6.61,z,.40,5.44,.40,0xc2c6c5,mast)
  box(x,4.09,z,.60,.52,.60,0x7e8a8a,mast)
  box(x,9.34,z,.43,.045,.43,0x5f727d,mast)
  box(x,9.40,z,.075,.095,.075,0xff4422,beacons)
  for(let i=0;i<4;i++){
   const y=8.94-.41*i
   box(x,y,z,.415,.056,.415,0x86999d,mast)
   for(const sign of [-1,1])strut(V(x,y,z),V(x,4,z+sign*((ninja?3.42:4.44)-.84*i)),.021,0xa4b6b6,mast)
  }
 }
 function install(batch,geo,mat,name){
  const mesh=new T.InstancedMesh(geo,mat,batch.length)
  batch.forEach(([matrix,color],i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,color)})
  mesh.name=name;mesh.receiveShadow=true;mesh.computeBoundingSphere();root.add(mesh)
 }
 const steel=new T.MeshStandardMaterial({roughness:.69,metalness:.15})
 const cube=new T.BoxGeometry()
 install(boxes,cube,steel,'Viaduct • deck, piers and trusses')
 install(glass,cube,new T.MeshStandardMaterial({roughness:.28,metalness:.53}),'Tower • smoked glazing')
 install(mast,new T.CylinderGeometry(.5,.5,1,10),steel,'Viaduct • pylons and stays')
 install(beacons,cube,new T.MeshBasicMaterial(),'Viaduct • aviation lights')
 root.visible=false
 return root
}

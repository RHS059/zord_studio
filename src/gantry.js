import * as T from 'three'

// Instanced steel channels, diagonal braces and bolted gussets in the
// construction lane. The near lattice passes in front of Bear's run.
export function gantry(scene){
 const trusses=new T.Group()
 trusses.name='Construction lane'
 scene.add(trusses)
 const oxide=0x903c29,red=0xb65632,shade=0x622d22,steel=0x283643
 const part=new T.Object3D(),shapes=[]
 function channel(x,y,z,w,h,d,color,a=0){
  part.position.set(x,y,z);part.rotation.set(a,0,0);part.scale.set(w,h,d);part.updateMatrix()
  shapes.push([part.matrix.clone(),new T.Color(color)])
 }
 function brace(x,y,z,dy,dz,w,color){
  channel(x,y+dy*.5,z+dz*.5,w*.76,Math.hypot(dy,dz),w,color,Math.atan2(dz,dy))
 }
 function tower(x,z,s){
  for(const dx of [-.22,.22])for(const dz of [-.22,.22]){
   channel(x+dx*s,3.4,z+dz*s,.071*s,6.8,.069*s,oxide)
   channel(x+dx*s,3.4,z+dz*s,.095*s,6.8,.022*s,red)
  }
  for(let n=0;n<9;n++){
   const y=.84*n,side=n%2?1:-1
   for(const dx of [-.235,.235]){
    const xx=x+dx*s
    brace(xx,y,z-side*.22*s,.84,side*.44*s,.05*s,red)
    channel(xx,y,z,.068*s,.048,.57*s,oxide)
    if(dx<0)continue
    for(const d of [-.22,.22]){
     channel(xx+.04,y,z+d*s,.016,.135,.118*s,shade)
     channel(xx+.05,y,z+d*s,.032,.045,.045,0xb38b68)
    }
   }
  }
  channel(x,.22,z,.72*s,.44,.7*s,steel)
  channel(x,.44,z,.8*s,.074,.8*s,red)
  channel(x,3.74,z,.53*s,.18,.62*s,oxide)
 }
 for(const z of [-3,4.2,11.4,18.6,25.8])tower(-4.8,z,1.8)
 for(const y of [2.68,3.28,5.2,5.8])channel(-4.5,y,11,.28,.16,30,oxide)
 for(let j=0;j<46;j++)brace(-4.44,2.7+(j%2)*.58,-3+j*.64,j%2?-.58:.58,.64,.09,red)
 for(const z of [3.2,9.5,15.8]){
  tower(2.18,z,.82)
  // A tilting support foot lets the cross bracing swing through frame.
  brace(2.14,.30,z,2.6,1.09,.074,oxide)
  channel(2.16,.22,z,.63,.32,.74,steel)
  channel(2.16,.44,z,.58,.045,.72,0xdda74b)
 }
 const frame=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.73,metalness:.36}),shapes.length)
 shapes.forEach(([m,c],i)=>{frame.setMatrixAt(i,m);frame.setColorAt(i,c)})
 frame.receiveShadow=true;frame.computeBoundingSphere();trusses.add(frame)
 trusses.visible=false
 return (take,stride)=>{
  trusses.visible=take.id==='bear-breach'
  if(!trusses.visible)return
  trusses.position.z=-stride
 }
}

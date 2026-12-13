import * as T from 'three'

// Preserve the quantity of material in each liner when converting the
// chamfered end stops to square-edged, sliding lap joints.
function volume(g){
 const p=g.attributes.position,idx=g.index
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3()
 let sum=0
 const vertex=(v,i)=>v.fromBufferAttribute(p,idx?idx.getX(i):i)
 for(let i=0;i<(idx?.count??p.count);i+=3){
  vertex(a,i);vertex(b,i+1);vertex(c,i+2)
  sum+=a.dot(b.cross(c))
 }
 return Math.abs(sum/6)
}

export function installCrownClearance(group){
 const seam=1.32,slides=[]
 const smooth=T.MathUtils.smoothstep
 const guide=group.getObjectByName('Guide jamb'),z0=guide.position.z
 function piece(base,label,w,h,d){
  const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),base.material)
  mesh.name=label
  mesh.castShadow=mesh.receiveShadow=mesh.userData.noPick=mesh.userData.dragonBay=true
  group.add(mesh)
  return mesh
 }
 for(const o of [...group.children]){
  const rear=o.name==='Rear well liner',side=o.name==='Side return',jamb=o.name==='Guide jamb'
  if(!rear&&!side&&!jamb)continue
  const g=o.geometry
  g.computeBoundingBox()
  const size=g.boundingBox.getSize(new T.Vector3())
  const thickness=volume(g)/(size.x*size.y)
  const top=o.position.y+size.y/2,h=top-seam
  o.geometry=new T.BoxGeometry(size.x,size.y-h,thickness)
  g.dispose()
  o.position.y-=h/2
  const cap=piece(o,o.name+' • cap',size.x,h,thickness)
  cap.quaternion.copy(o.quaternion)
  cap.position.copy(o.position)
  const y=seam+h/2
  cap.position.y=y
  if(jamb){
   // Follow the lower slide, then nest just ahead of it.
   const z=cap.position.z
   slides.push(()=>{
    const travel=z-o.position.z
    cap.position.z=z-Math.max(0,travel-.018)
    cap.position.y=y-.211*smooth(travel,.31,.43)
   })
  }else if(side){
   const x=cap.position.x,front=cap.position.z
   // First separate the sheets across the thickness of the wall.
   // Move past the rear shoulder boss before retracting downward.
   const end=.471
   const tab=piece(o,'Upper rail',.006,h,.658-end)
   tab.position.x=Math.sign(x)*.494
   slides.push(closed=>{
    cap.position.x=x+Math.sign(x)*.014*smooth(closed,0,.16)
    const advance=.263*smooth(closed,.17,.48)
    cap.position.z=front+advance
    tab.position.z=(end+.658)/2-.431*smooth(closed,.17,.48)
    cap.position.y=tab.position.y=y-.204*smooth(closed,.51,.92)
   })
  }else{
   const z=cap.position.z
   slides.push(closed=>{
    cap.position.z=z-.018*smooth(closed,0,.16)
    cap.position.y=y-.315*smooth(closed,.17,.88)
   })
  }
 }
 for(const label of ['Hatch lip','Hatch seal','Visor tab']){
  const o=group.getObjectByName(label)
  if(!o)continue
  const y=o.position.y
  // Leave the lift passage clear until the snout has moved the guide.
  slides.push(closed=>{
   const back=z0-guide.position.z
   if(label==='Visor tab'){
    const down=smooth(closed,.48,1)
    o.position.y=y-.219*down
    // Stay ahead of the rising helmet until the jaw slide starts.
    o.position.z-=.024*smooth(back,0,.06)+back
   }else o.position.y=y-.179*smooth(back,.33,.444)
  })
 }
 return open=>{for(const set of slides)set(1-open)}
}

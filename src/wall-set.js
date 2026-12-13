import * as T from 'three'

// Opposed gallery fronts at the last cross street of the approach.
// Scene and rig share the same planes. Coordinates are relative to Bear.
export const wallSet=Object.freeze({x:11.9,z:0,width:8,height:19.5})

export function installWallSet(town,travel){
 const {x,z,width,height}=wallSet,streetZ=travel+z
 const bank=new T.Group()
 bank.name='Cross street galleries'
 bank.position.z=streetZ

 // Keep an unobstructed apron on either sidewalk. Compact the instanced
 // street furniture once, including the lights on the deleted poles.
 const m=new T.Matrix4(),shade=new T.Color()
 for(const mesh of town.children){
  if(!mesh.isInstancedMesh)continue
  let count=0
  for(let i=0;i<mesh.count;i++){
   mesh.getMatrixAt(i,m)
   const a=m.elements
   if(Math.abs(a[12])<12.98&&Math.abs(a[14]-streetZ)<width/2+.6&&a[10]<6)continue
   if(i!==count){
    mesh.setMatrixAt(count,m)
    mesh.getColorAt(i,shade);mesh.setColorAt(count,shade)
   }
   count++
  }
  mesh.count=count
 }

 // Reuse the city's actual window atlases, reflected skyline uniforms and
 // stone shaders. Model the ledges between floors and the exposed returns.
 const windows=town.children.filter(o=>o.material?.vertexColors&&o.material.map)
 const casing=[]
 const trim=(x,y,z,w,h,d,tint)=>casing.push([x,y,z,w,h,d,tint])
 for(const side of [-1,1]){
  const left=side<0,style=left?0:3
  const edge=side*x,front=edge+side*.004
  const steel=left?0x7c8184:0x384858,rail=left?0x9d9789:0x51687d
  const rows=26,pitch=height/rows,span=width/12
  const geometry=new T.BufferGeometry()
  const positions=[],colors=[],uv=[],index=[]
  function face(ax,az,bx,bz,bays,light){
   const i=positions.length/3
   positions.push(ax,0,az,bx,0,bz,bx,height,bz,ax,height,az)
   const u=left?.1875:.375,v=left?.125:.625
   uv.push(u,v,u+bays/16,v,u+bays/16,v+rows/16,u,v+rows/16)
   index.push(i,i+1,i+2,i,i+2,i+3)
   for(const value of [.57,.57,1,1])colors.push(.91*value*light,value*light,1.05*value*light)
  }
  const depth=left?1.03:2.18,back=edge+side*depth,half=width/2
  face(front,-side*half,front,side*half,12,left?1.18:.67)
  face(front,side*half,back,side*half,Math.round(depth/.61),1)
  face(back,-side*half,front,-side*half,Math.round(depth/.61),.81)
  face(back,side*half,back,-side*half,12,.65)
  geometry.setIndex(index)
  geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  const shell=new T.Mesh(geometry,windows[style].material)
  shell.name=(left?'Ape':'Wolf')+' • gallery facade'
  bank.add(shell)
  if(left){
   // The western tower fills the alley between the brick and glass blocks.
   const anchor=back-6.2,lo=-3.32,hi=2.62
   const g=new T.BoxGeometry(6.2,height,hi-lo)
   const o=new T.Mesh(g,new T.MeshLambertMaterial({color:steel}))
   o.position.set((back+anchor)/2,height/2,(lo+hi)/2)
   bank.add(o)
   for(let i=1;i<rows;i++)trim(o.position.x,i*pitch,o.position.z,6.21,.065,hi-lo+.025,0x485563)
  }
  for(let j=0;j<=12;j++){
   const bay=span*j-half,main=j%3===0
   trim(edge+side*.002,height/2,bay,.004,height,main?.113:.036,main?steel:0x283847)
   if(main){
    trim(edge+side*.059,height/2,bay-.071,.118,height,.023,rail)
    trim(edge+side*.059,height/2,bay+.071,.118,height,.023,rail)
   }
  }
  for(let i=0;i<=rows;i++){
   const yy=i*pitch,heavy=i%4===0
   trim(edge+side*.0028,yy,0,.0024,heavy?.116:.051,width,0x1a2532)
   trim(edge+side*.002,yy+.012,0,.0024,heavy?.059:.025,width,heavy?rail:steel)
   for(const k of [-1,1])trim((back+front)*.5,yy,k*half,depth,.063,.051,rail)
  }
  trim((front+back)*.5,height+.087,0,depth,.18,width+.146,steel)
  trim((front+back)*.5,height+.206,0,depth+.05,.061,width+.175,rail)
  trim(edge+side*.061,.113,0,.122,.229,width,0x2c3745)
 }
 const trimMesh=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial(),casing.length)
 trimMesh.name='Gallery mullions and cornices'
 casing.forEach(([a,b,c,w,h,d,tint],i)=>{
  m.makeScale(w,h,d);m.setPosition(a,b,c)
  trimMesh.setMatrixAt(i,m);trimMesh.setColorAt(i,shade.set(tint))
 })
 bank.add(trimMesh)
 town.add(bank)
 return wallShadows(bank)
}

// Ground the hands and paws on the glazing. Project a small soft occlusion
// from their real leading surfaces, independent of the directional key.
function wallShadows(bank){
 const pool=new WeakMap(),plane=new T.PlaneGeometry(1,1)
 const n=48,pixels=new Uint8Array(n*n*4)
 for(let i=0;i<n*n;i++){
  const u=((i%n)+.5)/n*2-1,v=(Math.floor(i/n)+.5)/n*2-1
  pixels.set([15,22,34,Math.round(255*Math.max(0,1-u*u-v*v)**2)],4*i)
 }
 const map=new T.DataTexture(pixels,n,n)
 map.magFilter=map.minFilter=T.LinearFilter;map.needsUpdate=true
 const signs=[-1,1],items=[]
 for(const s of signs)for(const key of s<0?
  ['Ape','Ape__forearm_L','Ape__forearm_R','Ape__shin_R','Ape__shin_L']:
  ['Wolf','Carpal_hinge','Carpal_hinge001','Rear_hock','Rear_hock001']){
  const obj=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false}))
  // Cast a deeper blue-black on the east gallery behind the silver paws.
  if(s>0)obj.material.color.set(0x232d38)
  obj.name='Wall contact • '+key
  obj.rotation.y=-s*Math.PI/2
  obj.visible=false
  bank.add(obj)
  items.push({obj,key,s,body:key==='Ape'||key==='Wolf'})
 }
 const p=new T.Vector3(),surface=new T.Vector3(),bounds=new T.Box3(),one=new T.Box3()
 return (model,take)=>{
  const on=take?.id==='arms-lock'
  if(on&&!pool.has(model))pool.set(model,items.map(({key})=>model.getObjectByName(key)))
  for(let i=0;i<items.length;i++){
   const {obj,s,body}=items[i]
   obj.visible=false
   if(!on)continue
   const node=pool.get(model)[i]
   if(!node)continue
   // Only include this joint's own pad. The glove has a separate flight path.
   bounds.makeEmpty()
   for(const o of node.children)if(o.isMesh){
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    bounds.union(one.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld))
   }
   if(bounds.isEmpty())continue
   bounds.getCenter(p)
   let gap=wallSet.x-(s>0?bounds.max.x:-bounds.min.x)
   if(gap>= (body?2.8:.8))continue
   if(!body){
    // Average the nearest pad vertices, with a smooth falloff so exchanging
    // the leading edge of a knuckle never pops its contact shadow.
    let y=0,z=0,total=0
    gap=Infinity
    for(const o of node.children)if(o.isMesh){
     const a=o.geometry.attributes.position
     for(let j=0;j<a.count;j++){
      surface.fromBufferAttribute(a,j).applyMatrix4(o.matrixWorld)
      const d=Math.max(0,wallSet.x-s*surface.x)
      gap=Math.min(gap,d)
      if(d>=.8)continue
      const weight=(1-d/.8)**6
      total+=weight;y+=surface.y*weight;z+=surface.z*weight
     }
    }
    if(!total)continue
    p.y=y/total;p.z=z/total
   }
   const amount=1-T.MathUtils.smoothstep(gap,0,body?2.8:.68)
   if(amount<=0||p.y<.08||Math.abs(p.z)>3.4)continue
   obj.visible=true
   obj.position.set(s*(wallSet.x-.008),p.y,p.z-wallSet.z)
   const spread=body?2.62:(s>0?1.45:.94)+.8*(1-amount)
   obj.scale.set(spread,spread*(body?1.19:.91),1)
   obj.material.opacity=(body?.41:s>0?.95:.66)*amount
  }
 }
}

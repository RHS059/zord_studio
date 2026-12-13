import * as T from 'three'

// The inverted Warrior's left heel carries the snout. Work in that shoe's
// coordinates so the flying wave and the leg rotations never bend a latch.
// Once the snout leaves, the folds stack between the fixed heel runners.
export function installDragonSeal(dragon,edition){
 const shoe=dragon.getObjectByName('Dragon_•_ankle001')
 const snout=dragon.getObjectByName('Dragon_•_snout')
 if(!shoe||!snout)return
 const dock=new T.Vector3(.186,-.6183373,-.7538564)
 const delta=new T.Vector3(),axis=new T.Vector3(),origin=new T.Vector3()
 const inverse=new T.Matrix4(),ray=new T.Raycaster()
 const heel=shoe.children.filter(o=>o.isMesh)
 const shell=snout.children.filter(o=>o.isMesh)
 // The narrower snout socket clears the cheek relief and both horn pivots.
 // The middle row crosses the crease where the heel stop meets its bevel.
 const sockets=[
  [0,-.54,.132,-.554],[.19,-.54,.24,-.554],[.278,-.482,.308,-.486],
  [.278,-.365,.308,-.365],[.278,-.238,.308,-.238],[.19,-.14,.24,-.144],
  [0,-.14,.147,-.137],[-.19,-.14,.041,-.137],[-.278,-.238,-.012,-.231],
  [-.278,-.365,-.012,-.365],[-.278,-.482,.005,-.49],[-.19,-.54,.061,-.554]
 ]
 const N=sockets.length,rows=10,cap=N*rows
 const geometry=new T.BufferGeometry()
 const pos=new T.BufferAttribute(new Float32Array((cap+2)*3),3)
 const index=[],tints=[]
 const colors=[0x20232a,0x77808b,0x16171c,0x383e47,0x171a21,0x414955,0x16191e,0x373d42,0xbb902f,0x222630]
 for(let j=0;j<rows;j++)for(let i=0;i<N;i++){
  const a=j*N+i,b=j*N+(i+1)%N
  if(j<rows-1)index.push(a,a+N,b,b,a+N,b+N)
  else index.push(cap,i,(i+1)%N,cap+1,b,a)
  new T.Color(colors[j]).toArray(tints,3*a)
 }
 tints.push(.018,.019,.021,.028,.031,.037)
 geometry.setAttribute('position',pos)
 geometry.setAttribute('color',new T.Float32BufferAttribute(tints,3))
 geometry.setIndex(index)
 const seal=new T.Mesh(geometry,new T.MeshStandardMaterial({
  name:'Dragon • neck bellows',vertexColors:true,metalness:edition==='Classic'?.22:.46,
  roughness:edition==='Modern'?.51:.38
 }))
 seal.name='Dragon • retractable neck collar'
 seal.castShadow=seal.receiveShadow=seal.userData.noPick=seal.userData.companion=true
 shoe.add(seal)
 // Sample exclusively the exposed castings, excluding the toe slider,
 // the horns and this mesh. A small running clearance leaves the bevels
 // intact. The snout translates straight off this seat before it turns.
 function sample(parts,x,y,side){
  origin.set(x,y,side*3)
  if(side>0)origin.add(delta)
  origin.applyMatrix4(shoe.matrixWorld)
  axis.set(0,0,-side).transformDirection(shoe.matrixWorld)
  ray.set(origin,axis)
  const hit=ray.intersectObjects(parts,false)[0]
  if(!hit)return null
  return hit.point.applyMatrix4(inverse).z-(side>0?delta.z:0)+side*.007
 }
 let lower,upper,last=-1
 function update(){
  shoe.updateWorldMatrix(true,false)
  inverse.copy(shoe.matrixWorld).invert()
  snout.getWorldPosition(delta).applyMatrix4(inverse).sub(dock)
  const extension=1-T.MathUtils.smoothstep(delta.length(),.0001,.32)
  if(extension===last)return
  if(!lower){
   for(const o of heel)o.updateWorldMatrix(false,false)
   lower=sockets.map(([x,y])=>sample(heel,x,y,-1))
  }
  if(!upper&&extension>0){
   for(const o of shell)o.updateWorldMatrix(false,false)
   upper=sockets.map(([,,x,y])=>sample(shell,x,y,1))
  }
  if(lower.includes(null)||upper?.includes(null)){seal.visible=false;return}
  last=extension
  seal.visible=true
  for(let i=0;i<N;i++){
   const [x,y,u,v]=sockets[i],z=lower[i]
   const end=T.MathUtils.lerp(z-.073,upper?.[i]??z,extension)
   for(let j=0;j<rows;j++){
    const t=j/(rows-1),slide=extension*t
    const fold=j===0||j===rows-1?0:(j%2?.044:-.086)*extension
    pos.setXYZ(j*N+i,x+(u-x)*slide+x*fold,y+(v-y)*slide+(y+.34)*fold,z+(end-z)*t)
   }
  }
  pos.setXYZ(cap,0,-.365,-.471)
  pos.setXYZ(cap+1,.14*extension,-.365,T.MathUtils.lerp(-.512,-.857,extension))
  pos.needsUpdate=true
  geometry.computeVertexNormals()
  geometry.computeBoundingBox()
  geometry.computeBoundingSphere()
 }
 update()
 return update
}

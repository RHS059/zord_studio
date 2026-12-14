import {Vector3,Box3,MathUtils} from 'three'
const {clamp,degToRad,radToDeg}=MathUtils
const vec=p=>p.isVector3?p.clone():new Vector3(...p)
const handCarrier=/^(ape|wolf)[ _-]*glove$/i

/** The model is stationary in the foreground. The street moves along -Z.
 *  Actor positions therefore require no travel offset. A landmark authored
 *  on the street does, once, using the current travel from the shared clock.
 */
export function cameraTools(camera,model){
  const nodes=new Map()
  const meshes=new Map()
  function node(name){
    if(!nodes.has(name)){
      const o=name?model.getObjectByName(name):model
      if(!o)throw new Error('No GLB camera landmark '+name)
      nodes.set(name,o)
    }
    return nodes.get(name)
  }
  function point(name,offset=[0,0,0]){
    if(name==='Bear_•_jaw'&&model.userData.bearGen2)
      return vec(offset).applyMatrix4(node('G2_Mandible').matrixWorld)
    return vec(offset).applyMatrix4(node(name).matrixWorld)
  }
  function street(position,shot){
    const v=vec(position)
    v.z-=shot.travel
    return v
  }
  // Cache topology, never positions. The articulated hands are parented to
  // the arms but ride on Bear until release. Aim at them by name if needed.
  function body(name){
    if(name==='Bear'&&meshes.get(name)?.gen2!==model.userData.bearGen2)meshes.delete(name)
    if(!meshes.has(name)){
      const list=[],root=node(name)
      function visit(part){
        if(part!==root&&handCarrier.test(part.name))return
        if(part.isMesh){
          if(!part.geometry.boundingBox)part.geometry.computeBoundingBox()
          list.push(part)
        }
        for(const child of part.children)visit(child)
      }
      visit(root)
      list.gen2=model.userData.bearGen2
      meshes.set(name,list)
    }
    return meshes.get(name)
  }
  function bounds(name){
    const extent=new Box3(),box=new Box3()
    for(const mesh of body(name)){
      if(!mesh.visible)continue
      extent.union(box.copy(mesh.geometry.boundingBox).applyMatrix4(mesh.matrixWorld))
    }
    return extent
  }
  function center(name){
    const box=bounds(name)
    return box.isEmpty()?point(name):box.getCenter(new Vector3())
  }
  // Keep the camera inside the open avenue and above the moving pavement.
  // Resolve narrow aspect ratios by moving along the avenue after the
  // maximum lens angle. Roll is authored in degrees and returned in radians.
  function frame(position,target,fov,roll=0,safeAspect=1,edge=9.86,floor=.45){
    const from=vec(position),to=vec(target)
    const aspect=Math.max(.36,camera.aspect)
    const tangent=Math.tan(degToRad(fov/2))*Math.max(1,safeAspect/aspect)
    const cap=1.07
    const radius=from.distanceTo(to)*Math.max(1,tangent/cap)
    if(tangent>cap)from.sub(to).multiplyScalar(tangent/cap).add(to)
    if(Math.abs(from.x)>edge||from.y<floor){
      const side=from.z<to.z?-1:1
      from.x=clamp(from.x,-edge,edge)
      from.y=Math.max(floor,from.y)
      from.z=to.z+side*Math.sqrt(Math.max(.01,radius**2-(from.x-to.x)**2-(from.y-to.y)**2))
    }
    return {position:from,target:to,fov:radToDeg(2*Math.atan(Math.min(cap,tangent))),roll:degToRad(roll)}
  }
  return Object.freeze({camera,model,point,street,bounds,center,frame})
}

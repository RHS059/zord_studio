// Apply a signed local X rotation on top of the authored pose. Use the
// caller's lookup for each moving part so stance restoration records it.
export function bendElbow(get,arm,angle){
 const forearm=get(arm+'_elbow')
 const master=get(arm+'_master')
 if(master){
  master.rotateX(angle/2)
  forearm.rotateX(angle/2)
  if(arm==='Ape'){
   // The two mounts extend .19 each through 95° of negative X flexion.
   // Reverse the same travel when Falcon straightens the arm.
   const delta=.19*angle/(95*Math.PI/180)
   for(const parent of [master.parent.parent,forearm]){
    for(const slide of parent.children){
     const fraction=slide.userData.elbowDraw
     if(fraction)get(slide.name).position.y+=delta*fraction
    }
   }
  }
  return
 }
 // Older packs have a single pin and seven individually driven leaves.
 forearm.rotateX(angle)
 for(let i=1;i<8;i++)get(arm+'_Mantle_'+i)?.rotateX(angle*i/8)
}

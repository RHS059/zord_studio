// Apply a signed local X rotation in radians on top of the authored pose.
// Use the caller's lookup for both pins so stance restoration records both.
export function bendElbow(get,arm,angle){
 const forearm=get(arm+'_elbow')
 const master=arm==='Wolf'&&get('Wolf_master')
 if(master){
  master.rotateX(angle/2)
  forearm.rotateX(angle/2)
  return
 }
 // The assembled right arm and older Wolf packs have seven mantle leaves.
 forearm.rotateX(angle)
 for(let i=1;i<8;i++)get(arm+'_Mantle_'+i)?.rotateX(angle*i/8)
}

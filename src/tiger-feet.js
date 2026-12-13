import * as T from 'three'

// The two nested rear paw carriers are also the black toe of the Warrior.
// Sample the native Tiger clip between restore() and update(). The separate
// Unicorn/Griffin carriers on Mega Tiger already replace these parts.
export function installTigerFeet(tiger){
 const parts=[]
 for(const [name,sign] of [['L',1],['R',-1]]){
  const find=n=>tiger.getObjectByName(n+'_'+name)
  const leg=find('Femur'),foot=find('Ankle'),slide=find('HockSlide')
  if(leg&&foot&&slide)parts.push({leg,foot,slide,sign})
 }
 const saved=[],bounds=new T.Box3()
 const smooth=T.MathUtils.smoothstep
 function remember(o){saved.push([o,o.position.clone(),o.quaternion.clone()])}
 function restore(){
  for(const [o,p,q] of saved){o.position.copy(p);o.quaternion.copy(q)}
  saved.length=0
 }
 function update(seconds,strength=1){
  if(!parts.length||seconds<=3.22||strength<=0)return
  const brace=smooth(seconds,3.22,4.10)*strength
  const travel=smooth(seconds,3.22,3.88)*strength
  const angle=brace*8.8*Math.PI/180
  const yaw=brace*7*Math.PI/180
  const sole=parts[0].foot
  remember(tiger)
  sole.updateWorldMatrix(true,true)
  const floor=bounds.setFromObject(sole,true).min.y
  for(const {leg,foot,slide,sign} of parts){
   remember(leg);remember(foot);remember(slide)
   leg.position.y-=.05*brace
   leg.rotateY(sign*yaw)
   leg.rotateZ(sign*angle)
   foot.rotateZ(-sign*angle)
   foot.position.y-=.095*brace
   foot.position.x-=sign*.013*brace
   foot.position.z+=.669*travel
   slide.position.z+=.174*travel
  }
  sole.updateWorldMatrix(true,true)
  tiger.position.y+=floor-bounds.setFromObject(sole,true).min.y
  tiger.updateWorldMatrix(true,true)
 }
 return {restore,update}
}

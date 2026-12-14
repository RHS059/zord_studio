// The stride sheet is on the 24fps edit clock, not the looping GLB clock.
// Each pair of sole coordinates is measured from the physical castings by
// test-ninja-falls.mjs --bake. No runtime pose replay, including direct seeks.
import {solo,team,wolfLeap} from './ninja-steps.js'
import timeline from './timeline.json' with {type:'json'}

export function footfalls(){
 const events=[]
 const start=timeline.shots.find(s=>s.id==='team-approach')
 const landing=timeline.events.find(e=>e.id==='landing').frame
 for(const [steps,base] of [[solo,0],[team,start.frame]]){
  function mark(f,bone,power){
   if(base&&f+base>=start.endFrame)return
   const frame=f+base
   const deck=!base&&frame>=wolfLeap.deck&&frame<wolfLeap.lip
   events.push({frame,bone,power:base ? power*.70 : power,deck})
  }
  steps.Ape.forEach((f,i)=>mark(f,'Ape__shin_'+(i%2?'L':'R'),1.1))
  steps.Bear.forEach((f,i)=>{
   mark(f,'Bear_•_haunch_'+(i%2?'L':'R'),.92)
   mark(f+1,'Bear_•_foreleg_'+(i%2?'R':'L'),1.1)
  })
  for(const f of steps.Frog)for(const side of ['R','L']){
   mark(f,'Palm_fold_•_'+side,1.13)
   mark(f+7,'Ankle_•_'+side,.94)
  }
  steps.Wolf.forEach((f,i)=>{
   const front=i%2===0
   const hit=!base&&f===wolfLeap.land
   const power=hit ? 1.52 : front ? .91 : .84
   mark(f,front?'Carpal_hinge':'Rear_hock001',power)
   mark(f+2,front?'Carpal_hinge001':'Rear_hock',power*.89)
  })
 }
 // The assembled machine reloads its planted stance at the final downbeat.
 for(const side of ['R','L'])events.push({frame:landing,bone:'Ankle_•_'+side,power:1.17})
 return events.sort((a,b)=>a.frame-b.frame)
}

import * as T from 'three'
import {installCrownClearance} from './bay-crown.js'
import {installDragonSeal} from './dragon-seal.js'

// The Warrior faces +Z. In Dragon form the body is inverted. The helmet
// stays on the original lift, inside a fixed well between the shoulder spars.
// The face of the well is a stack of rigid overlapping armor leaves.
export function installDragonBay(dragon,edition){
 const door=dragon.getObjectByName('Dragon_•_cockpit_door')
 if(!door)return
 const seal=installDragonSeal(dragon,edition)
 const group=new T.Group()
 group.name='Warrior lift housing'
 group.userData.dragonBay=true
 group.userData.noPick=true
 dragon.add(group)
 const weathered=edition==='Modern', toy=edition==='Classic'
 const finishes={}
 const leaves=[]
 function material(name,color,metal=.48){
  return finishes[name]??=new T.MeshStandardMaterial({
   name:name+' • lift housing',color,metalness:toy?.21:metal,roughness:weathered?.43:toy?.34:.29
  })
 }
 const black=material('black',0x151923),iron=material('dark',0x353c47)
 const red=material('red',weathered?0xaa1324:0xc91824)
 const gold=material('gold',0xd59934,.7)

 // Chamfered plates with a narrow machined rim on the outer face. Adjacent
 // leaves occupy separate depth tracks and never change their scale.
 function plate(parent,label,mat,x,y,z,width,height,depth,corner=.032,rim=.003,axis='z'){
  const g=new T.BufferGeometry(),v=[],indices=[]
  const ring=(dz,inset)=>{
   const a=width/2-inset,b=height/2-inset,c=Math.min(a*.78,b*.78,corner)
   for(const [u,w] of [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]])v.push(u,w,dz)
  }
  ring(-depth/2,0)
  if(rim>0)ring(depth/2-rim,0)
  ring(depth/2,rim)
  const last=rim>0?16:8
  for(let i=0;i<last;i++){
   const j=i%8===7?i-7:i+1
   indices.push(i,j,j+8,i,j+8,i+8)
  }
  for(let i=1;i<7;i++)indices.push(0,i+1,i,last,last+i,last+i+1)
  g.setAttribute('position',new T.Float32BufferAttribute(v,3))
  g.setIndex(indices)
  const geometry=g.toNonIndexed()
  geometry.computeVertexNormals()
  g.dispose()
  const panel=new T.Mesh(geometry,mat)
  panel.name=label
  panel.position.set(x,y,z)
  if(axis==='x')panel.rotation.y=Math.PI/2
  panel.castShadow=panel.receiveShadow=true
  panel.userData.dragonBay=panel.userData.noPick=true
  parent.add(panel)
  return panel
 }
 // The lift passes through the deck between four plates. Use straight
 // edges for the inner seam so an oblique view cannot see between them.
 function liner(name,x0,x1,y0,y1,z0,z1){
  const o=new T.Mesh(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),black)
  o.name=name
  o.position.set((x0+x1)/2,(y0+y1)/2,(z0+z1)/2)
  o.castShadow=o.receiveShadow=o.userData.dragonBay=o.userData.noPick=true
  group.add(o)
  return o
 }
 liner('Lift deck • aft',-.18,.18,-.094,-.081,-.776,-.419)
 liner('Lift deck • fore',-.18,.18,-.087,-.081,-.066,.59)
 const lip=liner('Lift deck • stop',-.491,.491,-.094,-.087,-.041,.041)
 const nib=liner('Threshold',-.455,.455,-.094,-.087,-.0105,.0105)
 const snout=dragon.getObjectByName('Dragon_•_snout'),slides=[]
 // A rigid inner baffle on each depth track closes the angled sight
 // lines around the color panels. Each nests into the lower groove.
 const baffles=[],returns=[]
 for(let i=0;i<5;i++){
  const z=.694+i*.005
  for(const s of [-1,1]){
   const x=s*(.478-i*.005)
   returns.push({i,edge:liner('Sliding jamb',x-.002,x+.002,-.18,.18,.672,.694)})
  }
  baffles.push(liner('Shutter liner '+(i+1),-.488,.488,-.18,.18,z,z+.004))
 }
 liner('Hatch seal',-.491,.491,1.49,1.514,-.776,-.615)
 // The last black lip pulls clear of the crown before the lift rises.
 const visor=liner('Visor tab',-.264,.264,1.533,1.545,-.067,.067)
 const gasket=liner('Hatch lip',-.49,.49,1.514,1.545,-.084,.084)
 plate(group,'Rear well liner',black,0,.666,-.785,1.014,2.036,.017,.015,.002)
 for(const s of [-1,1]){
  liner('Lift deck • side',s*.339-.159,s*.339+.159,-.087,-.081,-.776,.59)
  plate(group,'Magazine back',black,s*.332,-.545,.679,.462,.316,.068,.019,.003)
  plate(group,'Magazine runner',iron,s*.566,-.545,.778,.005,.307,.264,.009,.001)
  const jamb=liner('Guide jamb',s*.3775-.1125,s*.3775+.1125,-.08,1.544,.658,.672)
  const runner=liner('Sliding rail',s*.494-.003,s*.494+.003,-.08,1.319,.471,.658)
  slides.push({jamb,runner})
  plate(group,'Side return',iron,s*.5025,.724,-.143,1.266,1.636,.009,.019,.003,'x')
  liner('Side inset',s*.509-.002,s*.509+.002,-.006,1.305,-.445,.483)
  for(let i=0;i<5;i++)plate(group,'Cooling rib',iron,s*.517,.30+i*.177,.019,.732,.118,.012,.022,0,'x')
 }
 for(let i=0;i<8;i++)for(const s of [-1,1]){
  const leaf=new T.Group()
  leaf.name='Belly shutter '+(i+1)+(s<0?' L':' R')
  group.add(leaf)
  leaf.position.z=.89-i*.0235
  const trim=i===0||i===7
  plate(leaf,'Shutter bed',black,0,0,0,.458,.322,.013,.017,0)
  plate(leaf,'Ventral armor',trim?gold:red,0,.003,.0105,.448,.234,.008,.029,.002)
  leaves.push({leaf,i,s})
 }
 const crown=installCrownClearance(group)
 // Rotation goes from -90 through -360 degrees. Read the physical hinge
 // instead of a timer so that clip reversal and scrubbing stay in phase.
 function update(){
  seal?.()
  const turn=T.MathUtils.euclideanModulo(-door.rotation.x-Math.PI/4,2*Math.PI)+Math.PI/4
  const open=1-T.MathUtils.smoothstep(turn,1.58,4.66)
  // The left and right stacks part to leave the original tail stowage
  // slot clear beneath the jaw. Reverse this before raising a leaf.
  const height=T.MathUtils.smoothstep(open,.18,1)
  const apart=1-T.MathUtils.smoothstep(open,0,.18)
  visor.position.z=.762-.135*height
  gasket.position.z=-.692+.138*height
  // When the folded snout seats more deeply under the Lion, the liner
  // slides up before moving back. Keep the tail slot open throughout.
  const seat=(1-open)*(1-T.MathUtils.smoothstep(snout.position.z,1.35,2.35))
  const back=T.MathUtils.smoothstep(seat,.42,1)
  lip.position.z=.631-.116*back
  nib.position.z=.6825-.116*back
  for(const {jamb,runner} of slides){
   jamb.position.z=.665-.445*back
   runner.position.z=.5735-.194*back
  }
  for(let i=0;i<baffles.length;i++){
   baffles[i].position.y=-.168+height*(.239+i*.320)+.445*T.MathUtils.smoothstep(seat,0,.42)
   baffles[i].position.z=.696+i*.005-.445*back
  }
  for(const {i,edge}of returns){
   edge.position.y=baffles[i].position.y
   edge.position.z=.683-.445*back
  }
  for(const {leaf,i,s} of leaves){
   leaf.position.x=s*(.229+.105*apart)
   leaf.position.y=-.545+height*(.095+i*.26)
  }
  crown(open)
 }
 update()
 return update
}

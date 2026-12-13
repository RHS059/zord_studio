import {installFalconCollars,updateFalconCollars} from './falcon-collars.js'
import {Group,Vector3,Quaternion,MathUtils,Box3} from 'three'

const TAU=Math.PI*2, $=id=>document.getElementById(id)
const rigFor=new WeakMap()
const channels=[
 {id:'falconLift',keys:/^(Shoulder|Rail)_[LR]$/,a:'Forward',mid:'Down',b:'Raised'},
 {id:'falconFold',keys:/^Fold_[LR]$/,a:'Raptor',mid:'Open',b:'Standing'},
 {id:'falconTips',keys:/^(Sweep|Riser)_[LR]$/,a:'Standing',b:'Folded'},
 {id:'falconBeak',keys:/^Beak$/,a:'Flight',b:'Call'},
 {id:'falconGrip',keys:/^(Talon|Hook|Spur|Heel)_[LR]$/,a:'Open',b:'Closed'}
]

// Load the authored glTF-local transforms once. Each slider interpolates
// a different set of mechanical pivots from the same Blender poses.
export function bindFalcon(assembly,root){
 const body=root.getObjectByName('Falcon')
 installFalconCollars(body)
 const data=body.userData.poses
 const poses=typeof data==='string'?JSON.parse(data):data
 const joints=Object.keys(poses.Flight).map(name=>{
  const o=root.getObjectByName(name)
  if(!o)throw new Error('Missing Falcon pivot '+name)
  const states={}
  for(const [key,pose] of Object.entries(poses)){
   const t=pose[name]||poses.Flight[name]
   states[key]={q:new Quaternion().fromArray(t.q).normalize(),p:new Vector3().fromArray(t.p)}
  }
  return {name,o,states}
 })
 const moves=channels.map(({keys,a,mid,b,id})=>{
  const items=joints.filter(j=>keys.test(j.name))
  // The wing elbow moves from a raised tip through the flat pose and
  // then folds back. Preserve the authored spread pose inside that range.
  const angle=(j,x,y)=>j.states[x].q.angleTo(j.states[y].q)
  const arc=j=>mid?angle(j,a,mid)+angle(j,mid,b):angle(j,a,b)
  const driver=items.sort((j,k)=>arc(k)-arc(j))[0]
  if(!driver||arc(driver)<1e-5)throw new Error('No motion for '+id)
  const left=mid?angle(driver,a,mid):0
  const value=pose=>{
   let distance=angle(driver,a,pose)
   if(mid){
    // Also project nearby off-axis poses such as Swoop to the nearer
    // authored segment. Do not jump to the other side of the hinge.
    const centre=angle(driver,pose,mid),end=angle(driver,pose,b)
    const right=arc(driver)-left
    distance=distance-left<=end-right
     ?MathUtils.clamp((distance*distance-centre*centre+left*left)/(2*left),0,left)
     :left+MathUtils.clamp((centre*centre-end*end+right*right)/(2*right),0,right)
   }
   return MathUtils.clamp(distance/arc(driver),0,1)
  }
  return {id,value,items,a,b,mid,boundary:left/arc(driver)}
 })
 const feet=['Grip_L','Grip_R'].map(name=>root.getObjectByName(name)).filter(Boolean)
 const head=root.getObjectByName('Head')
 const ornaments=joints.filter(j=>/^Tip_[LR]_[1-4]$/.test(j.name))
 if(ornaments.length!==8)throw new Error('Expected eight red Falcon tips')
 const materials=new Map()
 root.traverse(o=>{
  if(o.isMesh){
   if(!materials.has(o.material))materials.set(o.material,{
    color:o.material.color.clone(),emission:o.material.emissiveIntensity,intensity:o.material.envMapIntensity
   })
   if(o.name==='Falcon')throw new Error('Expected a separate Falcon body pivot')
  }
 })
 let dark=false
 function sunlight(eclipse){
  if(eclipse===dark)return
  dark=eclipse
  for(const [m,v] of materials){
   m.color.copy(v.color).multiplyScalar(dark?.065:1)
   m.emissiveIntensity=dark?0:v.emission
   m.envMapIntensity=dark?.085:v.intensity
  }
 }
 function apply(pose,overrides={}){
  for(const j of joints){
   const t=j.states[pose]
   j.o.position.copy(t.p)
   j.o.quaternion.copy(t.q)
  }
  for(const {id,a,b,mid,boundary,items} of moves){
   if(overrides[id]===undefined)continue
   const v=overrides[id]/100
   const start=mid&&v>=boundary?mid:a
   const end=mid&&v<boundary?mid:b
   const u=v<boundary?v/boundary:(v-boundary)/(1-boundary)
   // Extend the tip axle clear of the inner panel before it swivels.
   const extension=id==='falconTips'?Math.min(1,u*4):u
   const turn=id==='falconTips'?Math.max(0,(u-.25)/.75):u
   for(const {states,o} of items){
    o.position.lerpVectors(states[start].p,states[end].p,extension)
    o.quaternion.slerpQuaternions(states[start].q,states[end].q,turn)
   }
  }
  updateFalconCollars(body)
  root.updateMatrixWorld(true)
 }
 // Measure the actual flying figure once. The film uses its span for
 // stable framing across the whole wingbeat, with no frame-to-frame zoom.
 apply('Flight')
 const span=new Box3().setFromObject(root,true).getSize(new Vector3()).x
 // Both wings are mirror-linked. The inner edge of the left outer
 // panel and every attached tip must stay on their own side of the body.
 const outer=root.getObjectByName('Fold_L')
 const inverse=body.matrixWorld.clone(),relative=inverse.clone()
 function clearsCenter(){
  inverse.copy(body.matrixWorld).invert()
  let ok=true
  outer.traverseVisible(o=>{
   if(!o.isMesh||!ok)return
   const pos=o.geometry.attributes.position
   const e=relative.multiplyMatrices(inverse,o.matrixWorld).elements
   for(let i=0;i<pos.count;i++){
    if(e[0]*pos.getX(i)+e[4]*pos.getY(i)+e[8]*pos.getZ(i)+e[12]<.005){ok=false;break}
   }
  })
  return ok
 }
 const rig={apply,root,moves,feet,head,ornaments,body,sunlight,span,clearsCenter}
 rigFor.set(assembly,rig)
 return rig
}

export function falconEditor(change){
 const deck=$('falconDeck'),zoom=$('falconZoom')
 const buttons=[...deck.querySelectorAll('button[data-bird]')]
 const neck=$('falconHead'),menu=$('tipToggle'),parts=$('tipPanel')
 const tipButtons=[...parts.querySelectorAll('[data-tip]')]
 const detached=new Set()
 let name='Raptor',overrides={},rig=null,feet=false,head=false
 function displayTips(){
  for(const part of rig.ornaments)part.o.visible=!detached.has(part.name)
  for(const button of tipButtons){
   const attached=!detached.has(button.dataset.tip)
   button.setAttribute('aria-pressed',String(attached))
   button.title=(attached?'Remove ':'Attach ')+button.getAttribute('aria-label').toLowerCase()
  }
  $('tipCount').textContent=String(8-detached.size)
  $('tipsAll').disabled=detached.size===0
  $('tipsNone').disabled=detached.size===8
 }
 function togglePanel(open){
  parts.hidden=!open
  menu.setAttribute('aria-expanded',String(open))
 }
 menu.onclick=()=>togglePanel(parts.hidden)
 document.addEventListener('pointerdown',e=>{if(!parts.hidden&&!menu.contains(e.target)&&!parts.contains(e.target))togglePanel(false)})
 document.addEventListener('keydown',e=>{if(e.key==='Escape'&&!parts.hidden){togglePanel(false);menu.focus()}})
 for(const b of tipButtons)b.onclick=()=>{
  const k=b.dataset.tip
  if(detached.has(k))detached.delete(k)
  else detached.add(k)
  update(false)
 }
 $('tipsAll').onclick=()=>{detached.clear();update(false)}
 $('tipsNone').onclick=()=>{for(const k of tipButtons)detached.add(k.dataset.tip);update(false)}
 function update(reframe){
  rig.apply(name,overrides)
  displayTips()
  // Ground the lowest talon during grip changes. Flight clears the road.
  let minY=Infinity
  const v=new Vector3()
  rig.root.traverseVisible(o=>{
   if(!o.isMesh)return
   const pos=o.geometry.attributes.position
   for(let j=0;j<pos.count;j++)minY=Math.min(minY,v.fromBufferAttribute(pos,j).applyMatrix4(o.matrixWorld).y)
  })
  rig.body.position.y+=(['Flight','Call','Swoop'].includes(name)?1.8:0)-minY
  rig.root.updateMatrixWorld(true)
  for(const b of buttons)b.setAttribute('aria-pressed',String(name===b.dataset.bird))
  for(const m of rig.moves){
   const input=$(m.id)
   const n=overrides[m.id]??Math.round(m.value(name)*100)
   input.value=n
   input.style.setProperty('--fill',n+'%')
   const label=m.id==='falconBeak'?Math.round(.44*n)+'°':n+'%'
   input.parentElement.querySelector('output').textContent=label
   input.setAttribute('aria-valuetext',label)
  }
  neck.setAttribute('aria-pressed',String(head))
  neck.querySelector('span').textContent=head?'Fit all':'Head'
  zoom.setAttribute('aria-pressed',String(feet))
  zoom.querySelector('span').textContent=feet?'Fit all':'Talons'
  change(reframe)
 }
 function select(next,keep=false){
  if(rig)rig.root.visible=false
  rig=next
  if(!keep){feet=head=false;togglePanel(false)}
  if(!rig)return
  rig.root.visible=true
  rig.sunlight(false)
  update(!keep)
 }
 for(const b of buttons)b.onclick=()=>{
  name=b.dataset.bird;overrides={};feet=head=false;update(true)
 }
 // Measured end stops in degrees at 5% intervals of the swivel travel.
 // Lift the outer shell out of its saddle before turning it across the spars.
 const stops=[124,120,108,100,96,92,76,60,46,36,30,26]
 function coupleWings(id){
  if(!['falconLift','falconFold','falconTips'].includes(id))return
  const move=key=>rig.moves.find(m=>m.id===key)
  const read=key=>overrides[key]??move(key).value(name)*100
  const maxFold=s=>{
   const i=Math.min(stops.length-2,Math.floor(s/5))
   const angle=MathUtils.lerp(stops[i],stops[i+1],Math.min(1,s/5-i))
   return (27+angle)/151*100
  }
  if(read('falconFold')>maxFold(read('falconTips'))+1e-4){
   if(id==='falconFold'){
    let v=Math.floor(read('falconTips'))
    while(v>0&&read('falconFold')>maxFold(v))v--
    overrides.falconTips=v
   }else overrides.falconFold=Math.floor(maxFold(read('falconTips')))
  }
  rig.apply(name,overrides)
  if(rig.clearsCenter())return
  // Move the paired hinge only as far as needed to clear the centerline.
  const key=id==='falconFold'?'falconLift':'falconFold'
  let bad=read(key),good=key==='falconLift'?62:18
  for(let n=0;n<7;n++){
   const v=Math.round((bad+good)/2)
   overrides[key]=v;rig.apply(name,overrides)
   if(rig.clearsCenter())good=v
   else bad=v
  }
  overrides[key]=good
 }
 for(const {id} of channels){
  const input=$(id)
  input.oninput=()=>{overrides[id]=+input.value;coupleWings(id);update(false)}
  input.ondblclick=()=>{delete overrides[id];coupleWings(id);update(false)}
 }
 neck.onclick=()=>{feet=false;head=!head;update(true)}
 zoom.onclick=()=>{head=false;feet=!feet;update(true)}
 return {select,get root(){return rig?.root},get close(){return feet||head},get head(){return head},get stance(){return name},
   traverse(fn){for(const group of (feet?rig.feet:head?[rig.head]:[rig.root]))group.traverseVisible(fn)}}
}

// The film reuses the actual sixth figure. Only its root changes parent.
// Individual wing panels lag the shoulders and the tail balances the stroke.
export function falcon(scene){
 const mount=new Group()
 mount.position.y=20
 mount.name='Falcon flight path'
 scene.add(mount)
 let active=null
 return (shot,clock,assembly)=>{
  const show=shot?.actor==='Falcon'
  const rig=rigFor.get(assembly)
  if(active&&(!show||active!==rig)){
   active.sunlight(false);active.root.visible=false;active=null
  }
  if(!show)return
  active=rig
  const {root,body}=rig
  if(root.parent!==mount)mount.add(root)
  root.visible=true
  const sun=shot.id==='falcon-sun'
  rig.sunlight(sun)
  rig.apply('Flight')
  for(const ornament of rig.ornaments)ornament.o.visible=true
  const t=shot.elapsed??clock-shot.start
  const u=shot.u??t/shot.duration
  // A short call during the pass uses the same beak pivot as the editor.
  if(!sun){
   const cry=MathUtils.smoothstep(u,.14,.35)*(1-MathUtils.smoothstep(u,.52,.76))
   root.getObjectByName('Beak').rotateX(cry*44*Math.PI/180)
  }
  const phase=sun?TAU*(t/1.31+.477):TAU*(t/1.221+.613)
  // The short, loaded downstroke puts the body into a climb while the
  // tips are still unloading. The recovery stroke takes longer. Keep the
  // skyline relationship continuous over the cut from the eclipse.
  const smooth=MathUtils.smoothstep
  const dive=sun?0:Math.sin(Math.PI*smooth(u,0,.97))
  const bank=sun?0:smooth(u,.11,.48)-1.62*smooth(u,.5,.89)
  const glide=sun?0:smooth(u,.69,.96)
  const power=(sun?.88:1)-.7*glide
  const beat=p=>Math.sin(p-.278*Math.cos(p))
  const drive=beat(phase)*power
  const lag=beat(phase-.81)*power
  const load=beat(phase-1.3)*power
  body.position.x+=sun?0:-.48*bank+.66*glide
  body.position.y+=-.22*lag+.046*Math.cos(2*phase)*power-.77*dive+.36*glide
  body.position.z+=sun?-.82*(1-u):-.36*dive+1.6*glide
  body.rotateX((sun?0:.064*Math.sin(TAU*u)-.115*glide)+.038*Math.cos(phase)*power)
  body.rotateZ(-.184*bank)
  root.getObjectByName('Head')?.rotateX(-.043*Math.cos(phase)*power+.079*glide)
  root.getObjectByName('Tail')?.rotateX(.088*load+.095*glide)
  for(const key of ['L','R']){
   const s=key==='L'?1:-1
   const wing=root.getObjectByName('Shoulder_'+key)
   wing.rotateZ(s*(.028+.386*drive+.065*glide)+.044*bank)
   wing.rotateY(s*(.034*Math.cos(phase)*power-.085*glide))
   root.getObjectByName('Fold_'+key)?.rotateZ(s*(-.032+.234*lag-.056*glide))
   root.getObjectByName('Hip_'+key)?.rotateX(.098*load+.12)
  }
  updateFalconCollars(body)
  root.updateMatrixWorld(true)
  return rig.span
 }
}

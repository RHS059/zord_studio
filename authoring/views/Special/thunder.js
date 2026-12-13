// Two independent conversion paths. Y is vertical and +Z is forward.
// Each shell follows its own wrist, knee, chest or head. All scales stay fixed.
export default function build(ctx,t,id){
 const {THREE:T,root,red,green,rad,ease,mix,sides,silver,gold,V,Q}=ctx
 const v=(x=0,y=0,z=0)=>new V(x,y,z)
 const q=(x=0,y=0,z=0)=>new Q().setFromEuler(new T.Euler(x*rad,y*rad,z*rad,'YXZ'))
 const jade=0x008369,pearl=0xd8dfe7,ruby=0xca1933
 const d=id===4
 const cache=ctx.thunderCache??=(new Map())
 // The individual animal poses supply the folded ankle, neck and tail tracks.
 const lion=red('Lion'),F=red('Firebird'),C=red('Lion_•_Crown')
 if(!cache.has('from')){
   const poses=new Map()
   red.pose(0)
   for(const key of ['Unicorn','Griffin','Lion','Firebird'])red(key).traverse(o=>{
      if(!o.isMesh)poses.set(o,[o.position.clone(),o.quaternion.clone()])
   })
   cache.set('from',poses)
 }
 const from=cache.get('from')
 red.pose(12)
 const stage=ease(t,.02,.38)
 for(const [o,[a,b]] of from){o.position.lerp(a,1-stage);o.quaternion.slerp(b,1-stage)}
 root.add(lion,F)
 // Precompute the changing armor finish once per material category.
 const paint=[]
 const coat=(o,colors)=>{
   if(!o)return
   o.traverse(m=>{
     if(!m.isMesh)return
     const material=m.material
     const hue=colors[material.name.split(' • ')[0]]
     if(!hue)return
     const key=material.uuid+hue
     if(!cache.has(key)){
       const copy=material.clone()
       copy.map=null;copy.color.setHex(hue)
       copy.metalness=.44;copy.roughness=.33;cache.set(key,copy)
     }
     paint.push([m,material]);m.material=cache.get(key)
   })
 }
 // Undo exactly once. Replaying the Lion sibling restore after Grave
 // has reparented the forepaws would insert the same children twice.
 ctx.undoThunder=()=>{
   ctx.undoThunder=undefined
   for(let j=paint.length;j--;){const [m,orig]=paint[j];m.material=orig}
 }
 function descend(o,start,end,p,a=new Q(),b=new Q(),fromY=0){
    o.position.copy(start).lerp(end,p);o.position.y+=fromY*Math.sin(Math.PI*p)
    o.quaternion.copy(a).slerp(b,p)
 }
 // The crown and paired units stay parented to the Lion. A world-space
 // approach avoids inheriting the back-plate flip once they release.
 function free(o,end,p,B,h=0){
   const launch=d?q(-90,180):q(-90)
   let start,A
   {
     start=from.get(o)[0].clone().applyQuaternion(launch).add(d?v(0,2.283,-10.1):v(0,1.137,6.59))
     // Each crown begins on the shoulder shell and comes straight
     // off its seat before the Lion can roll over.
     if(o===C){
       const release=d?.942*ease(t,.238,.326):.75*ease(t,.156,.262)
       start.y+=d?.203:0;start.z+=(d?1:-1)*((d?.298:.466)+release)
     }
     if(o.name.includes('Gauntlet')){
       start.x+=.196*Math.sign(start.x)
       start.y-=d?.3982:.354
     }
     if(o.name.includes('Paw_'))start.x+=(d?.043:.111)*Math.sign(start.x)
     if(o.name.includes('Chin'))start.z+=.149
     A=launch.multiply(from.get(o)[1])
     // The Dragon host takes each shoulder with its armoured face out.
     if(d&&o.name.includes('Paw_'))A.multiply(q(0,180))
   }
   descend(o,start,end,p,A,B,h)
   const inv=lion.quaternion.clone().invert()
   o.position.sub(lion.position).applyQuaternion(inv)
   o.quaternion.premultiply(inv)
 }
 const jet=0x10131c,matte=0x27313e,brass=0xfcbd34,ice=0xf3f6fc
 // Divide the actual Lion breast on the sagittal seam. Preserve UVs,
 // material slots, bevel normals and all triangles, clipping only the
 // faces that cross the seam.
 function divide(){
   let pair=cache.get('legs')
   if(!pair){
     const meshes=lion.children.filter(m=>m.isMesh)
     const halves=[]
     for(const side of [-1,1]){
       const half=new T.Group()
       half.name='Lion • haunch '+side
       for(const mesh of meshes){
         const g=mesh.geometry,attributes=Object.keys(g.attributes)
         const counts=attributes.map(k=>g.attributes[k].itemSize)
         const arrays=attributes.map(()=>[])
         const xs=g.attributes.position
         const count=g.index?g.index.count:xs.count
         for(let i=0;i<count;i+=3){
           const tri=[0,1,2].map(j=>g.index?g.index.getX(i+j):i+j)
           const poly=[]
           for(let j=0;j<3;j++){
             const a=tri[j],b=tri[(j+1)%3]
             const x=side*xs.getX(a),y=side*xs.getX(b)
             if(x>=0)poly.push([a,a,0])
             if(x*y<0)poly.push([a,b,x/(x-y)])
           }
           for(let h=1;h+1<poly.length;h++){
             for(const [a,b,l] of [poly[0],poly[h],poly[h+1]]){
               for(let j=0;j<attributes.length;j++){
                 const attr=g.attributes[attributes[j]]
                 for(let k=0;k<counts[j];k++)arrays[j].push(mix(attr.getComponent(a,k),attr.getComponent(b,k),l))
               }
             }
           }
         }
         if(!arrays[0].length)continue
         const shape=new T.BufferGeometry()
         for(let i=0;i<attributes.length;i++)shape.setAttribute(attributes[i],new T.Float32BufferAttribute(arrays[i],counts[i]))
         const slice=new T.Mesh(shape,mesh.material)
         slice.name=mesh.name+' hemisphere '+side
         slice.castShadow=slice.receiveShadow=true
         half.add(slice)
       }
       halves.push(half)
     }
     pair={halves,meshes}
     cache.set('legs',pair)
   }
   const order=lion.children.slice(),restore=ctx.undoThunder
   ctx.undoThunder=()=>{
     restore()
     for(const m of pair.meshes)lion.add(m)
     lion.children.splice(0,lion.children.length,...order)
   }
   for(const m of pair.meshes)m.removeFromParent()
   root.add(...pair.halves)
   return pair.halves
 }
 if(d){
   const rise=ease(t,.03,.39),dock=ease(t,.44,.63),stageY=4.74*rise-1.983*dock
   // Retain the Dragon's silver breast, leg chain and articulated tail.
   // The original folded-hand animation retracts both arms into their wells.
   const arm=ease(t,.09,.407)
   green.pose(2.61+2.24*arm)
   const tracks=[]
   for(const [,k] of sides)green('Carriage_'+k).traverse(o=>{if(!o.isMesh)tracks.push([o,o.position.clone(),o.quaternion.clone()])})
   for(const [,k] of sides){const o=green('Runner_'+k);tracks.push([o,o.position.clone(),o.quaternion.clone()])}
   green.pose(0)
   for(const [o,p,r] of tracks){o.position.copy(p);o.quaternion.copy(r)}
   const body=green('Pelvis')
   root.add(body);body.position.y+=stageY
   // Lift the jaw before the lip clears each shoulder. The wrist needs
   // the full forward stroke until both folded fists are in their wells.
   green('Breast').position.z+=2.68*ease(t,.004,.13)-2.644*ease(t,.37,.534)
   green('Jaw').rotation.x=mix(9,90,ease(t,.091,.28))*rad
   const reveal=ease(t,.117,.369),foldHead=ease(t,.036,.335)
   green('Breast').position.y+=.139*(ease(t,.002,.034)-ease(t,.074,.143))-.213*reveal
   green('Head').position.y+=.356*ease(t,.002,.034)+.149*reveal
   green('Head').position.z+=.38*reveal
   green('Crown').position.z-=.38*reveal
   green('Crown').position.y+=.239*reveal
   green('Crown').rotation.x=-173*rad*foldHead
   green('Crest').rotation.x=73*rad*ease(t,.132,.349)
   for(let [s,k] of sides){
     coat(green('Mantle_'+k),{gold:pearl,palegold:silver,brass:0x30343a})
     const leg=green('ShoeLink_'+k)
     leg.rotation.x=130.1*rad*ease(t,.127,.41)
     const boot=red(s<0?'Unicorn':'Griffin')
     root.add(boot)
     boot.position.set(s*mix(6.12,1.62,ease(t,.255,.44)),.92,mix(1.07,.4,ease(t,.29,.44)))
     // One split-foot socket turns outward as the soles take the load.
     // Turn the whole pair around the hip pin. Both shoes remain flat.
     const hip=green('Hip_'+k),bearing=hip.getWorldPosition(v())
     const step=s*(s<0?9:3)*rad*ease(t,.653,.921)
     const a=q(0,step/rad)
     hip.quaternion.premultiply(a)
     boot.quaternion.copy(a)
     boot.position.sub(bearing).applyQuaternion(a).add(bearing)
     coat(boot,{blue:jade,teal:0x14a478,yellow:0x036e59,navy:0x062a2c})
     // The paired heads form the twin gold reliefs on the jade greaves.
     const brow=boot.getObjectByName(boot.name+'_•_level_head')
     if(brow)coat(brow,{blue:brass,yellow:brass,teal:brass,palegold:ice})

   }
   coat(green('Breast'),{green:jet,gold:0xe89b2c,brass:0x785126})
   coat(green('Jaw'),{ruby:jet,steel:0xc71b2e,green:jade})
   // Heavy Lion shell clasps the back. The Firebird fans above the tail.
   // Tint only the tail castings, leaving the pivots and tip intact.
   const fan=ease(t,.497,.929)
   for(let j=1;j<=5;j++){
     const seg=green('Tail_0'+j)
     if(j>=3)seg.rotateY(-rad*[0,0,0,11,16,10][j]*fan)
     for(const plate of seg.children)if(plate.isMesh)coat(plate,{silver:j%2?0x007058:0x08a882,steel:0x007251})
   }
   // The Lion starts beside the Dragon.
   // The head, paws and wrists bear on the Lion until their own release.
   const snap=ease(t,.283,.617),plume=ease(t,.48,.74)
   descend(lion,v(0,2.482,-10.1),v(0,9.91,-1.58),snap,q(-90,180),q(0,180),3.18)
   // Bring the Firebird against the Lion casting. Its folded prow
   // seats directly on the center of Falcon’s receiver.
   descend(F,v(0,10.4,-13.35),v(0,9.7,-3.889),plume,q(90),q(),1.4)
   for(const [s,k]of sides){
     const wing=red('Firebird_•_wing_•_'+(s<0?'port':'starboard'))
     const tip=red('Firebird_•_primaries_•_'+(s<0?'port':'starboard'))
     wing.quaternion.copy(q(0,91*s,32*s));tip.quaternion.copy(q(0,0,11*s))
     const P=red('Lion_•_Paw_'+(-s)),G=red('Lion_•_Gauntlet_'+(-s))
     const pf=ease(t,.134,.606),gf=ease(t,.284,.685)
     const x=s*3.127
     free(P,v(x,8.93,.156),pf,q(0,180,-6*s),5.75)
     P.position.add(v(s*4.955,0,0).applyQuaternion(lion.quaternion.clone().invert()).multiplyScalar(Math.sin(Math.PI*pf)))
     free(G,v(x,8.463-(s<0?.204:0)*ease(t,.711,.933),.156),gf,q(29+(s<0?25:6)*ease(t,.711,.933),180,-5*s),.96)
     G.position.add(v(s*3.826,-.33,-.91).applyQuaternion(lion.quaternion.clone().invert()).multiplyScalar(Math.sin(Math.PI*gf)))
     G.position.add(v(0,-.24*(ease(t,.563,.646)-ease(t,.666,.703)),0).applyQuaternion(lion.quaternion.clone().invert()))
     coat(G,{black:jade,red:gold,pyrite:gold,silver:gold})
     const wrist=G.children.find(o=>o.name.startsWith('Wrist_'))
     wrist.rotateY(-s*rad*68*ease(t,.583,.868))
     coat(wrist,{black:0x232934,dark:0x334156,silver:0x676668,pyrite:0x444d58})
     coat(P,{black:pearl,gold:jet,red:ruby,orange:brass,pyrite:jet,silver:pearl})
   }
   const crown=ease(t,.441,.812)
   free(C,v(0,12.333,.713),crown,q(),10.68)
   const crownZ=-4.11*Math.sin(Math.PI*crown)-.63*(ease(t,.45,.51)-ease(t,.523,.56))
   const frontZ=.713-(-10.1+1.28+1.24)
   C.position.add(v(0,0,mix(crownZ,frontZ*(1-crown),ease(t,.662,.764))).applyQuaternion(lion.quaternion.clone().invert()))
   coat(C,{emerald:jade,gold:brass,pyrite:jet,palegold:brass})
 }else{
   const rise=ease(t,.238,.582),belt=ease(t,.582,.81),arms=ease(t,.32,.696),helm=ease(t,.405,.883)
   const seat=ease(t,.19,.527)
   const by=7.276+4.21*(1-rise)
   // The chin spike and the Lion toes need an actual seat. Machine a
   // continuous open slot into each red placeholder, retaining the donor
   // extents, material and contact datum throughout the whole sequence.
   function slot(source,name,foot){
     if(!cache.has(name)){
       const m=source.clone()
       source.geometry.computeBoundingBox()
       const size=source.geometry.boundingBox.getSize(v())
       const x=size.x/2,y=foot?size.z/4:size.y/2,z=foot?size.y/2:size.z/2
       const b=foot?.356:.34,h=foot?.313:.4
       const ankle=foot?.065:.37,shoulder=foot?.087:.175
       const rim=[[-x+ankle,-y],[x-ankle,-y],[x,-y+ankle],[x,y-shoulder],[x-shoulder,y],
         [b,y],[b-.085,y-h],[-b+.085,y-h],[-b,y],[-x+shoulder,y],[-x,y-shoulder],[-x,-y+ankle]]
       const shape=new T.Shape(rim.map(([u,w])=>new T.Vector2(u,w)))
       m.geometry=new T.ExtrudeGeometry(shape,{depth:2*z,bevelEnabled:false})
       m.geometry.translate(0,0,-z)
       m.name=name
       cache.set(name,{m,y})
     }
     const o=cache.get(name)
     root.add(o.m)
     return o
   }
   const {m:core}=slot(green('Dino_Red'),'Dino_Red',false)
   core.position.set(0,by,.18)
   core.quaternion.identity()
   const block=green('Dino_Red_Head')
   // The original Lion used extra transition pieces. Seat the paws,
   // gloves and both parts of its head directly on the bare casting
   // until they unlock. Local-space offsets stay on the launch frame.
   const unlock=1-ease(t,0,.038)
   const halves=divide()
   descend(lion,v(0,1.597,6.59),v(0,4.108,-.715),seat,q(-90),q(),3.28)
   for(const [s,k] of sides){
     const half=halves[s<0?0:1]
     half.position.copy(lion.position)
     half.position.x=s*(.003+1.082*Math.sin(Math.PI*seat))
     half.quaternion.copy(lion.quaternion)
     const P=red('Lion_•_Paw_'+s),G=red('Lion_•_Gauntlet_'+s)
     const paw=ease(t,.026,.409),handTime=ease(t,.19,.811)
     free(P,v(1.133*s,2.847,.01),paw,q(180,0,-11.6*s),1.92)
     P.position.add(v(s*2.18*Math.sin(Math.PI*paw)*(1-ease(paw,.71,.965)),0,0).applyQuaternion(lion.quaternion.clone().invert()))
     P.position.addScaledVector(v(-.1254*s,.0157,.03135),unlock)
     // One red head block separates down the mid-plane. The two halves
     // open out behind the haunches and plant under their own paws.
     const {m,y}=slot(block,'Tyrannosaurus '+k+' foot',true)
     m.position.set(s*(y+.001+3.4*ease(t,0,.119)-2.337*ease(t,.216,.345)),
       mix(11.486+2.105+1.192+.002,y,ease(t,.113,.246)),.18-4.4*ease(t,0,.14)+4.663*ease(t,.171,.356))
     m.quaternion.copy(q(-90,90*s)).slerp(q(),ease(t,.04,.16))
     // Keep both forepaws with their native wrist and individual fingers.
     // The Unicorn and Griffin each turn over to receive a Lion glove.
     const boot=red(s<0?'Unicorn':'Griffin')
     root.add(boot)
     descend(boot,v(s*6.67,.92,-.31),v(s*2.66,8.793,0),arms,q(),q(0,0,-s*180),2.36)
     boot.position.x+=s*1.59*Math.sin(Math.PI*arms)
     const trim=s<0?0x15439e:0xf7af17
     coat(boot,{black:trim,dark:s<0?0x10296b:0xac590d})
     coat(G,{black:trim,silver:gold,rubber:matte})
     coat(G.children.find(o=>o.name.startsWith('Wrist_')),{black:jet,dark:matte,silver})
     coat(m,{red:jet})
     free(G,v(s*2.66,5.551,.118),handTime,q(-24),1.22)
     G.position.add(v(s*3.21*Math.sin(Math.PI*handTime)*(1-ease(handTime,.85,.975)),-1.55*Math.sin(Math.PI*handTime),0).applyQuaternion(lion.quaternion.clone().invert()))
     G.position.addScaledVector(v(.0386*s,0,.1468),unlock)
   }
   descend(F,v(0,8.39,10.84),v(0,7.819,2.951),belt,q(90),q(0,180),1.433)
   for(const [s,key] of [[-1,'port'],[1,'starboard']]){
     red('Firebird_•_wing_•_'+key).quaternion.copy(q(0,s*91*(1-ease(t,.246,.622)),0))
     red('Firebird_•_primaries_•_'+key).rotation.y=s*88*rad*(1-ease(t,.407,.743))
   }
   const chin=red('Lion_•_Chin')
   const jaw=ease(t,.394,.85)
   free(chin,v(0,9.835,.288),jaw,q(),5.39)
   chin.position.add(v(0,0,1.35*Math.sin(Math.PI*jaw)).applyQuaternion(lion.quaternion.clone().invert()))
   chin.position.addScaledVector(v(0,.24,.15),unlock)
   free(C,v(0,10.795,.004),helm,q(),7.86)
   const front=1.31*Math.sin(Math.PI*helm)
   const headZ=.004-(6.59-1.28-1.216)
   C.position.add(v(0,0,mix(front,headZ*(1-helm),ease(t,.696,.821))).applyQuaternion(lion.quaternion.clone().invert()))
   C.position.y-=.189*unlock
   C.quaternion.copy(q(90,0,180)).slerp(q(),ease(t,.405,.739)).premultiply(lion.quaternion.clone().invert())
 }
}

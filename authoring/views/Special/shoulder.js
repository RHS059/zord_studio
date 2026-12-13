// The two articulated soles carry matching halves of the snow-white
// sleeve. Their seams meet at the middle of the recessed ruby emblem.
const soles=new WeakMap()
function armor({THREE:T,root},side){
 let pair=soles.get(root)
 if(!pair){pair={};soles.set(root,pair)}
 if(pair[side])return pair[side]
 const group=new T.Group()
 group.name='Tiger • '+(side<0?'R':'L')+' heel shield'
 const colors={white:0xf0f2f2,shade:0xbcc3cb,black:0x101421,dark:0x292e40,gold:0xe9ae44,red:0xba1728,ruby:0xf82341}
 const mats={}
 for(const [name,color] of Object.entries(colors)){
  const m=new T.MeshStandardMaterial({color,metalness:name==='gold'?.72:.38,roughness:.32,side:T.DoubleSide})
  if(name==='ruby'){m.emissive.setHex(0xde122b);m.emissiveIntensity=.63}
  mats[name]=m
 }
 // Each concentric band is a separate rigid casting. Their common
 // frame is the sole, so a reverse seek folds each back into the shoe.
 const sleeve=new T.Group(),cuff=new T.Group()
 sleeve.name=group.name+' • inner cuff'
 cuff.name=group.name+' • outer cuff'
 let field={}
 function cast(part){
  for(const [k,v]of Object.entries(field)){
   const g=new T.BufferGeometry()
   g.setAttribute('position',new T.Float32BufferAttribute(v,3))
   if(side<0)g.scale(-1,1,1)
   g.computeVertexNormals()
   const o=new T.Mesh(g,mats[k]);o.name=part.name+' '+k;o.castShadow=true;o.receiveShadow=true
   part.add(o)
  }
  field={}
 }
 function panel(c,v0,v1,v2,v3){
  const out=field[c]??=[]
  out.push(...v0,...v1,...v2,...v0,...v2,...v3)
 }
 function strip(c,A,B){for(let j=1;j<A.length;j++)panel(c,A[j-1],A[j],B[j],B[j-1])}
 const plane=(depth,width,h,bevel,margin=.003,round=false)=>{
  // Small bevels at all four corners leave the knuckle castings inside.
  const W=width,H=h,B=bevel
  const edge=[[margin,H],[W*.46,H],[W-B,H],[W-B*.44,H-.38*B],[W,H-B],
   [W,.43*H],[W,0],[W,-.43*H],[W,-H+B],[W-.44*B,-H+.38*B],[W-B,-H],[W*.46,-H],[.003,-H]]
  // Subdivide only where the flat outline meets the round face.
  return (round?edge:[0,2,3,4,8,9,10,12].map(i=>edge[i])).map(([x,y])=>[x,3.838+y,depth])
 }
 // Join closed, stepped shells. Their lower halves meet on the
 // centerline, while the upper slot accepts the full width of the tail.
 function shell(rings){
  let previous
  for(const [name,z,w,h,b,iw,ih,ib=b]of rings){
   const face=plane(z,w,h,b,.217),inside=plane(z,iw,ih,ib,.217)
   if(previous){
    strip(name,previous.face,face)
    strip('black',inside,previous.inside)
    for(const j of [0,face.length-1])panel('dark',previous.face[j],previous.inside[j],inside[j],face[j])
   }else strip('shade',inside,face)
   previous={face,inside}
  }
  strip('dark',previous.face,previous.inside)
  const [,z,w,h,b]=rings.at(-1)
  return plane(z,w,h,b,.217,true)
 }
 // Line the tail recess under the gold ridge. The lower edge of
 // each moving liner passes inside its neighbor on a separate plane.
 function groove(z0,z1,w,y,lip){
  const a=(x,h,z)=>[x,h,z]
  panel('dark',a(.003,y,z0),a(w,y,z0),a(w,y,z1),a(.003,y,z1))
  panel('black',a(w,y,z0),a(w,lip,z0),a(w,lip,z1),a(w,y,z1))
  panel('black',a(w,lip,z0),a(.217,lip,z0),a(.217,lip,z1),a(w,lip,z1))
 }
 // White heel plate with two recessed ridges at its narrow end.
 shell([
  ['',-3.692,1.59,1.002,.302,1.421,.62,.081],
  ['white',-3.733,1.63,1.039,.32,1.555,.968],
  ['shade',-3.823,1.661,1.063,.32,1.586,.992],
  ['white',-4.056,1.641,1.054,.32,1.566,.983],
  ['shade',-4.091,1.599,1.016,.32,1.524,.945],
  ['black',-4.134,1.495,.926,.245,1.437,.866],
  ['white',-5.20,1.486,.92,.22,1.421,.845],
  ['dark',-5.242,1.47,.898,.22,1.421,.845],
  ['gold',-5.304,1.47,.898,.22,1.421,.845],
  ['dark',-5.345,1.486,.92,.22,1.421,.845],
  ['white',-6.016,1.46,.917,.185,1.385,.846]
 ])
 // Enamel arrow revealed as the two nested shoes travel forward.
 for(const [c,h]of [['black',.298],['red',.111]]){
  const edge=(z,y)=>[1.495+(z+4.134)*.00844+(c==='red'?.005:.002),3.853+y,z]
  panel(c,edge(-4.164,h),edge(-5.138,h*.48),edge(-5.138,-h*.48),edge(-4.38,-h))
 }
 // Close the daylight through the open ankle frames. Each shield
 // travels on the heel and fits between the original white side rails.
 let prior
 for(const [color,z,w,bottom,top]of [
  ['dark',-2.553,.46,4.325,4.396],['dark',-2.63,.521,4.323,4.464],
  ['shade',-2.7,.521,4.323,4.492],['white',-2.982,.521,4.323,4.492],
  ['dark',-3.012,.521,4.323,4.454],['black',-3.103,.521,4.323,4.454],
  ['shade',-3.134,.521,4.323,4.492],['white',-3.688,.521,4.323,4.492]
 ]){
  const ledge=[[.877-w,bottom,z],[.877-w,top,z],[.877+w,top,z],[.877+w,bottom,z]]
  if(!prior)panel('dark',...ledge)
  else strip(color,[...prior,prior[0]],[...ledge,ledge[0]])
  prior=ledge
 }
 panel('dark',...prior)
 cast(group)
 shell([
  ['',-4.21,1.613,1.033,.22,1.51,.941,.2],
  ['shade',-4.26,1.628,1.046,.22,1.51,.941,.2],
  ['gold',-4.333,1.628,1.046,.22,1.51,.941,.2],
  ['black',-4.391,1.596,1.02,.22,1.51,.941,.2],
  ...[0,1,2].flatMap(i=>[
   ['dark',-4.51-i*.238,1.596,1.02,.22,1.51,.941,.2],
   ['black',-4.55-i*.238,1.569,.992,.22,1.51,.941,.2],
   ['black',-4.59-i*.238,1.569,.992,.22,1.51,.941,.2],
   ['shade',-4.622-i*.238,1.596,1.02,.22,1.51,.941,.2],
  ]),
  ['dark',-6.046,1.596,1.02,.22,1.51,.941,.2]
 ])
 groove(-4.211,-6.045,.212,4.47,4.8)
 cast(sleeve)
 // The two front halves hold the crimson medallion in a gold bezel.
 let last=shell([
  ['',-4.51,1.668,1.086,.235,1.603,1.027,.208],
  ['dark',-4.582,1.714,1.136,.25,1.603,1.027,.208],
  ['red',-4.69,1.714,1.136,.25,1.603,1.027,.208],
  ['black',-4.764,1.678,1.102,.25,1.603,1.027,.208],
  ['white',-5.825,1.678,1.102,.25,1.603,1.027,.208],
  ['shade',-5.894,1.723,1.154,.25,1.603,1.027,.208],
  ['black',-5.962,1.723,1.154,.25,1.603,1.027,.208],
  ['gold',-6.079,1.723,1.154,.25,1.603,1.027,.208]
 ])
 for(const y of [.31,.014,-.28]){
  const x=1.68
  panel('black',[x,3.838+y,-4.802],[x,3.915+y,-5.697],[x,3.798+y,-5.422],[x,3.7+y,-4.802])
 }
 for(const [name,d,w,h,b]of [
  ['white',-6.28,1.509,1.048,.385],['shade',-6.465,1.24,.943,.401],
  ['black',-6.549,1.005,.906,.413]]){
   const next=plane(d,w,h,b,.003,true);strip(name,last,next);last=next
 }
 for(const [name,z,r] of [['dark',-6.599,.895],['gold',-6.642,.863],['black',-6.669,.809],
  ['red',-6.707,.771],['ruby',-6.723,.702],['black',-6.687,.672],['dark',-6.359,.584],
  ['shade',-6.322,.557],['dark',-6.295,.483],['black',-6.211,.422],['gold',-6.237,.329],
  ['black',-6.249,.294],['black',-6.168,.181],['ruby',-6.181,.115],['red',-6.158,.0001]]){
  const next=Array.from({length:13},(_,i)=>[.003+Math.sin(Math.PI*i/12)*r,3.838+Math.cos(Math.PI*i/12)*r,z])
  strip(name,last,next);last=next
 }
 groove(-4.511,-6.078,.204,4.565,4.899)
 cast(cuff)
 group.add(sleeve,cuff)
 return pair[side]={group,sleeve,cuff}
}
// White Tiger's hindquarters become the projecting end, with the tail
// riding above the two white armor channels and the head above the yoke.
export default function shoulder(ctx,t,id){
 const {root,tiger,rail,dino,dragon,rad,ease,mix,sides,silver,gold,V,Q}=ctx
 const battle=id===3
 if(battle){dragon(t/.7,false,new V(0,-.018*ease(t,.42,.65),0));dino(t/.72,'battle')}else dino(t/.64,'host')
 tiger.pose()
 const body=tiger('Tiger')
 root.add(body)
 // Work in the original standing frame. Keep every piece at its full
 // authored scale and derive offsets from the bind pose on each seek.
 const X=new V(1,0,0),Y=new V(0,1,0)
 const rx=a=>new Q().setFromAxisAngle(X,rad*a),ry=a=>new Q().setFromAxisAngle(Y,rad*a)
 function anchor(name){
  const o=tiger(name),p=o.getWorldPosition(new V()),q=o.getWorldQuaternion(new Q())
  return (x,y,z,turn)=>{
   o.parent.updateWorldMatrix(true,false)
   o.position.copy(o.parent.worldToLocal(p.clone().add(new V(x,y,z))))
   o.quaternion.copy(o.parent.getWorldQuaternion(new Q()).invert()).multiply(turn).multiply(q)
  }
 }
 const tail=anchor('Gold_tail'),head=anchor('Tiger_Head')
 const lift=ease(t,.04,.265),reverse=ease(t,.18,.51),seat=ease(t,.83,1),join=ease(t,.58,.865)
 const height=battle?7.81:7.05,x=battle?-5.06:-4.48
 const turn=ry(180*reverse).multiply(rx(6.20615*(1-lift)))
 const origin=new V(mix(-16.06,x,join),(height-2.24465+.61+1.8)*lift-1.8*seat+.54186*(1-lift),3.3*join)
 const world=(x,y,z)=>new V(x,y,z).applyQuaternion(turn).add(origin).toArray()
 const move=(n,d,p,c)=>{const obj=rail('Tiger • '+n,d,world(...p),c);obj.quaternion.copy(turn);return obj}
 const liftHead=ease(t,.13,.27),crest=ease(t,.28,.58),lower=ease(t,.62,.768)
 const pull=ease(t,.06,.14)
 head(0,3.18*liftHead-1.0015*lower,.76*pull-3.29*crest,ry(-180*ease(t,.22,.47)))
 tiger('Tiger_Mandible').rotateX(-5*rad*ease(t,.08,.29))
 const tailRise=ease(t,.27,.47)
 for(const [s,k]of sides){
  const pod=anchor('Pauldron_'+k),heel=anchor('Ankle_'+k)
  const fold=ease(t,.23,.49)
  tiger('Shoulder_'+k).rotateX(88*rad*fold)
  tiger('Elbow_'+k).rotateX(15*rad*fold)
  tiger('Shoulder_'+k).quaternion.premultiply(ry(-s*5.45*fold))
  tiger('Shoulder_'+k).position.x+=s*.028*fold
  const open=ease(t,.08,.23),glide=ease(t,.31,.64),close=ease(t,.655,.784)
  // Quarter-turn the towers along the flanks. Their red discs face
  // outward and the former vertical stripe now follows the gold ridge.
  pod(s*(2.23*open-2.1348*close),-.042*glide,-4.846*glide,rx(-90*glide))
  // Unfold each ankle through its own sweep before it meets the shin.
  const extend=ease(t,.14,.265),unfold=ease(t,.228,.50),shut=ease(t,.51,.622)
  const heelTravel=-1.12*extend+.648*shut
  heel(0,.548*unfold,heelTravel,rx(90*unfold))
  // The matching runner shoes close over the lifted tail ridge.
  move(k+' crest runner',[.442,.232,.188],[s*(.234+.241*(1-ease(t,.47,.59))),4.986,-1.831],silver)
  move(k+' shin liner',[.98,.145,.566],[s*.877,4.274,-2.266])
  const {group:cover,sleeve,cuff}=armor(ctx,s)
  // Release the inner layer first, then the engraved outer collar.
  // At full travel each still rides on a lip of the previous layer.
  sleeve.position.z=-1.522*ease(t,.546,.725)
  cuff.position.z=sleeve.position.z-1.31*ease(t,.674,.811)
  root.add(cover)
  const swivel=rx(90*(unfold-1))
  const axle=new V(0,3.798,-2.752)
  const track=new V(0,3.25+.548*unfold,-2.28+heelTravel)
  cover.position.copy(track.sub(axle.applyQuaternion(swivel))).applyQuaternion(turn).add(origin)
  cover.quaternion.copy(turn).multiply(swivel)
 }
 tail(0,.969*tailRise,.12*tailRise,rx(-3.6*tailRise))
 body.position.applyQuaternion(turn).add(origin)
 body.quaternion.premultiply(turn)
 // The mount travels with the original black placeholder block.
 const block=root.getObjectByName('Dino_Black_R')
 const a=block.position.x,b=block.position.z,dx=(battle?-2.245:-2.034)
 rail('Tiger • shoulder base',[1.29,.253,1.65],[a,height+.1265,b],silver)
 rail('Tiger • right shoulder',[1.924-dx,.357,2.82],[a+dx*.5-.755,height+.4315,b+.11])
 rail('Tiger • yellow stripe',[.60-dx,.084,.033],[a+dx*.5-.341,height+.434,b+1.5365],gold)
 // Cantilevered lower armor ties the sternum and the shin bearing to
 // the same rigid shoe, with a dark reveal under each white cheek.
 move('keel',[2.826,.325,3.364],[0,2.4076,.58])
 move('belly plate',[2.42,.162,2.731],[0,2.1641,.344],silver)
 move('lower bezel',[2.225,.071,2.492],[0,2.0476,.283],gold)
}

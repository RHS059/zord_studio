import {Vector3 as V,Quaternion,OrthographicCamera,Scene,Mesh,PlaneGeometry,WebGLRenderTarget,ShaderMaterial,Vector2,SRGBColorSpace,HemisphereLight,DirectionalLight} from 'three'

// Isolate the two original, independently articulated parts. The hidden
// forearm and wrist collar remain in all exports and triangle counts.
export function handInspector(camera,controls,redraw){
 const $=id=>document.getElementById(id)
 const bar=$('handViews'),seat=$('seat'),tool=$('seatTool'),ghost=$('ghost')
 const fitButton=bar.querySelector('[data-view=fit]')
 let rig=null,side='',wrist=null,helmet=null,view='',working=false,xray=true
 const hidden=new Map(),lens=new OrthographicCamera(-1,1,1,-1,.001,350)
 const q=new Quaternion(),v=new V()
 function mark(){
  for(const b of bar.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',String(b===fitButton?working:b.dataset.view===view))
  ghost.setAttribute('aria-pressed',String(xray))
  seat.setAttribute('aria-valuetext',seat.value+'% seated')
  seat.style.setProperty('--travel',seat.value+'%')
 }
 function restore(){
  for(const [o,mask] of hidden)o.layers.mask=mask
  hidden.clear()
 }
 function leave(){
  if(!rig)return
  restore();bar.hidden=tool.hidden=true;working=false
  rig=wrist=helmet=null;side=view=''
 }
 function isolate(next,which){
  restore()
  rig=next;side=which
  wrist=rig.getObjectByName('Wrist_'+side)??rig.getObjectByName(side==='R'?'Ape_glove':'Wolf_glove')
  helmet=rig.getObjectByName('Helmet_carrier_'+side)
  fitButton.hidden=!helmet
  if(!wrist)throw new Error('Missing wrist for '+side)
  rig.traverse(o=>{
   if(!o.isMesh)return
   hidden.set(o,o.layers.mask)
   o.layers.set(8)
  })
  wrist.traverse(o=>{if(o.isMesh)o.layers.mask=hidden.get(o)})
  bar.hidden=false
  setWorking(working)
 }
 // A display-only axial extraction. Restore the original transform before
 // accepting edits or exporting. Both the fit and overlay use world matrices.
 function present(draw){
  if(!working||!rig||!helmet)return draw()
  const before=wrist.position.clone()
  const travel=side==='L'?1.58:1.28
  wrist.position.add(new V(0,-travel*(1-Number(seat.value)/100),0).applyQuaternion(wrist.quaternion))
  wrist.updateMatrixWorld(true)
  try{return draw()}finally{wrist.position.copy(before);wrist.updateMatrixWorld(true)}
 }
 function setWorking(active){
  working=active&&!!helmet
  tool.hidden=!working
  if(helmet)helmet.traverse(o=>{if(o.isMesh)o.layers.mask=working?hidden.get(o):1<<8})
  mark()
 }
 function aim(angle){
  view=angle;mark()
  const out=side==='R'||wrist.name==='Wolf_glove'?-1:1
  const dir=(angle==='top'?new V(out*.25,1,.21):
             angle==='palm'?new V(-out,0,0):
             angle==='side'?new V(0,0,1):
             angle==='angle'?new V(out,.21,1):new V(out,0,0))
    .normalize().applyQuaternion(wrist.getWorldQuaternion(q))
  place(dir)
 }
 const current=()=>camera.position.clone().sub(controls.target).normalize()
 function place(dir){
  const stage=$('stage'),width=stage.clientWidth,height=stage.clientHeight
  const t=Math.tan(camera.fov*Math.PI/360)
  const slope=(available,margin)=>1-2*Math.min(.37,Math.max(.045,margin/available))
  const left=t*camera.aspect*slope(width,width<500?49:75)
  const right=t*camera.aspect*slope(width,18)
  const top=t*slope(height,working?108:62),bottom=t*slope(height,20)
  const axis=new V().crossVectors(camera.up,dir).normalize()
  const up=new V().crossVectors(dir,axis)
  const center=wrist.getWorldPosition(new V())
  let r=-Infinity,l=Infinity,u=-Infinity,d=Infinity
  const include=o=>{
   if(!o.isMesh)return
   const points=o.geometry.attributes.position
   for(let i=0;i<points.count;i++){
    v.fromBufferAttribute(points,i).applyMatrix4(o.matrixWorld).sub(center)
    const x=v.dot(axis),y=v.dot(up)
    r=Math.max(r,x);l=Math.min(l,x);u=Math.max(u,y);d=Math.min(d,y)
   }
  }
  present(()=>{if(working)helmet.traverse(include);wrist.traverse(include)})
  const distance=Math.max(.61/t,(r-l)/(left+right),(u-d)/(top+bottom))*1.055
  const aim=center.clone().addScaledVector(axis,.5*(l+r+(left-right)*distance))
                         .addScaledVector(up,.5*(d+u+(bottom-top)*distance))
  const damping=controls.enableDamping
  controls.autoRotate=false;controls.enableDamping=false;controls.update()
  controls.target.copy(aim)
  camera.position.copy(aim).addScaledVector(dir,distance)
  controls.update();controls.enableDamping=damping
  redraw()
 }
 function show(next,which){
  isolate(next,which)
  aim(view||(which==='L'?'angle':'back'))
 }
 function update(next,resize=false){
  if(!rig)return
  if(next!==rig){isolate(next,side);if(view){aim(view);return}}
  if(view||resize)place(current())
  else redraw()
 }

 // Depth-test all head surfaces together before alpha compositing the
 // resulting visible shell over the normal frame. This prevents rear faces,
 // inner hardware and multiple layers of armor from accumulating opacity.
 const pass=new Scene(),copies=new Map()
 const key=new DirectionalLight(0xfff9f4,2.4);key.position.set(4,7,3)
 const rim=new DirectionalLight(0xd0e7ff,1.85);rim.position.set(-3,3,-4)
 pass.add(key,rim,new HemisphereLight(0xf8fbff,0x767883,1.42))
 const target=new WebGLRenderTarget(1,1,{samples:2})
 target.texture.colorSpace=SRGBColorSpace
 const px=new Vector2(),size=new Vector2()
 const overlay=new Scene(),quad=new Mesh(new PlaneGeometry(2,2),new ShaderMaterial({
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  uniforms:{layer:{value:target.texture},px:{value:px}},
  vertexShader:'varying vec2 st;void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`uniform sampler2D layer;uniform vec2 px;varying vec2 st;
  void main(){
   vec4 col=texture2D(layer,st);
   vec2 x=vec2(px.x,0.),y=vec2(0.,px.y);
   float adjacent=min(min(texture2D(layer,st-x).a,texture2D(layer,st+x).a),min(texture2D(layer,st-y).a,texture2D(layer,st+y).a));
   float border=clamp(col.a-adjacent,0.,1.);
   gl_FragColor=vec4(mix(col.rgb,vec3(.035,.85,1.),border),col.a*mix(.73,1.,border));
   #include <colorspace_fragment>
  }`
 }))
 quad.frustumCulled=false;overlay.add(quad)
 function render(renderer,scene){
  if(!rig)return renderer.render(scene,camera)
  const h=camera.position.distanceTo(controls.target)*Math.tan(camera.fov*Math.PI/360)
  lens.left=-h*camera.aspect;lens.right=-lens.left;lens.top=h;lens.bottom=-h
  lens.position.copy(camera.position);lens.quaternion.copy(camera.quaternion)
  lens.layers.mask=camera.layers.mask;lens.updateProjectionMatrix()
  renderer.render(scene,lens)
  if(!working||!xray)return
  for(const c of copies.values())c.visible=false
  pass.environment=scene.environment;pass.environmentIntensity=.85
  helmet.traverseVisible(o=>{
   if(!o.isMesh)return
   let copy=copies.get(o)
   if(!copy){
    copy=new Mesh(o.geometry,o.material);copy.matrixAutoUpdate=false
    copies.set(o,copy);pass.add(copy)
   }
   copy.visible=true;copy.matrix.copy(o.matrixWorld);copy.matrixWorldNeedsUpdate=true
  })
  renderer.getDrawingBufferSize(size);target.setSize(size.x,size.y)
  px.set(1.5/size.x,1.5/size.y)
  const previous=renderer.getRenderTarget(),auto=renderer.autoClear
  try{
   renderer.setRenderTarget(target);renderer.render(pass,lens)
   renderer.setRenderTarget(previous);renderer.autoClear=false
   renderer.render(overlay,lens)
  }finally{renderer.setRenderTarget(previous);renderer.autoClear=auto}
 }
 seat.oninput=()=>{mark();place(current())}
 ghost.onclick=()=>{xray=!xray;mark();redraw()}
 const clear=()=>{if(rig&&view){view='';mark()}}
 controls.addEventListener('start',clear)
 for(const b of bar.querySelectorAll('[data-view]'))b.onclick=()=>{
  if(b===fitButton){
   setWorking(!working);place(current())
  }else aim(b.dataset.view)
 }
 function startup(){
  seat.value=100;xray=true;setWorking(true);aim('back')
 }
 return {show,leave,update,clear,present,render,startup,get active(){return !!rig}}
}

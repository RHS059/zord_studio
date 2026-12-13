import * as T from 'three'

// Look straight up at each sole, then soften two ground-proximity bands.
export function contact(scene,renderer,shadow,resolution=768){
 const extent=12
 const a=new T.WebGLRenderTarget(resolution,resolution)
 const b=new T.WebGLRenderTarget(resolution,resolution,{depthBuffer:false})
 const lens=new T.OrthographicCamera(-extent,extent,extent,-extent,.01,3.9)
 lens.up.set(0,0,1);lens.position.set(0,-.1,0);lens.lookAt(0,1,0)
 const depth=new T.ShaderMaterial({
   side:T.DoubleSide,
   vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'void main(){float h=max(gl_FragCoord.z*3.89-.09,0.); gl_FragColor=vec4(exp(-13.*h),exp(-1.7*h),0.,1.);}'
 })
 const projection=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const filter=new T.ShaderMaterial({
   uniforms:{tex:{value:a.texture},delta:{value:new T.Vector2()}},
   depthTest:false,depthWrite:false,
   vertexShader:'varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}',
   fragmentShader:`varying vec2 uv0; uniform sampler2D tex; uniform vec2 delta;
    void main(){
     vec2 val=vec2(0.);
     float samples=0.;
     for(int i=-7;i<=7;i++){
      float t=float(i);
      float w=exp(-.065*t*t);
      val.r+=w*texture2D(tex,uv0+t*delta*.87).r;
      val.g+=w*texture2D(tex,uv0+t*delta*3.25).g;
      samples+=w;
     }
     gl_FragColor=vec4(val/samples,0.,1.);
    }`
 })
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),filter)
 quad.frustumCulled=false
 const mat=new T.ShaderMaterial({
  uniforms:{tex:{value:a.texture}},
  depthWrite:false,transparent:true,
  vertexShader:'varying vec2 uv0; void main(){uv0=vec2(uv.x,1.-uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:'varying vec2 uv0; uniform sampler2D tex; void main(){vec2 s=texture2D(tex,uv0).rg; gl_FragColor=vec4(.034,.05,.094,.32*s.x+.31*s.y);}'
 })
 const floor=new T.Mesh(new T.PlaneGeometry(extent*2,extent*2),mat)
 floor.rotation.x=-Math.PI/2
 scene.add(floor)
 return function(lean){
   if(lean){floor.visible=false;return}
   lens.position.y=shadow.position.y-.09
   floor.position.y=shadow.position.y
   shadow.visible=floor.visible=false
   renderer.shadowMap.needsUpdate=false
   scene.overrideMaterial=depth
   renderer.setRenderTarget(a)
   renderer.render(scene,lens)
   scene.overrideMaterial=null
   filter.uniforms.tex.value=a.texture
   filter.uniforms.delta.value.set(1/resolution,0)
   renderer.setRenderTarget(b)
   renderer.render(quad,projection)
   filter.uniforms.tex.value=b.texture
   filter.uniforms.delta.value.set(0,1/resolution)
   renderer.setRenderTarget(a)
   renderer.render(quad,projection)
   renderer.setRenderTarget(null)
   shadow.visible=floor.visible=true
   renderer.shadowMap.needsUpdate=true
 }
}

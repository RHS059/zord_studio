import {
 FramebufferTexture,LinearFilter,ShaderMaterial,Vector2,Vector3,Vector4
} from 'three'
import {FullScreenQuad} from 'three/addons/postprocessing/Pass.js'

// The sky and transparent FX are already display-referred. Sample the resolved,
// antialiased canvas rather than re-rendering them into a linear HDR target or
// applying ACES twice. One full-screen triangle; no history or depth buffer.
const fragmentShader=`
 uniform sampler2D plate;
 uniform vec2 pixel;
 uniform vec4 socket[2];
 uniform bool lean;
 varying vec2 vUv;

 vec3 readPlate(vec2 p){return texture2D(plate,p).rgb;}
 float plateLuma(vec3 c){return dot(c,vec3(.213,.715,.072));}

 // Restrained shoulder on chrome. Cool the charcoal and warm the sunlit
 // neutrals much more than the colored enamel or already bright whites.
 vec3 printCurve(vec3 c,float y){
  float chroma=max(c.r,max(c.g,c.b))-min(c.r,min(c.g,c.b));
  float metal=1.-.85*smoothstep(.11,.42,chroma);
  float steel=(1.-smoothstep(.28,.68,y))*(.35+.65*smoothstep(0.,.13,y));
  float sun=smoothstep(.48,.74,y)*(1.-smoothstep(.76,1.,y));
  vec3 split=vec3(-.031,.013,.081)*steel+vec3(.04,.008,-.028)*sun;
  vec3 toe=c*(1.-c)*(c-.42)*(.98-.72*smoothstep(.79,1.,y));
  return c+(toe+split*metal)*(.30+.70*metal);
 }

 // An amber-biased bright pass: pure white trim barely feeds the blur
 // and only pixels around a live seam are eligible.
 float hot(vec2 p){
  vec3 c=readPlate(p);
  return smoothstep(.70,.99,c.r)*smoothstep(.28,.72,c.g)*
    (.055+.945*smoothstep(.04,.43,c.r-c.b));
 }
 float bloom(vec2 p){
  vec2 r=pixel*clamp(.0026/min(pixel.x,pixel.y),1.3,4.5);
  vec2 h=vec2(r.x,0.),v=vec2(0.,r.y);
  float nearGlow=hot(p+h)+hot(p-h)+hot(p+v)+hot(p-v);
  h*=1.43;v*=1.43;
  float farGlow=hot(p+h+v)+hot(p+h-v)+hot(p-h+v)+hot(p-h-v);
  return nearGlow*.19+farGlow*.085;
 }

 void main(){
  vec4 raw=texture2D(plate,vUv);
  float y=plateLuma(raw.rgb);
  vec3 c=printCurve(raw.rgb,y);
  if(!lean){
   // Restore the fine relief of brushed metal through the aerial fog.
   vec2 h=vec2(pixel.x,0.)*1.5,v=vec2(0.,pixel.y)*1.5;
   vec3 local=(readPlate(vUv+h)+readPlate(vUv-h)+readPlate(vUv+v)+readPlate(vUv-v))*.25;
   c+=clamp(.26*(y-plateLuma(local)),-.026,.026);
  }
  float haze=0.,streak=0.,mask=0.;
  for(int i=0;i<2;i++){
   vec4 q=socket[i];
   if(q.w<=0.)continue;
   vec2 d=(vUv-q.xy)*vec2(pixel.y/pixel.x,1.)/q.z;
   float rr=dot(d,d);
   if(rr>9.)continue;
   mask=max(mask,q.w*(1.-smoothstep(2.,8.,rr)));
   haze+=q.w*exp2(-1.64*rr);
   streak+=q.w*exp2(-1.7*abs(d.x)-29.*abs(d.y));
  }
  if(mask>0.){
   float scatter=0.;
   if(!lean)scatter=mask*bloom(vUv);
   vec3 spill=vec3(1.,.44,.12)*(.46*haze+.93*scatter)
             +vec3(1.,.78,.42)*.63*streak;
   c+=max(vec3(0.),1.-c)*min(spill,vec3(.80,.56,.32));
  }
  gl_FragColor=vec4(clamp(c,0.,1.),raw.a);
 }
`

export function ninjaFinish(renderer,camera){
 const socket=[new Vector4(0,0,1,0),new Vector4(0,0,1,0)]
 const p=new Vector3(),size=new Vector2()
 const uniforms={plate:{value:null},pixel:{value:new Vector2()},socket:{value:socket},lean:{value:false}}
 let count=0,pass=null
 function reset(){
  count=0;socket[0].w=socket[1].w=0
 }
 // Accept the very same grip/shoulder/helmet point used by the world emitter.
 // Never project a stale pulse across a cut or seed from the prior frame.
 function contact(point,scale,age,cut){
  if(age<0||age>=.48||count===2)return
  p.copy(point).applyMatrix4(camera.matrixWorldInverse)
  if(p.z>=-camera.near)return
  const radius=Math.min(.18,scale*camera.projectionMatrix.elements[5]/(-2*p.z))
  p.applyMatrix4(camera.projectionMatrix)
  if(Math.abs(p.x)>1.05||Math.abs(p.y)>1.05||Math.abs(p.z)>1)return
  const gain=cut*Math.exp(-age*4.6)*Math.min(1,(.48-age)*7)
  socket[count++].set(.5+.5*p.x,.5+.5*p.y,radius,gain)
 }
 function present(low){
  if(!renderer.copyFramebufferToTexture||renderer.getRenderTarget())return
  renderer.getDrawingBufferSize(size)
  const w=size.x,h=size.y
  if(w<1||h<1||Math.max(w,h)>renderer.capabilities.maxTextureSize)return
  if(!pass)pass=new FullScreenQuad(new ShaderMaterial({
   name:'Ninja print and contact halation',uniforms,fragmentShader,
   vertexShader:`varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}`,
   depthWrite:false,depthTest:false,toneMapped:false
  }))
  const plate=uniforms.plate
  if(plate.value?.image.width!==w||plate.value.image.height!==h){
   plate.value?.dispose()
   plate.value=new FramebufferTexture(w,h)
   plate.value.minFilter=plate.value.magFilter=LinearFilter
   uniforms.pixel.value.set(1/w,1/h)
  }
  // Compact and slow displays keep the print curve and contact light but
  // skip neighborhood sampling. The controller already lowers DPR on stalls.
  const compact=Math.min(w,h)<560*renderer.getPixelRatio()
  uniforms.lean.value=low||compact||w*h>4200000
  renderer.copyFramebufferToTexture(plate.value)
  const auto=renderer.autoClear
  try{
   renderer.autoClear=false
   pass.render(renderer)
  }finally{renderer.autoClear=auto}
 }
 function dispose(){
  reset()
  uniforms.plate.value?.dispose();uniforms.plate.value=null
  pass?.material.dispose();pass?.dispose();pass=null
 }
 return {reset,contact,present,dispose}
}

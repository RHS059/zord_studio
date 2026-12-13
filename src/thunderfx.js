/**
 * Effects are functions of the local shot time. A frame can be evaluated while
 * paused or backwards, without a particle simulation or any network textures.
 */
function noiseTexture(T){
 const size=128, data=new Uint8Array(size*size*4)
 let seed=34023
 const n=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
 const octaves=[5,10,20,40,80].map(width=>{
  const values=Float32Array.from({length:width*width},n)
  const at=(x,y)=>values[(x%width)+(y%width)*width]
  const w=f=>f*f*(3-2*f)
  return (u,v)=>{
   const x=Math.floor(u*=width), y=Math.floor(v*=width)
   const a=w(u-x),b=w(v-y)
   return (1-b)*((1-a)*at(x,y)+a*at(x+1,y))+b*((1-a)*at(x,y+1)+a*at(x+1,y+1))
  }
 })
 for(let i=0;i<size*size;i++){
  const u=i%size/size,v=Math.floor(i/size)/size
  const noise=octaves.reduce((sum,f,j)=>sum+Math.pow(.58,j)*f(u,v),0)
  const value=Math.min(255,Math.max(0,(noise-.48)*185))
  data.set([value,value,value,255],4*i)
 }
 const tex=new T.DataTexture(data,size,size)
 tex.wrapS=tex.wrapT=T.RepeatWrapping
 tex.magFilter=tex.minFilter=T.LinearFilter
 tex.needsUpdate=true
 return tex
}

function batch(T,parent,texture,count,additive){
 const g=new T.InstancedBufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,-1,1,0,1,1,0],3))
 g.setIndex([0,1,2,2,1,3])
 const attr=(key,len)=>{
  const a=new T.InstancedBufferAttribute(new Float32Array(count*len),len)
  a.setUsage(T.DynamicDrawUsage)
  g.setAttribute(key,a)
  return a
 }
 const origin=attr('origin',3),shape=attr('shape',4),rgba=attr('rgba',4),finish=attr('finish',3)
 const m=new T.ShaderMaterial({
  transparent:true,depthWrite:false,depthTest:true,blending:additive?T.AdditiveBlending:T.NormalBlending,
  uniforms:{grain:{value:texture}},
  vertexShader:`
    attribute vec3 origin,finish;
    attribute vec4 shape,rgba;
    varying vec2 p;
    varying vec4 tint;
    varying float kind;
    void main(){
      p=position.xy;
      tint=rgba;
      kind=shape.w;
      vec4 center=modelViewMatrix*vec4(origin,1.);
      if(kind>2.5&&kind<3.5){
        vec4 d=modelViewMatrix*vec4(finish,1.);
        vec2 off=d.xy-center.xy;
        vec2 side=normalize(vec2(-off.y,off.x)+vec2(.0001));
        center=mix(center,d,p.x*.5+.5);
        center.xy+=side*shape.x*p.y;
      }else{
        float c=cos(shape.z),s=sin(shape.z);
        center.xy+=mat2(c,s,-s,c)*(p*shape.xy);
      }
      gl_Position=projectionMatrix*center;
    }`,
  fragmentShader:`
    varying vec2 p;
    varying vec4 tint;
    varying float kind;
    uniform sampler2D grain;
    void main(){
      vec4 c=tint;
      float r=length(p);
      if(kind>3.5){
        if(abs(p.x)+abs(p.y)*.73>1.28)discard;
        c.rgb*=.76+step(.08,p.y)*.45;
      }else if(kind<.5){
        float n=texture2D(grain,p*.5+.5).r;
        c.a*=smoothstep(0.,.7,1.-r+(n-.55)*.4)*(.41+.74*n);
        c.rgb*=.87+.15*n+.10*p.y;
      }else if(kind<1.5){
        c.a*=pow(max(1.-r,0.),3.)+.54*exp(-90.*r*r);
      }else if(kind<2.5){
        c.a*=smoothstep(0.,.7,1.-r);
      }else{
        c.a*=1.-abs(p.y);
      }
      if(c.a<.003)discard;
      gl_FragColor=c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 })
 const mesh=new T.Mesh(g,m)
 mesh.name=additive?'Transient light':'Street dust'
 mesh.frustumCulled=false
 mesh.renderOrder=additive?44:42
 mesh.castShadow=mesh.receiveShadow=false
 parent.add(mesh)
 const col=new T.Color()
 function append(x,y,z,w,h,angle,kind,color,a,to){
  if(a<=.002||g.instanceCount>=count)return
  const i=g.instanceCount++
  col.set(color)
  origin.setXYZ(i,x,y,z)
  shape.setXYZW(i,w,h,angle,kind)
  rgba.setXYZW(i,col.r,col.g,col.b,a)
  if(to)finish.setXYZ(i,...to)
 }
 append.reset=()=>{
  g.instanceCount=0
  for(const a of [origin,shape,rgba,finish])a.needsUpdate=true
 }
 append.reset()
 return append
}

export function thunderFX(T,root){
 const texture=noiseTexture(T)
 const smoke=batch(T,root,texture,240,false)
 const light=batch(T,root,texture,1024,true)
 const {sin,cos,PI}=Math
 const hash=x=>{const n=sin(x*19.531+.823)*45631.891;return n-Math.floor(n)}
 const xyz=p=>p.isVector3?p.toArray():p
 function reset(){smoke.reset();light.reset()}
 function glow(at,radius,intensity,color=0xffffff){
  light(...xyz(at),radius,radius,0,1,color,intensity)
 }
 function spark(at,age,scale=1,color=0xffe897,seed=0){
  if(age<0||age>.65)return
  const [x,y,z]=xyz(at),t=age/.65
  const flash=Math.pow(1-t,6)
  glow(at,scale*(1.35+t),.94*flash,color)
  light(x,y,z,2.1*scale,.069*scale,0,2,0xffffff,.86*flash)
  for(let i=0;i<26;i++){
   const k=i+seed*113,theta=PI*2*hash(k)
   const r=scale*(.48+.94*hash(k+.15))*(1-(1-t)*(1-t))
   const u=t*scale,side=hash(k+.7)-.5
   light(x+r*cos(theta),y+r*sin(theta)-.62*u*t,z+r*side,
    (.11-.08*t)*scale,.011*scale,theta,2,i%4===0?0xffffff:color,.95*(1-t*t))
  }
 }
 function dust(at,age,scale=1,color=0xdcd3c5,seed=0){
  if(age<0||age>1.7)return
  const [x,y,z]=xyz(at),t=age/1.7
  for(let i=0;i<30;i++){
   const k=i+seed*107,theta=PI*2*i/30
   const u=(t-.08*hash(k))*1.087
   if(u<0||u>=1)continue
   const wave=1-Math.pow(1-u,4.5)
   const r=(.37+1.54*hash(k+.16))*wave*scale
   const w=(.25+.43*wave+.28*hash(k+.51))*scale
   const lift=(.18+u*(.23+.6*hash(k+.94)))*scale
   smoke(x+r*cos(theta),y+lift,z+r*sin(theta),w,.8*w,k+1.1*u,0,color,
    Math.min(1,u*28)*.55*(1-u*u)*(1-u))
  }
 }
 function bolt(a,b,time,width=.05,color=0x77baff,intensity=1){
  if(intensity<.01)return
  const tick=Math.floor(time*20)*221
  function arc(start,end,seed,size,main){
   const steps=main?16:7,len=Math.hypot(...end.map((e,i)=>e-start[i]))
   let p=start
   for(let i=1;i<=steps;i++){
    const u=i/steps,k=seed+i*51
    const d=Math.min(len*.095,.68)*sin(PI*u)
    const q=end.map((e,j)=>e*u+start[j]*(1-u)+d*(hash(k+.61*j)-.5)*2)
    light(...p,size*4,0,0,3,color,.42*intensity,q)
    light(...p,size,0,0,3,0xffffff,intensity,q)
    if(main&&i%5===2){
     const fork=q.map((x,j)=>x+.18*(end[j]-x)+Math.min(2,len*.21)*(hash(k+3.2*j)-.5))
     arc(q,fork,k,size*.42,false)
    }
    p=q
   }
  }
  arc(xyz(a),xyz(b),tick,width,true)
 }
 // The wheels move relative to the shot origin. A puff stays on the
 // pavement once it has left the track. Deterministic spacing also
 // gives identical plumes on a backwards seek and an edition swap.
 function trail(x,z,time,speed,scale,seed){
  const phase=time*13
  const first=Math.floor(phase)
  for(let i=0;i<15;i++){
   const k=first-i+seed*79,u=(phase-first+i)/15
   const r=.12+u*.75
   const w=scale*(.23+.58*r+.21*hash(k))
   const X=x+scale*(hash(k+.27)-.5)*(.33+1.27*u)
   const Z=z-u*speed*15/13
   smoke(X,.12+w*u*.82,Z,w,w*.72,k+.8*u,0,0xb6a991,
    .74*Math.min(1,u*13)*(1-u)*(1-u))
  }
 }
 function impact(at,age,scale=1,seed=0){
  if(age<0||age>1.6)return
  const [x,y,z]=xyz(at)
  const t=age/1.6
  for(let i=0;i<22;i++){
   const k=seed*107+i*11,theta=PI*2*hash(k),u=age/(.35+.54*hash(k+.91))
   if(u<1){
    const d=scale*(.42+2.15*hash(k+.13))*(1-(1-u)*(1-u))
    const h=scale*(.15+.68*hash(k+.26))*4*u*(1-u)
    const s=scale*(.015+.023*hash(k+.34))
    smoke(x+d*cos(theta),y+.025+h,z+d*sin(theta),s,s*.78,k+u*11,4,
      i%3?0x554f45:0x928372,1-u*u)
   }
   const r=scale*(.58+1.94*(1-Math.pow(1-t,5)))
   const w=scale*(.67+.31*hash(k+.45))
   smoke(x+r*cos(theta),y+.08+.18*t,z+r*sin(theta),w,w*(.16+.38*t),
    .07*sin(k),0,0xc8b59c,Math.min(1,t*22)*.79*(1-t)**3)
  }
 }
 return {reset,glow,dust,spark,bolt,impact,trail}
}

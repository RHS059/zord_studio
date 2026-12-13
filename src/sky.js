import * as T from 'three'

// A tileable, seeded field of cloud density, directional turbulence and
// rolled edges. Bake the octaves only once, never during a shot.
function weatherMap(){
 const n=512, count=n*n
 const bank=new Float32Array(count), drift=new Float32Array(count)
 const folds=new Float32Array(count), veil=new Float32Array(count)
 let seed=270601
 const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2147483648-1}
 function octave(freq,amp,weight,offset){
  const line=new Int32Array(n), next=new Int32Array(n), mix=new Float32Array(n)
  for(let i=0;i<n;i++){
   const x=i*freq/n, whole=Math.floor(x), k=x-whole
   line[i]=whole
   next[i]=(whole+1)%freq
   mix[i]=k*k*(3-2*k)
  }
  const value=Float32Array.from({length:freq*freq},random)
  for(let y=0,k=0;y<n;y++){
   const row=line[y]*freq, row2=next[y]*freq, dy=mix[y]
   for(let x=0;x<n;x++,k++){
    const a=line[x],b=next[x],dx=mix[x]
    const top=value[row+a]*(1-dx)+value[row+b]*dx
    const low=value[row2+a]*(1-dx)+value[row2+b]*dx
    const s=top+(low-top)*dy
    bank[k]+=amp*s
    drift[k]+=weight*s
    folds[k]+=amp*(Math.abs(s)-.365)
    veil[k]+=offset*s
   }
  }
 }
 octave(4,.8,0,.15)
 octave(7,.59,.73,0)
 octave(13,.42,-.49,.31)
 octave(27,.28,.32,-.55)
 octave(53,.18,-.18,.43)
 octave(104,.115,.11,-.28)
 octave(211,.075,-.057,.19)
 const bytes=new Uint8ClampedArray(4*count)
 for(let i=0;i<count;i++){
  bytes[4*i]=128+94*bank[i]
  bytes[4*i+1]=128+111*drift[i]
  bytes[4*i+2]=128+160*folds[i]
  bytes[4*i+3]=128+121*veil[i]
 }
 const map=new T.DataTexture(new Uint8Array(bytes.buffer),n,n,T.RGBAFormat)
 map.wrapS=map.wrapT=T.RepeatWrapping
 map.generateMipmaps=true
 map.minFilter=T.LinearMipmapLinearFilter
 map.magFilter=T.LinearFilter
 map.needsUpdate=true
 return map
}

// Tileable cumulus field. Each texel stores the cloud column thickness, light
// reaching its two sides, and wispy high-frequency breakup. All penumbra
// integration runs here, once, rather than marching a ray per screen pixel.
function cumulus(weather){
 const n=512, bytes=weather.image.data, depth=new Float32Array(n*n)
 const texels=new Uint8ClampedArray(n*n*4)
 let seed=4673
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
 const frequency=(k,amount)=>{
  const dots=Float32Array.from({length:k*k*2},()=>rand()*.84+.08)
  for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
   const fx=x*k/n, fy=y*k/n, ax=fx|0, ay=fy|0
   let nearest=2
   for(let j=ay-1;j<=ay+1;j++){
    const row=(j+k)%k*k
    for(let r=ax-1;r<=ax+1;r++){
     const idx=(row+(r+k)%k)*2
     const dx=fx-r-dots[idx], dy=fy-j-dots[idx+1]
     nearest=Math.min(nearest,dx*dx+dy*dy)
    }
   }
   depth[i]+=amount*(.215-nearest)
  }
 }
 frequency(10,.58)
 frequency(21,.31)
 frequency(37,.18)
 for(let i=0;i<depth.length;i++){
  const j=4*i
  depth[i]=.46+depth[i]+(bytes[j]-128)*.0052+(bytes[j+2]-128)*.0013
 }
 const column=(x,y)=>depth[(x&511)+((y&511)<<9)]
 for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i++){
  // Directional slopes at three baselines give each cap a silver edge
  // while leaving the bases of adjacent cumulonimbus in soft occlusion.
  const above=depth[i], sun=column(x-4,y-3), behind=column(x+4,y+3)
  const broad=column(x+12,y+8)-column(x-12,y-8)
  const horizon=Math.max(column(x-9,y-6)-.13,column(x-19,y-12)-.24,column(x-34,y-21)-.43)
  const shade=Math.max(0,horizon-above)
  texels[i*4]=above*255
  texels[i*4+1]=154+202*(behind-sun)+78*broad-159*shade
  texels[i*4+2]=163+198*(above-sun)-93*above-175*shade
  texels[i*4+3]=bytes[i*4+3]
 }
 const cloud=weather.clone()
 cloud.source=new T.Source({data:new Uint8Array(texels.buffer),width:n,height:n})
 cloud.needsUpdate=true
 return cloud
}

// Share the static fields between the city film and the secondary film rig.
let maps
export function sky(scene,renderer,camera){
 const haze=0x90a3b5
 scene.background=new T.Color(haze)
 scene.fog=new T.FogExp2(haze,.0125)
 const time={value:0}, advance={value:new T.Vector3()}, daylight={value:0}
 const flare={value:0}, lightning={value:0}, jetstream={value:0}, airborne={value:0}
 if(!maps){
  const noise=weatherMap()
  maps={weather:{value:noise},columns:{value:cumulus(noise)}}
 }
 const {weather,columns}=maps
 const mat=new T.ShaderMaterial({
  uniforms:{weather,columns,time,advance,daylight,flare,lightning,jetstream,airborne},
  depthWrite:false,side:T.BackSide,fog:false,
  vertexShader:`
   varying vec3 ray;
   void main(){
    ray=position;
    vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    gl_Position=clip.xyww;
   }
  `,
  fragmentShader:`
   uniform sampler2D weather,columns;
   uniform float time,daylight,flare,lightning,jetstream,airborne;
   uniform vec3 advance;
   varying vec3 ray;

   // Finite cloud layers with a curved horizon. Only the travel offset and
   // camera center move the projection, so panning, roll and a stationary
   // ground observer all share the same sky.
   vec2 sheet(vec3 p,vec3 d,float altitude,float span){
    float h=max(.065,altitude-p.y*.82);
    float k=d.y+.14+.32*airborne;
    float run=h*1.4/(.24+k+sqrt(k*k+.19));
    return (p.xz+run*d.xz)/span;
   }

   void main(){
    vec3 d=normalize(ray),p=cameraPosition+advance;
    vec3 sun=normalize(vec3(-.49,.69,-.66));
    float h=max(0.,d.y+.12*airborne);
    float edge=max(0.,dot(d,sun));
    float day=max(daylight,0.), dusk=max(-daylight,0.);
    float light=.71*pow(edge,5.)+.24*pow(edge,28.);
    float horizon=smoothstep(-.08-.29*airborne,.32,d.y);

    vec3 low=mix(vec3(.366,.443,.516),vec3(.55,.656,.771),day);
    vec3 high=mix(vec3(.074,.110,.152),vec3(.134,.204,.282),day);
    vec3 air=mix(low,high,smoothstep(.01,.76,h));
    air+=light*vec3(.25,.245,.22);
    air=mix(air,vec3(.008,.017,.062)+light*vec3(.082,.086,.124),dusk);
    vec2 wind=vec2(-.91,.31)*time;
    vec2 highUV=sheet(p,d,113.,204.)+wind*.0035+vec2(.153,.312);
    vec4 wisps=texture2D(weather,highUV*vec2(.73,1.95));
    vec4 veil=texture2D(weather,highUV*vec2(2.8,9.8)+wisps.gb*.23);
    float cirrus=smoothstep(.39,.88,.64*wisps.r+.36*veil.g);
    air=mix(air,vec3(.68,.76,.85),(.11+.28*cirrus)*cirrus*(1.-.82*dusk));

    vec2 uv=sheet(p,d,53.,95.)+wind*.0122+vec2(.632,.117);
    vec4 roll=texture2D(weather,uv*1.52+wind*.0017)-.5;
    uv+=.059*roll.rg+.024*roll.ba;
    vec4 billows=texture2D(columns,uv);
    vec4 puffs=texture2D(columns,uv*3.75+.076*roll.rg+.016*roll.ba+vec2(.24,.32));
    vec4 whorls=texture2D(weather,uv*10.7+.12*puffs.ar+.019*roll.ba);
    float amount=.78*billows.r+.17*puffs.r+.10*whorls.b+.056*whorls.a-.048;
    float cutoff=.255+.060*day+.017*dusk;
    float dense=smoothstep(cutoff-.035,cutoff+.105,amount);
    float thick=smoothstep(cutoff,.92,amount);
    float rim=1.-smoothstep(cutoff-.04,cutoff+.12,amount);
    float front=.69*billows.g+.24*puffs.g+.07*whorls.g;
    float base=.70*billows.b+.24*puffs.b+.06*whorls.a;
    float sunlit=clamp(.57*front+.43*base+.21*rim+.34*light-.195*thick,0.,1.);
    vec3 shadow=mix(vec3(.053,.077,.108),vec3(.107,.155,.213),day);
    vec3 lit=mix(vec3(.69,.737,.783),vec3(1.19,1.235,1.25),day);
    vec3 cloud=mix(shadow,lit,pow(sunlit,1.33));
    cloud+=rim*(.14+.88*light)*vec3(1.,.89,.77);
    cloud=mix(cloud,mix(vec3(.012,.022,.057),vec3(.127,.182,.28),sunlit),dusk);
    float flash=lightning*(.23+.75*front+.46*rim);
    vec3 col=mix(air,cloud,dense*horizon);
    col+=vec3(.45,.68,1.05)*flash+flare*vec3(1.15,.201,.032)*(.14+.86*(1.-thick))*(1.-.46*h);
    vec3 mist=mix(vec3(.26,.329,.408),vec3(.533,.627,.703),day);
    mist=mix(mist,vec3(.018,.038,.102),dusk);
    col=mix(mist+flare*vec3(.73,.143,.01),col,smoothstep(-.095-.36*airborne,.14,d.y));
    // Wisps close to the flight path sweep past the high deck, fast enough
    // to read a change in velocity at the summit of the Falcon's climb.
    if(jetstream>0.){
     vec2 nearUV=sheet(vec3(p.x,0.,p.z),d,12.,46.)+wind*.019+vec2(.212,.711);
     vec4 vapor=texture2D(weather,nearUV*vec2(.79,2.2));
     vec4 strand=texture2D(weather,nearUV*vec2(2.4,9.5)+.125*vapor.gb);
     float plume=smoothstep(.37,.88,.67*vapor.r+.33*strand.g);
     col=mix(col,mix(vec3(.81,.89,1.),vec3(.19,.22,.36),dusk),plume*jetstream*.72);
    }
    gl_FragColor=vec4(max(vec3(.0),col),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }
  `
 })
 const dome=new T.Mesh(new T.BoxGeometry(2,2,2),mat)
 dome.frustumCulled=false
 dome.renderOrder=799
 dome.name='Storm ceiling'
 scene.add(dome)
 // Near-field scattering uses the same weather texture as the clouds.
 // Its slow drift follows elapsed film time even when the edit jumps from
 // an overhead camera to a tight close-up or the model motion rewinds.
 const dusk={value:0}, ratio={value:1}
 const air=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  uniforms:{weather,time,dusk,ratio},
  transparent:true,depthTest:false,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec2 uvFilm;
   void main(){uvFilm=uv;gl_Position=vec4(position.xy,0.,1.);}
  `,
  fragmentShader:`
   varying vec2 uvFilm;
   uniform sampler2D weather;
   uniform float time,dusk,ratio;
   void main(){
    vec2 p=vec2((uvFilm.x-.5)*ratio,uvFilm.y-.5);
    vec2 wind=vec2(-.009,.002)*time;
    vec4 flow=texture2D(weather,p*vec2(.16,.31)+wind);
    float wisps=texture2D(weather,p*.42+.07*flow.rg+.67*wind).g;
    float layer=.65*flow.r+.35*wisps;
    float low=1.-smoothstep(.04,.9,uvFilm.y);
    float opticalDepth=.016+.026*low+(.009+.107*low*low)*layer;
    vec3 tint=mix(vec3(.62,.715,.8),vec3(.28,.34,.57),dusk);
    gl_FragColor=vec4(tint,opticalDepth*(1.-.41*dusk));
   }
  `
 }))
 air.name='Aerial perspective'
 air.frustumCulled=false;air.renderOrder=27;air.visible=false
 scene.add(air)
 const dayTint=new T.Color(haze),nightTint=new T.Color(0x24345a)
 return (t,travel=0,root,shot)=>{
  const id=shot?.id
  const sunset=id==='hero'?1:id==='hero-rise'?T.MathUtils.smoothstep(shot.u,0,.68):0
  const family=id?.split('-')[0]
  const light={team:.63,ape:.5,bear:.74,crane:.94,wolf:.94,falcon:.94}
  daylight.value=shot?.daylight??(id==='falcon-sun'?-.72:id?.endsWith('-glove')?.22:(light[family]??.22)-1.1*sunset)
  const falcon=shot?.actor==='Falcon'
  airborne.value=Number(shot?.terrain==='air'||falcon||['crane-pass','crane-fold','bear-roar','wolf-run'].includes(id))
  flare.value=shot?.flare??0
  lightning.value=shot?.lightning??0
  jetstream.value=shot?.jetstream??0
  air.visible=!!shot&&!falcon
  if(shot){
   ratio.value=camera.aspect
   dusk.value=sunset
   // Same optical density at a fixed world point in every lens. A cut
   // to the helmet or wrist must not thicken the entire atmosphere.
   scene.fog.density=falcon||shot.terrain==='air'?.0135:.018+.013*sunset
   scene.fog.color.copy(dayTint).lerp(nightTint,dusk.value)
  }
  time.value=t
  const offset=shot?.cloudTravel
  advance.value.set(offset?.[0]??0,offset?.[1]??0,travel+(offset?.[2]??0))
 }
}

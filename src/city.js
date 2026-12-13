import * as T from 'three'

// The moving avenue stays in the same coordinate system as the planted feet.
// No streamed assets. Elevations and street materials are generated once.
export function city(scene, renderer, camera) {
 // One physical roadbed from Z -132 to +484. The same curbs, pavement
 // and sidewalks run the full length, with no repositioned sections.
 const tiles=28,length=22*tiles,midpoint=length/2-132
 let seed=40217
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
 const between=(a,b)=>a+(b-a)*rand(), pick=a=>a[(a.length*rand())|0]
 const C=x=>new T.Color(x), tau=2*Math.PI
 const town=new T.Group()
 town.name='Downtown avenue';scene.add(town)
 const add=o=>{town.add(o);return o}
 // Project the ray leaving each pane into the *opposite* block. The
 // reflection and interior move in opposite directions when the camera
 // tracks along the road. This atlas is shared by every glass material.
 const daylight={value:.72}, avenue={value:0}, shutter={value:0}
 const skyline={value:buildReflection()}
 function buildReflection(){
  const keep=seed
  seed=326529
  const ctx=canvas(1024,512)
  const rect=(x,y,w,h,col)=>{ctx.fillStyle=col;ctx.fillRect(x,y,w,h)}
  const air=ctx.createLinearGradient(0,0,0,512)
  air.addColorStop(0,'#586979');air.addColorStop(.38,'#b0becb');air.addColorStop(.78,'#7b8b94');air.addColorStop(1,'#1e3042')
  rect(0,0,1024,512,air)
  for(let k=0;k<3;k++){
   let x=-8
   while(x<1024){
    const w=between(54,144), y=between(38,204)+k*99,step=8+k*3
    const lit=pick([.08,.17,.24])
    rect(x,y,w,530-y,['#557286','#314d63','#1f3545'][k])
    rect(x,y,w*.17,530-y,'#0b172543')
    rect(x+w*.31,y-12,w*.43,13,'#253c50')
    rect(x+w*.43,y-32,1.5,22,'#364256')
    rect(x,y,w,2,'#eaffff87')
    for(let j=y+5;j<504;j+=step)for(let i=x+2;i<x+w-step;i+=step){
     rect(i,j,step*.75,step*.68,rand()<.027?'#ffa96f6a':'rgba(147,210,255,'+(lit+.13*rand())+')')
    }
    x+=w+between(1,40)
   }
  }
  for(let i=0;i<95;i++)rect(rand()*1024,rand()*512,1.75,rand()*278,'#bfeafc24')
  seed=keep
  const map=texture(ctx);map.wrapT=T.ClampToEdgeWrapping
  return map
 }
 function facade(map,style){
  const material=new T.MeshBasicMaterial({map,vertexColors:true,toneMapped:false})
  const pier=[13,13,4,7,5][style],sill=[13,13,4,11,6][style]
  const aperture={value:new T.Vector3(.5-pier/64,.5-sill/64,[.46,.44,.80,.57,.52][style])}
  material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,{shutter,avenue,daylight,skyline,aperture})
   shader.vertexShader='varying vec3 facadePoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     facadePoint=(modelMatrix*vec4(position,1.)).xyz;
   `)
   shader.fragmentShader=`
    varying vec3 facadePoint;
    uniform sampler2D skyline;
    uniform float shutter,avenue,daylight;
    uniform vec3 aperture;
    float paneHash(vec2 q) {
     vec3 h=fract(vec3(q.xyx)*vec3(.1431,.1379,.1341));
     h+=dot(h,h.yzx+19.19);
     return fract((h.x+h.y)*h.z);
    }
   `+shader.fragmentShader.replace('#include <map_fragment>',`
    vec2 du=dFdx(vMapUv), dv=dFdy(vMapUv);
    vec2 dx=du*max(1.,shutter/max(length(du),.00001));
    vec3 coat=textureGrad(map,vMapUv,dx,dv).rgb;
    // Clamp subpixel details as the camera moves laterally. Lit rooms
    // are part of the map, so a passing window does not flicker.
    vec2 bay=vMapUv*16.;
    vec2 filterWidth=16.*(abs(dx)+abs(dv));
    float aa=clamp(max(filterWidth.x,filterWidth.y)*.73,.004,.37);
    float detail=1.-smoothstep(.13,.37,aa);
    vec2 loc=fract(bay)-.5;
    vec3 stable=facadePoint+vec3(0.,0.,avenue);
    vec3 n=normalize(cross(dFdx(facadePoint),dFdy(facadePoint)));
    vec3 across=vec3(n.z,0.,-n.x);
    vec3 view=normalize(facadePoint-cameraPosition);
    float incidence=max(.078,-dot(n,view));
    vec3 bounce=reflect(view,n);
    float phase=paneHash(floor(bay)+floor(stable.xz*step(vec2(.5),abs(n.xz))+.35));
    vec2 windowEdge=aperture.xy-abs(loc);
    float glass=smoothstep(-aa,aa,min(windowEdge.x,windowEdge.y));
    float mullion=smoothstep(.009-aa,.027+aa,abs(loc.x));
    float bar=smoothstep(.005-aa,.024+aa,abs(loc.y-.13));
    glass*=mix(1.,mullion*bar,detail*(1.-smoothstep(.6,.75,aperture.z)));
    // Lock the main occluders to the world, never to screen coordinates.
    vec3 projected=stable+bounce*(27./incidence);
    vec2 mirror=vec2(dot(projected,across)/73.,projected.y/45.);
    vec2 ripple=vec2(.005,-.009)*(phase-.5)*detail+loc*detail*.0023;
    vec3 reflection=textureGrad(skyline,mirror+ripple,dFdx(mirror)*1.7,dFdy(mirror)*1.7).rgb;
    vec3 key=normalize(vec3(-14.,24.,-12.));
    float glint=pow(max(0.,dot(key,bounce)),68.);
    float skyGain=smoothstep(.15,.72,bounce.y);
    reflection=mix(reflection,vec3(.18,.39,.64),.45*skyGain);
    reflection+=vec3(1.,.89,.68)*glint*.52;
    reflection*=.26+.78*daylight;

    // A shallow extruded reveal, soffit and glow from the back of the
    // occupied rooms. Direction in pane space follows the façade tangent.
    vec2 inward=vec2(dot(view,across),view.y)/incidence;
    vec2 through=loc+inward*.069;
    vec2 interior=aperture.xy-abs(through);
    float recess=smoothstep(-aa,aa,min(interior.x,interior.y));
    float recessAO=.62+.38*smoothstep(.012,.12,min(windowEdge.x,windowEdge.y));
    vec2 back=abs(loc+inward*(.26+.24*phase));
    float ceiling=smoothstep(.30-aa,.34+aa,back.y);
    float litRoom=step(.195,coat.r)*step(coat.b,coat.r*1.65);
    float interiorLight=(1.-.5*daylight)*step(.73+.20*daylight,phase);
    vec3 room=coat*(.80+.26*ceiling);
    room+=vec3(.37,.235,.12)*max(interiorLight,litRoom*.46)*(.24+.76*ceiling);
    float fresnel=pow(max(0.,1.-incidence),3.);
    float reflectivity=(aperture.z+.12*(phase-.5)*detail+.28*fresnel)*(1.-.65*litRoom);
    vec3 glazing=mix(room,reflection,clamp(reflectivity,.08,.90))*vec3(.84,.96,1.04);
    vec3 reveal=coat*.44+vec3(.025,.036,.05);
    glazing=mix(glazing,mix(reveal,glazing,recess)*recessAO,detail);
    // Stair-stepped urban shadows and cool bounced light between towers.
    float shadeBand=7.+7.*sin(floor((stable.z+.62*stable.y)*.107)*1.37+.30*stable.x);
    float sunlit=smoothstep(shadeBand-1.5,shadeBand+1.5,stable.y);
    float azimuth=max(0.,dot(n,key));
    float stoneLight=.79+.39*sunlit+.64*azimuth*sunlit;
    vec3 masonry=coat*stoneLight*mix(vec3(.50,.62,.85),vec3(1.11,1.05,.96),daylight);
    float seal=min(windowEdge.x,windowEdge.y);
    masonry*=1.-.42*detail*(1.-smoothstep(.019,.063,abs(seal)));
    diffuseColor.rgb*=mix(masonry,glazing,glass);
   `)
  }
  return material
 }
 function canvas(n,m=n){const c=document.createElement('canvas');c.width=n;c.height=m;return c.getContext('2d',{willReadFrequently:true})}
 function texture(ctx){
  const t=new T.CanvasTexture(ctx.canvas)
  t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy())
  return t
 }
 // Periodic noise octaves for concrete grain, surface variation and wet patches.
 function grain(ctx,gain,coarse){
  const W=ctx.canvas.width,H=ctx.canvas.height
  const layer=canvas(W,H)
  for(const [n,a] of coarse){
   const field=canvas(n),data=field.createImageData(n,n)
   for(let k=0;k<data.data.length;k+=4){
    const x=255*rand()
    data.data[k]=data.data[k+1]=data.data[k+2]=x;data.data[k+3]=255
   }
   field.putImageData(data,0,0)
   layer.globalAlpha=a
   layer.drawImage(field.canvas,0,0,W,H)
  }
  const image=ctx.getImageData(0,0,W,H),p=image.data,q=layer.getImageData(0,0,W,H).data
  for(let i=0;i<p.length;i+=4){
   const amount=(q[i]-128)*gain[0]+(rand()+rand()-1)*gain[1]
   for(let k=i;k<i+3;k++)p[k]+=amount
  }
  ctx.putImageData(image,0,0)
 }
 function elevation(style){
  const ctx=canvas(1024)
  const tile=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
  const glass=style===2,brick=style===1,base=style===4
  const wall=['#93918a','#816c62','#415565','#575d63','#474849'][style]
  const band=['#717373','#6d605b','#2a3942','#303943','#34383b'][style]
  tile(0,0,1024,1024,wall)
  for(let row=0;row<16;row++){
   let y=row*64
   tile(0,y,1024,2,band);tile(0,y+2,1024,1,'#edfbff40')
   if(brick) for(let k=0;k<8;k++)tile(0,y+8*k,1024,1,'#1a15102e')
   const lamps=[.025,.035,.063,.025,.20][style]*(rand()+.6)
   for(let col=0;col<16;col++){
    let x=col*64
    const pier=glass?2:base?3:style===3?5:11
    const sill=glass?2:base?4:style===3?9:11
    const a=x+pier,b=y+sill,w=64-2*pier,h=64-2*sill
    tile(x,y,64,64,'rgba(1,14,23,'+rand()*.11+')')
    tile(x,y,1,64,'#14233166')
    if(!glass){
     tile(x+1,y,2,64,'#daf3ff38')
     tile(a-4,b-3,w+8,h+6,'#151d2766')
     tile(a-3,b+h,w+7,3,'#c8d0cb80')
     tile(a-3,b+h+3,w+7,3,'#16202b80')
     if(row%4===3)tile(x,y+59,64,5,band)
    }
    tile(a,b,w,h,'#111b25')
    let intensity=rand(),lit=intensity<lamps
    let cool=pick(glass?['#395466','#516978','#355263','#374b54']:['#283640','#233440','#334550','#293845','#20262c'])
    const g=ctx.createLinearGradient(0,b,0,b+h)
    g.addColorStop(0,lit?pick(['#f5d4ac','#c5cfd0','#ffc884']):cool)
    g.addColorStop(1,lit?pick(['#99714a','#554f48','#826a56']):'#151e29')
    tile(a+2,b+2,w-4,h-4,g)
    const line=glass?1.35:2
    if(!lit)tile(a+2,b+2,w-4,rand()*h*.6,'#c5eaff18')
    if(rand()<.52){
     let drop=rand()*.47*h
     tile(a+2,b+2,w-4,drop,'#9eaca637')
     for(let i=3;i<drop;i+=4)tile(a+2,b+i,w-4,1,'#09121c45')
    }
    if(lit)tile(a+5,b+h-7,w*.24+rand()*w*.4,5,'#172432ae')
    if(!glass||col%3===0)tile(a+w*.5,b,line,h,'#16202a')
    tile(a,b+h*(glass?.19:.37),w,line,'#141d24')
    tile(a,b,w,4,'#0b131c6f')
    if(rand()<.08&&!glass&&!base){
     tile(a,b+h-15,w*.45,13,'#637078')
     for(let i=0;i<4;i++)tile(a+2,b+h-13+i*3,w*.38,1.5,'#1d272f')
    }
    tile(a-1,b+h,rand()*5,rand()*17,'#181c2237')
   }
  }
  // Continuous vertical runoff and broken reflections across story boundaries.
  for(let i=0;i<420;i++)tile(rand()*1024,rand()*1024,rand()*6,rand()*220,'#101a2516')
  grain(ctx,[.20,8],[[9,1],[42,.39],[196,.27]])
  return texture(ctx)
 }
 const faces=Array.from({length:5},(_,i)=>({pos:[],rgb:[],uv:[],ix:[],map:elevation(i)}))
 const cubes=[],posts=[],lights=[],rocks=[],crowns=[]
 function block(x,y,z,w,h,d,c,target=cubes,rot=0){
  target.push([x,y,z,w,h,d,c,rot])
 }
 const pole=(x,y,z,r,h,col)=>block(x,y,z,r,h,r,col,posts)
 function walls(x,z,w,d,y,h,type,dim=1) {
  const o=faces[type],lo=y,hi=y+h,X=w/2,Z=d/2
  const edge=[[x-X,z+Z],[x+X,z+Z],[x+X,z-Z],[x-X,z-Z]]
  for(let k=0;k<4;k++){
   const [a,b]=edge[k],[c,e]=edge[(k+1)%4],start=o.pos.length/3
   const u=Math.floor(rand()*16)/16,v=Math.floor(rand()*16)/16
   const du=Math.max(2,Math.round((k%2?d:w)/(type===2?.58:.67)))/16
   const dv=Math.max(1,Math.round(h/(type===4?1:.74)))/16
   o.pos.push(a,lo,b,c,lo,e,c,hi,e,a,hi,b)
   o.uv.push(u,v,u+du,v,u+du,v+dv,u,v+dv)
   o.ix.push(start,start+1,start+2,start,start+2,start+3)
   const value=dim*[.96,.62,.50,1.09][k]
   const dark=value*(.43+Math.min(y,12)*.04)
   const bright=value*(.6+Math.min(hi,17)*.03)
   for(let lum of [dark,dark,bright,bright])o.rgb.push(.90*lum,lum,1.055*lum)
  }
 }
 // Verticals run between the windows, horizontal bands coincide with the
 // floor slabs. Cover caps and sunshades stand proud of the glazing and
 // produce real parallax, including the two sides of each corner.
 function elevations(x,z,w,d,y,floor,style,tint,metal,base){
  const edge=x-Math.sign(x)*w*.5, facing=-Math.sign(x)
  const rise=floor-y, floors=Math.max(1,Math.round(rise/.74))
  const pitch=rise/floors,center=(floor+y)*.5
  const step=style===2?.58:.67
  const bays=Math.max(3,Math.round(d/step)), spans=Math.max(3,Math.round(w/step))
  const glass=style===2
  const shadow=0x263342,aluminum=glass?0x8fa3af:0x959896,bronze=0x95744d
  const color=style===1?bronze:aluminum
  const spacing=glass?2:3
  const addTrim=(x,y,z,w,h,d,c)=>block(x,y,z,w,h,d,c)
  for(let i=0;i<=bays;i+=spacing){
   const zz=z-d/2+i*d/bays
   addTrim(edge+.067*facing,center,zz,.138,rise,glass?.049:.105,glass?metal:tint)
   addTrim(edge+.142*facing,center,zz,.022,rise,.028,color)
  }
  for(let i=0;i<=spans;i+=spacing){
   const xx=x-w/2+i*w/spans
   addTrim(xx,center,z+d/2+.071,glass?.042:.125,rise,.146,glass?metal:tint)
   addTrim(xx,center,z+d/2+.144,.027,rise,.025,color)
  }
  for(let k=1;k<floors;k++){
   const yy=y+pitch*k
   const broad=!(k%(style===2?6:4))
   if(broad){
    addTrim(x,yy-.059,z,w+.334,.085,d+.325,shadow)
    addTrim(x,yy+.012,z,w+.384,.065,d+.376,metal)
    addTrim(x,yy+.057,z,w+.422,.022,d+.423,color)
   }else if(glass||style===0){
    addTrim(x,yy,z,w+.10,.032,d+.10,metal)
   }
  }
  for(const side of [-1,1]){
   const end=z+side*d*.5
   addTrim(edge,center,end,.237,rise,.239,shadow)
   addTrim(edge+.089*facing,center,end+side*.084,.118,rise,.125,glass?metal:tint)
   addTrim(edge+.155*facing,center,end+side*.111,.023,rise,.063,color)
   if(glass){
    const strip=edge+facing*.174
    for(let j=0;j<3;j++)addTrim(strip,center,end-side*(.065+j*.075),.052,rise,.032,tint)
   }
  }
  // Segment the lobby into recessed door pairs and a deep covered arcade.
  if(base){
   const count=Math.max(3,Math.round(d/1.95))
   for(let k=0;k<count;k++){
    const zz=z+d*((k+.5)/count-.5)
    const entrance=(k===Math.floor(count*.5))
    const bar=edge+facing*.047
    for(const s of [-1,1]){
     addTrim(bar,.59,zz+s*.392,.153,.985,.043,shadow)
     addTrim(bar+facing*.073,.593,zz+s*.397,.025,.97,.025,color)
     if(entrance)addTrim(bar+facing*.05,.414,zz+s*.105,.071,.282,.026,aluminum)
    }
    addTrim(bar,.936,zz,.165,.052,.806,metal)
    if(entrance){
     addTrim(bar+facing*.26,1.018,zz,.766,.081,1.404,metal)
     addTrim(bar+facing*.641,1.017,zz,.036,.027,1.384,color)
     block(bar+facing*.604,.969,zz,.03,.019,1.24,0xffdfae,lights)
     addTrim(bar+facing*.141,.063,zz,.411,.044,1.362,tint)
    }
   }
  }
  // Roof coping, mechanical louvers and service beacons.
  const cap=style===0?.31:.20
  for(const side of [-1,1]){
   addTrim(x+side*(w/2-.048),floor+.155,z,.102,cap,d,metal)
   addTrim(x+side*(w/2-.045),floor+.163+cap*.5,z,.127,.026,d+.029,color)
   addTrim(x,floor+.155,z+side*(d/2-.048),w-.19,cap,.098,metal)
  }
  if(style===3||style===2){
   const behind=z+d*.479,xx=x+w*.319
   addTrim(xx,floor+.426,behind-.43,1.22,.782,.633,shadow)
   for(let j=0;j<6;j++)addTrim(xx,floor+.227+j*.092,behind-.097,1.24,.034,.086,aluminum)
   addTrim(xx,floor+.843,behind-.427,1.31,.062,.718,metal)
  }
 }
 function building(x,z,w,d,h,style,near=false){
  const stone=pick([0x657079,0x9d9b94,0x747984,0x88847c])
  const metal=pick([0x4c5358,0x374550,0x444f5c])
  const tint=style===2?metal:stone
  let y=0, variation=between(.78,1.19)
  if(near){
   walls(x,z,w-.14,d-.08,-.10,1.31,4,1.65)
   block(x,.05,z,w+.08,.21,d+.07,metal)
   block(x,1.20,z,w+.4,.145,d+.38,tint)
   block(x,1.32,z,w+.25,.09,d+.23,metal)
   y=1.36
  }
  const tiers=h>18&&rand()<.59?2:1
  for(let level=0;level<tiers;level++){
   const floor=level===tiers-1?h:y+(h-y)*between(.58,.82)
   walls(x,z,w,d,y,floor-y,style,variation)
   if(near){
    const front=x-Math.sign(x)*w/2
    let bays=Math.max(3,Math.round(d/(style===2?1.2:1.8)))
    elevations(x,z,w,d,y,floor,style,tint,metal,!level)
    if(!level){
     const s=Math.sign(x)
     for(let i=0;i<bays;i++){
      let pos=z-d/2+(i+.5)*d/bays
      block(front,.61,pos,.26,1.2,.137,metal)
      if(rand()<.67){
       block(front-s*.17,.68,pos-.35,.65,.058,1.22,metal)
       block(front-s*.459,.644,pos-.35,.036,.032,1.03,0xdeb789,lights)
      }
     }
    }
    rand() // Keep the original placement sequence independent of the new trim.
   }
   block(x,floor,z,w+.14,.16,d+.14,metal)
   if(near)block(x,floor+.12,z,w+.32,.064,d+.33,tint)
   y=floor;w*=.785;d*=.82
  }
  // Independent roof variation keeps all surveyed street blocks fixed.
  const citySeed=seed
  let capped=false
  if(h>16&&(z<6||z>87)&&Math.abs(x)<70){
   const deco=h>30?rand()<.78:rand()<.31
   if(deco){
    let cap=between(1.25,2.2)+(h>29?1.9:0)
    for(let i=0;i<3;i++){
     w*=.78;d*=.82
     walls(x,z,w,d,h,cap,i===1?3:style,variation)
     block(x,h+cap,z,w+.11,.10,d+.10,metal)
     h+=cap;cap*=.73
    }
    if(x<-4||x>14){
     const h2=between(1.18,3.1)
     block(x,h+h2*.5,z,w*.72,h2,d*.72,metal,crowns)
     h+=h2
    }
    const mast=between(1.9,5.4)
    pole(x,h+mast/2,z,.084,mast,metal)
    pole(x,h+mast*.23,z,.153,mast*.46,metal)
    block(x,h+mast,z,.128,.14,.128,0xff5d49,lights)
    capped=true
   }
  }
  if(!capped&&near&&h<18&&rand()>.36){
   const a=x+w*.21,b=z+d*.23
   for(let dx of [-.36,.36])for(let dz of [-.36,.36])
    block(a+dx,h+.57,b+dz,.062,1.15,.062,metal)
   pole(a,h+1.52,b,.58,1.24,0x664f3f)
   pole(a,h+.92,b,.63,.10,metal)
   pole(a,h+1.44,b,.59,.06,metal)
   pole(a,h+2.15,b,.63,.11,metal)
   block(a,h+2.42,b,.82,.44,.82,metal,crowns)
  }
  if(!capped&&Math.abs(x)<36&&z<19){
   for(let i=0;i<3;i++){
    let a=x-w*.31,b=z+d*(.12+i*.1),k=between(.54,1.48)
    block(a,h+k*.5,b,.29,k,.23,metal)
    block(a,h+k,b,.34,.12,.28,tint)
   }
   if(h>19){
    block(x,h+1.01,z,w*.72,2.1,d*.52,metal)
    block(x-w*.17,h+2.23,z,w*.28,.5,d*.41,tint)
    pole(x+.16,h+2.81,z,.074,2,metal)
   }
  }
  seed=citySeed
  let top=between(.63,1.86)
  if(capped){if(rand()<.51)rand();return}
  block(x,h+top*.5,z,w*.55,top,d*.44,metal)
  block(x,h+top,z,w*.58,.12,d*.47,tint)
  if(rand()<.51){
   const mh=between(1.1,4.2)
   pole(x,h+mh/2+top,z,.045,mh,metal)
   block(x,h+mh+top,z,.075,.11,.075,0xcb6560,lights)
   block(x+.21,h+top+.65,z,.09,1.35,.09,metal)
  }
  if(near){
   for(let i=-1;i<2;i++){
    block(x+i*w*.24,h+.27,z+d*.32,w*.2,.56,.73,tint)
    block(x+i*w*.24,h+.58,z+d*.32,w*.17,.08,.62,metal)
   }
   block(x+w*.39,h+.26,z,.17,.55,d*.65,metal)
  }
 }
 const extensions=[]
 // Interlocked downtown blocks. The near setbacks widen into cross streets.
 for(const s of [-1,1]){
  let z=-66,i=0
  while(z<82){
   let d=between(7.4,12),w=between(6.5,11)
   const local=z>-43&&z<49
   const style=(i+(s>0?2:0))%4
   const h=(style===2?between(19,34):between(7.6,20))
   building(s*(between(13.05,15.38)+w/2),z+d/2,w,d,h,style,local)
   z+=d+(i%3===1?between(5.4,9):between(.42,2.2));i++
  }
  extensions.push({s,z,i})
  for(let k=0;k<3;k++)
   for(let j=0;j<17;j++){
    const x=s*(32+k*20+rand()*6),z=-98+j*11.9+rand()*3
    building(x,z,between(6,15),between(7,11),between(9,31+8*k),pick([0,2,2,3]))
   }
 }
 for(let j=-4;j<=4;j++)for(let k=0;k<3;k++){
  building(j*13+between(-3,3),-67-k*20-between(0,6),between(6,12),between(7,14),between(11,28+k*16),pick([0,1,2,3]))
 }
 // Build additional, distinct blocks ahead. Restore the seed so the
 // original pavement material retains the same chips and wheel tracks.
 const surfaceSeed=seed
 for(let {s,z,i} of extensions){
  while(z<328){
   const d=between(7.4,12),w=between(6.5,11)
   const style=(i+(s>0?2:0))%4
   const h=style===2?between(19,34):between(7.6,20)
   building(s*(between(13.05,15.38)+w/2),z+d/2,w,d,h,style,z<178)
   z+=d+(i%3===1?between(5.4,9):between(.42,2.2));i++
  }
  for(let k=0;k<3;k++)for(let j=17;j<36;j++){
   const x=s*(32+k*20+rand()*6),z=-98+j*11.9+rand()*3
   building(x,z,between(6,15),between(7,11),between(9,31+8*k),pick([0,2,2,3]))
  }
 }
 seed=surfaceSeed
 for(const f of faces){
  const g=new T.BufferGeometry()
  for(const [key,data,n] of [['position',f.pos,3],['color',f.rgb,3],['uv',f.uv,2]])g.setAttribute(key,new T.Float32BufferAttribute(data,n))
  g.setIndex(f.ix)
  add(new T.Mesh(g,facade(f.map,faces.indexOf(f))))
 }
 initRoad()
 initProps()
 const shape=new T.BoxGeometry(),lambert=new T.MeshLambertMaterial({color:0xffffff})
 function instances(entries,geo,mat) {
  if(!entries.length)return
  const m=add(new T.InstancedMesh(geo,mat,entries.length)),transform=new T.Object3D()
  entries.forEach(([x,y,z,w,h,d,c,rot],i)=>{
   transform.position.set(x,y,z);transform.scale.set(w,h,d);transform.rotation.y=rot
   transform.updateMatrix()
   m.setMatrixAt(i,transform.matrix);m.setColorAt(i,C(c))
  })
  m.computeBoundingSphere()
  return m
 }
 instances(cubes,shape,lambert)
 instances(crowns,new T.CylinderGeometry(.04,1,1,4,1,false,Math.PI/4),lambert)
 instances(rocks,new T.IcosahedronGeometry(1),lambert)
 instances(posts,new T.CylinderGeometry(1,1,1,7),lambert)
 instances(lights,shape,new T.MeshBasicMaterial({color:0xffffff,toneMapped:false}))
 return (time,travel=0,root,take)=>{
  town.visible=true
  town.position.z=-travel
  avenue.value=travel
  daylight.value=take?.daylight!=null?Math.min(1,Math.max(.12,.57+.32*take.daylight)):take?.id==='hero'?.12:take?.id==='hero-rise'?.8-.68*T.MathUtils.smoothstep(take.u,0,.68):.69
  const shot=take?.id
  shutter.value=shot==='frog-track'?.016:shot==='torso-lock'?.014:
   shot==='bear-breach'||shot==='bear-launch'?.008:shot==='wolf-bridge'?.008*(take.u>.48):0
 }
 function initRoad(){
  const cx=canvas(1024),n=1024,unit=n/22
  const surface=(x,z,w,d,col)=>{cx.fillStyle=col;cx.fillRect(n*.5+unit*x,unit*z,w*unit,d*unit)}
  surface(-11,0,22,22,'#464e57')
  for(let i=0;i<74;i++)surface(between(-11,11),rand()*22,rand()*1.8,rand()*5,'#111b2720')
  for(let s of [-1,1]){
   surface(s*.11-.018,0,.036,22,'#cba966')
   surface(s*10.28-.027,0,.054,22,'#adb0b1')
   for(let lane=0;lane<6;lane++){
    let x=(.93+lane*1.69)*s
    for(let k of [-.27,.27])surface(x+k,0,.165,22,'#151b2030')
    for(let j=0;j<5&&lane<5;j++)surface(x+s*.84,.8+j*4.4,.039,1.58,'#a9b0b6')
   }
   surface(s*10.85-.15,0,.30,22,'#222a32')
  }
  // Distressed crossing paint, blacktop repairs and utility hardware.
  for(const s of [-1,1]){
   surface(s<0?-10.29:0,9.7,10.29,1.08,'#373e48b0')
   for(let i=0;i<20;i++){
    surface(s<0?-i*.508-.37:i*.508+.13,9.77,.24,.94,'#b7b8b680')
   }
   surface(s<0?-10.29:0,s===1?9.37:11.0,10.29,.076,'#d9d9cc88')
   for(let i=0;i<4;i++){
    const x=s*10.58,z=4.31*i+.51
    surface(x-.15,z,.3,.50,'#182027')
    for(let j=0;j<7;j++)surface(x-.12,z+.038+j*.067,.24,.032,'#737978')
   }
   for(let i=0;i<3;i++){
    const x=1.3*s+6*s*rand(),z=1.2+6.63*i
    for(let k=0;k<4;k++){
     cx.beginPath();cx.arc(n*.5+unit*x,unit*z,(.273-k*.026)*unit,0,tau)
     cx.fillStyle=['#23272d','#65686a','#242b37','#343b40'][k];cx.fill()
    }
    for(let j=-2;j<=2;j++)surface(x-.138,z+j*.056,.276,.021,'#17191b')
   }
   for(let i=0;i<48;i++){
    let x=s*(between(8.4,11)), z=rand()*22
    cx.fillStyle=pick(['#151a22a0','#2b31389f','#2b333779'])
    cx.beginPath()
    for(let j=0;j<14;j++){
     const t=j/14*tau,b=between(.5,1.25)
     cx.lineTo(n*.5+unit*(x+.35*b*Math.cos(t)),unit*(z+.62*b*Math.sin(t)))
    }
    cx.fill()
   }
  }
  for(let i=0;i<350;i++){
   cx.beginPath()
   let x=rand()*n,y=rand()*n,dx=between(-9,9),dy=between(-5,12)
   for(let j=0;j<8;j++){
    cx.lineTo(x,y);x+=dx+between(-7,7);y+=dy+between(-7,7)
   }
   cx.lineWidth=between(.4,1.5);cx.strokeStyle='#0b121d92';cx.stroke()
  }
  // Repeated axle tracks disturb the paint and leave a few narrow scuffs.
  for(let i=0;i<2900;i++){
   surface(between(-10.55,10.55),22*rand(),between(.005,.032),between(.04,.19),'#25282b68')
  }
  grain(cx,[.37,32],[[5,1],[19,.47],[71,.36],[256,.31]])
  const map=texture(cx);map.repeat.set(1,tiles)
  const surfaceMat=new T.MeshStandardMaterial({map,roughness:.71,metalness:.045,envMapIntensity:.25})
  surfaceMat.onBeforeCompile=shader=>{
   shader.fragmentShader=shader.fragmentShader.replace('#include <roughnessmap_fragment>',`
    #include <roughnessmap_fragment>
    vec2 streetPt=vec2(vMapUv.x*22.-11.,vMapUv.y*22.);
    float side=smoothstep(7.8,10.95,abs(streetPt.x));
    float tire=texture2D(map,vMapUv*vec2(.63,.39)+.282).g;
    float rain=clamp(.63*side+smoothstep(.014,.14,tire)*.35,0.,.95);
    roughnessFactor=mix(.80,.35,rain);
    float occlusion=.21*side+.22*smoothstep(1.,1.28,cos(streetPt.y*.59)+streetPt.x*.061);
    diffuseColor.rgb*=1.-occlusion-rain*.21;
   `)
  }
  const r=add(new T.Mesh(new T.PlaneGeometry(22,length),surfaceMat))
  r.name='Avenue roadbed'
  r.rotation.x=-Math.PI/2;r.position.set(0,-.02,midpoint);r.receiveShadow=true
  const pad=add(new T.Mesh(new T.PlaneGeometry(350,length+88),new T.MeshLambertMaterial({color:0x2c343d})))
  pad.rotation.x=-Math.PI/2;pad.position.set(0,-.046,midpoint)
 }
 function initProps(){
  const slabs=canvas(512)
  for(let j=0;j<8;j++)for(let i=0;i<8;i++){
   slabs.fillStyle=pick(['#676d75','#626873','#6f7275','#656b75'])
   slabs.fillRect(i*64,j*64,64,64)
   slabs.fillStyle='#303944'
   slabs.fillRect(i*64,j*64,1.9,64);slabs.fillRect(i*64,j*64,64,1.9)
   slabs.fillStyle='#999a94';slabs.fillRect(i*64+2,j*64+2,62,1.5)
  }
  grain(slabs,[.35,25],[[7,1],[31,.4],[100,.32]])
  const sidewalk=texture(slabs);sidewalk.repeat.set(1,length*44/162)
  const concrete=new T.MeshLambertMaterial({map:sidewalk})
  const rail=0x404750
  const hazard=0xbd8245

  for(let s of [-1,1]){
   const walk=add(new T.Mesh(new T.PlaneGeometry(3.68,length),concrete))
   walk.rotation.x=-Math.PI/2;walk.position.set(s*12.755,.04,midpoint)
   // Piles of curbside concrete and scattered shards, leaving the center clear.
   for(let b=0;b<56;b++){
    const z=between(-28,174),x=between(9.77,10.8)
    for(let i=0;i<26;i++){
     const scale=between(.04,.225),u=rand()
     block(s*(x+between(-.85,.55)*u),-.008,z+between(-1.23,1.23)*u,scale,scale*between(.33,.95),scale*1.22,pick([0x676965,0x51565f,0x384048,0x4f5355]),rocks,rand()*tau)
    }
   }
   // The street furniture follows the building's story height. A pedestrian
   // signal is below the knee even on an individual leg unit.
   for(let a=-4;a<=23;a++){
    const z=a*18.12+9.3
    // Paired traffic lights with visors and a pedestrian signal.
    pole(s*11.4,.66,z,.026,1.32,rail)
    block(s*10.66,1.26,z,1.53,.032,.041,rail)
    for(let k of [9.94,10.68]){
     block(s*k,1.14,z,.11,.237,.07,0x18212a)
     block(s*k,1.14,z-.035,.126,.25,.015,hazard)
     for(let j=0;j<3;j++){
      block(s*k,1.217-.071*j,z+.045,.079,.014,.045,0x121a22)
      block(s*k,1.192-.071*j,z+.039,.05,.045,.01,j===0?0xff5435:0x212c36,lights)
     }
    }
    block(s*11.34,.44,z,.116,.124,.08,rail)
    block(s*11.34,.44,z+.042,.048,.051,.008,0xf29b44,lights)
    // Reflective bollards and short hydrants alongside the granite curb.
    for(let k=0;k<4;k++){
     const x=s*11.19,cz=z-1.17-k*.42
     pole(x,.141,cz,.024,.202,0x323a40)
     pole(x,.204,cz,.0246,.023,0xabaaa0)
    }
    const zz=z+7.1
    pole(s*11.32,.138,zz,.046,.196,0x983829)
    pole(s*11.32,.222,zz,.058,.023,0xb15235)
    block(s*11.32,.172,zz,.164,.055,.055,0x703227)
    block(s*11.32,.171,zz,.171,.044,.044,0xc7914a)
    // Streetside shelter with steel fins, a shallow roof and a slatted bench.
    let stop=z+(s>0?4.8:-5.6)
    block(s*11.93,.804,stop,1.09,.075,2.28,rail)
    block(s*11.93,.851,stop,.957,.035,2.1,0x737d82)
    block(s*12.36,.405,stop,.047,.739,2.06,0x34434a)
    for(let k of [-1,0,1])block(s*12.33,.398,stop+k,.056,.745,.053,0x20262d)
    block(s*12,.19,stop,.21,.075,1.65,0x7c7973)
    block(s*11.41,.757,stop,.035,.042,2.162,0xffcb8c,lights)
    // Guard rails, with a gap on either side of the crossing.
    block(s*11.09,.275,z+2.68,.043,.041,2.33,rail)
    for(let j=0;j<5;j++)
     block(s*11.09,.14,z+1.56+j*.56,.039,.257,.036,rail)
   }
   block(s*10.91,.015,midpoint,.104,.114,length,0x848989)
   for(let i=0;i<78;i++){
    const x=s*11.19,z=-53+i*6.6+.35*s
    pole(x,.96,z,.027,1.92,0x454d55)
    pole(x,.14,z,.062,.28,0x383c43)
    block(s*10.88,1.90,z,.65,.041,.045,0x49545c)
    block(s*10.48,1.89,z,.30,.071,.095,0x242c32)
    block(s*10.48,1.848,z,.27,.024,.09,0xf7c182,lights)
    block(s*10.48,1.865,z,.24,.029,.101,0xffcb8c,lights)
    if(i%3===0){
     block(s*11.35,.29,z+.51,.20,.54,.32,0x475159)
     block(s*11.35,.54,z+.51,.23,.06,.36,0x66737d)
    }
   }
  }
 }
}

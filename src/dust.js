import * as T from 'three'
import {groundStrikes} from './ninja-dust.js'
import {isNinja} from './ninja-steps.js'
import {ninjaSparks,streakTexel} from './ninja-sparks.js'
import * as moves from './choreography.js'
import {wallSet} from './wall-set.js'
import reel from './timeline.json' with {type:'json'}

const timing=Object.fromEntries(reel.events.map(e=>[e.id,e.frame/reel.fps]))
const starts=Object.fromEntries(reel.shots.map(s=>[s.id,s]))
timing.split=starts['arms-lock'].frame/reel.fps
const vector=T.Vector3


// All event times are measured against the animation clip, not a wall clock.
// Footprints are the projected, loaded parts of the animated soles at 24 fps.
function groundAt(t){
 const s=Math.min(1,Math.max(0,t-4))
 return 5*Math.min(4,t)+5*(s-s*s*s+.5*s*s*s*s)
}
function randomSeed(x){
 return ()=>{x=Math.imul(x,1664525)+1013904223|0;return (x>>>0)/4294967296}
}
const tau=2*Math.PI
const clamp=x=>Math.min(1,Math.max(0,x))
const smooth=x=>{x=clamp(x);return x*x*(3-2*x)}

// Four distinct clumps of powder, a wide scattering bloom and a hot filament.
// Shaping this atlas once keeps the transparent pass to one texture fetch.
function atlas(light){
 const n=128,w=2*n,pixels=new Uint8Array(w*w*4)
 const rand=randomSeed(21533)
 for(let q=0;q<4;q++){
  const field=new Float32Array(n*n)
  if(!light)for(let k=0;k<6;k++){
   const cells=4<<k,stride=cells+1
   const a=Float32Array.from({length:stride*stride},()=>rand()-.5)
   for(let i=0;i<n;i++){
    let y=cells*i/n,j=Math.floor(y),v=smooth(y-j)
    for(let h=0;h<n;h++){
     let x=cells*h/n,b=Math.floor(x),u=smooth(x-b),s=j*stride+b
     field[i*n+h]+=((1-v)*((1-u)*a[s]+u*a[s+1])+v*((1-u)*a[s+stride]+u*a[s+stride+1]))*.63**k
    }
   }
  }
  for(let i=0;i<n;i++)for(let h=0;h<n;h++){
   const x=(h+.5)/n*2-1,y=(i+.5)/n*2-1,r=Math.hypot(x,y),noise=field[i*n+h]
   const j=((i+n*(q>>1))*w+h+(q%2)*n)*4
   if(light&&q===2){streakTexel(pixels,j,x,y);continue}
   let value=1,alpha
   if(light){
    alpha=q===0 ? Math.exp(-r*5.5)*(1-smooth(r)) : smooth(1-Math.abs(y))*smooth(1-Math.abs(x)**2)
   }else{
    const edge=smooth((.94-r+.36*noise)*1.72)
    alpha=edge*smooth((1-r)*4)*clamp(.61+noise*.71)
    value=clamp(.82+.25*noise+.157*y)
   }
   pixels[j]=pixels[j+1]=pixels[j+2]=255*value
   pixels[j+3]=255*alpha
  }
 }
 const texture=new T.DataTexture(pixels,w,w)
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}

// Stream billboard corners as one dynamic draw, with no emitter simulation
// state carried across shots or timeline seeks.
function batch(parent,capacity,hot){
 const geo=new T.BufferGeometry()
 function channel(name,size){
  const attr=new T.BufferAttribute(new Float32Array(capacity*4*size),size)
  geo.setAttribute(name,attr.setUsage(T.DynamicDrawUsage))
  return attr
 }
 const xyz=channel('position',3),uv=channel('uv',2),tint=channel('color',4)
 const idx=[]
 for(let k=0;k<capacity*4;k+=4)idx.push(k,k+1,k+2,k,k+2,k+3)
 geo.setIndex(idx)
 const mat=new T.MeshBasicMaterial({map:atlas(hot),transparent:true,depthWrite:false,
  blending:hot?T.AdditiveBlending:T.NormalBlending,vertexColors:true,toneMapped:!hot,fog:!hot,
  side:T.DoubleSide})
 mat.forceSinglePass=true
 const obj=new T.Mesh(geo,mat)
 obj.name=hot?'Arc light & hot metal':'Suspended road dust'
 obj.renderOrder=hot?35:32;obj.frustumCulled=false
 parent.add(obj)
 let count=0
 function card(x,y,z,ax,ay,az,bx,by,bz,red,green,blue,alpha,q){
  if(alpha<.003||count>=capacity)return
  const k=4*count++,u=.5*(q%2)+.003,v=.5*(q>>1)+.003
  xyz.setXYZ(k,x-ax-bx,y-ay-by,z-az-bz)
  xyz.setXYZ(k+1,x+ax-bx,y+ay-by,z+az-bz)
  xyz.setXYZ(k+2,x+ax+bx,y+ay+by,z+az+bz)
  xyz.setXYZ(k+3,x-ax+bx,y-ay+by,z-az+bz)
  uv.setXY(k,u,v);uv.setXY(k+1,u+.494,v);uv.setXY(k+2,u+.494,v+.494);uv.setXY(k+3,u,v+.494)
  for(let i=k;i<k+4;i++)tint.setXYZW(i,red,green,blue,alpha)
 }
 function flush(){
  geo.setDrawRange(0,count*6)
  obj.visible=count>0
  if(count)xyz.needsUpdate=uv.needsUpdate=tint.needsUpdate=true
  count=0
 }
 return {card,flush}
}

// The final sun wheel. Two channels of one texture carry turbulent flame
// and five ink drawings. Both are generated locally and sampled on the GPU.
function etching(){
 const n=1024,rand=randomSeed(66078)
 const canvas=s=>{const c=document.createElement('canvas');c.width=c.height=s;return c.getContext('2d')}
 const ctx=canvas(n)
 ctx.fillStyle='black';ctx.fillRect(0,0,n,n)
 ctx.globalCompositeOperation='lighter'
 for(const [w,a] of [[6,.43],[14,.27],[29,.15],[53,.09],[144,.065],[512,.05]]){
  const tile=canvas(w),data=tile.createImageData(w,w)
  for(let i=0;i<data.data.length;i+=4){
   data.data[i]=rand()*255
   data.data[i+3]=255
  }
  tile.putImageData(data,0,0)
  ctx.globalAlpha=a
  ctx.drawImage(tile.canvas,0,0,n,n)
 }
 ctx.globalAlpha=1
 ctx.lineCap=ctx.lineJoin='round'
 ctx.strokeStyle=ctx.fillStyle='#00ff00'
 ctx.scale(n/660,n/660);ctx.translate(5,90)
 const ink=(d,w=2.25)=>{ctx.lineWidth=w;ctx.stroke(new Path2D(d))}
 const fill=d=>ctx.fill(new Path2D(d))
 // Ape, high on the left.
 ctx.save();ctx.translate(20,23);ctx.scale(.96,.94)
 ink('M111 39 Q102 9 122 8 Q137 -3 152 12 L161 13 L166 48 Q157 62 139 76 Q123 82 110 53 L102 46 Q97 26 111 39 Z M117 20 Q127 36 140 31 L153 24 M112 34 Q111 55 126 52 L137 45 L150 49 Q161 44 157 33 M122 65 Q130 56 149 61 L153 65 M106 46 Q64 43 51 85 Q27 96 27 151 L2 176 M39 116 Q46 142 84 155 Q97 166 115 165 M70 90 Q62 123 91 142 M159 51 Q206 38 218 80 Q237 88 246 137 L238 173 M198 93 Q208 135 178 148 M105 71 L133 110 L171 67 M132 119 L129 151 M94 163 L93 217 L74 249 M174 158 L170 212 L203 250 M107 185 Q128 207 156 184 M111 216 Q134 235 152 216')
 fill('M113 30 L130 36 L117 43 Z M155 29 L140 37 L153 40 Z M128 48 L134 49 L132 44 Z M139 45 L141 49 L147 48 Z')
 ink('M61 74 L90 61 M87 149 L70 146 L61 134 M45 110 L50 101 M66 172 L53 181 L64 165 M124 92 L103 68 M171 78 L184 71 M101 187 L112 192 M117 10 L133 9 M120 128 L115 111',1.3)
 ink('M112 23 Q104 28 109 40 M135 19 Q142 17 151 19 M109 78 Q112 92 121 97 M114 85 L113 96 L124 104 M168 67 L160 83 L156 79 M74 95 Q84 126 102 133 M96 110 L109 129 M49 120 Q36 129 43 145 M48 98 Q56 86 65 90 M46 159 Q49 169 56 169 M193 113 Q191 128 179 134 M208 91 Q218 111 215 119 M171 162 L156 177 L162 174 M139 172 Q151 167 158 157 M115 167 L120 172 M59 103 L59 110 M90 52 L82 57 M206 104 L204 122 M100 199 L105 204 M112 212 L119 218 M88 228 L94 225 M93 234 L98 227',1.45)
 fill('M123 54 Q131 49 140 51 Q151 51 152 55 L139 54 L128 57Z')
 ctx.restore()
 // The folded forelegs and curved mouth of the Frog.
 ctx.save();ctx.translate(13,-20)
 ink('M35 325 L55 287 Q65 277 77 293 L91 286 Q109 240 146 270 L162 288 Q188 289 210 315 Q246 321 268 362 Q293 404 276 430 L257 452 Q237 452 217 444 M33 326 Q27 340 44 357 L80 389 Q110 411 151 388 M35 325 Q92 303 165 340 Q192 354 205 339 M100 288 Q113 263 133 277 Q145 289 127 297 L102 293 Z M47 308 Q52 286 61 294 L61 302 M70 382 L42 398 L32 435 L22 446 L35 454 L51 446 L69 409 M133 392 Q140 414 123 431 L98 445 L87 463 M196 369 Q234 342 259 379 L268 414 M188 384 L166 415 L164 455')
 fill('M110 287 Q118 274 126 280 Q131 296 110 287 M67 307 L72 302 L75 308 Z')
 ink('M39 339 Q67 328 108 338 M92 359 Q119 366 137 354 M99 303 L105 307 M121 308 L126 315 M137 302 L144 309 M147 318 L157 325 M176 326 L188 331 M55 414 L50 426 M224 327 Q257 343 261 362 M247 379 L253 387 M250 394 L257 407 M193 373 Q215 359 222 362',1.4)
 ink('M169 328 L176 330 M79 324 Q94 319 111 325 M74 294 L78 299 M174 335 L179 337 M137 303 L132 299 M211 336 Q229 335 246 350 M170 364 Q187 357 191 346 M121 411 Q130 416 137 412 M47 390 L49 398 M57 383 L54 394 M81 410 L75 417 M150 400 L148 420 M227 364 L235 366 M239 361 L244 364 M244 373 L254 377',1.25)
 fill('M115 277 C122 275 130 278 128 289 Q114 298 110 287 L115 277 Z')
 ctx.restore()
 // Crane in flight.
 ctx.save();ctx.translate(-42,19)
 ink('M441 2 Q492 53 531 58 Q555 44 574 47 L599 57 L566 59 Q555 65 545 78 Q581 73 619 80 Q603 91 577 89 Q594 100 609 108 Q566 108 538 93 L526 103 L502 102 Q477 103 467 115 M516 99 Q472 129 444 125 Q459 111 485 98 Q447 104 441 94 L488 75 Q464 57 441 2 Z')
 ink('M456 22 Q476 53 510 61 M458 37 Q485 66 515 70 M475 61 L499 76 M556 84 L586 84 M545 88 L568 96 M487 114 L464 120 M512 78 Q524 78 530 68',1.3)
 fill('M564 51 L570 52 L566 54 Z')
 ink('M449 15 Q459 31 472 42 M454 36 L478 57 M535 71 Q549 67 553 59 M478 96 Q498 91 510 79 M496 99 L507 95 M564 88 L583 96 M493 95 Q469 110 456 114 M547 73 L558 63 L559 57',1.22)
 ctx.restore()
 // Wolf tipped back in a howl, above the roaring Bear.
 ctx.save();ctx.translate(385,31);ctx.scale(.85,.91);ctx.translate(-431,0)
 ctx.save();ctx.translate(22,5)
 ink('M462 280 C459 236 479 202 513 193 Q551 180 566 154 L571 124 L580 143 L597 126 L620 119 L641 112 Q650 111 644 125 L621 140 L609 161 Q619 167 638 154 Q645 164 634 174 L618 185 Q608 225 594 233 L589 264 L566 252 Q528 263 502 251 L485 278 M561 170 Q568 209 603 224 M535 200 L560 188 M520 244 Q489 236 491 214 M586 145 L581 170 L594 192 M552 170 L553 186 M569 223 L577 233 L575 221')
 fill('M633 114 L647 111 L644 121 L635 124 Z M597 133 L612 126 L604 135 Z')
 ink('M605 145 L610 151 L618 144 M620 140 L624 145 L628 135 M596 171 L603 180 M569 203 L589 220 L586 205 M587 237 L584 245',1.3)
 ctx.restore()
 ink('M423 407 Q451 352 487 331 L527 291 Q541 277 558 278 Q563 247 581 266 L589 277 L618 279 L628 292 L658 297 Q670 308 659 319 L624 317 Q601 334 618 348 L640 352 L661 360 Q657 371 640 372 L625 368 Q628 414 603 443 M613 316 Q590 340 607 356 L631 366 M586 275 Q577 261 571 275 L570 287 M574 296 Q547 311 567 359 Q566 389 553 405 M526 313 Q505 339 509 355 M491 363 L462 423 M592 372 L596 394 L601 385')
 fill('M640 294 Q660 288 667 301 L661 311 L647 309 Z M604 292 L621 299 Q610 303 604 292 Z')
 ink('M630 315 L632 324 L637 317 M649 317 L646 327 L643 318 M614 355 L619 349 L623 356 M585 305 Q594 296 603 301 M576 322 L586 311 M584 344 L583 329 M580 365 L587 373 M512 354 L531 339 M611 389 L611 401',1.5)
 ctx.save();ctx.translate(22,5)
 ink('M628 135 Q626 151 614 160 L612 169 M628 128 L600 141 L591 149 M602 159 L611 171 L607 160 M583 188 L579 172 L576 179 M577 150 L575 140 M550 189 L541 196 M544 209 L550 216 L548 203 M559 202 L571 221 M563 223 L560 229 M529 223 L516 224 M508 230 L520 234 M579 238 L583 243 M582 226 L583 237 M567 250 L567 237 M525 191 L509 202 M563 159 L555 165 M479 232 Q483 229 484 221 M639 131 L637 136',1.32)
 ctx.restore()
 ink('M631 285 Q639 290 642 292 M590 285 Q585 276 577 277 M581 298 L569 305 L573 298 M599 313 L594 317 M593 322 L590 338 M601 361 L610 367 M627 318 L630 315 M626 366 L640 368 M582 385 L591 398 M586 405 L581 395 M568 375 Q576 384 575 393 M531 363 L542 357 M535 343 L532 354 M499 324 L512 316 M466 376 Q471 381 467 389 M489 355 Q494 350 498 340',1.32)
 fill('M616 301 Q628 304 629 299 L613 287 L619 295 L606 292 Z M615 320 Q605 331 614 346 L623 349 Q612 341 624 317 Z')
 ctx.restore()
 const tex=new T.CanvasTexture(ctx.canvas)
 tex.minFilter=T.LinearMipmapLinearFilter
 return tex
}

function sunWheel(parent,camera){
 const params={ink:{value:etching()},light:{value:0},clock:{value:0},sun:{value:0},scale:{value:1},aspect:{value:1}}
 const mat=new T.ShaderMaterial({
  uniforms:params,transparent:true,depthWrite:false,toneMapped:false,
  vertexShader:`
   varying vec2 ray;
   uniform float scale,aspect;
   void main(){
    ray=position.xy*2.8;
    vec4 p=projectionMatrix*modelViewMatrix*vec4(0.,0.,0.,1.);
    p.xy+=p.w*ray*vec2(scale/aspect,scale);
    gl_Position=p;
   }`,
  fragmentShader:`
   varying vec2 ray;
   uniform sampler2D ink;
   uniform float light,clock,sun;
   void main(){
    float r=length(ray);
    vec2 uv=ray*.49+.5;
    vec4 embers=texture2D(ink,clamp(uv,0.,1.));
    float n=texture2D(ink,fract(uv*.92+vec2(.03,clock*.051))).r;
    float fire=.7*embers.r+.30*n;
    vec3 color;
    float alpha;
    if(sun>.5){
     float glow=exp(-1.95*r*r);
     float disk=1.-smoothstep(.74,1.,r+.05*(fire-.5));
     color=mix(vec3(.105,.158,.25),vec3(.82,.83,.85),min(1.,glow+disk));
     color+=vec3(.18,.119,.034)*disk+fire*.043;
     alpha=min(.98,.79+.22*disk);
    }else{
     float burn=r+.125*(fire-.5)+.08*(n-.5);
     float disk=smoothstep(.0,.075,light-burn);
     float edge=exp(-abs(light-burn)*19.);
     float glow=exp(-max(0.,burn-light)*7.);
     color=mix(vec3(.56,.115,.036),vec3(1.14,.78,.38),smoothstep(.08,.85,fire));
     color+=vec3(.22,.13,.09)*(1.-r);
     float line=embers.g*smoothstep(.04,.18,light-burn);
     color=mix(color,vec3(.185,.034,.023),line*(1.-.31*n));
     color*=.68+.32*disk;
     color+=vec3(.76,.525,.17)*edge;
     alpha=.83*disk+.14*edge+.26*glow;
    }
    gl_FragColor=vec4(color,clamp(alpha,0.,1.));
   }`
 })
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),mat)
 mesh.frustumCulled=false;mesh.renderOrder=21;mesh.name='The five animals'
 mesh.visible=false;parent.add(mesh)
 const forward=new T.Vector3()
 return (shot,center)=>{
  const sun=shot?.id==='falcon-sun'
  mesh.visible=sun||shot?.id==='hero'&&!shot?.mastodon
  if(!mesh.visible)return
  camera.getWorldDirection(forward)
  mesh.position.copy(center).addScaledVector(forward,sun?5.3:3.7)
  params.scale.value=(sun?1.06:1.33)*Math.min(1,camera.aspect/1.31)
  params.aspect.value=camera.aspect
  params.sun.value=+sun
  params.clock.value=shot.clock
  params.light.value=.16+.83*smooth(shot.u*2.25)
 }
}

export function dust(scene,renderer,camera,model,finish){
 const parent=new T.Group()
 parent.name='Practical effects'
 scene.add(parent)
 const smoke=batch(parent,740,false),glare=batch(parent,310,true)
 const emblem=sunWheel(parent,camera)
 const rubble=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),
  new T.MeshLambertMaterial({color:0x858991,flatShading:true}),500)
 rubble.name='Asphalt chips';rubble.frustumCulled=false
 rubble.instanceMatrix.setUsage(T.DynamicDrawUsage)
 parent.add(rubble)
 parent.traverse(o=>o.layers.set(1))
 const rand=randomSeed(95377)
 const rock=new T.Object3D(),tone=new T.Color()
 const stoneTints=Float32Array.from({length:500},()=>.24+.7*rand())
 const powder=[],gravel=[],arcs=[],steam=[],haze=[]
 // Every burst stays on the facade after its paw has released. The Falcon
 // edit maps into this same source clock, including on single-frame seeks.
 function strikes(broadShin){
  const chips=[],fines=[]
  const grit=randomSeed(38612)
  function strike(event,power,modern,classic){
   const [y,depth]=broadShin?classic:modern
   const inward=event.startsWith('ape')?1:-1,t=timing[event]
   const z=depth+wallSet.z
   for(let i=0;i<Math.round(9*power);i++){
    const a=grit()*tau
    const radius=power*(.11+.13*grit())
    fines.push({inward,t:t+grit()*.039,y,z,dx:(.46+grit()*.68)*power,
     dy:power*(Math.sin(a)*.87-.53),dz:power*Math.cos(a)*1.36,
     life:.36+grit()*.29+.19*power,radius,tilt:a,q:i%4})
   }
   for(let i=0;i<Math.round(14*power);i++){
    const spin=grit()*tau
    chips.push({inward,t:t+grit()*.042,y,z,dx:(.57+grit()*2.13)*power,
     dy:power*(grit()*2.4-1.79),dz:power*(grit()-.5)*3.43,
     size:(.009+grit()**3*.021)*power,life:.48+grit()*.39,
     shade:.45+grit()*.84,spin})
   }
  }
  // Coordinates of the loaded pad at impact in each casting. Keep each
  // chip at its original contact even when seeking past the next stride.
  strike('ape-grip-1',.97,[4.944,.957],[4.857,1.014])
  strike('ape-grip-2',.97,[6.064,-.871],[5.977,-.925])
  strike('ape-grip-3',.97,[7.156,.957],[7.07,1.014])
  strike('ape-kick',1.39,[5.398,.569],[5.212,.572])
  strike('ape-kick',1.39,[4.642,-.103],[4.854,-.12])
  strike('wolf-paw-1',.74,[4.278,.166],[4.229,.21])
  strike('wolf-paw-2',.74,[3.674,-.388],[3.697,-.48])
  strike('wolf-paw-3',.74,[7.054,.166],[7.005,.21])
  strike('wolf-paw-4',.74,[6.451,-.388],[6.473,-.48])
  strike('wolf-paw-5',.74,[9.67,.166],[9.621,.21])
  // The Wolf springs off the hind paws while releasing the leading forepaw.
  strike('wolf-kick',.86,[9.899,-.321],[10.17,-.41])
  strike('wolf-kick',1.28,[7.557,.38],[7.528,.47])
  strike('wolf-kick',1.28,[7.72,-.56],[7.689,-.69])
  return {chips,fines}
 }
 const wallBursts=[strikes(false),strikes(true)]
 function spray(band,frame,x,z,power,heavy=false,lead=0){
  const unique=typeof frame!=='number'
  const born=unique?timing[frame]-lead/reel.fps:(frame-1)/24
  let clipTime=born
  if(unique){
   const shot=starts[band], [a,b]=shot.motion
   clipTime=(a[1]+(b[1]-a[1])*(born*reel.fps-shot.frame)/(b[0]-a[0]))/reel.modelFps
  }
  const where=z+(band==='wolf-bridge'?0:band.startsWith('team-')?5*clipTime:groundAt(clipTime))
  for(let i=0;i<(heavy?23:8);i++){
   const angle=rand()*tau,c=Math.cos(angle),s=Math.sin(angle)
   const speed=power*(.43+rand()*1.68)
   powder.push({band,unique,t:born+rand()*.064,x:x+c*power*.18,z:where+s*power*.18,
    dx:c*speed,dz:s*speed,h:power*(.21+rand()*(heavy?.88:.5)),
    size:power*(.51+rand()*.74),life:(heavy?1.45:.77)+rand()*.93,
    roll:rand()*tau,spin:rand()*.9-.45,alpha:(heavy?.44:.446)*(.53+rand()*.73),q:i%4})
  }
  if(frame==='split')return // The short lateral steps only scuff up fines.
  for(let i=0;i<(heavy?32:10);i++){
   const angle=rand()*tau,speed=power*(.92+rand()*2.96)
   gravel.push({band,unique,t:born+rand()*.069,x,z:where,dx:Math.cos(angle)*speed,dz:Math.sin(angle)*speed,
    up:power*(.72+rand()*2.39),size:power*(.009+rand()**3*.040),spin:rand()*tau})
  }
 }
 // Alternating stance at speed, then shorter placements under braking.
 for(const [i,f] of [1,10,21,31,42,53,64,75,85,96,109].entries())
  spray('Ape',f,i%2?-6.56:-5.84,-.86,.84)
 for(const f of [1,19,40,62,84,106])for(const s of [-1,1]){
  spray('Frog',f,-2.04+s*.84,2.46,.61)
  spray('Frog',f+(f<100?4:8),-2.04+s*1.64,.32,1.02)
 }
 for(const [i,f] of [-5,3,11,19,27,35,43,51,59,67,75,83,91,99,108].entries()){
  const s=i%2?-1:1
  spray('Bear',f,2.5+s*1.08,-1.51,.73)
  spray('Bear',f+1,2.5-s*.84,1.45,.76)
 }
 for(const [i,f] of [-3,6,15,24,33,42,51,60,69,78,87,96,106,117].entries()){
  const s=i%2?-1:1
  spray('Wolf',f,6.2+s*.5,-1.82,.61)
  spray('Wolf',f,6.2-s*.185,.26,.52)
 }
 // Shot-specific foot plants and the mass of the assembled machine.
 for(const s of [-1,1]){
  spray('Frog',-10,-2.04+s*1.6,.32,1.05)
  spray('bear-launch','bear-push',s*1.03,1.26,1.12,true)
  spray('frog-rise','frog-push',s*1.79,-3.56,1.18,true)
  // Front pads meet the street first. These are the actual sole centers
  // at f69 / f119, before subtracting the continuing street movement.
  spray('frog-bound','bound',s*.84,4.70,1.11,true)
  spray('frog-land','road-hit',s*.84,5.88,1.11,true)
  spray('wolf-bridge','bridge-hit',s*.46,-1,.94)
 }
 spray('Ape',-8,-6.56,-.86,.96)
 const right=new T.Vector3(),up=new T.Vector3(),view=new T.Vector3()
 const strikesOnRoad=groundStrikes({smoke,rubble,rock,tone,right,randomSeed})
 const makeJet=ninjaSparks({renderer,view,face,glare,randomSeed,finish})
 function latch(id,bone,x,y,z,power,side){
  const t=timing[id],jet=makeJet(id,bone,x,y,z,power,side)
  arcs.push({id,bone,t,x,y,z,power,flash:true,jet})
  for(let i=0;i<18;i++){
   const phi=(rand()-.46)*2.44,speed=(1.29+rand()*3.55)*power
   arcs.push({id,bone,t:t+rand()*.083,x,y,z,power,dx:Math.cos(phi)*speed*side,
    dy:Math.sin(phi)*speed+.49,dz:(rand()-.38)*3,life:.17+rand()*.38,scale:.55+rand()*.75})
  }
  for(let i=0;i<7;i++)steam.push({id,jet,bone,t:t+rand()*.08,x,y,z,power,dx:side*(.28+rand()*1.52),dz:(rand()-.35)*1.4,dy:.24+rand()*.74,q:i%4,life:.61+rand()*.51})
 }
 for(const s of [-1,1]){
  latch('body','Bear',s*.65,-.99,.62,.72,s)
  latch(s<0?'ape-shoulder':'wolf-shoulder','Bear',s*1.43,.49,.69,.82,s)
  latch('helmet','Crane',s*.4,.07,.53,.44,s)
  latch('burst','Bear • retracting crossbar',s*.59,.05,.28,.33,s)
 }
 latch('red','Ape glove',-.22,.08,.37,.51,-1)
 latch('blue','Wolf glove',.23,.1,.37,.51,1)
 // Seed the entire route once. World positions survive all cuts and
 // direct seeks. Never wrap an existing sheet back into the camera.
 const hazeRand=randomSeed(52113)
 for(let i=0;i<356;i++){
  const rand=hazeRand
  const deep=i%89>26
  haze.push({x:(i%2?1:-1)*(deep?7.4+rand()*4:1+rand()*9),
   y:deep?.66+rand()*5.2:.04+rand()*.36,z:-67+rand()*268,
   phase:rand()*tau,w:deep?5+rand()*6:3+rand()*3.7,h:deep?3+rand()*4:.61+rand()*1.22,
   alpha:deep?.192:.114,q:i%4})
 }
 let ax,ay,az,bx,by,bz
 function face(x,y,z,w,h,a,r,g,b,opacity,q,layer=smoke){
  const d=(camera.position.x-x)*view.x+(camera.position.y-y)*view.y+(camera.position.z-z)*view.z
  if(d<.28)return
  const c=Math.cos(a),s=Math.sin(a)
  opacity*=smooth((d-.28)/Math.max(1,w*.7))
  layer.card(x,y,z,(ax*c+bx*s)*w,(ay*c+by*s)*w,(az*c+bz*s)*w,
   (bx*c-ax*s)*h,(by*c-ay*s)*h,(bz*c-az*s)*h,r,g,b,opacity,q)
 }
 const nodes=new WeakMap(),jointPoint=new vector(),flare=new vector(),origin=new vector()
 const lockShot={body:'torso-lock','ape-shoulder':'arms-lock','wolf-shoulder':'head-lock',helmet:'head-lock',red:'ape-glove',blue:'wolf-glove',burst:'chest-flash'}
 const empty=[0,0,0]
 const shotPoses={'ape-run':'Ape','bear-breach':'Bear','bear-launch':'Bear','wolf-run':'Wolf'}
 const mist=Array.from({length:36},(_,i)=>({q:i%4,x:rand()*2-1,y:rand(),z:rand()*2-1,w:rand(),a:rand()*tau}))
 // Right foot, left knee and the settling rear foot land separately.
 // Keep the dust at each strike point as the leg rises off the road.
 spray('torso-lock','body',-1.65,2.38,1.49,true,moves.plantLead)
 spray('torso-lock','body',1.41,-1.76,1.83,true,-4)
 spray('torso-lock','body',1.66,-.76,.78,false,-50)
 // The long run has its own contacts. Sample centers in the formation
 // lanes at touchdown, including the Wolf's distinct front and rear pairs.
 const plant=(name,frame,x,z,power)=>spray('team-'+name,frame+1,x,z,power)
 for(const [i,f] of [-11,0,9,20,31,41,52,63,74,85,95,106,117].entries())
  plant('Ape',f,i%2?1.56:1.01,f<10?-.05:-.32,.84)
 for(const side of [-1,1]){
  for(const f of [-4,18,39,61,83,105])plant('Frog',f,5.1+side*.84,3.02,.61)
  for(const f of [1,22,44,66,88,109])plant('Frog',f,5.1+side*2.33,-.88,1.02)
 }
 for(let f=-6;f<126;f+=8){
  const side=(f-2)%16?1:-1
  plant('Bear',f,-2.4+side*1.08,-1.2,.73)
  plant('Bear',f+1,-2.4-side*.84,1.83,.76)
 }
 for(let f=-20;f<126;f+=20){
  plant('Wolf',f+5,-6.64,1.08,.52)
  plant('Wolf',f+7,-6.16,1.08,.52)
  plant('Wolf',f+15,-5.93,-.87,.61)
  plant('Wolf',f+17,-6.87,-.87,.61)
 }
 // The wider rear pair takes the weight seven frames after the hands.
 // Eject grit at the planted pads, then leave it behind as the body rises.
 for(const s of [-1,1]){
  spray('frog-bound','bound',s*2.39,-1.14,1.24,true,-7)
  spray('frog-land','road-hit',s*2.39,-.05,1.24,true,-7)
 }
 for(const [f,x] of [[1.5,-4.35],[8,-6.64],[14.5,-8.65],[3.5,4.9],[8.5,5.5],[13.5,7.35]]){
  spray('arms-lock','split',x,0,x<0?.81:.66,false,-f)
 }
 // In the two successive Frog cuts the source clip starts from zero.
 // Transport the old spray into the new street origin across that edit.
 const carry={'arms-lock':{'torso-lock':empty}}
 for(const [next,prior] of [['frog-land','frog-bound'],['frog-track','frog-land']]){
  const end=starts[prior].motion.at(-1)[1]/reel.modelFps
  carry[next]={[prior]:[0,0,-groundAt(end)]}
 }
 return function update(t,travel,activeModel,shot={}){
  const {id='',clock=t,u=0}=shot
  const crew=id==='team-approach',breach=id==='bear-breach'
  const blue=crew?smooth((shot.source-47)/20)*(1-smooth((shot.source-83)/22)):0
  const offsets={[id]:empty,...carry[id]}
  const yoke=shot.mastodon==='arms'
  if(crew)for(const actor of yoke?['Frog','Bear']:['Frog','Bear','Ape','Wolf'])
   offsets['team-'+actor]=[moves.laneShift(shot,actor),0,0]
  if(id==='mastodon-yoke')offsets['torso-lock']=empty
  if(id==='wolf-bridge')offsets[id]=[0,4,travel]
  const ninja=isNinja(shot)
  if(shotPoses[id]&&!(ninja&&id==='bear-launch'))offsets[shotPoses[id]]=moves.streetTransform(shot,shotPoses[id])
  if(!nodes.has(activeModel)){
   const map={}
   activeModel.traverse(o=>{map[o.name]=o;if(o.userData.name)map[o.userData.name]=o})
   // Match the same physical profile used by the wall stride solver.
   const broad=map.Ape__shin_L?.children.some(o=>{
    if(!o.isMesh)return false
    if(!o.geometry.boundingBox)o.geometry.computeBoundingBox()
    return o.geometry.boundingBox.min.x<-.66
   })
   map.classicFootprints=broad
   map.wallBurst=wallBursts[broad?1:0]
   nodes.set(activeModel,map)
  }
  const bones=nodes.get(activeModel)
  function joint(name,x=0,y=0,z=0,point=jointPoint){
   const bone=bones[name]||bones[T.PropertyBinding.sanitizeNodeName(name)]
   point.set(x,y,z)
   return bone?point.applyMatrix4(bone.matrixWorld):point
  }
  camera.updateMatrixWorld()
  right.setFromMatrixColumn(camera.matrixWorld,0);up.setFromMatrixColumn(camera.matrixWorld,1)
  view.setFromMatrixColumn(camera.matrixWorld,2)
  ax=right.x;ay=right.y;az=right.z;bx=up.x;by=up.y;bz=up.z
  emblem(shot,id==='falcon-sun'?origin.set(0,20,0):origin.set(0,4.32,.53))
  // These shots are above the cloud deck. Clear any previously batched
  // ground effects on direct seeks while keeping the backlit sun wheel.
  if(shot.actor==='Falcon'){
   smoke.flush();glare.flush()
   rubble.count=0;rubble.visible=false
   return
  }
  for(const p of haze){
   const z=p.z-(shot.travel??travel)+clock*.13
   const edge=1-smooth((Math.abs(z)-30)/14)
   if(!edge)continue
   const sway=Math.sin(p.phase+clock*.51)
   face(p.x+sway*.66,p.y,z,p.w,p.h,.095*sway,.365,.405,.45,p.alpha*(.83+.17*sway)*edge,p.q)
  }
  // Clocked tread plumes follow the street through the cut into Formation.
  for(const hit of shot.mastodonDust||[]){
   for(const p of mist.slice(0,6)){
    const age=hit.age-.038*p.y
    if(age<=0||age>1.17)continue
    const spread=.83*(1-Math.exp(-4.35*age))
    const size=.42+spread+.3*p.w
    const alpha=.33*smooth(age*16)*(1-smooth(age/1.17))
    face(hit.x+p.x*spread,.08+age*p.y*.42,hit.z+p.z*spread-age*.28,
     size,size*.57,p.a+.61*age,.38,.35,.32,alpha,p.q)
   }
  }
  // First vent on the grounded Bear, then the two shoulder detents at
  // the Frog lock. The latches follow the Bear as the combined pair lifts.
  if(shot.mastodon&&clock>=950/24&&clock<1064/24){
   for(const [f,x,y,z] of [[950,1.35,.52,-1.13],[1045,1.51,.52,.21]]){
    const age=clock-f/24
    if(age<0||age>.77)continue
    for(const sign of [-1,1]){
     const at=joint('Bear',sign*x,y,z)
     const flash=Math.exp(-16*age)
     face(at.x,at.y,at.z,1.34,.69,0,1,.58,.18,.96*flash,0,glare)
     for(const p of mist.slice(0,12)){
      const size=.17+Math.sqrt(age)*.84
      face(at.x+sign*(1.24+p.x)*age,at.y+p.y*age,at.z+p.z*age,
       size,.72*size,p.a+age,.61,.59,.56,.24*smooth(age*19)*(1-smooth(age/.77)),p.q)
     }
    }
   }
  }
  if(breach||crew){
   for(const p of mist){
    const wave=Math.sin(p.a+1.28*clock),w=2+p.w*2
    if(breach){
     // Fines rolling through the construction yard, swept past Bear.
     const x=(p.x>.1?1:-1)*(1.4+Math.abs(p.x)*2),z=p.z*11+4.7-10*u
     face(x,.05+3.25*p.y,z,w*.87,w*.93,p.a+.22*t,.52,.48,.43,.209+.049*wave,p.q)
    }else if(crew){
     const x=p.x*10+.99*wave,z=p.z*8+2.2-travel*.54
     if(blue)face(x,p.y*3.1,z+1,w*1.7,w*.97,.13*wave,.23,.38,.51,blue*(.265+.043*wave),p.q)
     face(x,p.y*.35,z,w,w*.46,.14*wave,.45,.46,.46,.19+.08*blue,p.q)
    }
   }
  }
  if(crew||id.startsWith('frog-')){
   for(const s of [-1,1]){
    const eye=joint('Crown slide',.432*s,.49,1.43).addScaledVector(view,.042)
    const w=.47+.36*blue
    face(eye.x,eye.y,eye.z,w,w,0,1,.012,.028,.73+.44*blue,0,glare)
    face(eye.x,eye.y,eye.z,w*.47,w*.037,0,1,.083,.06,.32+.31*blue,1,glare)
   }
  }
  if(id==='wolf-bridge'){
   const src=shot.sourceFrames[0]+u*(shot.sourceFrames[1]-shot.sourceFrames[0])
   const alpha=smooth((src-899)/11)*(1-smooth((src-920)/13))
   if(alpha>0){
    joint('Wolf',0,0,0,origin)
    joint('Wolf head',0,0,0,flare)
    origin.lerp(flare,.45).addScaledVector(view,.84)
    // A single blue corona spreads along the chassis and dies as it lands.
    face(origin.x,origin.y,origin.z,6.4,5.9,0,.027,.29,1,.92*alpha,0,glare)
    face(origin.x,origin.y,origin.z,3.12,2.87,0,.08,.79,1,1.12*alpha,0,glare)
    flare.sub(origin)
    const angle=Math.atan2(flare.dot(up),flare.dot(right))
    face(origin.x,origin.y,origin.z,2.31,.54,angle,.72,1,1,1.17*alpha,1,glare)
    for(let i=0;i<27;i++){
     const f=i/26-.5,a=f*9-clock*11
     const q=.52*Math.sin(a),height=q*.83+.16*Math.cos(a*3.6)
     const dx=f*3.45,dy=height
     const x=origin.x+dx*ax+dy*bx,y=origin.y+dx*ay+dy*by,z=origin.z+dx*az+dy*bz
     face(x,y,z,.35,.132,.56*Math.cos(a),.17,.89,1,.75*alpha,1,glare)
    }
   }
  }
  if(id==='hero'){
   const depth=origin.sub(camera.position).dot(view)*-1+3.6
   const span=depth*Math.tan(camera.fov*Math.PI/360)*Math.min(1,camera.aspect/1.31)*1.34
   for(const p of mist){
    const angle=p.a+.06*u,dist=(.18+.79*smooth(u*2.25)+.14*p.x)*span
    const x=Math.cos(angle)*dist,y=Math.sin(angle)*dist
    const world=flare.copy(camera.position).addScaledVector(view,-depth+.18).addScaledVector(right,x).addScaledVector(up,y)
    face(world.x,world.y,world.z,.04+.095*p.w,.012,angle,1,.44,.061,.83*(1-u*.69),1,glare)
   }
  }

  // The camera cuts before the launch clouds and the last heel plant
  // have dispersed. They stay on the pavement under their own clock.
  const prev=id==='torso-lock'?'frog-rise':null
  const plants=ninja?strikesOnRoad(shot,bones.classicFootprints,activeModel.userData.bearGen2):-1
  if(plants<0)for(const p of powder){
   const offset=offsets[p.band]??(prev===p.band?empty:null)
   if(!offset)continue
   const a=(p.unique?clock:t)-p.t,k=a/p.life
   if(k<0||k>=1)continue
   const drag=(1-Math.exp(-2.1*a))*.52
   const x=p.x+p.dx*drag+a*.15+offset[0],z=p.z-travel+p.dz*drag+offset[2]
   const y=.022+offset[1]+p.h*(1-Math.exp(-a*1.85))
   const wide=p.size*(.21+.88*(1-Math.exp(-3.3*a))+.4*k)
   const v=p.alpha*smooth(a*19)*(1-smooth(k))
   if(k<.6)smoke.card(x,-.009+offset[1],z,wide,0,0,0,0,wide,.038,.034,.032,v*.89*(1-k),p.q)
   face(x,y,z,wide,wide*(.54+.22*k),.27*Math.sin(p.roll)+p.spin*a,
    .375+.11*k,.322+.125*k,.258+.173*k,v,p.q)
  }
  if(id==='torso-lock'||id==='arms-lock'){
   const delay=clock-timing.body
   // A low wave of displaced road dust travels further than the chips.
   // The two banks move outward from the actual sole and kneecap.
   for(const p of mist){
    const side=p.x<0?-1:1
    const age=delay+(side===1?-4:moves.plantLead)/24-p.y*.22
    if(age<=0||age>=2.72)continue
    const size=1.9+1.54*p.w+age*.86
    const alpha=.246*smooth(age*5)*(1-smooth((age-.35)/2.37))
    const reach=(4.83+3.6*Math.abs(p.x))*(1-Math.exp(-age*1.17))
    face(side*(1.42+reach),.07+p.y*age*.35,
      (side<0?2.38:-1.76)+p.z*reach*.62,size,size*(.24+age*.092),.096*Math.sin(p.a+age),
      .348,.339,.32,alpha,p.q)
   }
  }
  let count=Math.max(0,plants)
  if(!yoke&&(id==='arms-lock'||id==='head-lock')){
   const {chips,fines}=bones.wallBurst
   // Powder peels off the wall, hangs for a beat, then sinks. Its plane
   // starts parallel to the wall, so no part shows through the facade.
   for(const p of fines){
    const a=clock-p.t,k=a/p.life
    if(a<0||k>=1)continue
    const drag=(1-Math.exp(-4.4*a))*.29
    const gap=.026+p.dx*drag
    const x=p.inward*(gap-wallSet.x),y=p.y+p.dy*drag-.85*a*a,z=p.z+p.dz*drag
    const r=p.radius*(.31+1.69*Math.sqrt(k)+.91*k)
    const angle=p.tilt+.57*a
    const c=Math.cos(angle)*r,s=Math.sin(angle)*r
    const opacity=.36*smooth(a*18)*(1-smooth(k))
    // Tilt the near edge of each plume into the street as it expands.
    const curl=p.inward*Math.min(gap*.68,r*.58)
    smoke.card(x,y,z,curl,c,s,0,-s*.75,c*.75,.44,.43,.41,opacity,p.q)
   }
   // Larger chips rotate and fall faster. Reuse the street debris batch.
   for(const p of chips){
    const a=clock-p.t
    if(a<0||a>=p.life||count>=rubble.instanceMatrix.count)continue
    const size=p.size*(1-smooth((a/p.life-.73)/.27))
    const y=p.y+p.dy*a-5.5*a*a
    if(y<size)continue
    rock.position.set(p.inward*(p.dx*a+p.size*1.3-wallSet.x),y,p.z+p.dz*a)
    rock.scale.set(size*.73,size*.49,size*1.18)
    rock.rotation.set(p.spin+a*11,a*8+p.spin*.71,a*p.spin*5)
    rock.updateMatrix()
    rubble.setColorAt(count,tone.setRGB(p.shade,p.shade*.97,p.shade*.94))
    rubble.setMatrixAt(count++,rock.matrix)
   }
  }
  if(plants<0)for(const p of gravel){
   const offset=offsets[p.band]
   if(!offset)continue
   let a=(p.unique?clock:t)-p.t
   if(a<=0||a>=1.63||count>=500)continue
   // Two parabolic hops with loss of normal and tangential velocity.
   const flight=p.up/5.5,k1=Math.min(a,flight),k2=Math.min(Math.max(0,a-flight),flight*.32)
   const dt=k1+k2*.60+Math.max(0,a-flight*1.32)*.08
   const size=p.size*(1-smooth((a-1.11)/.52))
   const height=Math.max(0,k1*(p.up-5.5*k1)+k2*(p.up*.32-5.5*k2))
   rock.position.set(p.x+p.dx*dt+offset[0],height+size*.48-.014+offset[1],p.z+p.dz*dt-travel+offset[2])
   rock.scale.set(size*.77,size*.53,size*1.18)
   rock.rotation.set(p.spin+dt*6,dt*9+p.spin*.33,p.spin*dt*4)
   rock.updateMatrix()
   const shade=stoneTints[Math.floor(p.spin/tau*stoneTints.length)]
   rubble.setColorAt(count,tone.setRGB(shade,shade*.98,shade*.91))
   rubble.setMatrixAt(count++,rock.matrix)
  }
  rubble.count=count
  rubble.visible=count>0
  if(count)rubble.instanceMatrix.needsUpdate=rubble.instanceColor.needsUpdate=true
  // Falcon tags its shared pre-roll with falconTime:null. Both recuts
  // retain their original arcs and offsets, including Mastodon overrides.
  for(const p of steam){
   if(lockShot[p.id]!==id||yoke&&p.id==='wolf-shoulder')continue
   const a=clock-p.t,k=a/p.life
   if(k<0||k>=1)continue
   const v=(1-Math.exp(-4*a))*.59*p.power,w=(.16+Math.sqrt(k)*.8)*p.power
   const origin=ninja?p.jet.point(bones):joint(p.bone)
   if(!origin)continue
   if(!ninja)origin.set(origin.x+p.x,origin.y+p.y,origin.z+p.z)
   face(origin.x+v*p.dx,origin.y+a*p.dy,origin.z+v*p.dz,w,w*.9,a*p.dx,
    .61,.5+k*.12,.36+k*.23,.28*smooth(a*14)*(1-smooth(k)),p.q)
  }
  for(const p of arcs){
   if(lockShot[p.id]!==id||yoke&&p.id==='wolf-shoulder')continue
   const a=clock-p.t
   if(ninja){
    // Match the timeline's frame snap after progress → seconds round trips.
    if(p.flash)p.jet.draw(bones,Math.abs(a*reel.fps)<1e-7?0:a)
    continue
   }
   if(a<0||a>.66)continue
   const origin=joint(p.bone)
   const x0=origin.x+p.x,y0=origin.y+p.y,z0=origin.z+p.z
   if(p.flash){
    if(a>.28)continue
    const e=p.power*(Math.exp(-a*20)+.28*Math.exp(-Math.abs(a-.072)*58)),w=p.power
    face(x0,y0,z0,1.39*w,1.39*w,0,1,.56,.18,e,0,glare)
    face(x0,y0,z0,.7*w,.09*w,0,1,.81,.46,e,1,glare)
    continue
   }
   if(a>p.life)continue
   const k=a/p.life,vy=p.dy-a*9.75
   const sx=p.dx*ax+vy*ay+p.dz*az, sy=p.dx*bx+vy*by+p.dz*bz
   const w=Math.min(.125,.018*Math.hypot(sx,sy))*p.scale
   const x=x0+p.dx*a,y=y0+p.dy*a-4.875*a*a,z=z0+p.dz*a
   face(x,y,z,w,.012*p.scale,Math.atan2(sy,sx),1,.86-.52*k,.43-.39*k,1-smooth(k),1,glare)
  }
  smoke.flush();glare.flush()
 }
}

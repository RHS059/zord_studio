import {SRGBColorSpace,NoColorSpace,DataTexture,RepeatWrapping,LinearMipmapLinearFilter,LinearFilter} from 'three'

// A single mipmapped, repeating 64 KiB tile. The fine rolled grain varies
// roughness and local slope at close range, never the pigment or silhouette.
// The existing rigid plate charts keep this
// layer registered as the animal folds, moves or becomes a limb.
let micro
function millGrain(limit){
 if(micro)return micro
 const n=128,buf=new Uint8Array(n*n*4)
 let seed=3917
 const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)*2-1
 const roll=Float32Array.from({length:n*8},rnd)
 const sample=(x,y)=>roll[(y&127)*8+((x>>4)&7)]*(1-(x&15)/16)+roll[(y&127)*8+(((x>>4)+1)&7)]*((x&15)/16)
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const i=(y*n+x)*4
  const mill=sample(x,y)
  buf[i]=128+100*rnd()
  buf[i+1]=128+100*rnd()
  buf[i+2]=128+105*mill
  buf[i+3]=128+54*(sample(x,y+1)-sample(x,y-1))
 }
 micro=new DataTexture(buf,n,n)
 micro.name='Rolled steel microstructure'
 micro.wrapS=micro.wrapT=RepeatWrapping
 micro.magFilter=LinearFilter
 micro.minFilter=LinearMipmapLinearFilter
 micro.generateMipmaps=true
 micro.colorSpace=NoColorSpace
 micro.anisotropy=limit
 micro.needsUpdate=true
 return micro
}
function millShader(shader){
 shader.uniforms.millGrain={value:micro}
 shader.fragmentShader='uniform sampler2D millGrain;\n'+shader.fragmentShader.replace(
  '#include <normal_fragment_maps>',
  `#include <normal_fragment_maps>
   #if defined(USE_NORMALMAP_TANGENTSPACE)
    vec4 roll = texture2D(millGrain, vNormalMapUv*128.0)-vec4(0.5);
    float mill = smoothstep(0.79,0.91,metalnessFactor);
    vec2 slope = roll.xy*0.027 + vec2(0.0,roll.a*0.088*mill);
    normal = normalize(normal + tbn[0]*slope.x + tbn[1]*slope.y);
    roughnessFactor=clamp(roughnessFactor+roll.r*0.022+roll.b*mill*0.105,0.20,1.0);
   #endif`)
}

// Material references may share an image while keeping distinct atlas transforms.
// Set the sampler on each texture, including those allocated lazily by the poser.
const slots=['map','emissiveMap','normalMap','roughnessMap','metalnessMap','aoMap','bumpMap']
export function finishArmor(material,renderer){
 if(!material)return
 const limit=renderer.capabilities?.getMaxAnisotropy?.() || 1
 if(material.normalMap?.name?.startsWith('T_Ninja_4K_')&&material.isMeshStandardMaterial){
  millGrain(limit)
  material.onBeforeCompile=millShader
 }
 for (const slot of slots){
  const texture=material[slot]
  if(!texture)continue
  const color=slot==='map'||slot==='emissiveMap'?SRGBColorSpace:NoColorSpace
  if(texture.anisotropy===limit&&texture.colorSpace===color)continue
  texture.anisotropy=limit
  texture.colorSpace=color
  texture.needsUpdate=true
 }
}

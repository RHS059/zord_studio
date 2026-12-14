import {Vector3,Matrix3,PropertyBinding} from 'three'

// Tile 2 in the existing additive atlas: a hot bead, a tapered copper tail,
// and a faint aureole. Never bloom the backdrop or the white armor.
export function streakTexel(pixels,j,x,y){
 const t=(x+1)*.5,d=y/(.14+.22*t)
 const taper=Math.min(1,2.3*t,13*(1-t))
 pixels[j]=255
 pixels[j+1]=255*(.10+.90*t*t)
 pixels[j+2]=255*(.01+.99*t**4)
 pixels[j+3]=255*taper*Math.min(1,Math.exp(-1.5*d*d)+.16*Math.exp(-.21*d*d))
}

const drag=t=>(1-Math.exp(-2.1*t))/2.1

// One pre-seeded fan per socket. The film clock is the only time source;
// no delta time, pose caches or emit-once flags to reset on a seek.
export function ninjaSparks({renderer,view,face,glare,randomSeed,finish}){
 const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
 const rand=randomSeed(47091)
 const center=new Vector3(),velocity=new Vector3(),axis=new Vector3(),width=new Vector3()
 const basis=new Matrix3()
 return function latch(id,bone,x,y,z,power,side){
  const key=PropertyBinding.sanitizeNodeName(bone)
  const shoulder=id.endsWith('-shoulder'),wrist=id==='red'||id==='blue'
  // These close-ups are much tighter than the full-body landing.
  const scale=power*(wrist ? .70 : id==='burst' ? .57 : id==='body' ? 1.47 : 1.06)
  const socket=new Vector3(x,y,z)
  // Seat the arc on the outside rim, not inside the glove. The articulated
  // left cuff has a higher pivot than the Classic single-piece wrist.
  if(id==='red')socket.set(-.42,.17,.57)
  if(id==='blue')socket.set(.43,.12,.58)
  const cuff=id==='blue'?new Vector3(.32,-.23,.48):null
  const fan=Array.from({length:power>=.7?56:40},(_,i)=>{
   const coal=i%7===3,long=i%4===0&&!coal
   // The vertical shoulder seam vents up and down. On horizontal joints
   // the two rakes split across the rim, not straight into the lens.
   const rake=i%2?1:-1,spread=(rand()-.5)*(i%3===0?1.5:.61)
   const pitch=shoulder?rake*(.86+spread*.65):spread+(wrist?-.17:.04)
   const yaw=shoulder ? .84+rand()*.96 : rake===1 ? .11+rand()*.27 : 1.23+rand()*.43
   const speed=scale*(coal ? 2.4+rand()*2 : long ? 9.4+rand()*3.9 : 4.2+rand()*5.9)
   const v=speed*Math.cos(pitch)
   return {
    vx:side*v*Math.cos(yaw),vy:speed*Math.sin(pitch),vz:v*Math.sin(yaw),
    lag:i<10?0:rand()**2*.094,
    life:coal ? (wrist ? .32 : .53)+rand()*.15 : .18+rand()*(long ? .19 : .26),
    shutter:coal ? .014 : long ? .067 : .023+rand()*.025,
    width:scale*(long ? .043 : .022+rand()*.017),gravity:scale*(5.8+rand()*3.3),
    alpha:long?1:.68+rand()*.28,long
   }
  })

  function point(bones){
   const node=bones[bone]||bones[key]
   if(!node)return null
   basis.setFromMatrix4(node.matrixWorld)
   return center.copy(cuff&&bones.Wrist_L_1?cuff:socket).applyMatrix4(node.matrixWorld)
  }
  function draw(bones,age){
   if(age<0||age>.78||!point(bones))return
   // Clear the shoulder fan as the camera leaves it. In particular the
   // Wolf and helmet share a take, only seven frames apart.
   const cut=shoulder?Math.min(1,Math.max(0,(.212-age)*8)):1
   if(!cut)return
   const {x,y,z}=center
   if(motion?.matches){
    // A dim, stationary contact mark replaces the flash and flying material.
    if(age<.25)face(x,y,z,.42*scale,.42*scale,0,1,.43,.12,.19*cut*(1-age*4),0,glare)
    return
   }
   finish?.contact(center,scale,age,cut)
   if(age<.2){
    const heat=cut*Math.exp(-age*19)
    face(x,y,z,1.07*scale,1.07*scale,0,1,.27,.038,.69*heat,0,glare)
    face(x,y,z,.38*scale,.38*scale,0,1,.85,.60,heat,0,glare)
    face(x,y,z,.52*scale,.055*scale,shoulder?1.35:side*.13,1,.88,.64,.78*heat,1,glare)
   }
   const lean=renderer?.domElement?.width<760||
    renderer?.getPixelRatio?.()<Math.min(2,globalThis.devicePixelRatio||1)
   const count=lean?20:fan.length
   for(let i=0;i<count;i++){
    const p=fan[i],t=age-p.lag
    if(t<=0||t>=p.life)continue
    const k=t/p.life,a=cut*p.alpha*(1-k*k),h=Math.max(0,t-p.shutter)
    // Stretch only across the exposure that has elapsed since this particle
    // left the socket. The tail never passes through the other side.
    velocity.set(p.vx,p.vy,p.vz).applyMatrix3(basis)
    if(p.long&&(shoulder||id==='helmet'))velocity.multiplyScalar(1.34)
    const head=drag(t),tail=drag(h),mid=(head+tail)*.5
    axis.copy(velocity).multiplyScalar((head-tail)*.5)
    axis.y-=p.gravity*(t*t-h*h)*.5
    width.crossVectors(view,axis)
    if(width.lengthSq()<1e-10)continue
    width.setLength(p.width*(1-.48*k)*(lean?1.22:1))
    const cx=x+velocity.x*mid,cy=y+velocity.y*mid-p.gravity*(t*t+h*h)*.5,cz=z+velocity.z*mid
    const hot=1-k
    glare.card(cx,cy,cz,axis.x,axis.y,axis.z,width.x,width.y,width.z,
     1,.06+.87*hot*hot,.008+.67*hot**4,a,2)
    if(p.long&&!lean){
     const w=2.18*p.width*hot
     face(cx+axis.x,cy+axis.y,cz+axis.z,w,w,0,1,.36*hot,.07*hot,.64*a,0,glare)
    }
   }
  }
  return {point,draw}
 }
}

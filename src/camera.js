/**
 * Resolve the camera against the exact GLB pose already sampled by the player.
 * Model seconds can loop, freeze or reverse. The shot clock is independent.
 * No previous-frame state is used, so a seek and direct playback match.
 */
import {filmCamera as legacyCamera} from './cinema.js'
import {cameraTools} from './framing.js'
import {takes} from './shots.js'

export function filmCamera(camera,model,registry=takes){
  const legacy=legacyCamera(camera,model)
  const rig=cameraTools(camera,model)
  return (t,shot)=>{
    if(shot?.mastodonLens)return shot.mastodonLens
    const take=shot&&Object.hasOwn(registry,shot.id)?registry[shot.id]:null
    if(!take)return legacy(t)
    // Physical landmarks come from model time. Keep dolly, tilt and roll
    // on shot time even at a motion pause or a loop boundary.
    const progress=Math.max(0,Math.min(1,shot.u))
    return take(rig,{...shot,t,u:progress})
  }
}

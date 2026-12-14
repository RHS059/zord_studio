/**
 * Resolve the camera against the exact GLB pose already sampled by the player.
 * Model seconds can loop, freeze or reverse. The shot clock is independent.
 * No previous-frame state is used, so a seek and direct playback match.
 */
import {filmCamera as legacyCamera} from './cinema.js'
import {cameraTools} from './framing.js'
import {takes} from './shots.js'
import {ninjaCamera} from './ninja-camera.js'

export function filmCamera(camera,model,registry=takes){
  const legacy=legacyCamera(camera,model)
  const rig=cameraTools(camera,model)
  const ninja=registry===takes&&ninjaCamera(rig)
  return (t,shot)=>{
    if(shot?.mastodonLens)return shot.mastodonLens
    const take=shot&&Object.hasOwn(registry,shot.id)?registry[shot.id]:null
    if(!take)return legacy(t)
    // Physical landmarks come from model time. Keep dolly, tilt and roll
    // on shot time even at a motion pause or a loop boundary.
    const progress=Math.max(0,Math.min(1,shot.u))
    const cue={...shot,t,u:progress}
    // Falcon and Mastodon reuse shot IDs, not this film's camera track.
    if(ninja&&!('falconTime' in shot)&&!shot.mastodon){
      const cut=ninja(cue)
      if(cut)return cut
    }
    return take(rig,cue)
  }
}

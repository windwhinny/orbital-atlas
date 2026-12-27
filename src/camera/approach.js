import {T} from '../runtime/setup.js'
import {baseDistance} from './ranges.js'

const {clamp,smoothstep}=T.MathUtils
export const entry=.56,centred=1.08

// Cover empty space first, then reserve wheel travel for the visible part.
// The log-distance slope matches ordinary zoom at both ends.
export function approachRange(s,stop,close){
 const u=clamp((s-centred)/(-stop-centred),0,1)
 const travel=smoothstep(u*(2-u),0,1)
 return baseDistance*Math.exp(-s-(Math.log(baseDistance/close)+stop)*travel)
}

// Projected size is proportional to inverse range. Keep turning until the
// subject fills the intended frame, including at a moving launch altitude.
export function approachTurn(distance,close,safe){
 if(distance>=safe)return 0
 if(distance<=close)return 1
 const descent=Math.log(safe/distance)/Math.log(safe/close)
 const fill=(close/distance-close/safe)/(1-close/safe)
 return smoothstep(.48*descent+.52*fill,0,1)
}

export function markerOpacity(diameter){
 return 1-smoothstep(diameter,9,32)
}

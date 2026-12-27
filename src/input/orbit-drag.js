import {closeCraft} from '../camera/approach.js'
import {camera} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'
import {rotateCamera} from './inertia.js'

// Use the height of the surface on which the gesture started. Both a desktop
// canvas and a tracked ray on the world-space HUD move the same observer.
export function dragOrbit(dx,dy,height){
 const sensitivity=onMoon()&&camera.focus===2?5*camera.lens:closeCraft()?1:Math.max(.9,camera.zoom)
 const gain=4.5/(height*sensitivity)
 rotateCamera(dx*gain,dy*gain)
 return gain
}

import {turnPlates} from '../camera/plates.js'
import {plateDemo} from '../runtime/plates.js'
import {closeCraft} from '../camera/approach.js'
import {camera} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'
import {rotateCamera} from './inertia.js'

// Use the height of the surface on which the gesture started. Both a desktop
// canvas and a tracked ray on the world-space HUD move the same observer.
export function dragOrbit(dx,dy,height){
 if(plateDemo.open){
  turnPlates(dx*3/height,dy*3/height)
  return 0
 }
 const sensitivity=onMoon()&&camera.focus===2?5*camera.lens:closeCraft()?1:Math.max(.9,camera.zoom)
 const gain=4.5/(height*sensitivity)
 rotateCamera(dx*gain,dy*gain)
 return gain
}

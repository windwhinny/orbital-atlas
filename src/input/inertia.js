import {camera} from '../runtime/state.js'
import {T} from '../runtime/setup.js'

let vx=0,vy=0,lastDrag=0
function recordDrag(dx,dy,dt,stamp){
 vx=T.MathUtils.clamp(dx/dt,-3,3);vy=T.MathUtils.clamp(dy/dt,-2,2);lastDrag=stamp
}
function rotateCamera(dx,dy){
 camera.yaw+=dx;camera.pitch+=dy
}
function stopInertia(){vx=vy=0}
function glide(dt,held){
 if(held||(!vx&&!vy))return
 const decay=Math.exp(-6*dt)
 rotateCamera(vx*(1-decay)/6,vy*(1-decay)/6)
 vx*=decay;vy*=decay
 if(Math.abs(vx)+Math.abs(vy)<.015)stopInertia()
}

export {lastDrag,recordDrag,rotateCamera,stopInertia,glide}

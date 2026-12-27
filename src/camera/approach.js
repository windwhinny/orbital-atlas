import {T,V,frame,cam} from '../runtime/setup.js'
import {camera} from '../runtime/state.js'
import {orbitObserver} from './astronomy.js'
import {orbitPose} from './orbit.js'
import {stops,baseDistance} from './ranges.js'
import {entry,entryZoom,sampleApproach} from './travel.mjs'

export function closeCraft(){
 return !!stops[camera.body].approach&&camera.zoom>entryZoom
}

// Keep the same rotation arc while a moving orbit crosses the 180° seam.
const relative=new T.Quaternion(),prior=new T.Quaternion(),direction=new V()
let joining=null
function turnTo(goal,k,id){
 if(k>=1){joining=null;frame.quaternion.copy(goal);return}
 relative.copy(frame.quaternion).invert().multiply(goal)
 const dot=joining===id?prior.dot(relative):relative.w
 if(dot<0)relative.set(-relative.x,-relative.y,-relative.z,-relative.w)
 prior.copy(relative);joining=id
 direction.set(relative.x,relative.y,relative.z)
 const len=direction.length()
 if(len>1e-9)frame.quaternion.multiply(relative.setFromAxisAngle(direction.divideScalar(len),2*k*Math.atan2(len,relative.w)))
}

// One sample per frame, shared by the selected pose adapter. No per-frame
// allocation or second timeline for the size of the model.
const view={join:0,turn:0,range:0,overview:0,active:false}
export function approachView(item,profile){
 view.active=closeCraft()
 const near=view.active ? .00015 : .025
 if(cam.near!==near){cam.near=near;cam.updateProjectionMatrix()}
 if(!view.active)joining=null
 if(!profile)return null
 return sampleApproach(view,camera.zoom,item.stop,item.approach.base??baseDistance,profile)
}
export function orientApproach(goal){
 turnTo(goal,view.join,camera.body)
 orbitObserver();orbitPose.depth=0
}
export function placeApproach(aim,shift=0){
 const {range,join}=view
 frame.position.set(0,range*T.MathUtils.lerp(.075,shift,join),-range).addScaledVector(aim,-join)
}
export function markerReveal(){
 return T.MathUtils.smoothstep(Math.log(camera.zoom),entry,entry+.2)
}
export function markerOpacity(diameter){
 return 1-T.MathUtils.smoothstep(diameter,9,32)
}

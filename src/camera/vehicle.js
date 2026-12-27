import {bodyNames,satelliteTags} from '../layers/guides.js'
import {footprint} from '../rendering/footprint.mjs'
import {otherBodyVisible} from '../rendering/visibility.js'
import {launchLocal} from './launch.js'
import {approachRange,approachTurn,centred,entry,markerOpacity} from './approach.js'
import {stops} from './ranges.js'
import {orbitObserver} from './astronomy.js'
import {orbitPose} from './orbit.js'
import {camera,layers,motion} from '../runtime/state.js'
import {T,U,V,axis,cam,frame,RE} from '../runtime/setup.js'
import {vehicles,sats} from '../runtime/entities.js'

// Local +Y points outward. Rebase before subtracting the geocentric offsets
// so metre-scale panels and the kilometre-scale horizon use one projection.
const mount=new T.Quaternion().setFromEuler(new T.Euler(Math.PI,0,Math.PI/2,'ZYX'))
const basis=new T.Quaternion(),inverse=new T.Quaternion(),look=new T.Quaternion()
const euler=new T.Euler(),radial=new V(),point=new V()
const {lerp,smoothstep,smootherstep}=T.MathUtils
// Keep the same rotation arc while a moving orbit crosses the 180° seam.
const relative=new T.Quaternion(),prior=new T.Quaternion(),direction=new V()
let current=null,joining=null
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
export function closeCraft(){
 return launchLocal()||!!stops[camera.body].model&&camera.zoom>Math.exp(entry)
}
export function applyCraftCamera(){
 current=null
 const near=closeCraft()?.00015:.025
 if(cam.near!==near){cam.near=near;cam.updateProjectionMatrix()}
 if(!closeCraft()||launchLocal()){joining=null;return}
 const item=stops[camera.body],anchor=vehicles.anchors.get(item.id)
 if(item.index>=0){
  const {offset,R}=sats[item.index],q=motion.satellites[item.index].angle+offset
  anchor.position.set(R*Math.cos(q),0,R*Math.sin(q))
  anchor.rotation.y=-q
 }
 basis.copy(anchor.parent.quaternion).multiply(anchor.quaternion).multiply(mount)
 const s=Math.log(camera.zoom)
 const join=smootherstep(s,entry,centred)
 const distance=approachRange(s,item.stop,item.range)
 // Stay above the craft until even a bottom-up view is clear of Earth.
 const free=approachTurn(distance,item.range,.6*item.altitude)
 const pitch=lerp(Math.PI/2,.52+camera.pitch,free)
 look.setFromEuler(euler.set(pitch,camera.yaw+2.64,.07,'XYZ'))
 inverse.copy(axis.quaternion).multiply(basis).invert()
 turnTo(look.multiply(inverse),join,item.id)
 orbitObserver()
 look.copy(frame.quaternion).multiply(axis.quaternion).multiply(basis)
 radial.set(0,1,0).applyQuaternion(look)
 const radius=RE+item.altitude
 frame.position.set(0,distance*.075*(1-join),-distance).addScaledVector(radial,-radius*join)
 point.copy(frame.position).addScaledVector(radial,radius)
 orbitPose.depth=0
 current=item
}
export function syncVehicle(){
 if(!current){vehicles.show(null);return}
 // Keep the selected orbital anchor in sight through the subpixel range.
 // This is a transient navigation cue, independent of the orbit rail.
 if(layers.markers&&otherBodyVisible(point,0,frame.position,RE)){
  const tag=current.index<0?bodyNames.stationTag:satelliteTags[current.index]
  const diameter=footprint.pixels(point,current.radius)
  const reveal=layers.satellites?1:smoothstep(Math.log(camera.zoom),entry,entry+.2)
  const alpha=reveal*markerOpacity(diameter)
  if(alpha>0)bodyNames.add(tag,point,current.radius,alpha)
 }
 const lit=radial.dot(U.sun.value)>-Math.sqrt(1-(RE/(RE+current.altitude))**2)
 vehicles.show(current,look,point,U.sun.value,lit)
}

import {bodyNames,satelliteTags} from '../layers/guides.js'
import {footprint} from '../rendering/footprint.mjs'
import {otherBodyVisible} from '../rendering/visibility.js'
import {placePlanet,prepareRings} from './planet.js'
import {prepareLaunch,placeLaunch} from './launch.js'
import {approachView,orientApproach,placeApproach,markerReveal,markerOpacity} from './approach.js'
import {stops} from './ranges.js'
import {camera,layers,motion} from '../runtime/state.js'
import {T,U,V,axis,frame,RE} from '../runtime/setup.js'
import {vehicles,sats} from '../runtime/entities.js'

// Local +Y points outward. Rebase before subtracting the geocentric offsets
// so metre-scale panels and the kilometre-scale horizon use one projection.
const mount=new T.Quaternion().setFromEuler(new T.Euler(Math.PI,0,Math.PI/2,'ZYX'))
const basis=new T.Quaternion(),inverse=new T.Quaternion(),look=new T.Quaternion()
const euler=new T.Euler(),radial=new V(),point=new V()
const {lerp}=T.MathUtils
let current=null
export function applyCraftCamera(dt){
 current=null
 const item=stops[camera.body],profile=item.approach
 const launch=profile?.kind==='launch'
 // Distant launch markers still need their physical anchor outside the near view.
 const view=approachView(item,launch?prepareLaunch(dt):profile?.kind==='rings'?prepareRings(profile):profile)
 if(item.system)placePlanet(view,item.portrait)
 else if(launch)placeLaunch(view)
 else if(view?.active)placeVehicle(item,view)
}
function placeVehicle(item,view){
 const anchor=vehicles.anchors.get(item.id)
 if(item.index>=0){
  const {offset,R}=sats[item.index],q=motion.satellites[item.index].angle+offset
  anchor.position.set(R*Math.cos(q),0,R*Math.sin(q))
  anchor.rotation.y=-q
 }
 basis.copy(anchor.parent.quaternion).multiply(anchor.quaternion).multiply(mount)
 const pitch=lerp(Math.PI/2,.52+camera.pitch,view.turn)
 look.setFromEuler(euler.set(pitch,camera.yaw+2.64,.07,'XYZ'))
 inverse.copy(axis.quaternion).multiply(basis).invert()
 orientApproach(look.multiply(inverse))
 look.copy(frame.quaternion).multiply(axis.quaternion).multiply(basis)
 radial.set(0,1,0).applyQuaternion(look)
 const radius=RE+item.altitude
 point.copy(radial).multiplyScalar(radius)
 placeApproach(point)
 point.add(frame.position)
 current=item
}
export function syncVehicle(){
 if(!current){vehicles.show(null);return}
 // Keep the selected orbital anchor in sight through the subpixel range.
 // This is a transient navigation cue, independent of the orbit rail.
 if(layers.markers&&otherBodyVisible(point,0,frame.position,RE)){
  const tag=current.index<0?bodyNames.stationTag:satelliteTags[current.index]
  const diameter=footprint.pixels(point,current.radius)
  const reveal=layers.satellites?1:markerReveal()
  const alpha=reveal*markerOpacity(diameter)
  if(alpha>0)bodyNames.add(tag,point,current.radius,alpha)
 }
 const lit=radial.dot(U.sun.value)>-Math.sqrt(1-(RE/(RE+current.altitude))**2)
 vehicles.show(current,look,point,U.sun.value,lit)
}

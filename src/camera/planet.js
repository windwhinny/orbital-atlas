import {T,V,AU,frame,rad,axis} from '../runtime/setup.js'
import {camera,motion} from '../runtime/state.js'
import {planets,createEllipse,orbitalDay} from '../motion/planets.mjs'
import {calendar} from '../motion/calendar.js'
import {sampleRings,saturnRange} from '../motion/saturn.mjs'
import {mixDistance} from './travel.mjs'
import {orientApproach,placeApproach} from './approach.js'
import {observer,orbitBasis,bodies,eY,eZ} from './astronomy.js'
import {orbitPose} from './orbit.js'
import {stops,zoomDistance} from './ranges.js'

const {smoothstep,smootherstep,lerp,clamp}=T.MathUtils
const ellipses=new Map(planets.filter(row=>row[2]).map(row=>[row[0],createEllipse(T,row)]))
const basis=new T.Quaternion(),inv=new T.Quaternion(),ringOrientation=new T.Quaternion(),far=new T.Quaternion()
const sunOffset=new V(),north=new V(),right=new V(),back=new V(),matrix=new T.Matrix4(),angles=new T.Euler()
export const planetPose={center:new V(),rotation:new T.Quaternion(),light:new V(),visible:false}
export const satPose={center:new V(),rotation:new T.Quaternion(),light:new V(),visible:false,anchor:new V(),state:{}}
const saturn={name:'土星',tilt:26.73,roll:.203}
const framing={}
let initialYaw=-2,initialPitch=-.12
export function startPortrait(){
 initialYaw=camera.yaw;initialPitch=camera.pitch
}
export function prepareRings(profile){
 const state=sampleRings(motion.saturn,satPose.state)
 framing.safe=profile.safe
 framing.close=Math.max(profile.close,state.focusSize*(5.3+4*state.tearing*(1-smoothstep(motion.saturn.elapsed,15,20))))
 return framing
}
// Keep the same camera path and reference frame from a surface to the Sun.
// Only the ring approach has a moving local target.
export function placePlanet(view,portrait){
 const model=portrait??saturn,p=portrait?planetPose:satPose,m=motion.saturn
 const s=-Math.log(camera.zoom)
 p.visible=s<stops.system.stop
 if(!p.visible)return
 const f=portrait?null:view?p.state:sampleRings(m,p.state)
 const lon=calendar(motion.day).longitude
 ellipses.get(model.name).at(sunOffset,orbitalDay(motion)).applyAxisAngle(eZ,-lon).multiplyScalar(AU)
 const distance=sunOffset.length()/AU
 const tilt=model.tilt*rad
 north.set(Math.sin(tilt),0,Math.cos(tilt)).applyAxisAngle(eZ,portrait?Math.atan2(sunOffset.y,sunOffset.x)+1.47:3.31-lon)
 right.copy(sunOffset).projectOnPlane(north).normalize()
 back.crossVectors(right,north)
 basis.setFromRotationMatrix(matrix.makeBasis(right,north,back)).multiply(inv.setFromAxisAngle(eY,portrait?-.94:-.53))
 p.light.copy(sunOffset).normalize().negate().applyQuaternion(inv.copy(basis).invert())
 far.copy(observer)
 const yaw=camera.yaw-(portrait?initialYaw:-2),pitch=camera.pitch-(portrait?initialPitch:-.12)
 const basePitch=clamp((portrait ? .085 : .40)+pitch,-1.5,1.5)
 if(portrait){
  frame.quaternion.setFromEuler(angles.set(basePitch,yaw,0,'XYZ')).multiply(inv.setFromAxisAngle(eZ,model.roll))
 }else frame.quaternion.setFromEuler(angles.set(basePitch,yaw,model.roll,'ZXY'))
 const zoomOut=smootherstep(s,.05,stops.system.enter)
 const depth=mixDistance((portrait?model.radius*3.32:saturnRange)/camera.zoom,zoomDistance(camera.zoom),zoomOut)
 const solar=portrait?smootherstep(depth/AU,distance,Math.min(distance*3.5,82)):smootherstep(depth/AU,10,38)
 if(f)p.anchor.set(Math.sin(f.phase),0,Math.cos(f.phase)).multiplyScalar(f.radius)
 if(view?.active){
  const elevation=lerp(.42,clamp(.135+pitch,-1.48,1.48),view.turn)
  ringOrientation.setFromEuler(angles.set(elevation,-f.phase+view.turn*(yaw+lerp(.54,1.05,smoothstep(f.focusSize,1,60))),.203*(1-view.turn),'ZXY'))
  orientApproach(ringOrientation)
  if(f)p.anchor.applyQuaternion(frame.quaternion)
  placeApproach(p.anchor,.03)
  if(frame.position.length()<67000)frame.position.setLength(67000)
 }else{
  frame.quaternion.slerp(ringOrientation.copy(far).multiply(basis),smoothstep(s,1,3.55))
  if(f)p.anchor.applyQuaternion(frame.quaternion)
  frame.position.set(0,(portrait?lerp(.045,.075,zoomOut):.075)*depth,-depth)
 }
 p.rotation.copy(frame.quaternion)
 observer.copy(p.rotation).multiply(inv.copy(basis).invert())
 sunOffset.applyQuaternion(observer)
 frame.position.addScaledVector(sunOffset,solar)
 p.center.copy(frame.position)
 if(f)p.anchor.add(p.center)
 frame.position.sub(sunOffset).sub(back.copy(bodies.sun).applyQuaternion(observer))
 frame.quaternion.copy(observer).multiply(inv.copy(orbitBasis).invert()).multiply(inv.copy(axis.quaternion).invert())
 orbitPose.depth=0
}

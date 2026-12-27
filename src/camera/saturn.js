import {T,V,AU,frame,rad,axis} from '../runtime/setup.js'
import {camera,motion} from '../runtime/state.js'
import {planets,eccentricAnomaly} from '../motion/planets.mjs'
import {calendar} from '../motion/calendar.js'
import {sampleRings,saturnRange} from '../motion/saturn.mjs'
import {mixDistance} from './travel.mjs'
import {orientApproach,placeApproach} from './approach.js'
import {observer,orbitBasis,bodies,eX,eY,eZ} from './astronomy.js'
import {orbitPose} from './orbit.js'
import {stops,zoomDistance} from './ranges.js'

const {smoothstep,smootherstep,lerp,clamp}=T.MathUtils
const [, ,a,e,inc,L,peri,node]=planets.find(p=>p[0]==='土星')
const orbit=new T.Quaternion().setFromAxisAngle(eZ,node*rad)
 .multiply(new T.Quaternion().setFromAxisAngle(eX,inc*rad))
 .multiply(new T.Quaternion().setFromAxisAngle(eZ,(peri-node)*rad))
const basis=new T.Quaternion(),inv=new T.Quaternion(),ringOrientation=new T.Quaternion(),far=new T.Quaternion()
const sunOffset=new V(),north=new V(),right=new V(),back=new V(),matrix=new T.Matrix4(),angles=new T.Euler()
export const satPose={center:new V(),anchor:new V(),rotation:new T.Quaternion(),light:new V(),state:{},visible:false}
const framing={}
export function prepareRings(profile){
 const state=sampleRings(motion.saturn,satPose.state)
 framing.safe=profile.safe
 framing.close=Math.max(profile.close,state.focusSize*(5.3+4*state.tearing*(1-smoothstep(motion.saturn.elapsed,15,20))))
 return framing
}
export function placeSaturn(view){
 const p=satPose,m=motion.saturn
 const s=-Math.log(camera.zoom)
 p.visible=s<stops.system.stop
 if(!p.visible)return
 const f=view?p.state:sampleRings(m,p.state)
 const day=motion.day,E=eccentricAnomaly(a,e,L,peri,day),lon=calendar(day).longitude
 // Same J2000 orbit as the system map. Work relative to Saturn first, then
 // translate the Earth and Sun, preserving metre-scale offsets in doubles.
 sunOffset.set(a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E),0)
  .applyQuaternion(orbit).applyAxisAngle(eZ,-lon).multiplyScalar(AU)
 north.set(Math.sin(26.73*rad),0,Math.cos(26.73*rad)).applyAxisAngle(eZ,3.31-lon)
 right.copy(sunOffset).projectOnPlane(north).normalize()
 back.crossVectors(right,north)
 basis.setFromRotationMatrix(matrix.makeBasis(right,north,back)).multiply(inv.setFromAxisAngle(eY,-.53))
 p.light.copy(sunOffset).normalize().negate().applyQuaternion(inv.copy(basis).invert())
 far.copy(observer)
 const yaw=camera.yaw+2,pitch=camera.pitch+.12
 const basePitch=clamp(.40+pitch,-1.5,1.5)
 frame.quaternion.setFromEuler(angles.set(basePitch,yaw,.203,'ZXY'))
 const zoomOut=smootherstep(s,.05,stops.system.enter)
 const depth=mixDistance(saturnRange/camera.zoom,zoomDistance(camera.zoom),zoomOut)
 const solar=smootherstep(depth/AU,10,38)
 p.anchor.set(Math.sin(f.phase),0,Math.cos(f.phase)).multiplyScalar(f.radius)
 if(view?.active){
  const elevation=lerp(.42,clamp(.135+pitch,-1.48,1.48),view.turn)
  ringOrientation.setFromEuler(angles.set(elevation,-f.phase+view.turn*(yaw+lerp(.54,1.05,smoothstep(f.focusSize,1,60))),.203*(1-view.turn),'ZXY'))
  orientApproach(ringOrientation)
  p.anchor.applyQuaternion(frame.quaternion)
  placeApproach(p.anchor,.03)
  if(frame.position.length()<67000)frame.position.setLength(67000)
 }else{
  frame.quaternion.slerp(ringOrientation.copy(far).multiply(basis),smoothstep(s,1,3.55))
  p.anchor.applyQuaternion(frame.quaternion)
  frame.position.set(0,.075*depth,-depth)
 }
 p.rotation.copy(frame.quaternion)
 observer.copy(p.rotation).multiply(inv.copy(basis).invert())
 sunOffset.applyQuaternion(observer)
 frame.position.addScaledVector(sunOffset,solar)
 p.center.copy(frame.position)
 p.anchor.add(p.center)
 frame.position.sub(sunOffset).sub(back.copy(bodies.sun).applyQuaternion(observer))
 frame.quaternion.copy(observer).multiply(inv.copy(orbitBasis).invert()).multiply(inv.copy(axis.quaternion).invert())
 orbitPose.depth=0
}

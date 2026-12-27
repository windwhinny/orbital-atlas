import {T,V,AU,frame,axis} from '../runtime/setup.js'
import {camera,motion} from '../runtime/state.js'
import {solarBodies,satPose} from '../rendering/solar-system.js'
import {saturnRange} from '../motion/saturn.mjs'
import {mixDistance} from './travel.mjs'
import {orientApproach,placeApproach} from './approach.js'
import {observer,orbitBasis,bodies,eZ} from './astronomy.js'
import {orbitPose} from './orbit.js'
import {stops,zoomDistance} from './ranges.js'

const {smoothstep,smootherstep,lerp,clamp}=T.MathUtils
const inv=new T.Quaternion(),ringOrientation=new T.Quaternion(),far=new T.Quaternion()
const sunOffset=new V(),back=new V(),angles=new T.Euler()
export let localOrigin=null
const framing={}
// Ease to a bearing that keeps both the planet limb and the real Sun in frame.
let bearing=null
export function frameSun(reset=false){
 const light=solarBodies.get(stops[camera.body].system).light
 const az=Math.atan2(light.x,light.z)
 const yaw=reset?-2:Math.PI-.38-az-2
 const pitch=reset?-.12:Math.atan2(-light.y,Math.hypot(light.x,light.z)*Math.cos(.38))-.52
 const delta=yaw-camera.yaw
 bearing={start:camera.yaw,up:camera.pitch,dx:Math.atan2(Math.sin(delta),Math.cos(delta)),dy:pitch-camera.pitch,t:0,prev:camera.yaw,prior:camera.pitch,body:camera.body}
}
export function updateBearing(dt){
 const b=bearing
 if(!b)return
 if(camera.body!==b.body||b.prev!==camera.yaw||b.prior!==camera.pitch){bearing=null;return}
 b.t=Math.min(1,b.t+dt/1.65)
 const k=smootherstep(b.t,0,1)
 b.prev=camera.yaw=b.start+b.dx*k
 b.prior=camera.pitch=b.up+b.dy*k
 if(b.t===1)bearing=null
}
let initialYaw=-2,initialPitch=-.12
export function startPortrait(){
 initialYaw=camera.yaw;initialPitch=camera.pitch
}
export function prepareRings(profile){
 const state=satPose.state
 framing.safe=profile.safe
 const t=motion.saturn.elapsed
 const span=4266+3500*smoothstep(t,8,16)
 framing.close=mixDistance(span,Math.max(profile.close,state.focusSize*5.3),smoothstep(t,16,23))
 return framing
}
// Keep the same camera path and reference frame from a surface to the Sun.
// Only the ring approach has a moving local target.
export function placePlanet(view,item){
 localOrigin=null
 const s=-Math.log(camera.zoom)
 if(!item.system||s>=stops.system.stop)return
 const p=localOrigin=solarBodies.get(item.system)
 const {model,basis}=p,portrait=item.portrait,m=motion.saturn,f=p.state
 sunOffset.copy(p.offset)
 const distance=sunOffset.length()/AU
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
  const inspecting=1-smoothstep(m.elapsed,19,30)
  const elevation=lerp(.42,clamp(.31+.39*inspecting+pitch,-1.48,1.48),view.turn)
  ringOrientation.setFromEuler(angles.set(elevation,-f.phase+view.turn*(yaw+lerp(.54,1.68,inspecting)),.203*(1-view.turn),'ZXY'))
  orientApproach(ringOrientation)
  p.anchor.applyQuaternion(frame.quaternion)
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

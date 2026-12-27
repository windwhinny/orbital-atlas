import {mixDistance} from './travel.mjs'
import {observer,orbitBasis,scratchRotation} from './astronomy.js'
import {setFov} from './moon.js'
import {cancelZoom,isOrbitCamera} from './zoom.js'
import {stopInertia} from '../input/inertia.js'
import {otherBodyVisible} from '../rendering/visibility.js'
import {lunar,moon,ready} from '../runtime/entities.js'
import {RE,RM,T,U,axis,ball,cam,viewport,frame,magnify,mesh,rad,scene,world} from '../runtime/setup.js'
import {camera} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'

function pose(){
 return {moon:moon.position.clone(),fov:2*Math.atan(Math.tan(cam.fov*rad/2)/magnify.value)/rad,p:frame.position.clone(),f:frame.quaternion.clone(),a:axis.quaternion.clone(),g:world.quaternion.clone(),basis:observer.clone(),light:U.horizonLight.value,close:U.closeView.value}
}
function remote(){return !!(isOrbitCamera()&&camera.zoom<.45||camera.view||camera.focus===2&&camera.lens>1||camera.section!==2)}
const veil=mesh(scene,ball,0x02050c)
veil.scale.setScalar(10);veil.renderOrder=80;veil.material.side=T.BackSide
veil.material.transparent=true;veil.material.depthTest=veil.material.depthWrite=false;veil.visible=false
function transition(change,pullback=false){
 stopInertia();cancelZoom()
 const wasMoon=onMoon(),start=pose(),old=camera.focus,was=remote()
 const flyToMoon=!wasMoon&&ready&&lunar.visible&&moon.position.z<0&&
  Math.abs(moon.position.x)<-moon.position.z*cam.aspect*.45&&Math.abs(moon.position.y)<-moon.position.z*.45&&
  otherBodyVisible(moon.position,RM,frame.position,RE)
 change()
 if(!ready||!start.p.length())return
 const lunarFlight=(wasMoon||flyToMoon)&&onMoon()
 if(lunarFlight&&flyToMoon){
  // A partly visible lunar disk can have its centre just behind Earth's limb.
  const ray=start.moon.clone().normalize()
  const offset=start.p.clone().projectOnPlane(ray)
  const clearance=RE*1.08-offset.length()
  if(clearance>0&&start.p.dot(ray)>0)start.limb=offset.setLength(clearance)
  start.outbound=true
 }
 const toEarth=wasMoon&&!onMoon()&&camera.section===2
 if(toEarth){
  // Depart sideways first, even on the far side when selected via the menu.
  // The offset is perpendicular to the initial line of sight to Earth.
  const offset=start.moon.clone().projectOnPlane(start.p.clone().normalize())
  const clearance=Math.max(0,RM*1.62-offset.length())
  if(offset.lengthSq()<1)offset.set(0,-1,0)
  start.departure=offset.setLength(clearance)
 }
 const jump=!toEarth&&!lunarFlight&&!pullback&&(wasMoon!==onMoon()||was||remote())
 flight={start,lunar:lunarFlight,toEarth,pullback,time:0,duration:toEarth?2.2:lunarFlight?(wasMoon?1.32:1.72):pullback?1.12:jump?.76:old!==camera.focus?2.25:1.08,jump,old}
}
// A nearby object may be metres across but thousands of km away from its
// neighbour. Fade the 3D world, swap only at full coverage, then reveal the
// actual destination. Both eyes use the same progress, without a snapshot.
export function directFlight(destination,change,pending){
 flight={direct:true,destination,change,pending,time:0,wait:0,opacity:0}
}
export function cancelDirect(){
 if(flight?.direct){flight=null;veil.visible=false}
}
export function advanceDirect(dt){
 const f=flight
 if(!f?.direct)return
 if(f.change){
  f.time+=dt
  f.opacity=T.MathUtils.smootherstep(f.time,0,.1)
  if(f.time>=.1){
   f.change();f.change=null;f.time=0
  }
  return
 }
 // Never let slow image decoding trap the user behind the transition.
 if(f.pending?.()&&f.wait<.12){f.wait+=dt;return}
 f.time+=dt
 f.opacity=1-T.MathUtils.smootherstep(f.time,0,.18)
 if(f.time>=.18)flight=null
}
function animateCamera(dt){
 const {focus}=camera
 veil.visible=false
 if(!flight)return
 const f=flight
 if(f.direct){veil.visible=true;veil.material.opacity=f.opacity;return}
 f.time+=(f.pullback||f.toEarth)?Math.min(.055,dt):dt
 const u=Math.min(1,f.time/f.duration)
 const k=T.MathUtils.smootherstep(u,f.toEarth ? .10 : 0,1)
 if(f.toEarth){
  // Interpolate focal length on the same scale as distance. A magnified
  // view from the lunar limb must not snap back to 48 degrees on frame one.
  const start=Math.tan(f.start.fov*rad/2),end=Math.tan(viewport.baseFov*.5*rad)
  setFov(u>=1?viewport.baseFov:2*Math.atan(start*Math.pow(end/start,k))/rad)
  if(magnify.value>1){
   const lens=magnify.value
   magnify.value=Math.pow(lens,T.MathUtils.smootherstep(k,.65,1))
   U.mag.value=magnify.value
   frame.visible=u<1
  }
 }
 if(u>=1){flight=null;return}
 if(f.lunar)return
 if(f.jump){
  veil.visible=true;veil.material.opacity=1-k
  return
 }
 const a=f.start,p=frame.position,dist=mixDistance(a.p.length(),p.length(),k)
 // Interpolate the viewing elevation independently of altitude so the eye never crosses the crust.
 // Leave lunar orbit before turning to the saved terrestrial bearing.
 const turn=f.toEarth?k*k*(3-2*k):k
 const down=T.MathUtils.lerp(Math.atan2(-a.p.y,-a.p.z),Math.atan2(-p.y,-p.z),turn)
 const side=T.MathUtils.lerp(Math.asin(a.p.x/a.p.length()),Math.asin(p.x/p.length()),turn)
 p.set(Math.sin(side),-Math.sin(down)*Math.cos(side),-Math.cos(down)*Math.cos(side)).multiplyScalar(dist)
 if(f.pullback){
  U.horizonLight.value=a.light*(1-k)
  U.closeView.value=a.close*(1-k)

 }
 frame.quaternion.slerpQuaternions(a.f,frame.quaternion.clone(),k)
 axis.quaternion.slerpQuaternions(a.a,axis.quaternion.clone(),k)
 world.quaternion.slerpQuaternions(a.g,world.quaternion.clone(),k)
 observer.slerpQuaternions(a.basis,observer.clone(),turn)
 if(f.toEarth){
  const lift=T.MathUtils.smootherstep(u,0,.15)*(1-T.MathUtils.smootherstep(u,.2,.55))
  p.addScaledVector(a.departure,lift)
  U.closeView.value=T.MathUtils.lerp(a.close,U.closeView.value,k)
  // Use the same interpolated basis for the ground and the light.
  if(isOrbitCamera()||focus===2)frame.quaternion.copy(observer)
   .multiply(scratchRotation.copy(orbitBasis).invert())
   .multiply(scratchRotation.copy(axis.quaternion).invert())
 }
 if(focus===2)U.horizonLight.value*=k
}

let flight=null

export {animateCamera,flight,remote,transition}

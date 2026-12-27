import {bodies,eX,eZ,inertialSky,observer,scratchRotation} from '../camera/astronomy.js'
import {flight} from '../camera/flight.js'
import {glow} from '../camera/horizon.js'
import {moonFrame} from '../camera/moon.js'
import {orbitPose} from '../camera/orbit.js'
import {atLargeScale,isOrbitCamera,markersOn,moonOrbitOpacity} from '../camera/zoom.js'
import {otherBodyVisible} from '../rendering/visibility.js'
import {bodyNames,ep,mark,mp,sp} from '../layers/guides.js'
import {calendar} from '../motion/calendar.js'
import {corona,mU,moon,path,ready,sunBall} from '../runtime/entities.js'
import {AU,D,RE,RM,RS,U,V,ball,cam,frame,pi,rad,sky,starfield} from '../runtime/setup.js'
import {camera,layers,motion} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'
import {H} from '../ui/layout.js'

const lookNormal=new V(),nearPoint=new V(),farRay=new V()
function diskVisible(position,radius){
 const d=position.length()
 farRay.copy(position).divideScalar(d)
 const depth=frame.position.dot(farRay)
 if(depth<=0||depth>=d)return true
 return nearPoint.copy(frame.position).addScaledVector(farRay,-depth).length()+depth*radius/d>RE
}
function positionBodies(looking){
 const {view,lens}=camera
 sunBall.position.copy(bodies.sun).applyQuaternion(observer).add(frame.position)
 moon.position.copy(bodies.moon).applyQuaternion(observer).add(frame.position)
 sunBall.scale.setScalar(RS);moon.scale.setScalar(RM)
 U.sun.value.subVectors(sunBall.position,frame.position).normalize()
 U.toMoon.value.subVectors(moon.position,frame.position)
 mU.light.value.subVectors(sunBall.position,moon.position).normalize()
 mU.earth.value.copy(U.toMoon.value).negate()
 mU.map.value=U.moon?.value??null
 moon.quaternion.copy(observer).multiply(moonFrame)
 const here=onMoon()
 const detailed=here&&orbitPose.depth<.3*D||lens>=10||moon.position.lengthSq()<(20*RM)**2
 moon.geometry=detailed?moon.userData.high:ball
 mU.terrain.value=+(detailed&&!!mU.relief.value)
 // The lunar orbit is visible at its physical scale on the same dolly.
 const pair=moonOrbitOpacity(orbitPose.depth)
 path.visible=looking&&view===1||pair>0&&markersOn()
 path.material.opacity=looking?.5:.75*pair
 if(path.visible){
  path.position.copy(frame.position);path.scale.setScalar(bodies.moon.length())
  path.quaternion.copy(observer).multiply(bodies.orbitTilt).multiply(scratchRotation.setFromAxisAngle(eX,pi/2))
 }
 if(looking&&view){
  mark(ep,frame.position)
  if(view===2)mark(sp,sunBall.position);else mark(mp,moon.position)
 }else if(looking&&lens===1&&!flight){
  mark(mp,motion.lunarKind===5?sunBall.position:moon.position)
  if(motion.lunarKind===4&&Math.cos(motion.phase*pi/4)>.95)mark(sp,sunBall.position)
 }
 const {longitude}=calendar(motion.day)
 sky.quaternion.copy(observer).multiply(scratchRotation.setFromAxisAngle(eZ,-longitude)).multiply(inertialSky)
 starfield.quaternion.copy(sky.quaternion)
 // Only the optical halo is a billboard. The photosphere is a depth-tested sphere.
 const clear=diskVisible(sunBall.position,RS)&&(!here||otherBodyVisible(sunBall.position,RS,moon.position,RM))
 const tinyMoon=here&&isOrbitCamera()&&orbitPose.depth>.26*D
 const names=!atLargeScale()&&(!here||tinyMoon)&&!flight?.toEarth&&ready&&markersOn()&&camera.section===2&&!looking&&orbitPose.far<.5
 const overlap=names&&moon.position.angleTo(sunBall.position)<.068
 bodyNames.update(bodyNames.sunTag,sunBall.position,names&&clear&&!overlap)
 const moonClear=orbitPose.depth<5*D||moon.position.angleTo(frame.position)>.057
 const trackMoon=names&&moonClear&&diskVisible(moon.position,RM)
 const locateMoon=tinyMoon||pair>0
 bodyNames.update(bodyNames.moonTag,moon.position,trackMoon&&!locateMoon)
 bodyNames.update(bodyNames.moonMark,moon.position,trackMoon&&locateMoon)
 bodyNames.update(bodyNames.earthMark,frame.position,names&&(here||!layers.axis)&&orbitPose.depth>(here?1.15*D:55*RE)&&orbitPose.depth<=15*D)
 if(here&&orbitPose.depth<1.15*D){
  const pixel=-frame.position.z*Math.tan(cam.fov*rad*.5)*2/H
  const show=layers.moonMarkers&&frame.position.z<0&&otherBodyVisible(frame.position,RE,moon.position,RM)
  bodyNames.update(bodyNames.earthTag,frame.position,show)
  if(show){
   const tag=bodyNames.earthTag
   tag.scale.set(128*pixel,96*pixel,1)
   tag.position.y-=RE+19*pixel
  }
 }else bodyNames.earthTag.visible=false
 lookNormal.copy(sunBall.position).normalize().negate()
 corona.visible=clear
 corona.quaternion.setFromUnitVectors(eZ,lookNormal)
 corona.position.copy(sunBall.position)
 glow.visible=clear&&!view&&(here||lens===1)
 if(glow.visible){
  const clearance=nearPoint.crossVectors(moon.position,lookNormal).length()
  const total=moon.position.dot(lookNormal)<0&&clearance<RM-moon.position.length()*RS/sunBall.position.length()
  glow.visible=!total
  glow.scale.setScalar(.52*AU)
  glow.quaternion.copy(corona.quaternion)
  glow.position.copy(sunBall.position).multiplyScalar(.992)
 }
}

export {positionBodies}

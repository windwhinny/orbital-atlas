import {localOrigin} from '../camera/planet.js'
import {projectSolar,sunUnobstructed,solarBodies} from './solar-system.js'
import {stops} from '../camera/ranges.js'
import {launchLocal} from '../camera/launch.js'
import {bodies,eX,eZ,inertialSky,observer,scratchRotation} from '../camera/astronomy.js'
import {flight} from '../camera/flight.js'
import {glow} from '../camera/horizon.js'
import {moonFrame} from '../camera/moon.js'
import {orbitPose} from '../camera/orbit.js'
import {atLargeScale,isOrbitCamera,markersOn,moonOrbitOpacity} from '../camera/zoom.js'
import {otherBodyVisible} from '../rendering/visibility.js'
import {bodyNames} from '../layers/guides.js'
import {calendar} from '../motion/calendar.js'
import {corona,mU,moon,path,ready,sunBall} from '../runtime/entities.js'
import {AU,D,RE,RM,RS,U,V,ball,frame,magnify,pi,sky,starfield} from '../runtime/setup.js'
import {camera,motion,layers} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'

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
 projectSolar(observer,frame,moon,sunBall,localOrigin,magnify.value)
 U.sun.value.subVectors(sunBall.position,localOrigin?.center??frame.position).normalize()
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
 const {longitude}=calendar(motion.day)
 sky.quaternion.copy(observer).multiply(scratchRotation.setFromAxisAngle(eZ,-longitude)).multiply(inertialSky)
 starfield.quaternion.copy(sky.quaternion)
 // Only the optical halo is a billboard. The photosphere is a depth-tested sphere.
 const clear=sunUnobstructed()
 const direct=solarBodies.get('sun')
 if(ready&&localOrigin&&clear&&direct.visible&&!atLargeScale()&&(localOrigin!==solarBodies.get('saturn')||layers.ringLabels))
  bodyNames.add(bodyNames.sunTag,direct.center,RS)
 const depth=orbitPose.depth
 if(ready&&!stops[camera.body].system&&!launchLocal()&&markersOn()&&!atLargeScale()&&!flight?.toEarth&&camera.section===2){
  const worldView=!here||isOrbitCamera()&&depth>.26*D
  const visibleMoon=diskVisible(moon.position,RM)
  const separated=bodyNames.separate(moon.position,sunBall.position)
  if(looking&&view){
   bodyNames.add(bodyNames.earthTag,frame.position,RE)
   if(view===1&&visibleMoon)bodyNames.add(bodyNames.moonTag,moon.position,RM)
   if(view===2&&clear)bodyNames.add(bodyNames.sunTag,sunBall.position,RS)
  }else if(looking){
   if(lens===1&&!flight){
    const solar=motion.lunarKind===5
    if(visibleMoon)bodyNames.add(bodyNames.moonTag,moon.position,RM,1,solar&&!separated?'月球 · 太阳':'月球')
    if(clear&&(separated||!visibleMoon))bodyNames.add(bodyNames.sunTag,sunBall.position,RS)
   }
  }else{
   const trackMoon=worldView&&depth<=15*D&&visibleMoon&&(depth<5*D||moon.position.angleTo(frame.position)>.057)
   if(trackMoon)bodyNames.add(bodyNames.moonTag,moon.position,RM)
   if(worldView&&clear&&(!trackMoon||separated))bodyNames.add(bodyNames.sunTag,sunBall.position,RS)
   if((here||depth>=55*RE)&&otherBodyVisible(frame.position,RE,moon.position,RM))
    bodyNames.add(bodyNames.earthTag,frame.position,RE)
  }
 }
 lookNormal.copy(sunBall.position).normalize().negate()
 corona.visible=clear
 corona.quaternion.setFromUnitVectors(eZ,lookNormal)
 corona.position.copy(sunBall.position)
 glow.visible=clear&&!view&&(here||lens===1)
 if(glow.visible){
  const clearance=nearPoint.crossVectors(moon.position,lookNormal).length()
  const total=moon.position.dot(lookNormal)<0&&clearance<RM-moon.position.length()*RS/sunBall.position.length()
  glow.visible=!total
  // The halo represents glare, not an enlarged photosphere.
  glow.scale.setScalar(Math.max(.52*AU,sunBall.position.length()*.115))
  glow.material.uniforms.glare.value=Math.min(1,17*AU/sunBall.position.length())
  glow.quaternion.copy(corona.quaternion)
  glow.position.copy(sunBall.position).multiplyScalar(.992)
 }
}

export {positionBodies}

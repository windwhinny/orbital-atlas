import {bodies,eX,eY,eZ,normalEcl,observer,orbitBasis,orbitObserver,scratchRotation} from './astronomy.js'
import {baseDistance,stops,zoomDistance} from './ranges.js'
import {moonDistance,solarEnd,solarStart} from './zoom.js'
import {coords,locators,mark,northArrow,sp} from '../layers/guides.js'
import {calendar} from '../motion/calendar.js'
import {haze,rail,sats,station,sunBall,track} from '../runtime/entities.js'
import {AU,D,R0,RE,T,V,axis,frame,pi,world} from '../runtime/setup.js'
import {camera,layers,motion} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'

const stationTilt=new T.Quaternion(),stationAxis=new V(1,0,0),satPosition=new V()
function space(){
 const {pitch,focus,nearby,yaw}=camera
 const {dec}=calendar(motion.day)
 frame.scale.setScalar(RE)
 frame.position.set(0,baseDistance*.075,-baseDistance)
 // Manual orbit changes the observer's bearing. Spin alone never rotates the light.
 frame.rotation.set(.39+pitch,focus===0&&!nearby?yaw:0,0);axis.rotation.set(0,0,dec)
 world.rotation.set(0,motion.angle+(focus===1||nearby?yaw:0),0)
 haze.visible=true
 const q=motion.orbitTime+pi/2+.38
 station.position.set(R0/RE*Math.cos(q),0,R0/RE*Math.sin(q));station.rotation.y=-q
 if(focus===1||nearby){
  // Express the sunlight and the globe in the orbiting camera's reference frame.
  const down=(nearby?1.55:1.12)+pitch*.46
  frame.position.set(0,-Math.sin(down),-Math.cos(down)).multiplyScalar(R0)
  frame.rotation.set(-down,q-pi/2,0,'XYZ')
  frame.quaternion.multiply(stationTilt.setFromAxisAngle(stationAxis,-track.rotation.x))
  axis.rotation.z=0

 }
}
function updateSatellites(){
 const {orbitTime}=motion
 for(const {a,R,offset} of sats){
  const f=offset+orbitTime*Math.pow(R0/RE/R,1.5)
  a.position.set(R*Math.cos(f),0,R*Math.sin(f));a.rotation.y=-f
 }
 rail.visible=layers.markers
 if(!layers.markers)return
 frame.updateMatrixWorld(true)
 if(camera.focus===0&&!camera.nearby)mark(sp,station.getWorldPosition(satPosition))
 const p=satPosition
 for(let i=0;i<sats.length;i++)sats[i].a.getWorldPosition(p).toArray(coords,i*3)
 locators.geometry.attributes.position.needsUpdate=true
}
const orbitPose={
 path:new T.Object3D(),depth:0,far:0,center:0,
 reset(){this.depth=this.far=this.center=0}
}
let heading=0,priorLongitude=0,priorBlend=0
const oblique=new T.Quaternion(),orbitPole=new V(),obliqueEuler=new T.Euler()
const moonShift=new V()
let lunarTwist=null
function placeOrbitCamera(fromMoon=false){
 const {longitude}=calendar(motion.day)
 const {zoom,yaw,pitch}=camera
 if(!fromMoon||-Math.log(zoom)>=.76)lunarTwist=null
 const depth=orbitPose.depth=fromMoon?moonDistance(zoom):zoomDistance(zoom)
 const k=T.MathUtils.smootherstep(Math.log(depth/RE),Math.log(16),Math.log(.14*AU/RE))
 const center=orbitPose.center=stops.year.pivot==='sun'?T.MathUtils.smootherstep(depth,solarStart,solarEnd):0
 orbitPose.far=T.MathUtils.smootherstep(depth/AU,.19,1.12)
 // Carry only the change in longitude while pulling back. A paused
 // calendar never rotates the camera in azimuth, whatever the date.
 // Track the shortest arc across New Year.
 if(k===0)heading=0
 else if(priorBlend>0){
  const delta=longitude-priorLongitude
  heading+=k*Math.atan2(Math.sin(delta),Math.cos(delta))
  heading=Math.atan2(Math.sin(heading),Math.cos(heading))
 }
 priorLongitude=longitude;priorBlend=k
 if(k===0)orbitObserver()
 else{
  const roll=Math.atan2(normalEcl.z,normalEcl.y)
  observer.setFromEuler(obliqueEuler.set(.39+pitch+.49*k,yaw+heading,0,'XYZ'))
  observer.multiply(oblique.setFromAxisAngle(eX,roll*(1-k)))
   .multiply(oblique.setFromAxisAngle(eY,pi)).multiply(oblique.setFromAxisAngle(eX,-pi/2))
  frame.quaternion.copy(observer).multiply(oblique.copy(orbitBasis).invert()).multiply(oblique.copy(axis.quaternion).invert())
 }
 // Keep the Sun, Earth and orbit in one rigid frame. Only the observer's
 // target moves along the Earth–Sun segment. No scene switch or camera cut.
 frame.position.set(0,depth*.075,-depth)
 orbitPole.copy(bodies.sun).applyQuaternion(observer)
 frame.position.addScaledVector(orbitPole,-center)
 if(fromMoon&&-Math.log(zoom)<stops.pair.stop){
  // Turn while the observer is still close to the Moon, then shift
  // the pivot when both bodies fit. Keep their separation unchanged.
  const tilt=T.MathUtils.smootherstep(-Math.log(zoom),.24,.76)
  const pivot=T.MathUtils.smootherstep(depth/D,1.18,3.65)
  if(tilt<1){
   // Factor out the shared yaw before blending. Interpolating complete
   // quaternions would reverse the short arc at half a lunar revolution.
   const local=moonShift.copy(bodies.moon).applyQuaternion(scratchRotation.copy(bodies.orbitTilt).invert())
   const twist=Math.atan2(local.y,local.x)+pi/2+heading
   const previous=lunarTwist??0
   lunarTwist=previous+Math.atan2(Math.sin(twist-previous),Math.cos(twist-previous))
   const roll=Math.atan2(normalEcl.z,normalEcl.y)
   const inc=2*Math.atan2(bodies.orbitTilt.y,bodies.orbitTilt.w)
   observer.setFromEuler(obliqueEuler.set(pitch+(.39+.49*k)*tilt,yaw+heading+pi-(1-tilt)*lunarTwist,0,'XYZ'))
   observer.multiply(oblique.setFromAxisAngle(eX,-roll*(1-k)*tilt))
    .multiply(oblique.setFromAxisAngle(eZ,inc*(1-tilt)))
    .multiply(oblique.setFromAxisAngle(eX,-pi/2))
  }
  axis.rotation.z*=tilt
  frame.quaternion.copy(observer).multiply(oblique.copy(orbitBasis).invert()).multiply(oblique.copy(axis.quaternion).invert())
  frame.position.set(0,T.MathUtils.lerp(Math.sin(.044),.075,pivot),-T.MathUtils.lerp(Math.cos(.044),1,pivot)).multiplyScalar(depth)
  frame.position.addScaledVector(moonShift.copy(bodies.moon).applyQuaternion(observer),pivot-1)
 }
}
function syncOrbitPose(longitude){
 const {path,depth}=orbitPose
 path.position.copy(sunBall.position)
 path.quaternion.copy(observer).multiply(oblique.setFromAxisAngle(eX,pi/2))
  .multiply(oblique.setFromAxisAngle(eY,-longitude-pi/2))
 if(!onMoon()&&layers.axis&&depth>10*RE){
  northArrow.visible=true;northArrow.position.copy(frame.position)
  northArrow.setDirection(orbitPole.set(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion))
  const length=-frame.position.z*.112
  northArrow.setLength(length,length*.15,length*.08)
 }
}

function resetLunarTwist(){lunarTwist=null}
function keepHeading(){camera.yaw+=heading;heading=0}

export {heading,keepHeading,orbitPose,placeOrbitCamera,resetLunarTwist,space,syncOrbitPose,updateSatellites}

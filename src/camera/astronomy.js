import {horizon} from './horizon.js'
import {calendar,longitudeAt} from '../motion/calendar.js'
import {createCelestialModel} from '../motion/celestial.mjs'
import {AU,D,RE,T,V,axis,frame,magnify,obliquity,pi,rad,world} from '../runtime/setup.js'
import {camera,motion} from '../runtime/state.js'

// One observer transform is applied to BOTH geocentric offsets. The same transform
// also carries the inertial sky, lunar orbital plane and lunar surface orientation.
const bodies=createCelestialModel({T,AU,D})
const observer=new T.Quaternion(),orbitBasis=new T.Quaternion(),scratchRotation=new T.Quaternion()
const eX=new V(1,0,0),eY=new V(0,1,0),eZ=new V(0,0,1)
const basisMatrix=new T.Matrix4()
const inertialSky=new T.Quaternion().setFromAxisAngle(eZ,.55)
// In the Earth orbit camera, frame +Y is ecliptic north. Preserve the
// Jan 1 starting azimuth and the map's original central meridian.
const orbitOrigin=pi-longitudeAt(0)
// The section tool freezes the same basis that the orbit camera uses.
export function earthRotation(out,pitch,yaw,focus=0){
 return out.set(.39+pitch,focus===0?yaw+orbitOrigin:0,0)
}
const earthTilt=new T.Quaternion().setFromAxisAngle(eX,-obliquity*rad)
 .multiply(new T.Quaternion().setFromAxisAngle(eY,-orbitOrigin))
// The simulation uses Sun-relative +X. Convert it to equatorial space
// once per date. The inverse annual rotation in the sky then cancels.
const equatorial=earthTilt.clone().invert().multiply(new T.Quaternion().setFromAxisAngle(eX,-pi/2))
let lastLongitude
function earthBasis(){
 const {longitude}=calendar(motion.day)
 if(longitude===lastLongitude)return
 lastLongitude=longitude
 orbitBasis.copy(equatorial).multiply(scratchRotation.setFromAxisAngle(eZ,longitude))
}
function orbitObserver(){
 observer.copy(frame.quaternion).multiply(axis.quaternion).multiply(orbitBasis)
}
const viewTarget=new V(),aimLocal=new V(),aimWorld=new V(),aimRight=new V(),aimNorth=new V()
function astronomy(){
 const {view,lens}=camera,solar=motion.lunarKind===5
 if(view){
  const depth=view===1?D*3.9:AU*1.65
  frame.position.set(view===1?0:-AU*.5,depth*.075,-depth)
  observer.identity()
 }else{
  magnify.value=lens
  // Eclipse alignment is observed from the subsolar point. For a Moon observation
  // retain the Earth limb and include the parallax of the observer above it.
  const up=Math.atan(T.MathUtils.lerp(.187,.073,T.MathUtils.smoothstep(lens,1,1.65))/lens)
  aimWorld.set(0,Math.sin(up),-Math.cos(up))
  if(solar)frame.position.copy(aimWorld).multiplyScalar(-(RE+.002))
  else horizon()
  const target=solar?bodies.sun:bodies.moon
  const parallel=frame.position.dot(aimWorld)
  const distance=parallel+Math.sqrt(target.lengthSq()-frame.position.lengthSq()+parallel*parallel)
  viewTarget.copy(aimWorld).multiplyScalar(distance).sub(frame.position).normalize()
  aimLocal.copy(target).normalize()
  // In eclipse mode put the cross-track motion horizontally in the eyepiece.
  if(solar)aimRight.copy(eZ)
  else aimRight.crossVectors(aimLocal,eZ).normalize()
  aimNorth.crossVectors(aimRight,aimLocal)
  observer.setFromRotationMatrix(basisMatrix.makeBasis(aimRight,aimNorth,aimLocal.negate())).invert()
  observer.premultiply(scratchRotation.setFromAxisAngle(eX,Math.atan2(viewTarget.y,-viewTarget.z)))
 }
 frame.quaternion.copy(observer).multiply(scratchRotation.copy(orbitBasis).invert())
 axis.rotation.set(0,0,0)
 world.rotation.set(0,motion.angle+camera.yaw,0)
}

export {astronomy,basisMatrix,bodies,eX,eY,eZ,earthBasis,earthTilt,inertialSky,observer,orbitOrigin,orbitBasis,orbitObserver,scratchRotation}

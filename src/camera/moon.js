import {basisMatrix,bodies,eY,eZ,observer,orbitBasis,scratchRotation} from './astronomy.js'
import {flight} from './flight.js'
import {moonDistance,queueZoom} from './zoom.js'
import {RE,RM,T,U,V,axis,cam,frame,pi,rad,world} from '../runtime/setup.js'
import {camera,motion} from '../runtime/state.js'
import {lunarViewpoint} from '../runtime/targets.js'
import {invalidate} from '../ui/session.js'

// The centre of the map (+X) faces Earth. +Y is lunar orbital north.
// This same body frame is used from Earth, from lunar orbit and at the limb.
const moonFrame=new T.Quaternion(),moonPose=new T.Quaternion()
const nearAxis=new V(),northAxis=new V(),westAxis=new V(),moonOffset=new V()
const moonEuler=new T.Euler(),earthDirection=new V(),lunarEye=new V()
function lunarBasis(){
 nearAxis.copy(bodies.moon).normalize().negate()
 northAxis.copy(eZ).applyQuaternion(bodies.orbitTilt)
 westAxis.crossVectors(nearAxis,northAxis).normalize()
 northAxis.crossVectors(westAxis,nearAxis)
 moonFrame.setFromRotationMatrix(basisMatrix.makeBasis(nearAxis,northAxis,westAxis))
}
let lunarFov=false
function lunarCamera(){
 lunarFov=true
 const {focus,yaw,pitch,zoom,lens}=camera
 const horizon=focus===2
 let depth,down,side=0
 if(horizon){
  // A low pass above the lunar limb. Include the displacement of the eye
  // from the Moon's centre when aiming the Earth into the sky.
  depth=RM+82
  down=Math.asin(RM/depth)+Math.atan(.15/lens)+pitch
  const up=Math.atan(.092/lens)-pitch
  const a=up+Math.asin(depth*Math.sin(down+up)/bodies.moon.length())
  earthDirection.set(0,Math.sin(a),-Math.cos(a))
  lunarEye.set(1,0,0)
  moonPose.setFromRotationMatrix(basisMatrix.makeBasis(earthDirection,lunarEye,westAxis.crossVectors(earthDirection,lunarEye)))
  moonPose.premultiply(scratchRotation.setFromAxisAngle(eY,yaw))
 }else{
  depth=moonDistance(zoom)
  down=-.044
  moonPose.setFromEuler(moonEuler.set(pitch,yaw-pi/2,0,'XYZ'))
 }
 observer.copy(moonPose).multiply(scratchRotation.copy(moonFrame).invert())
 let fov=2*Math.atan(Math.tan(24*rad)/(horizon?lens:1))/rad
 if(flight?.lunar){
  const start=flight.start,k=T.MathUtils.smootherstep(flight.time,0,flight.duration)
  const p=start.moon
  depth=Math.exp(T.MathUtils.lerp(Math.log(p.length()),Math.log(depth),k))
  // Keep the sightline fixed on departure. Once the lunar range is less
  // than the Earth–Moon distance by a full Earth radius, any bearing is safe.
  const gap=bodies.moon.length()-depth
  const turn=start.outbound?k*T.MathUtils.smootherstep(gap,RE*1.1,RE*5):k
  side=(1-turn)*Math.asin(p.x/p.length())
  down=T.MathUtils.lerp(Math.atan2(-p.y,-p.z),down,turn)
  observer.slerpQuaternions(start.basis,observer.clone(),turn)
  fov=T.MathUtils.lerp(start.fov,fov,k)
 }
 setFov(fov)
 moonOffset.set(Math.sin(side),-Math.sin(down)*Math.cos(side),-Math.cos(down)*Math.cos(side)).multiplyScalar(depth)
 const limb=flight?.lunar&&flight.start.limb
 if(limb){
  const advance=flight.start.moon.length()-depth
  const lift=T.MathUtils.smootherstep(advance,0,RE*.24)*(1-T.MathUtils.smootherstep(bodies.moon.length()-depth,RE*1.1,RE*5))
  moonOffset.addScaledVector(limb,lift)
 }
 frame.position.copy(moonOffset).sub(lunarEye.copy(bodies.moon).applyQuaternion(observer))
 frame.quaternion.copy(observer).multiply(scratchRotation.copy(orbitBasis).invert())
 axis.rotation.set(0,0,0)
 world.rotation.set(0,motion.angle,0)
}
function earthLitPercent(){
 return Math.round(50*(1-U.sun.value.dot(frame.position)/Math.max(1,frame.position.length())))
}
function setFov(degrees){
 if(cam.fov===degrees)return
 cam.fov=degrees;cam.updateProjectionMatrix()
}
let lunarZoomGoal=null
function zoomMoon(factor){
 if(camera.focus===2&&camera.lens===1&&factor<1&&!lunarZoomGoal){
  lunarViewpoint(0)
  queueZoom(factor)
  return
 }
 if(lunarZoomGoal!==null&&(factor-1)*(lunarZoomGoal-camera.lens)<0)lunarZoomGoal=null
 lunarZoomGoal=Math.min(8,(lunarZoomGoal??camera.lens)*factor)
}
function advanceMoonZoom(dt){
 if(lunarZoomGoal===null)return
 const target=Math.max(1,lunarZoomGoal)
 const current=camera.lens,gap=Math.log(target/current)
 camera.lens*=Math.exp(gap*(-Math.expm1(-dt*12)))
 if(Math.abs(gap)<.0005){
  const remainder=lunarZoomGoal
  camera.lens=target;lunarZoomGoal=null
  if(remainder<1){lunarViewpoint(0);queueZoom(remainder)}
 }
 if(Math.round(10*current)!==Math.round(10*camera.lens))invalidate()
}

function resetLunarFov(){setFov(48);lunarFov=false}
function cancelLunarZoom(){lunarZoomGoal=null}
function stepLunarLens(){lunarZoomGoal=camera.lens<1.9?2:camera.lens<3.9?4:camera.lens<7.9?8:1}

export {advanceMoonZoom,cancelLunarZoom,earthLitPercent,lunarBasis,lunarCamera,lunarFov,moonFrame,resetLunarFov,setFov,stepLunarLens,zoomMoon}

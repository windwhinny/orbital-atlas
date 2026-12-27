import {T,V,RE,axis,frame} from '../runtime/setup.js'
import {camera,motion} from '../runtime/state.js'
import {launchPose,ramp} from '../motion/launch.mjs'
import {baseDistance,stops} from './ranges.js'
import {approachRange,approachTurn,centred,entry} from './approach.js'
import {orbitObserver,eY,eZ} from './astronomy.js'
import {orbitPose} from './orbit.js'

// Express mission positions in a single geocentric plane, transform the eye
// in doubles first, then send camera-relative positions to the GPU.
const base=new T.Quaternion().setFromAxisAngle(eY,-.63).multiply(new T.Quaternion().setFromAxisAngle(eZ,Math.PI/2))
const local=new T.Quaternion(),target=new T.Quaternion(),rot=new T.Quaternion(),euler=new T.Euler()
const offset=new V(),aim=new V()
const {lerp,clamp}=T.MathUtils
export const launchCamera={sample:{},basis:new T.Quaternion(),up:new T.Quaternion(),body:new T.Quaternion(),
 pad:new V(),ground:new V(),rocket:new V(),pointer:new V(),altitude:0,overview:0,side:0,groundMix:0,groundPhase:0}
export function launchLocal(){return camera.body==='rocket'&&camera.zoom>Math.exp(entry)}
// Local presets share a zoom stop. Run their long moves on a reversible
// phase so frame rate and the number of intermediate frames do not matter.
function advancePhase(value,goal,dt,seconds){
 return value+clamp(goal-value,-dt/seconds,dt/seconds)
}
function rangeWeight(x){
 const u=ramp(x,0,1)
 return u*(.13+.87*u*u)
}
export function launchFrame(dt){
 if(camera.body!=='rocket')return
 const c=launchCamera,m=motion.launch,p=launchPose(m.elapsed,m.orbit,c.sample)
 const stop=stops.rocket.stop,s=Math.log(camera.zoom)
 const join=ramp(s,entry,centred),progress=ramp(s,centred,-stop)
 const high=ramp(p.h,0,2)
 c.groundPhase=advancePhase(c.groundPhase,+(camera.launchView===3),dt,lerp(.55,5,high))
 c.groundMix=ramp(c.groundPhase,.34*high,1-.34*high)
 c.side=lerp(c.side,+(camera.launchView===1),1-Math.exp(-dt*5.8))
 c.overview=advancePhase(c.overview,+(camera.launchView===2),dt,2.95)
 // Flight of the carrier and motion of its separating payload have different scales.
 const drift=p.release*16+(p.orbit?Math.min(60,Math.max(0,p.t-543))*1.2:0)
 const split=ramp(p.t,146,166),deploy=p.release
 const height=lerp(33,51,split)+(7+drift)*deploy+9*p.detached
 const ascent=ramp(p.h,.005,.18)
 const fixed=c.groundMix
 const close=lerp(lerp(lerp(.142+.041*ascent,.151,c.side),.082,split)*(1-.64*deploy),.159,fixed)
 const d=approachRange(s,stop,close)
 const overview=rangeWeight(c.overview)*progress
 const far=lerp(baseDistance,(p.orbit?26800:1850)*Math.exp(-stop-s),progress)
 // Pull back before moving the pivot between the pad and the flying stage.
 // At ground level both cameras already frame the same vehicle.
 const bridge=1-Math.abs(2*c.groundPhase-1)
 const span=p.h+2*RE*Math.abs(Math.sin(p.angle/2))
 const lift=progress*high*rangeWeight(bridge)
 const transfer=lerp(Math.log(d),Math.log(Math.max(d,span*1.5)),lift)
 const range=Math.exp(lerp(transfer,Math.log(far),overview))
 const yaw=camera.yaw+2
 const up=clamp(camera.pitch+.12,-1.15,1.15)
 const floor=Math.asin(clamp((.005-p.h-.035)/range,-.98,.98))
 let tilt=lerp(lerp(-.24,.14,ramp(p.h,0,.36)),.23,c.side)
 tilt+=.19*ramp(p.h,3,114)
 if(!p.orbit&&p.t>300)tilt=lerp(tilt,.26,1-ramp(p.h,0,1))
 const nearPitch=lerp(Math.max(floor,tilt+up),Math.max(-.234,up-.22),fixed)
 const pitch=lerp(1.48,nearPitch,approachTurn(range,close,750))
 const az=yaw+lerp(-.32,.16,c.side)
 local.setFromEuler(euler.set(lerp(pitch,(p.orbit?.05:.22)+up,overview),lerp(az,-.045+yaw,overview),0,'XYZ'))
 // Turn around the local vertical first. Only shift to the geocentre
 // once the eye is clear of the surface, never through the sphere.
 const centre=overview*ramp(range,p.orbit?8500:200,p.orbit?21000:1400)
 const theta=lerp(p.angle*(1-fixed),p.orbit?0:.081,centre)
 target.copy(local).multiply(rot.setFromAxisAngle(eZ,theta))
 target.multiply(rot.copy(base).invert()).multiply(rot.copy(axis.quaternion).invert())
 if(launchLocal()){
  frame.quaternion.slerp(target,join)
  orbitObserver();orbitPose.depth=0
 }
 c.basis.copy(frame.quaternion).multiply(axis.quaternion).multiply(base)
 c.up.copy(c.basis).multiply(rot.setFromAxisAngle(eZ,-p.angle))
 c.body.copy(c.up).multiply(rot.setFromAxisAngle(eZ,-p.tilt))
 const length=RE+p.h+.006+.0335*(1-Math.cos(p.tilt))-.022*p.splash
 offset.set(0,height*.001,0).applyQuaternion(c.body)
 aim.set(0,length,0).applyQuaternion(c.up).add(offset)
 if(launchLocal()){
  if(fixed||centre){
   const r=lerp(lerp(length,RE+.043,fixed),p.orbit?0:RE+72,centre)
   aim.set(0,r,0).applyQuaternion(local).addScaledVector(offset,(1-fixed)*(1-centre))
  }
  const shift=lerp(lerp(.025,.093,ramp(p.h,0,.05)),.022,split)
  frame.position.set(0,d*(1-join)*.075+range*lerp(shift,.006,fixed)*(1-overview)*join,-range).addScaledVector(aim,-join)
  // A close, downward orbit must never cross the ground.
  if(frame.position.length()<RE+.003)frame.position.setLength(RE+.003)
 }
 c.altitude=frame.position.length()-RE
 c.pad.set(0,RE,0).applyQuaternion(c.basis).add(frame.position)
 c.ground.set(0,RE,0).applyQuaternion(c.up).add(frame.position)
 c.rocket.set(0,length,0).applyQuaternion(c.up).add(frame.position)
 c.pointer.set(0,height*.001,0).applyQuaternion(c.body).add(c.rocket)
}

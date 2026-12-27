// One observer-relative snapshot. A focus selects a camera origin, never a
// list of bodies. Keep orbit samples in doubles until after rebasing.
import {AU,RE,RM,RS,T,V,rad} from '../runtime/setup.js'
import {createEllipse,orbitalDay,planets} from '../motion/planets.mjs'
import {calendar} from '../motion/calendar.js'
import {sampleRings,saturnRadius,polarRadius} from '../motion/saturn.mjs'
import {portraits} from '../features/planets/portraits.mjs'
import {footprint} from './footprint.mjs'

const models=[...portraits,
 {id:'saturn',name:'土星',radius:saturnRadius,polar:polarRadius,tilt:26.73,roll:.203,extent:181000},
 {id:'earth',name:'地球',radius:RE,extent:RE*1.016},
 {id:'sun',name:'太阳',radius:RS},
 {id:'moon',name:'月球',radius:RM}]
const solarBodies=new Map(),byName=new Map()
for(const model of models){
 const row=planets.find(p=>p[0]===model.name)
 const p={model,center:new V(),offset:new V(),basis:new T.Quaternion(),rotation:new T.Quaternion(),
  light:new V(),visible:false,diameter:0,orbit:row?.[2]?createEllipse(T,row):null}
 solarBodies.set(model.id,p);byName.set(model.name,p)
}
const satPose=solarBodies.get('saturn')
satPose.anchor=new V();satPose.state={}
const north=new V(),right=new V(),back=new V(),matrix=new T.Matrix4()
const z=new V(0,0,1),y=new V(0,1,0),inv=new T.Quaternion()
let lastDay=-1
function sampleSolar(m){
 const day=orbitalDay(m)
 sampleRings(m.saturn,satPose.state)
 if(lastDay===day)return
 lastDay=day
 const lon=calendar(m.day).longitude
 for(const p of solarBodies.values()){
  if(!p.orbit||p.model.id==='earth')continue
  const {model,offset,basis}=p
  p.orbit.at(offset,day).applyAxisAngle(z,-lon).multiplyScalar(AU)
  if(!p.inertial){
   // Choose a fixed initial meridian. Tilt from the *orbital* pole, not
   // ecliptic north. The star direction may change without spinning the map.
   const tilt=model.tilt*rad,isRing=p===satPose,pole=p.orbit.normal
   const reference=p.orbit.at(new V(),0)
   north.set(1,0,0).applyAxisAngle(z,isRing?3.31:Math.atan2(reference.y,reference.x)+1.47)
    .projectOnPlane(pole).normalize().multiplyScalar(Math.sin(tilt)).addScaledVector(pole,Math.cos(tilt))
   right.copy(reference).projectOnPlane(north).normalize()
   back.crossVectors(right,north)
   p.inertial=new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(right,north,back))
    .multiply(inv.setFromAxisAngle(y,isRing?-.53:-.94))
  }
  basis.setFromAxisAngle(z,-lon).multiply(p.inertial)
  p.light.copy(offset).normalize().negate().applyQuaternion(inv.copy(basis).invert())
 }
}
function projectSolar(observer,earth,moon,sun,local,mag){
 for(const [id,p] of solarBodies){
  if(p.orbit&&id!=='earth'){
   if(p!==local){
    p.center.copy(p.offset).applyQuaternion(observer).add(sun.position)
    p.rotation.copy(observer).multiply(p.basis)
   }
  }else p.center.copy(id==='moon'?moon.position:id==='sun'?sun.position:earth.position)
  const size=p.model.radius
  p.diameter=footprint.pixels(p.center,size,mag)
  // The luminous source stays identifiable even when the disk is subpixel.
  p.visible=footprint.allows(p.center,p.model.extent??size,id==='sun'?0:1,mag)
 }
 if(satPose.visible&&local!==satPose){
  const f=satPose.state
  satPose.anchor.set(Math.sin(f.phase),0,Math.cos(f.phase)).multiplyScalar(f.radius)
   .applyQuaternion(satPose.rotation).add(satPose.center)
 }
}
const ray=new V(),axis=new V(),origin=new V()
// Test the entire apparent solar disk against intervening oblate spheroids.
// Partial contacts are resolved per pixel by the shared depth buffer.
function sunUnobstructed(){
 const sun=solarBodies.get('sun'),distance=sun.center.length()
 ray.copy(sun.center).normalize()
 for(const p of solarBodies.values()){
  if(p===sun)continue
  const {radius,polar}=p.model
  const d=ray.dot(p.center)
  if(d<=0||d>=distance)continue
  const margin=d*RS/distance
  if(radius<=margin)continue
  origin.copy(p.center);axis.copy(ray)
  if(polar){
   inv.copy(p.rotation).invert()
   origin.applyQuaternion(inv);axis.applyQuaternion(inv)
   origin.y*=radius/polar;axis.y*=radius/polar;axis.normalize()
  }
  if(origin.addScaledVector(axis,-axis.dot(origin)).length()+margin*radius/(polar||radius)<radius)return false
 }
 return true
}
export {solarBodies,byName,satPose,sampleSolar,projectSolar,sunUnobstructed}

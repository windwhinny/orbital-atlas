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
  frame.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-track.rotation.x))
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
 if(camera.focus===0&&!camera.nearby)mark(sp,station.getWorldPosition(new V()))
 const p=new V()
 for(let i=0;i<sats.length;i++)sats[i].a.getWorldPosition(p).toArray(coords,i*3)
 locators.geometry.attributes.position.needsUpdate=true
}
const orbitPose={
 path:new T.Object3D(),depth:0,far:0,center:0,
 reset(){this.depth=this.far=this.center=0}
}
let heading=0,priorLongitude=0,priorBlend=0
const oblique=new T.Quaternion(),orbitPole=new V(),obliqueEuler=new T.Euler()
function placeOrbitCamera(){
 const {longitude}=calendar(motion.day)
 const {zoom,yaw,pitch}=camera
 const depth=orbitPose.depth=zoomDistance(zoom)
 const k=T.MathUtils.smootherstep(Math.log(depth/RE),Math.log(16),Math.log(.14*AU/RE))
 const center=orbitPose.center=T.MathUtils.smootherstep(depth,solarStart,solarEnd)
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
 orbitPole.set(1,0,0).applyQuaternion(observer)
 frame.position.addScaledVector(orbitPole,-AU*center)
}
function syncOrbitPose(longitude){
 const {path,depth}=orbitPose
 path.position.copy(sunBall.position)
 path.quaternion.copy(observer).multiply(oblique.setFromAxisAngle(eX,pi/2))
  .multiply(oblique.setFromAxisAngle(eY,-longitude-pi/2))
 if(layers.axis&&depth>10*RE){
  northArrow.visible=true;northArrow.position.copy(frame.position)
  northArrow.setDirection(orbitPole.set(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion))
  const length=-frame.position.z*.112
  northArrow.setLength(length,length*.15,length*.08)
 }
}

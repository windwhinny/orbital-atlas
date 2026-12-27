function space(){
 const {pitch,zoom,focus,nearby,yaw}=camera
 const {dec}=calendar(motion.day)
 const z=-RE*4.14/zoom
 frame.position.set(0,-z*.075,z);frame.scale.setScalar(RE)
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
function yearView(){
 const {day,tilt}=motion
 const depth=3.95*AU/camera.yearZoom,theta=calendar(day).longitude-pi/2
 path.position.set(0,depth*.075,-depth);path.scale.setScalar(AU);path.rotation.set(camera.yearPitch,camera.yearYaw,0,'XYZ')
 frame.position.set(AU*Math.cos(theta),0,-AU*Math.sin(theta)).applyQuaternion(path.quaternion).add(path.position)
 frame.scale.setScalar(RE);frame.quaternion.copy(path.quaternion);axis.rotation.z=tilt?23.44*rad:0
 observer.copy(path.quaternion).multiply(scratchRotation.setFromAxisAngle(eY,theta+pi))
 observer.multiply(scratchRotation.setFromAxisAngle(eX,-pi/2))
 mark(ep,frame.position)
 ep.scale.multiplyScalar(.62)
 northArrow.visible=layers.axis;northArrow.position.copy(frame.position)
 northArrow.setDirection(new V(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion))
 northArrow.setLength(depth*.112,depth*.017,depth*.009)
}

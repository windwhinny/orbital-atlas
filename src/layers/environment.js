// A centred, tilted dipole in the rotating terrestrial frame.
const magnetic=group(world)
magnetic.rotation.x=.16
const fieldPoints=[]
for(const L of [1.28,1.64,2.12]){
 const max=Math.acos(Math.sqrt(1/L))
 for(let i=0;i<10;i++){
  const a=i*tau/10
  for(let j=0;j<56;j++)for(const n of [j,j+1]){
   const lat=(2*n/56-1)*max,radius=L*Math.cos(lat)**2
   fieldPoints.push(radius*Math.cos(lat)*Math.cos(a),radius*Math.sin(lat),radius*Math.cos(lat)*Math.sin(a))
  }
 }
}
const fieldGeo=new T.BufferGeometry()
fieldGeo.setAttribute('position',new T.Float32BufferAttribute(fieldPoints,3))
magnetic.add(new T.LineSegments(fieldGeo,new T.LineBasicMaterial({color:0x65ffe1,transparent:true,opacity:.54})))
const windGPU=createWind({T,frame}),wind=windGPU.node
let orbitCalendar
function syncLayers(dt){
 const {focus,section}=camera
 const surface=frame.visible&&section===2&&!camera.year&&!camera.view
 const {dec,climateMonth,month,longitude}=calendar(motion.day)
 U.closeView.value=+(focus!==0||camera.nearby);U.nightOn.value=+layers.night;U.cloudsOn.value=+layers.clouds
 U.heat.value=layers.heat?layers.heatKind:0;U.climateMonth.value=climateMonth;U.decl.value=dec
 lines.visible=surface&&layers.axis
 directRing.position.y=Math.sin(dec)*1.012;directRing.scale.setScalar(Math.cos(dec)*1.012)
 latBand.visible=surface&&focus===0&&!camera.nearby&&(layers.axis||layers.heat)
 directRing.visible=latBand.children[1].visible=latBand.children[2].visible=layers.heat
 polar.visible=latBand.children[4].visible=layers.axis&&focus===0
 const overview=section===1||camera.year&&section===2
 const close=surface&&focus===0&&!camera.nearby
 ecliptic.sync(layers.axis&&(close||overview),overview,observer,frame,axis,motion.tilt,longitude)
 if(overview&&layers.markers){
  if(!orbitCalendar)orbitCalendar=createOrbitCalendar({T,scene,AU,starts,midpoints,longitudeAt})
  ecliptic.nameO.visible=false
  const bottom=section===1?113:tab===1||tab===2?248:tab===0||tab===3?166:95
  orbitCalendar.update({path,frame,month,longitude,height:H,width:W,fov:cam.fov,
   axisLabels:layers.axis?ecliptic.tags:null,bottom:bottom-H/2,tilt:motion.tilt,
   card:section===2?cards.box:null,hover})
 }else if(orbitCalendar)orbitCalendar.root.visible=false
 beam.node.visible=surface&&layers.rays
 beam.halo.visible=layers.rays&&(overview||close||surface&&focus===1||section===2&&camera.view===2&&!camera.year)
 magnetic.visible=surface&&layers.field;wind.visible=surface&&layers.wind
 orbit.visible=surface&&layers.satellites;locators.visible=orbit.visible&&layers.markers
 if(orbit.visible)updateSatellites()
 if(beam.node.visible||beam.halo.visible||wind.visible){
  beam.sync(observer,sunBall.position,dt,overview||camera.view===2,longitude)
  wind.quaternion.copy(beam.node.quaternion)
  if(wind.visible)windGPU.tick(dt,layers.field)
 }
 if(section===0){
  lunar.visible=frame.visible=northArrow.visible=ep.visible=false
  sky.rotation.set(camera.pitch,camera.yaw,.48);starfield.quaternion.copy(sky.quaternion)
 }
}
// Direction cues remain readable when an entire axis or incoming ray is outside a low orbit camera.
const cueGroup=group(scene)
const poleCue=new T.ArrowHelper(new V(0,1,0),new V(-.31,.105,-1),.085,0x7eeeff,.022,.014)
const sunCue=new T.ArrowHelper(new V(1,0,0),new V(.31,.105,-1),.085,0xffd578,.022,.014)
cueGroup.add(poleCue,sunCue)
function cue(ar,v,enabled){
 ar.visible=enabled
 v.z=0
 if(v.lengthSq()<.0001)v.x=1
 ar.setDirection(v.normalize())
}
function indicators(){
 cueGroup.visible=frame.visible&&camera.section===2&&!camera.year&&!camera.view&&(camera.nearby||camera.focus!==0)
 if(!cueGroup.visible)return
 const n=new V(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion)
 cue(poleCue,n,layers.axis)
 cue(sunCue,U.sun.value.clone().negate(),layers.rays)
}

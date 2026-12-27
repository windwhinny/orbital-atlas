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
let orbitCalendar,lunarSites,geography,outerSpace,preparingSpace=false
function prepareOuterSpace(){
 if(!outerSpace)outerSpace=createOuterSpace({T,scene,AU})
}
function syncLayers(dt){
 const {focus,section}=camera
 const here=onMoon(),s=zoomTravel()
 if(here&&!lunarSites)lunarSites=createLunarSites({T,scene,RM})
 if(lunarSites)lunarSites.update(here&&s<.25&&layers.moonMarkers&&!focus&&!flight,moon,W,H,cam.fov)
 const outer=atLargeScale()
 const surface=!outer&&!here&&frame.visible&&section===2&&!camera.view
 const showPlaces=surface&&layers.geography&&ready&&(!flight||flight.toEarth)
 if(showPlaces&&!geography)geography=createGeography({T,scene,RE})
 if(geography)geography.update(showPlaces,frame,axis,world,W,H,cam.fov,tab,cards.box,flight?.toEarth?T.MathUtils.smoothstep(flight.time/flight.duration,.75,.98):1)
 const {dec,climateMonth,month,longitude}=calendar(motion.day)
 U.heat.value=!here&&layers.heat?layers.heatKind:0;U.climateMonth.value=climateMonth;U.decl.value=dec
 lines.visible=surface&&layers.axis
 directRing.position.y=Math.sin(dec)*1.012;directRing.scale.setScalar(Math.cos(dec)*1.012)
 latBand.visible=surface&&focus===0&&!camera.nearby&&(layers.axis||layers.heat)
 directRing.visible=latBand.children[1].visible=latBand.children[2].visible=layers.heat
 polar.visible=latBand.children[4].visible=layers.axis&&focus===0
 const {depth,far,path}=orbitPose
 const orbital=depth>0&&s<stops.year.stop+.29&&frame.position.z<-RE
 if(orbital)syncOrbitPose(longitude)
 ecliptic.sync(!here&&layers.axis&&orbital,far,observer,frame,axis,longitude,layers.markers)
 if(orbital&&markersOn()&&(!here&&layers.axis||depth>15*D)){
  if(!orbitCalendar)orbitCalendar=createOrbitCalendar({T,scene,AU,RE,starts,midpoints,longitudeAt})
  const bottom=here?145:tab===1||tab===2?248:tab===0||tab===3?166:95
  orbitCalendar.update({path,frame,month,longitude,height:H,width:W,fov:cam.fov,depth,far,
   axisLabels:!here&&layers.axis?ecliptic.tags:null,bottom:bottom-H/2,
   card:here?null:cards.box,hover})
 }else if(orbitCalendar)orbitCalendar.root.visible=false
 const rays=layers.rays&&!here&&s<stops.year.stop+.29&&(surface||orbital||section===2&&camera.view!==0)
 magnetic.visible=surface&&layers.field;wind.visible=surface&&layers.wind
 orbit.visible=surface&&layers.satellites;locators.visible=orbit.visible&&layers.markers&&depth<60*RE
 if(orbit.visible&&depth<60*RE)updateSatellites()
 beam.sync(observer,sunBall.position,dt,rays,longitude,wind.visible)
 if(wind.visible){
  wind.quaternion.copy(beam.node.quaternion)
  windGPU.tick(dt,layers.field)
 }
 // Warm the distant LOD in idle time. Synchronous initialization is
 // also available for direct jumps or browsers without idle callbacks.
 if(!outerSpace&&!preparingSpace&&s>stops.year.enter&&window.requestIdleCallback){
  preparingSpace=true;requestIdleCallback(prepareOuterSpace)
 }
 if(s>stops.year.stop&&!outerSpace)prepareOuterSpace()
 if(outerSpace&&(s>stops.year.stop||outerSpace.system.visible||outerSpace.galacticDisk.visible)){
  const fade=outerSpace.update({s,stops,frame,sun:sunBall,observer,longitude,day:motion.day,
   yaw:camera.yaw,pitch:camera.pitch,W,H,fov:cam.fov,markers:markersOn()||camera.body==='sun'})
  sky.material.color.setHex(0x838ca5).multiplyScalar(1-.97*fade)
  starfield.material.opacity=.6-.54*fade
  if(fade>=1)frame.visible=lunar.visible=false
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
 cueGroup.visible=!onMoon()&&frame.visible&&camera.section===2&&!camera.view&&(camera.nearby||camera.focus!==0)
 if(!cueGroup.visible)return
 const n=new V(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion)
 cue(poleCue,n,layers.axis)
 cue(sunCue,U.sun.value.clone().negate(),layers.rays)
}

import {syncPlanetGuides} from './planet-guides.js'
import {byName} from '../rendering/solar-system.js'
import {footprint} from '../rendering/footprint.mjs'
import {closeCraft} from '../camera/approach.js'
import {observer} from '../camera/astronomy.js'
import {flight} from '../camera/flight.js'
import {orbitPose,syncOrbitPose,updateSatellites} from '../camera/orbit.js'
import {stops} from '../camera/ranges.js'
import {atLargeScale,markersOn,zoomTravel} from '../camera/zoom.js'
import {earthPlaces} from '../features/earth/places.mjs'
import {moonPlaces} from '../features/moon/places.mjs'
import {bodyNames,beam,directRing,ecliptic,latBand,lines,locators,polar} from './guides.js'
import {createOrbitCalendar} from './orbit-calendar.mjs'
import {createOuterSpace} from './outer-space.mjs'
import {createWind} from './wind.mjs'
import {calendar,longitudeAt,midpoints,starts} from '../motion/calendar.js'
import {inkMap} from '../rendering/style.mjs'
import {createSurfaceLabels} from '../rendering/surface-labels.mjs'
import {lunar,moon,orbit,ready,sunBall} from '../runtime/entities.js'
import {AU,D,RE,RM,T,U,V,axis,cam,frame,group,scene,sky,starfield,tau,world} from '../runtime/setup.js'
import {camera,layers,motion} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'
import {cards} from '../runtime/teaching.js'
import {H,W} from '../ui/layout.js'
import {bodyMenu,hover,menuBounds,tab} from '../ui/session.js'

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
 if(!outerSpace)outerSpace=createOuterSpace({T,scene,AU,bodyNames,byName})
}
function syncLayers(dt){
 const {focus,section}=camera
 const here=onMoon(),s=zoomTravel()
 const avoid=bodyMenu?menuBounds:cards.box
 const showMaria=here&&s<.25&&layers.moonMarkers&&!focus&&!flight
 if(showMaria&&!lunarSites)lunarSites=createSurfaceLabels({T,scene,radius:RM,entries:moonPlaces})
 if(lunarSites)lunarSites.update(showMaria,moon,W,H,cam.fov,145,avoid)
 const outer=atLargeScale()
 const planetary=!!stops[camera.body].system
 const surface=!planetary&&!closeCraft()&&!outer&&!here&&frame.visible&&section===2&&!camera.view
 const localDetail=surface&&footprint.allows(frame.position,RE*1.24,3,U.mag.value)
 const showPlaces=localDetail&&layers.geography&&ready&&(!flight||flight.toEarth)
 if(showPlaces&&!geography)geography=createSurfaceLabels({T,scene,radius:RE,entries:earthPlaces})
 if(geography)geography.update(showPlaces,frame,W,H,cam.fov,tab<0?94:tab===0||tab===3?170:248,avoid,
  flight?.toEarth?T.MathUtils.smoothstep(flight.time/flight.duration,.75,.98):1,axis,world)
 const {dec,climateMonth,month,longitude}=calendar(motion.day)
 U.heat.value=!closeCraft()&&!here&&layers.heat?layers.heatKind:0;U.climateMonth.value=climateMonth;U.decl.value=dec
 lines.visible=surface&&layers.axis
 directRing.position.y=Math.sin(dec)*1.012;directRing.scale.setScalar(Math.cos(dec)*1.012)
 latBand.visible=localDetail&&focus===0&&(layers.axis||layers.heat)
 directRing.visible=latBand.children[1].visible=latBand.children[2].visible=layers.heat
 polar.visible=latBand.children[4].visible=layers.axis&&focus===0
 const {depth,far,path}=orbitPose
 const orbital=!planetary&&depth>0&&s<stops.year.stop+.29&&frame.position.z<-RE
 if(orbital)syncOrbitPose(longitude)
 const flags=layers.planetLayers[camera.body]
 syncPlanetGuides(camera.body,flags,observer,sunBall.position,longitude,motion,s,stops)
 const earthGuides=!here&&orbital&&(layers.axis||layers.ecliptic||layers.solarOrbit)
 ecliptic.sync(earthGuides,far,observer,frame,axis,longitude,layers.markers,layers)
 if(orbital&&markersOn()&&(!here&&layers.solarOrbit||depth>15*D)){
  if(!orbitCalendar)orbitCalendar=createOrbitCalendar({T,scene,AU,RE,starts,midpoints,longitudeAt})
  const bottom=here?145:tab===1||tab===2?248:tab===0||tab===3?166:95
  orbitCalendar.update({path,frame,month,longitude,height:H,width:W,fov:cam.fov,depth,far,
   guideKey:earthGuides?4*layers.axis+2*layers.ecliptic+Number(layers.solarOrbit):0,axisLabels:earthGuides?ecliptic.tags:null,bottom:bottom-H/2,
   card:here&&!bodyMenu?null:avoid,hover})
 }else if(orbitCalendar)orbitCalendar.root.visible=false
 const rays=!planetary&&!closeCraft()&&layers.rays&&!here&&s<stops.year.stop+.29&&(surface||orbital||section===2&&camera.view!==0)
 magnetic.visible=localDetail&&layers.field;wind.visible=localDetail&&layers.wind
 orbit.visible=localDetail&&layers.satellites;locators.visible=orbit.visible&&layers.markers&&depth<60*RE
 if(orbit.visible&&depth<60*RE)updateSatellites(hover)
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
  const fade=outerSpace.update({s,stops,sun:sunBall,observer,longitude,
   highlighted:flags?.solarOrbit?camera.body:null,yaw:camera.yaw,pitch:camera.pitch,H,markers:planetary||markersOn()||camera.body==='sun'})
  sky.material.color.setHex(0x838ca5).multiplyScalar(1-.97*fade)
  starfield.material.opacity=.6-.54*fade
  if(fade>=1)frame.visible=lunar.visible=false
 }
}
// Direction cues remain readable when an entire axis or incoming ray is outside a low orbit camera.
const cueGroup=group(scene)
const poleCue=new T.ArrowHelper(new V(0,1,0),new V(-.31,.105,-1),.085,inkMap.axis,.022,.014)
const sunCue=new T.ArrowHelper(new V(1,0,0),new V(.31,.105,-1),.085,inkMap.angle,.022,.014)
cueGroup.add(poleCue,sunCue)
function cue(ar,v,enabled){
 ar.visible=enabled
 v.z=0
 if(v.lengthSq()<.0001)v.x=1
 ar.setDirection(v.normalize())
}
const hintDirection=new V()
function indicators(){
 cueGroup.visible=!onMoon()&&frame.visible&&camera.section===2&&!camera.view&&camera.focus!==0
 if(!cueGroup.visible)return
 const n=hintDirection.set(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion)
 cue(poleCue,n,layers.axis)
 cue(sunCue,hintDirection.copy(U.sun.value).negate(),layers.rays)
}

export {indicators,orbitCalendar,outerSpace,syncLayers}

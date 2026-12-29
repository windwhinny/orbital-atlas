import {turnPlates} from '../camera/plates.js'
import {plateDemo} from './plates.js'
import {drawPlates} from '../layers/plates.js'
import {closeCraft} from '../camera/approach.js'
import {updateBearing} from '../camera/planet.js'
import {sampleSolar,solarBodies} from '../rendering/solar-system.js'
import {drawPortrait} from '../layers/portrait.js'
import {drawSaturn} from '../layers/saturn.js'
import {drawLaunch} from '../layers/launch.js'
import {footprint} from '../rendering/footprint.mjs'
import {applyCraftCamera,syncVehicle} from '../camera/vehicle.js'
import {astronomy,bodies,earthBasis,orbitObserver} from '../camera/astronomy.js'
import {advanceDirect,animateCamera,flight} from '../camera/flight.js'
import {glow} from '../camera/horizon.js'
import {earthLitPercent,lunarBasis,lunarCamera,lunarFov,resetLunarFov} from '../camera/moon.js'
import {orbitPose,placeOrbitCamera,resetLunarTwist,space} from '../camera/orbit.js'
import {advanceZoom,atLargeScale,isOrbitCamera,updateOverview,zoomBy,zoomTravel} from '../camera/zoom.js'
import {glide} from '../input/desktop.js'
import {dead,pointers,trackHUD} from '../input/xr.js'
import {syncLayers} from '../layers/environment.js'
import {H,W,layout} from '../ui/layout.js'
import {northArrow,bodyNames} from '../layers/guides.js'
import {positionBodies} from '../rendering/bodies.js'
import {director} from './directors.js'
import {corona,lunar,ready,globe,haze,moon,sunBall} from './entities.js'
import {T,U,cam,frame,magnify,r,scene,RE,RM,RS,size,viewport} from './setup.js'
import {camera,motion} from './state.js'
import {departingBody,onMoon} from './targets.js'
import {bindings,updateTeaching} from './teaching.js'
import {tickMotion} from './time.js'
import {panel} from '../ui/drawing.js'
import {illuminate} from '../ui/glass.js'
import {invalidate} from '../ui/session.js'

const bodyMeshes=new Map([['earth',globe],['moon',moon],['sun',sunBall]])
function renderWorld(dt){
 advanceDirect(dt)
 const {focus,view,lens,section}=camera
 const here=onMoon()||departingBody(zoomTravel())==='moon',looking=!here&&section===2&&focus===2
 if((!here||isOrbitCamera()&&zoomTravel()>.24)&&lunarFov&&!flight?.toEarth){resetLunarFov()}
 U.mag.value=magnify.value=1
 frame.visible=!looking||!!view||lens===1
 lunar.visible=ready&&section!==0
 northArrow.visible=glow.visible=corona.visible=false
 U.horizonLight.value=0
 U.closeView.value=+(focus!==0||closeCraft())
 updateBearing(dt)
 bodies.sample(motion);sampleSolar(motion)
 earthBasis();lunarBasis()
 space()
 orbitPose.reset()
 if(!here||zoomTravel()<=.24||!isOrbitCamera())resetLunarTwist()
 if(here&&(!isOrbitCamera()||zoomTravel()<=.24||flight?.lunar))lunarCamera()
 else if(here)placeOrbitCamera(true)
 else if(isOrbitCamera())placeOrbitCamera()
 else if(looking)astronomy()
 else orbitObserver()
 applyCraftCamera(dt)
 animateCamera(dt)
 footprint.begin(cam,r.domElement.width,r.domElement.height,r.xr.isPresenting)
 bodyNames.begin(W,H,cam.fov)
 positionBodies(looking)
 syncVehicle()
 updateOverview()
 syncLayers(dt)
 for(const [id,obj] of bodyMeshes){
  if(solarBodies.get(id).visible)obj.layers.enable(0)
  else obj.layers.disable(0)
 }
 if(!solarBodies.get('earth').visible)haze.visible=false
 drawLaunch();drawSaturn();drawPortrait();bodyNames.finish()
 drawPlates(dt)
 if(here&&focus===2&&!flight){
  const next=earthLitPercent()
  if(next!==lastEarthLit)invalidate()
  lastEarthLit=next
 }else lastEarthLit=-1
 if(bindings.sync()&&!here&&director.note&&!motion.orbiting)invalidate()
}
let last=0,lastEarthLit=-1
function startFrames(){
 r.setAnimationLoop(t=>{
  const dt=last?Math.min(.25,Math.max(0,(t-last)/1000)):0;last=t
  const xr=r.xr.isPresenting
  if(!xr&&viewport.pending&&innerWidth>0&&innerHeight>0){size();layout()}
  panel.visible=xr
  if(xr){
   trackHUD()
   for(const f of pointers)f()
   for(const input of r.xr.getSession().inputSources){
    const a=input.gamepad?.axes;if(!a||a.length<2)continue
    const x=dead(a[a.length-2]),y=dead(a[a.length-1])
    if(x||y)director.pause()
    if(input.handedness==='right'){if(y)zoomBy(Math.exp(-y*dt))}
    else if(plateDemo.open)turnPlates(x*dt*1.4,y*dt)
    else{camera.yaw+=x*dt*1.4;camera.pitch+=y*dt}
   }
  }
  if(!xr)glide(dt)
  if(ready&&!flight&&!atLargeScale()&&camera.section===2)director.tick(dt)
  if(!plateDemo.open)advanceZoom(dt)
  camera.pitch=T.MathUtils.clamp(camera.pitch,-1.35,1.35)
  if(onMoon()&&camera.focus===2){camera.pitch=T.MathUtils.clamp(camera.pitch,-.33,.33);camera.yaw=T.MathUtils.clamp(camera.yaw,-.6,.6)}
  if(ready)tickMotion(dt)
  renderWorld(dt)
  updateTeaching(t,xr,dt)
  illuminate(t,xr)
  r.render(scene,cam)
 })
 if(location.protocol==='http:')setInterval(()=>{if(!document.hidden||r.xr.isPresenting)fetch('ping').catch(()=>{})},45000)
}

export {startFrames}

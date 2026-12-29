import {zoomRegion} from './plates.js'
import {plateDemo} from '../runtime/plates.js'
import {cancelDirect,directFlight,flight,transition} from './flight.js'
import {stepZoom,opticalZoom} from './travel.mjs'
import {baseDistance,outerZoom,stops,yearZoom,zoomDistance,zoomTree} from './ranges.js'
import {earthView} from './views.mjs'
import {stopInertia} from '../input/inertia.js'
import {director} from '../runtime/directors.js'
import {D,RM,T} from '../runtime/setup.js'
import {camera,layers} from '../runtime/state.js'
import {lunarViewpoint,onMoon} from '../runtime/targets.js'
import {invalidate,setBodyMenu} from '../ui/session.js'

function isOrbitCamera(){
 return !camera.focus&&!camera.view
}
function zoomTravel(){return isOrbitCamera()?-Math.log(camera.zoom):camera.view===1?stops.pair.stop:camera.view===2?stops.year.stop:0}
function atLargeScale(){return zoomTravel()>=stops.system.enter||stops[camera.body].stop===undefined}
function markersOn(){return onMoon()?layers.moonMarkers:layers.markers}
function currentScale(){return zoomTree.at(camera.body,zoomTravel())}
function moonDistance(zoom){
 const s=-Math.log(zoom),lunarBase=RM*3.84
 const k=T.MathUtils.smootherstep(s,.16,stops.pair.stop)
 return zoomDistance(zoom)*Math.pow(lunarBase/baseDistance,1-k)
}
function moonOrbitOpacity(depth){
 const d=depth/D
 return T.MathUtils.smoothstep(d,1.15,2.6)*(1-T.MathUtils.smoothstep(d,7,15))
}
let overview=null
function updateOverview(){
 const next=atLargeScale()?currentScale():null
 if(next!==overview){overview=next;invalidate()}
}

// Separate entry and release thresholds keep wheel noise from repeatedly
// flipping the target. Crossing a threshold finishes the ride even at rest.
const enterSolar=Math.exp(-stops.year.enter),leaveSolar=Math.exp(-2.85)
const solarStart=zoomDistance(enterSolar),solarEnd=zoomDistance(leaveSolar)
let arrival=null
let zoomGoal=null,opticalGoal=null,outward=0
function cancelZoom(){cancelDirect();arrival=null;zoomGoal=opticalGoal=null;outward=0}
// Unlike travelling up the scale tree, selecting a peer needs only
// the destination stop. A new input supersedes any previous arrival.
export function focusDirect(item,change,pending){
 stopInertia();cancelZoom();director.pause()
 directFlight(item.id,()=>{
  Object.assign(camera,earthView,{body:item.id,zoom:zoomTree.zoom(item.id)})
  change()
 },pending)
}
function queueZoom(factor){
 arrival=null
 if(zoomGoal!==null&&(factor-1)*(zoomGoal-camera.zoom)<0)cancelZoom()
 const start=zoomGoal??camera.zoom
 const limit=stops[camera.body].maxZoom??zoomTree.zoom(zoomTree.path(camera.body)[0])
 let goal=T.MathUtils.clamp(start*factor,outerZoom,limit)
 if(stops[camera.body].stop!==undefined&&!stops[camera.body].system){
  if(factor<1&&start>=enterSolar&&goal<=enterSolar&&goal>yearZoom*.78)goal=yearZoom
  if(factor>1&&start<leaveSolar&&goal>=leaveSolar)goal=Math.max(goal,enterSolar)
 }
 zoomGoal=goal
}
function zoomBy(factor){
 if(factor===1||!(factor>0))return
 if(plateDemo.open){
  zoomRegion(factor,plateDemo.mode)
  return
 }
 cancelDirect()
 if(isOrbitCamera()){queueZoom(factor);return}
 if(camera.section!==2)return
 const lunar=onMoon()
 if(lunar&&camera.lens===1&&factor<1&&opticalGoal===null){
  lunarViewpoint(0);queueZoom(factor);return
 }
 if(lunar||camera.focus===2&&!camera.view&&(camera.lens>1||opticalGoal!==null||factor>1)){
  // Consume the optical range first. Preserve any excess travel below 1×.
  if(opticalGoal!==null&&(factor-1)*(opticalGoal-camera.lens)<0)opticalGoal=null
  opticalGoal=Math.min(lunar?8:50,(opticalGoal??camera.lens)*factor)
  if(factor>1)outward=0
  return
 }
 pullBack(factor)
}
function pullBack(factor){
 const {view}=camera
 if(factor>1&&!view){outward=0;return}
 // Ignore a tiny accidental trackpad motion, but accept a wheel notch.
 const gate=.075
 outward+=Math.abs(Math.log(factor))
 if(outward<gate)return
 const rest=Math.sign(factor-1)*Math.max(0,outward-gate)
 // The explicit pair and Sun diagrams already start at large distances.
 // Join the shared path at that distance, never dive to the surface first.
 const zoom=view===1?zoomTree.zoom('pair'):view===2?enterSolar:1
 transition(()=>Object.assign(camera,earthView,{zoom}),true)
 invalidate()
 if(view===2&&factor<1)queueZoom(factor)
 else if(rest)queueZoom(Math.exp(rest))
}
export function stepLunarLens(){
 opticalGoal=camera.lens<1.9?2:camera.lens<3.9?4:camera.lens<7.9?8:1
}
function advanceZoom(dt){
 if(opticalGoal!==null){
  const target=Math.max(1,opticalGoal),prev=camera.lens
  camera.lens=stepZoom(prev,target,dt,opticalZoom)
  if(camera.lens===target){
   const remainder=opticalGoal
   opticalGoal=null
   if(remainder<1){
    if(onMoon()){lunarViewpoint(0);queueZoom(remainder)}
    else pullBack(remainder)
   }
  }
  if(Math.round(10*prev)!==Math.round(10*camera.lens)||camera.lens===1)invalidate()
  return
 }
 if(zoomGoal===null||flight)return
 if(!isOrbitCamera()){cancelZoom();return}
 const item=stops[camera.body]
 camera.zoom=stepZoom(camera.zoom,zoomGoal,dt,item)
 if(camera.zoom===zoomGoal){const done=arrival;cancelZoom();done?.()}
}

function flyToScale(id,done=null){
 if(!zoomTree.allows(camera.body,id))return
 stopInertia();cancelZoom();director.pause();setBodyMenu(false)
 if(!isOrbitCamera()){
  if(onMoon())lunarViewpoint(0)
  else pullBack(Math.exp(-.076))
 }
 zoomGoal=zoomTree.zoom(id);arrival=done
 invalidate()
}

export {advanceZoom,atLargeScale,cancelZoom,currentScale,flyToScale,isOrbitCamera,markersOn,moonDistance,moonOrbitOpacity,queueZoom,solarEnd,solarStart,updateOverview,zoomBy,zoomTravel}

// One logarithmic travel coordinate. Leave room for fine adjustments near
// Earth, at lunar distance and at the annual orbit, crossing empty space faster.
const baseDistance=4.14*RE,zoomExtra=7.1
const yearZoom=baseDistance*Math.exp(zoomExtra)/(4.35*AU)
const zoomTree=createZoomTree(-Math.log(yearZoom))
const stops=zoomTree.nodes
const systemZoom=zoomTree.zoom('system'),outerZoom=zoomTree.zoom('galaxy')
function zoomDistance(zoom){
 const s=-Math.log(zoom)
 if(s>stops.year.stop){
  const t=s-stops.year.stop,width=stops.system.stop-stops.year.stop
  const k=t+(Math.log(90/4.35)-width)*T.MathUtils.smootherstep(t,0,width)
  return 4.35*AU*Math.exp(k)
 }
 const extra=3*T.MathUtils.smootherstep(s,0,stops.pair.stop)+(zoomExtra-3)*T.MathUtils.smootherstep(s,1.37,2.45)
 return baseDistance*Math.exp(s+extra)
}
function isOrbitCamera(){
 return !camera.focus&&!camera.nearby&&!camera.view
}
function zoomTravel(){return isOrbitCamera()?-Math.log(camera.zoom):camera.view===1?stops.pair.stop:camera.view===2?stops.year.stop:0}
function atLargeScale(){return zoomTravel()>=stops.system.enter||camera.body==='sun'}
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
let scaleLabel=''
function updateScaleLabel(){
 const id=currentScale()
 const name=id===camera.body?'':stops[id].name
 if(name!==scaleLabel){scaleLabel=name;invalidate()}
}

// Separate entry and release thresholds keep wheel noise from repeatedly
// flipping the target. Crossing a threshold finishes the ride even at rest.
const enterSolar=Math.exp(-stops.year.enter),leaveSolar=Math.exp(-2.85)
const solarStart=zoomDistance(enterSolar),solarEnd=zoomDistance(leaveSolar)
let zoomGoal=null,opticalGoal=null,outward=0
function cancelZoom(){lunarZoomGoal=null;zoomGoal=opticalGoal=null;outward=0}
function queueZoom(factor){
 if(zoomGoal!==null&&(factor-1)*(zoomGoal-camera.zoom)<0)cancelZoom()
 const start=zoomGoal??camera.zoom
 const limit=camera.body==='sun'?systemZoom:onMoon()?3.25:1.75
 let goal=T.MathUtils.clamp(start*factor,outerZoom,limit)
 if(camera.body!=='sun'){
  if(factor<1&&start>=enterSolar&&goal<=enterSolar&&goal>yearZoom*.78)goal=yearZoom
  if(factor>1&&start<leaveSolar&&goal>=leaveSolar)goal=Math.max(goal,enterSolar)
 }
 zoomGoal=goal
}
function zoomBy(factor){
 if(factor===1||!(factor>0))return
 if(isOrbitCamera()){queueZoom(factor);return}
 if(onMoon()){zoomMoon(factor);return}
 if(camera.section!==2)return
 if(camera.focus===2&&!camera.view&&(camera.lens>1||opticalGoal!==null||factor>1)){
  // Consume the optical range first. Preserve any excess travel below 1×.
  if(opticalGoal!==null&&(factor-1)*(opticalGoal-camera.lens)<0)opticalGoal=null
  opticalGoal=Math.min(50,(opticalGoal??camera.lens)*factor)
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
function advanceZoom(dt){
 if(onMoon()&&camera.focus===2){advanceMoonZoom(dt);return}
 if(opticalGoal!==null){
  const target=Math.max(1,opticalGoal),gap=Math.log(target/camera.lens)
  const step=Math.min(dt,.04)*6
  const prev=camera.lens
  camera.lens*=Math.exp(T.MathUtils.clamp(gap*(-Math.expm1(-dt*20)),-step,step))
  if(Math.abs(gap)<.001){
   const remainder=opticalGoal
   camera.lens=target;opticalGoal=null
   if(remainder<1)pullBack(remainder)
  }
  if(Math.round(10*prev)!==Math.round(10*camera.lens)||camera.lens===1)invalidate()
  return
 }
 if(zoomGoal===null||flight?.pullback||flight?.lunar)return
 if(!isOrbitCamera()){cancelZoom();return}
 const gap=Math.log(zoomGoal/camera.zoom)
 // Keep the bearing acquired during orbital playback when returning.
 if(gap>0&&heading){camera.yaw+=heading;heading=0}
 const s=-Math.log(camera.zoom)
 const pair=T.MathUtils.smoothstep(s,.58,.96)*(1-T.MathUtils.smoothstep(s,1.36,1.7))
 const speed=1.68-.86*pair-.94*T.MathUtils.smoothstep(s,2,2.32)*(1-T.MathUtils.smoothstep(s,2.95,3.5))
 const step=Math.min(.045,dt)*speed
 camera.zoom*=Math.exp(T.MathUtils.clamp(gap*(-Math.expm1(-dt*13)),-step,step))
 if(Math.abs(gap)<.00015){camera.zoom=zoomGoal;cancelZoom()}
}

function flyToScale(id){
 if(!zoomTree.path(camera.body).includes(id))return
 stopInertia();cancelZoom();director.pause();bodyMenu=false
 if(!isOrbitCamera()){
  if(onMoon())lunarViewpoint(0)
  else pullBack(Math.exp(-.076))
 }
 zoomGoal=zoomTree.zoom(id)
 invalidate()
}

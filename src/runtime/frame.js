function renderWorld(dt){
 const {focus,view,nearby,lens,section}=camera
 if(camera.body!=='sun'||zoomTravel()>=stops.pair.stop)leavingMoon=false
 const here=onMoon()||leavingMoon,looking=!here&&section===2&&focus===2
 if((!here||isOrbitCamera()&&zoomTravel()>.24)&&lunarFov&&!flight?.toEarth){setFov(48);lunarFov=false}
 U.mag.value=magnify.value=1;targets.forEach(x=>x.visible=false)
 visitor.visible=nearby&&section===2
 if(visitor.visible)visitor.scale.setScalar(1)
 frame.visible=!looking||!!view||lens===1
 lunar.visible=ready&&section!==0
 northArrow.visible=glow.visible=corona.visible=false
 U.horizonLight.value=0
 U.closeView.value=+(focus!==0||nearby)
 bodies.sample(motion)
 earthBasis();lunarBasis()
 space()
 orbitPose.reset()
 if(!here||zoomTravel()<=.24||!isOrbitCamera())lunarTwist=null
 if(here&&(!isOrbitCamera()||zoomTravel()<=.24||flight?.lunar))lunarCamera()
 else if(here)placeOrbitCamera(true)
 else if(isOrbitCamera())placeOrbitCamera()
 else if(looking)astronomy()
 else orbitObserver()
 animateCamera(dt)
 positionBodies(looking)
 updateScaleLabel()
 syncLayers(dt);indicators()
 if(here&&focus===2&&!flight){
  const next=earthLitPercent()
  if(next!==lastEarthLit)invalidate()
  lastEarthLit=next
 }else lastEarthLit=-1
 if(bindings.sync()&&!here&&director.note&&!motion.orbiting)invalidate()
}
let last=0,lastEarthLit=-1
r.setAnimationLoop(t=>{
 const dt=last?Math.min(.25,Math.max(0,(t-last)/1000)):0;last=t
 const xr=r.xr.isPresenting
 panel.visible=xr
 if(xr){
  for(const f of pointers)f()
  for(const input of r.xr.getSession().inputSources){
   const a=input.gamepad?.axes;if(!a||a.length<2)continue
   const x=dead(a[a.length-2]),y=dead(a[a.length-1])
   if(x||y)director.pause()
   if(input.handedness==='right'){if(y)zoomBy(Math.exp(-y*dt))}
   else{camera.yaw+=x*dt*1.4;camera.pitch+=y*dt}
  }
 }
 if(!xr)glide(dt)
 if(ready&&!flight&&!onMoon()&&camera.section===2)director.tick(dt)
 advanceZoom(dt)
 camera.pitch=T.MathUtils.clamp(camera.pitch,-1.35,1.35)
 if(onMoon()&&camera.focus===2){camera.pitch=T.MathUtils.clamp(camera.pitch,-.33,.33);camera.yaw=T.MathUtils.clamp(camera.yaw,-.6,.6)}
 if(ready)tickMotion(dt)
 renderWorld(dt)
 updateTeaching(t,xr,dt)
 illuminate(t,xr)
 r.render(scene,cam)
})
if(location.protocol==='http:')setInterval(()=>{if(!document.hidden||r.xr.isPresenting)fetch('ping').catch(()=>{})},45000)

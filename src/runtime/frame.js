function renderWorld(dt){
 const {focus,view,nearby,lens,section}=camera
 const year=section===1||camera.year,looking=section===2&&focus===2&&!year
 lunar.rotation.x=0;magnify.value=1;targets.forEach(x=>x.visible=false)
 visitor.visible=nearby&&section===2&&!year
 frame.visible=!looking||!!view||lens===1
 lunar.visible=ready&&(looking||year)
 dot.visible=layers.markers&&layers.night&&frame.visible&&focus===0&&!year
 sky.rotation.set(0,0,.55);starfield.quaternion.copy(sky.rotation)
 northArrow.visible=glow.visible=corona.visible=false;moon.visible=true;haze.visible=true
 U.horizonLight.value=0
 space()
 if(year&&ready)yearView()
 else if(looking&&ready){
  astronomy()
  if(!view&&lens===1){horizon();U.horizonLight.value=+layers.night}
  corona.visible=motion.lunarKind===5&&!view
  if(corona.visible){corona.position.copy(sunBall.position);corona.rotation.x=Math.atan((lens===1?.187:.073)/lens)}
 }
 syncLayers(dt);animateCamera(dt);indicators()
 if(bindings.sync(!!flight)&&director.note&&!motion.orbiting)invalidate()
}
let last=0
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
 if(ready&&!flight&&camera.section===2)director.tick(dt)
 camera.zoom=T.MathUtils.clamp(camera.zoom,.42,1.75)
 camera.pitch=T.MathUtils.clamp(camera.pitch,-1.35,1.35)
 if(ready)tickMotion(dt)
 renderWorld(dt)
 updateTeaching(t,xr,dt)
 illuminate(t,xr)
 r.render(scene,cam)
})
if(location.protocol==='http:')setInterval(()=>{if(!document.hidden||r.xr.isPresenting)fetch('ping').catch(()=>{})},45000)

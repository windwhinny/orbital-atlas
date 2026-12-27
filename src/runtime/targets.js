let bodyMenu=false,earthBookmark=null,moonBookmark=null
function onMoon(){return camera.section===2&&camera.body==='moon'}
function portraitYaw(){
 const angle=motion.lunarKind===4?motion.phase*pi/4:motion.lunarKind===5?0:pi
 return (angle-pi)*.58
}
function lunarViewpoint(focus,yaw=focus?0:portraitYaw()){
 setCamera({focus,yaw,pitch:0,zoom:1,lens:1,view:0,nearby:false})
}
function selectBody(name){
 bodyMenu=false
 if(camera.section===2&&camera.body===name){invalidate();return}
 if(name==='moon'){
  requestRelief()
  earthBookmark=camera.section===2?{...camera}:savedEarthCamera??{...camera,...earthView,section:2,body:'earth',zoom:1}
  // Choose a lit three-quarter portrait without changing the simulated phase.
  const yaw=portraitYaw()
  const initial={...earthView,section:2,body:'moon',pitch:.06,yaw,zoom:1}
  setCamera(moonBookmark?{...moonBookmark,focus:0,view:0,nearby:false,lens:1,zoom:1}:initial)
 }else{
  if(onMoon()&&camera.focus===0)moonBookmark={...camera}
  setCamera(earthBookmark??{...earthView,section:2,body:'earth',yaw:-2,pitch:-.12,zoom:1})
 }
 hover='';dirtyGlass=true;invalidate()
}
function setLunarPhase(value){
 motion.lunarKind=4
 motion.phase=T.MathUtils.clamp(value,0,7.99999)
 motion.timer=0
 invalidate()
}
function moonScene(horizon){
 lunarViewpoint(horizon?2:0,0)
 Object.assign(layers,horizon?{moonShadow:true}:{moonShadow:true,terminator:true})
 Object.assign(motion,{lunarKind:4,auto:true,timer:0})
}

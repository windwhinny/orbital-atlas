let leavingMoon=false,bodyMenu=false,earthBookmark=null,moonBookmark=null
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
 const previous=camera.body
 if(previous===name){
  flyToScale(zoomTree.path(name)[0])
  return
 }
 if(name==='moon')requestRelief()
 const shared=isOrbitCamera()&&zoomTravel()>=stops.pair.stop
 if(!shared&&previous==='earth')earthBookmark={...camera}
 if(!shared&&previous==='moon'&&!camera.focus)moonBookmark={...camera}
 if(shared||name==='sun'){
  // All branches have identical camera geometry above their common node.
  // Keep the outbound branch until its pivot has joined the shared path.
  if(!isOrbitCamera())flyToScale('system')
  leavingMoon=name==='sun'&&previous==='moon'&&!shared
  camera.body=name
  flyToScale(zoomTree.path(name)[0])
 }else if(name==='moon'){
  const initial={...earthView,section:2,body:'moon',pitch:.06,yaw:portraitYaw(),zoom:1}
  setCamera(moonBookmark?{...moonBookmark,...earthView,zoom:1}:initial)
 }else{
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
 Object.assign(motion,{lunarKind:4,auto:true,timer:0})
}

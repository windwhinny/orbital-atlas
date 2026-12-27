import {stops,zoomTree} from '../camera/ranges.js'
import {earthView,localMoonView} from '../camera/views.mjs'
import {flyToScale,isOrbitCamera,zoomTravel} from '../camera/zoom.js'
import {setCamera} from './commands.js'
import {selectDirector} from './directors.js'
import {requestRelief} from './entities.js'
import {pi} from './setup.js'
import {camera,motion} from './state.js'
import {invalidateGlass} from '../ui/glass.js'
import {invalidate,setBodyMenu,setHover} from '../ui/session.js'

const bookmarks=new Map()
let departure=null
function onMoon(){return camera.section===2&&camera.body==='moon'}
function portraitYaw(){
 const angle=motion.lunarKind===4?motion.phase*pi/4:motion.lunarKind===5?0:pi
 return (angle-pi)*.58
}
function lunarViewpoint(focus,yaw=focus?0:portraitYaw()){
 setCamera(localMoonView(focus,yaw))
}
function selectBody(name){
 if(!zoomTree.isEntity(name))return false
 setBodyMenu(false)
 const previous=camera.body
 if(previous===name){
  flyToScale(zoomTree.path(name)[0])
  return true
 }
 if(name==='moon')requestRelief()
 // Join the previous branch at its first common range. An outbound trip to
 // the Sun can reuse the Earth/Moon camera as soon as both fit in frame.
 const join=zoomTree.shared(previous,name)
 const onSharedPath=isOrbitCamera()&&zoomTravel()>=stops[join].stop
 const shared=onSharedPath||isOrbitCamera()&&zoomTravel()>=stops.pair.stop
 if(!shared&&stops[previous].stop!==undefined&&(!onMoon()||!camera.focus))bookmarks.set(previous,{...camera})
 const start=zoomTree.path(name)[0],saved=bookmarks.get(name)
 departure=null
 if(shared||start!==name){
  if(!isOrbitCamera())flyToScale(start)
  if(!shared)departure={body:previous,until:stops.pair.stop}
  camera.body=name
  flyToScale(start)
 }else{
  const base={...earthView,section:2,body:name,zoom:1}
  if(name==='moon')setCamera(saved?{...saved,...base}:{...base,pitch:.06,yaw:portraitYaw()})
  else setCamera(saved??{...base,yaw:-2,pitch:-.12})
 }
 selectDirector(name)
 setHover('');invalidateGlass();invalidate();return true
}
function departingBody(travel){
 if(departure&&travel>=departure.until)departure=null
 return departure?.body
}

export {departingBody,lunarViewpoint,onMoon,selectBody}

import {closeCraft} from '../camera/approach.js'
import {stops,zoomTree} from '../camera/ranges.js'
import {earthView,localMoonView} from '../camera/views.mjs'
import {flyToScale,isOrbitCamera,zoomTravel} from '../camera/zoom.js'
import {setCamera} from './commands.js'
import {selectDirector} from './directors.js'
import {ready,requestRelief} from './entities.js'
import {pi} from './setup.js'
import {camera,motion} from './state.js'
import {invalidateGlass} from '../ui/glass.js'
import {invalidate,setBodyMenu,setHover,setTab} from '../ui/session.js'
import {preparePortrait} from '../layers/portrait.js'
import {startPortrait} from '../camera/planet.js'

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
  if(stops[name].portrait)preparePortrait(stops[name].portrait)
  flyToScale(zoomTree.path(name)[0])
  return true
 }
 if(closeCraft()){
  flyToScale(stops[previous].parent,()=>selectBody(name))
  return true
 }
 const nextSystem=stops[name].system,priorSystem=stops[previous].system
 // Transfer across planetary branches at their shared solar-system stop.
 if(nextSystem!==priorSystem&&ready&&zoomTravel()<stops.system.stop-.001){
  flyToScale('system',()=>selectBody(name));return true
 }
 if(nextSystem&&previous==='saturn'&&name==='rings'&&camera.zoom>1.75){
  flyToScale('saturn',()=>selectBody(name));return true
 }
 if(nextSystem||priorSystem){
  departure=null;setTab(-1)
  if(nextSystem!==priorSystem&&!ready)Object.assign(camera,earthView,{zoom:1})
  if(stops[name].portrait){
   startPortrait()
   preparePortrait(stops[name].portrait)
  }
  Object.assign(camera,earthView,{body:name})
  if(name==='moon')requestRelief()
  selectDirector(name);setHover('');invalidateGlass()
  flyToScale(zoomTree.path(name)[0]);invalidate();return true
 }
 if(name==='moon')requestRelief()
 if(stops[name].approach||stops[previous].approach)setTab(-1)
 if(stops[name].approach){
  if(stops[name].launch){camera.yaw=-2;camera.pitch=-.12}
  if(previous==='moon'&&zoomTravel()<stops.pair.stop||!isOrbitCamera()){
   setCamera({...earthView,body:name,zoom:1,yaw:-2,pitch:-.12})
  }else camera.body=name
  selectDirector(name)
  flyToScale(name)
  setHover('');invalidateGlass();invalidate()
  return true
 }
 if(stops[previous].approach&&name==='earth'){
  camera.body=name;selectDirector(name);flyToScale('earth');invalidate()
  return true
 }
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

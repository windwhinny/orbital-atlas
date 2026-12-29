import {RE,rad} from '../motion/constants.mjs'
import {regions} from '../features/earth/plates/regions.mjs'
import {invalidate} from '../ui/session.js'

const angles=[[.39,.52],[0,.047],[0,Math.PI*.5]]
export const plateView={angle:0,yaw:angles[0][0],pitch:angles[0][1],zoom:1}
export function aimPlates(i){
 const [yaw,pitch]=angles[i]
 Object.assign(plateView,{yaw,pitch,angle:i,zoom:1})
 invalidate()
}
export function turnPlates(dx,dy){
 if(!dx&&!dy||approach)return
 if(!plateMap.local)return panRegion(dx,dy)
 plateView.yaw-=dx
 plateView.pitch=Math.max(.035,Math.min(Math.PI*.5,plateView.pitch+dy))
 plateView.angle=-1
 invalidate()
}

// Fit a fixed observation volume throughout playback so motion is visible
// against the frame. The arrows and the relief use the same lens.
export const plateBox={x:0,y:0,w:0,h:0}
let lens
export function localLens(T,mode){
 if(!lens)lens=new T.PerspectiveCamera(25,1,1,900)
 const {yaw,pitch,zoom}=plateView
 const {w,h}=plateBox
 const c=Math.abs(Math.cos(yaw)),s=Math.abs(Math.sin(yaw))
 const wide=mode===1?120:100,deep=mode===2?76:56
 const span=Math.max(wide*c+deep*s,(Math.sin(pitch)*(deep*c+wide*s)+Math.cos(pitch)*32)*w/h)
 lens.aspect=w/h
 lens.fov=360/Math.PI*Math.atan(span*.567/(lens.aspect*285))
 lens.zoom=zoom
 lens.rotation.set(-pitch,yaw,0,'YXZ')
 lens.position.set(0,0,285).applyQuaternion(lens.quaternion)
 lens.position.y-=2.7
 lens.updateProjectionMatrix();lens.updateMatrixWorld(true)
 return lens
}

// A transition changes only the teaching lens. The global globe and the
// illustrative rock block have different scales and meet at full fade.
export const plateMap={local:false,zoom:1,yaw:0,pitch:0,fade:0}
let approach,mapLens
export function centerRegion(mode){
 const region=regions[mode]
 Object.assign(plateMap,{yaw:(90+region.lon)*rad,pitch:region.lat*rad,zoom:1,fade:0,local:false})
 approach=null
}
centerRegion(0)
export function changeScale(mode,local){
 if(approach&&local===approach.local)return
 if(plateMap.local===local){centerRegion(mode);invalidate();return}
 const region=regions[mode],yaw=(90+region.lon)*rad
 const diff=plateMap.yaw-yaw
 approach={local,elapsed:0,yaw,pitch:region.lat*rad,pan:Math.atan2(Math.sin(diff),Math.cos(diff)),
  tilt:plateMap.pitch-region.lat*rad,zoom:local?plateMap.zoom:1}
 invalidate()
}
export function advanceRegion(dt){
 if(!approach)return
 const a=approach
 a.elapsed=Math.min(1,a.elapsed+dt/1.1)
 const f=a.local?a.elapsed:1-a.elapsed
 const v=Math.min(1,f/.76),s=v*v*(3-2*v)
 plateMap.local=f>=.78
 plateMap.fade=Math.max(0,Math.min(1,1.08-Math.abs(f-.78)/.20))
 plateMap.yaw=a.yaw+a.pan*(1-s)
 plateMap.pitch=a.pitch+a.tilt*(1-s)
 plateMap.zoom=a.zoom*Math.pow(11/a.zoom,s)
 if(a.elapsed>=1)approach=null
 invalidate()
}
export function panRegion(dx,dy){
 if(approach)return
 plateMap.yaw-=dx
 plateMap.pitch=Math.min(1.54,Math.max(-1.54,plateMap.pitch+dy))
 invalidate()
}
export function zoomRegion(factor,mode){
 if(approach)return
 if(plateMap.local){
  const next=plateView.zoom*factor
  if(next<.68){plateView.zoom=1;changeScale(mode,false)}
  else plateView.zoom=Math.min(1.9,next)
 }else{
  const next=plateMap.zoom*factor
  if(next>2.25)changeScale(mode,true)
  else plateMap.zoom=Math.max(.8,next)
 }
 invalidate()
}
export function globalLens(T){
 if(!mapLens)mapLens=new T.PerspectiveCamera(30,1,1,RE*10)
 const {w,h}=plateBox,distance=RE*4
 mapLens.aspect=w/h
 mapLens.fov=360/Math.PI*Math.atan(1/(.93*Math.min(1,w/h)*Math.sqrt(15)))
 mapLens.zoom=plateMap.zoom
 mapLens.rotation.set(-plateMap.pitch,plateMap.yaw,0,'YXZ')
 mapLens.position.set(0,0,distance).applyQuaternion(mapLens.quaternion)
 mapLens.updateProjectionMatrix();mapLens.updateMatrixWorld(true)
 return mapLens
}

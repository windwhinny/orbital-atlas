import {fleet} from '../features/orbit/fleet.mjs'
import {coords,sp,locators} from '../layers/guides.js'
import {closeCraft} from '../camera/vehicle.js'
import {otherBodyVisible} from '../rendering/visibility.js'
import {flight} from '../camera/flight.js'
import {orbitPose} from '../camera/orbit.js'
import {atLargeScale,currentScale,zoomTravel} from '../camera/zoom.js'
import {orbitCalendar,outerSpace} from '../layers/environment.js'
import {bodyNames} from '../layers/guides.js'
import {moon,ready,sunBall} from '../runtime/entities.js'
import {D,RE,RM,RS,U,V,cam,frame,magnify,r,rad} from '../runtime/setup.js'
import {camera} from '../runtime/state.js'
import {selectBody} from '../runtime/targets.js'
import {H,W} from '../ui/layout.js'

// Project the same sphere as the shader (including the optical zoom).
// The enlarged pointer target is in HUD pixels and never changes body scale.
function pickBody(name){return {id:'go-'+name,body:name,fn:()=>selectBody(name)}}
const moonTarget=pickBody('moon'),earthTarget=pickBody('earth'),sunTarget=pickBody('sun')
const craftTargets=fleet.map(item=>pickBody(item.id))
const sample=new V()
function pickCraft(x,y,focal){
 if(!locators.visible||camera.focus!==0)return
 let distance=Infinity,hit
 for(let i=0;i<craftTargets.length;i++){
  if(i===0&&!bodyNames.stationTag.visible)continue
  const p=i===0?sp.position:sample.fromArray(coords,(i-1)*3)
  if(p.z>=0||!otherBodyVisible(p,0,frame.position,RE))continue
  const dx=x-W/2+focal*p.x/p.z,dy=y-H/2-focal*p.y/p.z
  const d=i===0&&Math.abs(dx)<24&&Math.abs(dy-33)<15?0:dx*dx+dy*dy
  if(d<distance&&d<(i===0?20**2:12**2)){hit=craftTargets[i];distance=d}
 }
 return hit
}
function bodyTarget(x,y){
 if(closeCraft())return
 if(!ready||flight||r.xr.isPresenting||currentScale()==='galaxy')return
 if(atLargeScale()&&outerSpace?.system.visible){
  for(const [i,target] of [[0,sunTarget],[1,earthTarget]]){
   const o=outerSpace.objects[i]
   if(o.label.visible&&Math.abs(o.tx-x)<21&&Math.abs(o.ty-y)<12)return target
  }
 }
 const focal=H*.5/Math.tan(cam.fov*rad*.5)
 const vehicle=pickCraft(x,y,focal)
 if(vehicle)return vehicle
 let best,score=Infinity
 function test(target,obj,R,tag,dy=33){
  if(!obj.visible||obj.position.z>=0)return
  if(target.body===camera.body&&zoomTravel()<.65)return
  if(target===moonTarget&&orbitPose.depth>15*D)return
  const pos=obj.position
  if(obj!==frame&&frame.visible&&!otherBodyVisible(pos,R,frame.position,RE))return
  if(obj!==moon&&moon.visible&&!otherBodyVisible(pos,R,moon.position,RM))return
  const scale=focal*(obj===frame?U.mag.value:magnify.value)/-pos.z
  const cx=W*.5+pos.x*scale,cy=H*.5-pos.y*scale
  const radius=Math.max(18,R*scale)
  if(cx+radius<0||cx-radius>W||cy+radius<0||cy-radius>H)return
  let distance=Math.hypot(x-cx,y-cy)
  if(tag&&Math.abs(x-cx)<26&&Math.abs(y-cy-(dy??R*scale+19))<16)distance=0
  if(distance<=radius&&distance<score){best=target;score=distance}
 }
 test(moonTarget,moon,RM,bodyNames.moonTag.visible||bodyNames.moonMark.visible)
 test(earthTarget,frame,RE,bodyNames.earthTag.visible||bodyNames.earthMark.visible,bodyNames.earthTag.visible?null:33)
 test(sunTarget,sunBall,RS,bodyNames.sunTag.visible)
 if(!best&&orbitCalendar?.root.visible){
  for(const i of [12,13]){
   const a=orbitCalendar.slots[i]
   if(a.z<0&&Math.abs(x-W*.5-a.x)<23&&Math.abs(y-H*.5+a.y)<13)return i===12?sunTarget:earthTarget
  }
 }
 return best
}

export {bodyTarget}

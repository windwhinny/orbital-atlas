import {saturnHit} from '../layers/saturn.js'
import {pickSection} from '../layers/interior.js'
import {stops,zoomTree} from '../camera/ranges.js'
import {fleet} from '../features/orbit/fleet.mjs'
import {bodyNames,satelliteTags,coords,stationPosition,locators} from '../layers/guides.js'
import {closeCraft} from '../camera/approach.js'
import {otherBodyVisible} from '../rendering/visibility.js'
import {flight} from '../camera/flight.js'
import {orbitPose} from '../camera/orbit.js'
import {atLargeScale,currentScale,zoomTravel} from '../camera/zoom.js'
import {outerSpace} from '../layers/environment.js'
import {moon,ready,sunBall} from '../runtime/entities.js'
import {D,RE,RM,RS,U,V,cam,frame,magnify,r,rad} from '../runtime/setup.js'
import {camera} from '../runtime/state.js'
import {selectBody} from '../runtime/targets.js'
import {H,W} from '../ui/layout.js'

// Project the same sphere as the shader (including the optical zoom).
// The enlarged pointer target is in HUD pixels and never changes body scale.
function pickBody(name){return {id:'go-'+name,body:name,fn:()=>selectBody(name)}}
const moonTarget=pickBody('moon'),earthTarget=pickBody('earth'),sunTarget=pickBody('sun')
const saturnTarget=pickBody('saturn'),ringTarget=pickBody('rings')
const systemTargets=new Map(zoomTree.visibleChildren('system').map(n=>[n.name,pickBody(n.id)]))
const craftTargets=fleet.map(item=>pickBody(item.id))
const sample=new V()
function pickCraft(x,y,focal){
 if(!locators.visible||camera.focus!==0)return
 let distance=Infinity,hit
 for(let i=0;i<craftTargets.length;i++){
  if(i===0&&!bodyNames.stationTag.visible)continue
  const p=i===0?stationPosition:sample.fromArray(coords,(i-1)*3)
  if(p.z>=0||!otherBodyVisible(p,0,frame.position,RE))continue
  const dx=x-W/2+focal*p.x/p.z,dy=y-H/2-focal*p.y/p.z
  const tag=i===0?bodyNames.stationTag:satelliteTags[i-1]
  const d=bodyNames.hit(tag,x,y)?0:dx*dx+dy*dy
  if(d<distance&&d<(tag.visible?20**2:12**2)){hit=craftTargets[i];distance=d}
 }
 return hit
}
function bodyTarget(x,y){
 if(!ready||flight||r.xr.isPresenting||currentScale()==='galaxy')return
 if(stops[camera.body].system&&!atLargeScale()){
  const tag=bodyNames.sunTag
  if(tag.visible&&(bodyNames.hit(tag,x,y)||Math.hypot(tag.x-x,tag.y-y)<18))return sunTarget
 }
 if(stops[camera.body].system==='saturn'&&!atLargeScale()){
  const id=saturnHit(x,y)
  if(id==='rings'&&(camera.body!=='rings'||!closeCraft()))return ringTarget
  if(id==='saturn'&&camera.body!=='saturn')return saturnTarget
  return
 }
 if(closeCraft()||stops[camera.body].portrait&&!atLargeScale())return
 if(atLargeScale()&&outerSpace?.system.visible){
  let nearest,distance=16**2
  for(const o of outerSpace.objects){
   if(!o.mark.visible)continue
   const target=systemTargets.get(o.name)
   if(bodyNames.hit(o.mark,x,y))return target
   const d=(o.mark.x-x)**2+(o.mark.y-y)**2
   if(d<distance){nearest=target;distance=d}
  }
  if(nearest)return nearest
 }
 const focal=H*.5/Math.tan(cam.fov*rad*.5)
 const vehicle=pickCraft(x,y,focal)
 if(vehicle)return vehicle
 const section=pickSection(x-W/2,H/2-y,focal)
 if(section)return section
 let best,score=Infinity
 function test(target,obj,R,tag){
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
  if(bodyNames.hit(tag,x,y))distance=0
  if(distance<=radius&&distance<score){best=target;score=distance}
 }
 test(moonTarget,moon,RM,bodyNames.moonTag)
 test(earthTarget,frame,RE,bodyNames.earthTag)
 test(sunTarget,sunBall,RS,bodyNames.sunTag)
 return best
}

export {bodyTarget}

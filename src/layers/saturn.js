import {closeCraft} from '../camera/approach.js'
import {createDetail} from '../features/saturn/detail.mjs'
import {createSaturn} from '../features/saturn/system.mjs'
import {satPose} from '../rendering/solar-system.js'
import {stops} from '../camera/ranges.js'
import {markerOpacity} from '../camera/approach.js'
import {loadTexture} from '../runtime/entities.js'
import {T,scene,cam,V,r} from '../runtime/setup.js'
import {motion,camera,layers} from '../runtime/state.js'
import {footprint} from '../rendering/footprint.mjs'
import {bodyNames} from './guides.js'
import {otherBodyVisible} from '../rendering/visibility.js'
import {glassProxy,glassCommon,glassQuad,paneVertex,frosted} from '../ui/glass.js'
import {folded,mobileInset} from '../ui/session.js'
import {H,W,compact} from '../ui/layout.js'

import {invalidate} from '../ui/session.js'

let saturnScene,detail,nearIce=false
export let ringInsetVisible=false
const focusTag=bodyNames.register('星环'),planetTag=bodyNames.register('土星')
const localRay=new V(),toCore=new V(),inv=new T.Quaternion()
export function drawSaturn(){
 const p=satPose
 if(detail)detail.inset.visible=false
 if(saturnScene)saturnScene.frame.visible=false
 const active=stops[camera.body].system==='saturn'
 const visible=p.visible
 const m=motion.saturn,near=camera.body==='rings'&&closeCraft()
 const magnified=(!compact||folded())&&visible&&camera.body==='saturn'&&m.elapsed<19&&layers.ringLabels&&camera.zoom>.04
 if(magnified!==ringInsetVisible||near!==nearIce){
  ringInsetVisible=magnified;nearIce=near;invalidate()
 }
 if(!visible){
  if(active&&layers.ringLabels&&-Math.log(camera.zoom)<stops.system.enter)bodyNames.add(planetTag,p.center)
  return
 }
 if(!saturnScene){
  saturnScene=createSaturn(T,scene,loadTexture)
  glassProxy(saturnScene.globe);glassProxy(saturnScene.sheet);glassProxy(saturnScene.ice.core)
 }
 saturnScene.update(p,m,layers.ringGuide,footprint,magnified)
 if(magnified){
  if(!detail)detail=createDetail({T,renderer:r,parent:frosted,quad:glassQuad,paneVertex,glassCommon})
  detail.draw(saturnScene.ice,p,m.elapsed,W,H,compact?mobileInset:null)
 }
 if(!active||!layers.ringLabels||-Math.log(camera.zoom)>=stops.system.enter)return
 const size=footprint.pixels(p.anchor,p.state.focusSize)
 const diameter=footprint.pixels(p.center,60268)
 if(diameter<42)bodyNames.add(planetTag,p.center,60268,1-T.MathUtils.smoothstep(diameter,15,42))
 if(diameter>52&&otherBodyVisible(p.anchor,0,p.center,60268))
  bodyNames.add(focusTag,p.anchor,p.state.focusSize,markerOpacity(size),p.state.focusSize>1?'原卫星':'星环')
}
export function saturnHit(x,y){
 const p=satPose
 if(!p.visible)return
 if(bodyNames.hit(planetTag,x,y))return 'saturn'
 if(focusTag.visible&&(bodyNames.hit(focusTag,x,y)||Math.hypot(focusTag.x-x,focusTag.y-y)<23))return 'rings'
 const focal=H*.5/Math.tan(cam.fov*Math.PI/360)
 localRay.set(x-W/2,H/2-y,-focal).normalize()
 toCore.copy(p.anchor)
 if(toCore.dot(localRay)>0&&toCore.cross(localRay).length()<p.state.focusSize*1.1&&otherBodyVisible(p.anchor,0,p.center,60268))return 'rings'
 // Unproject to the equatorial plane; an intervening oblate planet wins.
 inv.copy(p.rotation).invert()
 localRay.applyQuaternion(inv)
 toCore.copy(p.center).applyQuaternion(inv)
 const depth=toCore.y/localRay.y
 const r=Math.hypot(localRay.x*depth-toCore.x,localRay.z*depth-toCore.z)
 localRay.y*=60268/54364;toCore.y*=60268/54364
 const a=localRay.lengthSq(),b=localRay.dot(toCore),discriminant=b*b-a*(toCore.lengthSq()-60268**2)
 const front=discriminant>=0&&b>0?(b-Math.sqrt(discriminant))/a:Infinity
 if(p.state.spread>.1&&depth>0&&depth<front&&r>73900&&r<140500)return 'rings'
 if(front<Infinity)return 'saturn'
}
export {saturnScene,focusTag,detail}

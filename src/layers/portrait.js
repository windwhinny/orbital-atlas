import {createPortrait} from '../features/planets/surface.mjs'
import {planetPose} from '../camera/planet.js'
import {stops} from '../camera/ranges.js'
import {footprint} from '../rendering/footprint.mjs'
import {bodyNames} from './guides.js'
import {T,U,scene,$} from '../runtime/setup.js'
import {loadTexture} from '../runtime/entities.js'
import {camera} from '../runtime/state.js'
import {glassProxy} from '../ui/glass.js'
import {planets} from '../motion/planets.mjs'

const labels=new Map(),colors=new Map()
for(const [name,hex] of planets){
 colors.set(name,new T.Color(hex).convertLinearToSRGB())
}
let portraitMesh,requested,active,texture,failed
// Start decoding on selection, during the flight. A late request must
// neither overwrite another planet nor keep its GPU allocation alive.
export function preparePortrait(model){
 if(requested===model)return
 requested=model
 if(failed&&$('status').textContent===failed)$('status').textContent=''
 failed=null
 if(active===model)return
 loadTexture(model.file).then(map=>{
  if(requested!==model){map.dispose();return}
  map.wrapS=T.RepeatWrapping;map.anisotropy=4
  texture?.dispose();texture=map;active=model
 }).catch(error=>{
  if(requested!==model)return
  requested=null
  if(stops[camera.body].portrait===model)$('status').textContent=failed=error.message
  console.error(error)
 })
}
export function drawPortrait(){
 if(portraitMesh)portraitMesh.visible=false
 const model=stops[camera.body].portrait,p=planetPose
 if(!model||!p.visible)return
 U.sun.value.copy(p.light).applyQuaternion(p.rotation)
 if(-Math.log(camera.zoom)<stops.system.enter&&footprint.pixels(p.center,model.radius)<48){
  if(!labels.has(model))labels.set(model,bodyNames.register(model.name))
  bodyNames.add(labels.get(model),p.center,model.radius)
 }
 if(!footprint.allows(p.center,model.radius,1))return
 if(!portraitMesh){
  portraitMesh=createPortrait(T)
  scene.add(portraitMesh);glassProxy(portraitMesh)
 }
 portraitMesh.visible=true
 portraitMesh.position.copy(p.center);portraitMesh.quaternion.copy(p.rotation)
 portraitMesh.scale.set(model.radius,model.polar,model.radius)
 const u=portraitMesh.material.uniforms
 u.kind.value=model.index;u.sunward.value.copy(U.sun.value)
 u.offsetU.value=model.meridian-.25
 u.tint.value.copy(colors.get(model.name))
 u.loaded.value=+(active===model)
 u.atlas.value=active===model?texture:null
}

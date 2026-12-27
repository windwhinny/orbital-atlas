import {createPortrait} from '../features/planets/surface.mjs'
import {solarBodies} from '../rendering/solar-system.js'
import {stops} from '../camera/ranges.js'
import {bodyNames} from './guides.js'
import {T,U,scene,$} from '../runtime/setup.js'
import {loadTexture} from '../runtime/entities.js'
import {camera,motion} from '../runtime/state.js'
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
export function portraitPending(model){
 return requested===model&&active!==model
}
// Pool slots belong to the visible set, not to menu selections.
// At distances where a map is unresolved use the body's mean colour.
const pool=[]
export function drawPortrait(){
 let used=0
 for(const p of solarBodies.values()){
  const model=p.model
  if(!model.file)continue
  if(stops[camera.body].portrait===model&&-Math.log(camera.zoom)<stops.system.enter&&p.diameter<48){
   if(!labels.has(model))labels.set(model,bodyNames.register(model.name))
   bodyNames.add(labels.get(model),p.center,model.radius)
  }
  if(!p.visible)continue
  let mesh=pool[used++]
  if(!mesh){
   mesh=createPortrait(T)
   scene.add(mesh);glassProxy(mesh);pool.push(mesh)
   portraitMesh??=mesh
  }
  mesh.visible=true
  mesh.position.copy(p.center);mesh.quaternion.copy(p.rotation)
  mesh.rotateY(motion.spins[model.index].spinAngle)
  mesh.scale.set(model.radius,model.polar,model.radius)
  const u=mesh.material.uniforms
  u.kind.value=model.index;u.sunward.value.copy(p.light).applyQuaternion(p.rotation)
  u.offsetU.value=model.meridian-.25
  u.tint.value.copy(colors.get(model.name))
  u.loaded.value=+(active===model)
  u.atlas.value=active===model?texture:null
 }
 for(let i=used;i<pool.length;i++)pool[i].visible=false
}

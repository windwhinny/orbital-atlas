import {T,RE,scene,frame,U} from '../runtime/setup.js'
import {haze,globe,vehicles} from '../runtime/entities.js'
import {layers,camera} from '../runtime/state.js'
import {markerOpacity} from '../camera/approach.js'
import {launchCamera,launchLocal} from '../camera/launch.js'
import {footprint} from '../rendering/footprint.mjs'
import {otherBodyVisible} from '../rendering/visibility.js'
import {ramp} from '../motion/launch.mjs'
import {bodyNames} from './guides.js'
import {buildSite,buildSky,buildSea} from '../features/rocket/site.mjs'
import {buildRocket} from '../features/rocket/hardware.mjs'
import {smoke} from '../features/rocket/smoke.mjs'
import {route} from '../features/rocket/route.mjs'

const launchRoot=new T.Group(),tag=bodyNames.register('火箭')
scene.add(launchRoot)
let pad,dome,rocket,cloud,seaSurface
const paths=[]
// Order the opaque local meshes once. Their normal depth test still resolves
// occlusion between the tower, ground, launch vehicle and separated payload.
function foreground(model){
 const root=model.root??model
 root.traverse(o=>{if(o.isMesh&&!o.material.transparent)o.renderOrder=2})
 return model
}
function place(obj,pos,quaternion){
 obj.scale.setScalar(.001);obj.position.copy(pos);obj.quaternion.copy(quaternion)
}
export function drawLaunch(){
 launchRoot.visible=camera.body==='rocket'&&camera.zoom>.5
 if(!launchRoot.visible)return
 const c=launchCamera,p=c.sample
 const low=launchLocal()&&c.altitude<44
 if(low){
  if(!dome)dome=buildSky(T,launchRoot)
  const {sky:skyMesh,uniforms:u}=dome
  skyMesh.visible=true;skyMesh.scale.setScalar(Math.max(.68,c.altitude*.89))
  skyMesh.quaternion.copy(c.up).slerp(c.basis,c.groundMix)
  u.height.value=c.altitude*1000;u.sea.value=ramp(p.angle,.00025,.001)*(1-c.groundMix)
  u.clock.value=p.elapsed;u.fade.value=1-ramp(c.altitude,1.5,44)
  if(c.altitude<1.5)globe.layers.disable(0)
  haze.visible=false
 }else if(dome)dome.sky.visible=false
 const surface=otherBodyVisible(c.pad,.04,frame.position,RE)
 const showPad=surface&&footprint.allows(c.pad,.19,12)
 if(showPad){
  if(!pad)pad=foreground(buildSite(T,launchRoot))
  place(pad.root,c.pad,c.basis);pad.arms.rotation.y=-1.48*ramp(p.t,0,4)
 }
 if(pad)pad.root.visible=showPad
 const splash=p.splash>0
 const water=!p.orbit&&p.t>420&&c.altitude<.8&&c.groundMix<.04
 if(water){
  if(!seaSurface)seaSurface=foreground(buildSea(T,launchRoot))
  seaSurface.position.copy(c.ground);seaSurface.quaternion.copy(c.up)
  seaSurface.material.uniforms.age.value=p.t-550
 }
 if(seaSurface)seaSurface.visible=water
 if((showPad&&p.elapsed<8)||splash&&low&&c.groundMix<.1){
  if(!cloud)cloud=smoke(T,launchRoot)
  place(cloud.root,splash?c.ground:c.pad,splash?c.up:c.basis);cloud.update(p)
 }else if(cloud)cloud.root.visible=false
 const radius=p.release===1||p.detached===1?.009:.045
 const clear=otherBodyVisible(c.pointer,radius,frame.position,RE)
 const size=footprint.pixels(c.pointer,radius)
 const hardware=clear&&p.splash<.94&&footprint.allows(c.pointer,radius,1.5)
 if(hardware){
  if(!rocket)rocket=foreground(buildRocket(T,launchRoot))
  place(rocket.root,c.rocket,c.body);rocket.update(p,layers.launchMode)
 }
 if(rocket)rocket.root.visible=hardware
 if(showPad||hardware)vehicles.light(U.sun.value,true)
 const trace=layers.launchPath&&size<45&&c.groundMix<.5
 const index=+p.orbit
 if(trace&&!paths[index]){
  paths[index]=route(T,RE,p.orbit);launchRoot.add(paths[index].root)
 }
 paths.forEach((path,i)=>{
  path.root.visible=trace&&index===i
  if(!path.root.visible)return
  path.root.position.copy(frame.position);path.root.quaternion.copy(c.basis)
  path.update(p.elapsed)
 })
 if(c.groundMix<.5&&clear&&layers.launchPath)bodyNames.add(tag,c.pointer,radius,markerOpacity(size),splash?'落点':p.release>.8?'卫星':'火箭')
}

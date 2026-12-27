import {footprint} from '../rendering/footprint.mjs'
import {inkMap} from '../rendering/style.mjs'
import {fleet} from '../features/orbit/fleet.mjs'
import {hardware} from '../features/orbit/hardware.mjs'

export function createOrbit({T,axis,scene,group,ring,rad,tau,RE,R0}){
 const orbit=group(axis),track=group(orbit),station=group(track)
 track.rotation.x=41.5*rad
 const rail=ring(track,R0/RE,inkMap.orbit,.92)
 const sats=[],planes=[],anchors=new Map([['station',station]])
 for(const item of fleet.slice(1)){
  const {index,altitude}=item,j=Math.floor(index/7),R=1+altitude/RE
  if(!planes[j]){
   const g=group(orbit)
   g.rotation.set(.25+j*.29,j*1.3,0,'YXZ')
   ring(g,R,inkMap.orbit,.39)
   planes.push(g)
  }
  const a=group(planes[j])
  sats.push({a,R,index,offset:index%7*tau/7+j})
  anchors.set(item.id,a)
 }
 const key=new T.DirectionalLight(0xfff5df,2.2)
 const fill=new T.HemisphereLight(0xc7dbff,0x87abdb,1.06)
 const rim=new T.DirectionalLight(0xe7f0ff,.64)
 rim.position.set(-3,4,2)
 scene.add(key,fill,rim)
 const models=new Map()
 let active
 // World transforms are in km. Keep the detailed model outside the map overlay
 // so that hiding orbital guides cannot hide the selected entity.
 function show(item,rotation,position,sun,lit){
  if(active)active.visible=false
  if(!item)return
  if(!footprint.allows(position,item.index<0?.043:.006,1.5))return
  if(!models.has(item.model)){
   const model=hardware(T,item.model)
   model.scale.setScalar(.001)
   scene.add(model);models.set(item.model,model)
  }
  active=models.get(item.model)
  active.visible=true;active.userData.id=item.id
  active.position.copy(position);active.quaternion.copy(rotation)
  light(sun,lit)
 }
 function light(sun,lit){
  key.position.copy(sun);key.intensity=lit?2.45:.03
  fill.intensity=lit?.92:.67
  rim.intensity=lit?.42:.52
 }
 const vehicles={light,show,anchors,get id(){return active?.visible?active.userData.id:null},get active(){return active}}
 return {orbit,track,station,sats,rail,vehicles}
}

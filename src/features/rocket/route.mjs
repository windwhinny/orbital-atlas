import {duration,launchPose} from '../../motion/launch.mjs'
import {inkMap} from '../../rendering/style.mjs'
export function route(T,RE,orbit){
 const coords=[],p={},count=640
 for(let i=0;i<=count;i++){
  launchPose(i*duration(orbit)/count,orbit,p)
  const r=RE+p.h+.05
  coords.push(r*Math.sin(p.angle),r*Math.cos(p.angle),0)
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 const root=new T.Group(),past=new T.BufferGeometry()
 past.setAttribute('position',geom.attributes.position)
 for(const g of [geom,past])root.add(new T.Line(g,new T.LineBasicMaterial({color:g===past?0xffffff:inkMap.orbit,transparent:true,opacity:g===past?1:.77,depthWrite:false})))
 return {root,update(t){past.setDrawRange(0,1+Math.floor(t/duration(orbit)*count))}}
}

import {fleet} from '../features/orbit/fleet.mjs'
import {createBodyNames} from './body-names.mjs'
import {createEcliptic} from './ecliptic.mjs'
import {createSolarRays} from './solar-rays.mjs'
import {guideMaterial,inkMap} from '../rendering/style.mjs'
import {AU,RE,RS,T,V,axis,frame,group,mesh,obliquity,pi,rad,ring,scene} from '../runtime/setup.js'

const lines=new T.Group();axis.add(lines)
const line=(role,points)=>lines.add(new T.Line(new T.BufferGeometry().setFromPoints(points),guideMaterial(T,role)))
line('axis',[new T.Vector3(0,-1.19,0),new T.Vector3(0,1.19,0)])
line('grid',Array.from({length:181},(_,i)=>new T.Vector3(Math.cos(i*Math.PI/90)*1.004,0,Math.sin(i*Math.PI/90)*1.004)))
const stationPosition=new V()
const northArrow=new T.ArrowHelper(new V(0,1,0),new V(),1,inkMap.axis);scene.add(northArrow)
const marks=new T.BufferGeometry(),coords=new Float32Array((fleet.length-1)*3)
marks.setAttribute('position',new T.BufferAttribute(coords,3))
const locators=new T.Points(marks,new T.PointsMaterial({color:inkMap.text,size:4,sizeAttenuation:false}))
locators.frustumCulled=false;scene.add(locators)
// The close view keeps sunlight horizontal. The axial projection changes in this frame only.
const beam=createSolarRays({T,frame,scene,RE,RS,AU})
const ecliptic=createEcliptic({T,scene,RE,AU,obliquity})
const bodyNames=createBodyNames({T,scene})
const satelliteTags=fleet.slice(1).map(item=>bodyNames.register(item.name))
const latBand=group(axis)
const directRing=mesh(latBand,new T.TorusGeometry(1,.008,8,160),inkMap.angle)
directRing.rotation.x=pi/2
for(const sign of [-1,1]){
 const tropic=ring(latBand,1.005*Math.cos(rad*obliquity),inkMap.grid,inkMap.gridOpacity)
 tropic.position.y=sign*Math.sin(rad*obliquity)
}
const polar=mesh(latBand,new T.CylinderGeometry(.008,.008,2.3,10),inkMap.axis)
polar.material.transparent=true;polar.material.opacity=.77;polar.material.depthTest=false;polar.renderOrder=3
mesh(latBand,new T.ConeGeometry(.038,.09,16),inkMap.axis,0,1.18,0)

export {beam,bodyNames,satelliteTags,coords,directRing,ecliptic,latBand,lines,locators,northArrow,polar,stationPosition}

import {fleet} from '../features/orbit/fleet.mjs'
import {createBodyNames} from './body-names.mjs'
import {createEcliptic} from './ecliptic.mjs'
import {createSolarRays} from './solar-rays.mjs'
import {guideMaterial,inkMap} from '../rendering/style.mjs'
import {AU,RE,RS,T,V,axis,frame,group,mesh,obliquity,pi,rad,ring,scene} from '../runtime/setup.js'
import {layers} from '../runtime/state.js'

const lines=new T.Group();axis.add(lines)
const line=(role,points)=>lines.add(new T.Line(new T.BufferGeometry().setFromPoints(points),guideMaterial(T,role)))
line('axis',[new T.Vector3(0,-1.19,0),new T.Vector3(0,1.19,0)])
line('grid',Array.from({length:181},(_,i)=>new T.Vector3(Math.cos(i*Math.PI/90)*1.004,0,Math.sin(i*Math.PI/90)*1.004)))
const targets=[]
function pin(color){
 const o=mesh(scene,new T.RingGeometry(.84,1,36),color)
 o.material.transparent=true;o.material.depthTest=false;o.renderOrder=5
 targets.push(o);return o
}
const ep=pin(0x77eaff),mp=pin(0xfff4b7),sp=pin(0xffbf46)
const northArrow=new T.ArrowHelper(new V(0,1,0),new V(),1,inkMap.axis);scene.add(northArrow)
const marks=new T.BufferGeometry(),coords=new Float32Array((fleet.length-1)*3)
marks.setAttribute('position',new T.BufferAttribute(coords,3))
const locators=new T.Points(marks,new T.PointsMaterial({color:0x7ee7ff,size:5,sizeAttenuation:false}))
locators.frustumCulled=false;scene.add(locators)
function mark(o,v){
 o.visible=layers.markers&&v.z<0;o.position.copy(v);o.scale.setScalar(-v.z*.013)
}
// The close view keeps sunlight horizontal. The axial projection changes in this frame only.
const beam=createSolarRays({T,frame,scene,RE,RS,AU})
const ecliptic=createEcliptic({T,scene,RE,AU,obliquity})
const bodyNames=createBodyNames({T,scene})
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

export {beam,bodyNames,coords,directRing,ecliptic,ep,latBand,lines,locators,mark,mp,northArrow,polar,sp,targets}

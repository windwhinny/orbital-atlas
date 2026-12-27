import {t,textAtlas} from '../i18n/locale.js'
import {T,V,AU,scene} from '../runtime/setup.js'
import {solarBodies} from '../rendering/solar-system.js'
import {guideMaterial,inkMap,mapText} from '../rendering/style.mjs'
import {orbitalDay} from '../motion/planets.mjs'
import {referenceGrid} from './ecliptic.mjs'

const {smoothstep}=T.MathUtils
let planetGuides
// One overlay shared by all selected non-terrestrial planets. Allocate on demand.
function createGuides(){
 const root=new T.Group()
 scene.add(root)
 function rod(role,length,width){
  const g=new T.Group(),ink=new T.MeshBasicMaterial({color:inkMap[role],transparent:true,
   opacity:inkMap.axisOpacity,depthTest:false,depthWrite:false})
  const line=new T.Mesh(new T.CylinderGeometry(width,width,length*2,10),ink)
  const tip=new T.Mesh(new T.ConeGeometry(.028,.085,14),ink)
  tip.position.y=length;line.renderOrder=tip.renderOrder=7
  g.add(line,tip);root.add(g)
  return g
 }
 const pole=rod('axis',1.18,.0065),direction=rod('orbit',1.24,.004)
 const arc=[]
 for(let k=-384;k<=384;k++){
  const t=Math.PI*(k/384)**3
  arc.push(new V(-2*Math.sin(t/2)**2,Math.sin(t),0))
 }
 const route=new T.Line(new T.BufferGeometry().setFromPoints(arc),guideMaterial(T,'orbit'))
 route.matrixAutoUpdate=false;route.frustumCulled=false;route.renderOrder=2
 // An equatorial arc fixed to the rotating surface makes even the nearly
 // uniform cloud tops legible. The planet itself occludes the far side.
 const band=new T.Group()
 const ticks=[]
 for(let i=0;i<80;i++){
  const a=i*Math.PI/40
  for(const t of [a,a+.046])ticks.push(new V(Math.sin(t),0,Math.cos(t)).multiplyScalar(1.006))
 }
 const equator=new T.LineSegments(new T.BufferGeometry().setFromPoints(ticks),guideMaterial(T,'grid',{opacity:.72}))
 const pin=new T.Mesh(new T.SphereGeometry(.016,12,8),new T.MeshBasicMaterial({color:inkMap.axis}))
 pin.position.z=1.009
 band.add(equator,pin);pole.add(band)
 const grid=referenceGrid(T),wideGrid=referenceGrid(T)
 grid.renderOrder=wideGrid.renderOrder=1
 root.add(grid,wideGrid,route)
 const canvas=document.createElement('canvas')
 canvas.width=328;canvas.height=64
 const ctx=canvas.getContext('2d')
 ctx.scale(2,2)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 textAtlas(map,()=>{
  ctx.clearRect(0,0,164,32)
  mapText(ctx,t('黄道面 · 平行参考'),82,16,inkMap.orbit)
 })
 const note=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false}))
 note.renderOrder=9;root.add(note)
 return {root,pole,band,direction,route,grid,wideGrid,note}
}
const up=new V(0,1,0),normal=new V(0,0,1),u=new V(),v=new V(),side=new V()
const axes=new T.Quaternion(),turn=new T.Quaternion()
export function syncPlanetGuides(id,flags,observer,sun,longitude,motion,s,stops){
 const active=flags&&(flags.axis||flags.ecliptic||flags.solarOrbit)&&s<stops.galaxy.stop
 if(planetGuides)planetGuides.root.visible=!!active
 if(!active)return
 const {root,pole,band,direction,route,grid,wideGrid,note}=planetGuides??=createGuides()
 const p=solarBodies.get(id),{orbit,center,model,diameter}=p
 const fade=1-smoothstep(s,stops.system.stop,stops.galaxy.stop-.32)
 const detail=p.visible&&diameter>14
 root.visible=fade>0
 pole.visible=detail&&flags.axis
 if(pole.visible){
  pole.position.copy(center);pole.scale.setScalar(model.radius)
  pole.quaternion.copy(p.rotation)
  band.rotation.y=(id==='saturn'?motion.saturn:motion.spins[model.index]).spinAngle
 }
 axes.copy(observer).multiply(turn.setFromAxisAngle(normal,-longitude))
 route.visible=flags.solarOrbit
 direction.visible=detail&&flags.solarOrbit
 if(route.visible){
  // Offset from current eccentric anomaly. No subtraction of large positions on the GPU.
  orbit.columns(orbitalDay(motion),u,v)
  u.applyQuaternion(axes).multiplyScalar(AU)
  v.applyQuaternion(axes).multiplyScalar(AU)
  route.matrix.makeBasis(u,v,normal).setPosition(center)
  route.matrixWorldNeedsUpdate=true
  route.material.opacity=.94*fade
  if(direction.visible){
   direction.position.copy(center);direction.scale.setScalar(model.radius)
   direction.quaternion.setFromUnitVectors(up,v.normalize())
  }
 }
 grid.visible=wideGrid.visible=flags.ecliptic
 note.visible=false
 if(grid.visible){
  const depth=center.length(),size=AU*orbit.a*(1+orbit.e)
  const wide=smoothstep(depth/size,.08,.62)
  // The true plane stays fixed at the Sun. Crossfade a separate parallel
  // cut through the body when its displacement could fill the entire view.
  grid.visible=wide<1
  grid.quaternion.copy(axes)
  grid.position.copy(center)
  grid.scale.setScalar(Math.max(2.12*model.radius,depth*.52))
  grid.material.uniforms.showGrid.value=1-wide
  wideGrid.visible=wide>0
  wideGrid.quaternion.copy(axes);wideGrid.position.copy(sun)
  wideGrid.scale.setScalar(1.28*size)
  wideGrid.material.uniforms.showGrid.value=wide*fade
  note.visible=grid.visible&&detail&&diameter<850
  if(note.visible){
   side.copy(normal).applyQuaternion(axes).cross(normal)
   if(side.lengthSq()<1e-8)side.set(1,0,0)
   side.normalize()
   if(Math.abs(side.y)>.52?side.y<0:side.x<0)side.negate()
   const k=-center.z*.001
   note.position.copy(center).addScaledVector(side,1.12*model.radius+92*k)
   note.position.y+=side.y>.52?-18*k:22*k
   note.position.y=Math.min(note.position.y,365*k)
   note.scale.set(164*k,32*k,1)
   note.material.opacity=1-smoothstep(diameter,710,850)
  }
 }
}

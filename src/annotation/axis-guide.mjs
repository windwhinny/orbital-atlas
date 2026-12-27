import {guideMaterial} from '../rendering/style.mjs'
export function createAxisGuide({T,axis,frame,rad,obliquity}){
 const root=new T.Group()
 frame.add(root)
 function stroke(points,role,alpha){
  const mat=guideMaterial(T,role,{opacity:alpha,depthTest:false})
  const line=new T.Line(new T.BufferGeometry().setFromPoints(points),mat)
  if(role==='normal')line.computeLineDistances()
  line.renderOrder=8;root.add(line)
  return line
 }
 const V=T.Vector3
 const pole=stroke([new V(0,-1.12,0),new V(0,1.14,0)],'axis',.9)
 const normal=stroke([new V(0,0,0),new V(0,1.13,0)],'normal',.84)
 const arc=stroke(Array.from({length:41},()=>new V()),'angle',1)
 arc.frustumCulled=false
 const n=new V(),a=new V(),p=new V()
 let saved=null
 root.visible=false
 return (show,longitude,layerOn)=>{
  root.visible=show
  if(!show)return
  pole.visible=!layerOn;pole.quaternion.copy(axis.quaternion)
  // Sun lies along -X. Choose the orbital normal in the YZ plane
  // whose dot product with Earth's north vector is cos(obliquity).
  const dec=axis.rotation.z
  const key=dec*Math.sign(Math.cos(longitude))+Math.sign(Math.cos(longitude))*2
  if(key===saved)return
  saved=key
  const eps=obliquity*rad
  const y=Math.min(1,Math.cos(eps)/Math.cos(dec))
  n.set(0,y,Math.sign(Math.cos(longitude))*Math.sqrt(1-y*y))
  a.set(0,1,0).applyQuaternion(axis.quaternion)
  normal.quaternion.setFromUnitVectors(p.set(0,1,0),n)
  const attr=arc.geometry.attributes.position
  for(let i=0;i<=40;i++){
   p.copy(n).lerp(a,i/40).normalize().multiplyScalar(1.065)
   attr.setXYZ(i,p.x,p.y,p.z)
  }
  attr.needsUpdate=true
 }
}

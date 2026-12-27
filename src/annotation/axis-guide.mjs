import {guideMaterial} from '../rendering/style.mjs'
export function createAxisGuide({T,frame,earthTilt}){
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
 pole.quaternion.copy(earthTilt)
 stroke([new V(),new V(0,1.13,0)],'normal',.84)
 const n=new V(0,1,0),a=n.clone().applyQuaternion(earthTilt)
 stroke(Array.from({length:41},(_,i)=>n.clone().lerp(a,i/40).normalize().multiplyScalar(1.065)),'angle',1)
 root.visible=false
 return show=>{root.visible=show}
}

import {hudCoordinates,hudDistance} from '../ui/sphere.mjs'
export function createProjection({T,cam,panel,anchors,magnify}){
 const q=new T.Vector3(),eyeLocal=new T.Vector3(),out={x:0,y:0}
 return (key,eye,xr,W,H)=>{
  const point=anchors.locate(key,eye)
  if(!point)return null
  q.subVectors(point,eye)
  if(/^(moon|sun)\./.test(key)){q.x*=magnify.value;q.y*=magnify.value}
  if(xr){
   panel.worldToLocal(eyeLocal.copy(eye))
   panel.worldToLocal(q.add(eye)).sub(eyeLocal)
   q.normalize()
   const d=hudDistance(eyeLocal,q)
   if(d<=0)return null
   hudCoordinates(out,q.multiplyScalar(d).add(eyeLocal),W,H)
  }else{
   q.add(eye).applyMatrix4(cam.matrixWorldInverse)
   if(q.z>=0)return null
   q.applyMatrix4(cam.projectionMatrix)
   out.x=W*(.5+.5*q.x);out.y=H*(.5-.5*q.y)
  }
  return out
 }
}

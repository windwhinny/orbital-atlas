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
   if(q.z>=-.0001)return null
   q.multiplyScalar(-eyeLocal.z/q.z).add(eyeLocal)
   out.x=W*(.5+q.x/2.32);out.y=H*(.5-q.y/1.45)
  }else{
   q.add(eye).applyMatrix4(cam.matrixWorldInverse)
   if(q.z>=0)return null
   q.applyMatrix4(cam.projectionMatrix)
   out.x=W*(.5+.5*q.x);out.y=H*(.5-.5*q.y)
  }
  return out
 }
}

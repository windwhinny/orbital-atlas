// Author in metres. Batch repeated hardware per moving assembly.
export function kit(T,root){
 const shapes=new Map(),pose=new T.Object3D(),up=new T.Vector3(0,1,0),d=new T.Vector3()
 function part(kind,c,x,y,z,w,h,b,rz=0){
  if(!shapes.has(kind))shapes.set(kind,[])
  pose.position.set(x,y,z);pose.scale.set(w,h,b)
  if(typeof rz==='number')pose.rotation.set(0,0,rz)
  else pose.quaternion.copy(rz)
  pose.updateMatrix()
  shapes.get(kind).push([pose.matrix.clone(),c])
 }
 const box=(c,x,y,z,w,h,b,rz)=>part('box',c,x,y,z,w,h,b,rz)
 const cyl=(c,x,y,z,r,h)=>part('round',c,x,y,z,r,h,r)
 function beam(c,a,b,width){
  d.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=d.length()
  pose.quaternion.setFromUnitVectors(up,d.normalize())
  box(c,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,width,len,width,pose.quaternion.clone())
 }
 function finish(){
  const mat=new T.MeshPhongMaterial({shininess:28,specular:0x222731})
  for(const [kind,items] of shapes){
   const geo=kind==='box'?new T.BoxGeometry():new T.CylinderGeometry(1,1,1,20)
   const m=new T.InstancedMesh(geo,mat,items.length)
   items.forEach(([matrix,color],j)=>{m.setMatrixAt(j,matrix);m.setColorAt(j,new T.Color(color))})
   root.add(m)
  }
 }
 return {box,cyl,beam,finish}
}
export function attach(T,parent,geo,mat,x=0,y=0,z=0){
 const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m
}
export function assembly(T,parent,x=0,y=0,z=0){
 const obj=new T.Group();parent.add(obj);obj.position.set(x,y,z);return obj
}

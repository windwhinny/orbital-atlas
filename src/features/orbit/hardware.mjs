// Metres. T-shaped three-module configuration with an illustrative docking complement.
// Reference: https://www.cnsa.gov.cn/n6758823/n6758838/c10087703/content.html
export function hardware(T,model){
 const root=new T.Group(),batches=new Map(),shape=new Map(),tmp=new T.Object3D()
 const shell=0xeae9e2,white=0xffffff,steel=0x657384,metal=0xa9b6c4,dark=0x172538,gold=0xdba459
 const v=new T.Vector3(),up=new T.Vector3(0,1,0)
 function canvasMap(w,h,draw){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  draw(canvas.getContext('2d'),w,h)
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8
  return tex
 }
 const cells=canvasMap(256,512,(c,w,h)=>{
  c.fillStyle='#c6b790';c.fillRect(0,0,w,h)
  for(let j=0;j<32;j++)for(let i=0;i<12;i++){
   const x=w*i/12,y=j*16,k=(i*23+j*17)%29
   c.fillStyle='rgb('+(24+k)+','+(46+k)+','+(91+k*2)+')'
   c.fillRect(x+.55,y+.55,w/12-1,15)
   c.fillStyle='#87a2db88';c.fillRect(x+10,y,1,16)
  }
  c.fillStyle='#a09482';for(let i=0;i<5;i++)c.fillRect(0,i*128-1,w,2)
 })
 const hull=canvasMap(1024,256,(c,w,h)=>{
  c.fillStyle='#ebece8';c.fillRect(0,0,w,h)
  for(let i=0;i<24;i++)for(let j=0;j<5;j++){
   const x=i*w/24,y=j*h/5
   c.fillStyle='rgba(54,69,86,'+(.04*((i*5+j*7)%4))+')';c.fillRect(x,y,43,52)
   c.strokeStyle='#a5adb1';c.strokeRect(x,y,43,52)
   c.strokeStyle='#ffffff';c.strokeRect(x+1,y+1,41,50)
   c.fillStyle='#727a80';c.fillRect(x+3,y+4,2,2)
  }
 })
 const emblem=canvasMap(256,160,c=>{
  c.fillStyle='#cf2225';c.fillRect(0,0,256,160);c.fillStyle='#ffe76d'
  for(const [x,y,r] of [[45,45,25],[85,14,8],[102,33,8],[103,56,8],[86,73,8]]){
   c.beginPath()
   for(let j=0;j<10;j++){
    const a=j*Math.PI/5-Math.PI/2,d=j%2?r*.4:r
    c.lineTo(x+d*Math.cos(a),y+d*Math.sin(a))
   }
   c.fill()
  }
 })
 // One static instanced batch per profile and finish, regardless of panel count.
 function part(key,color,x,y,z,w,h,d,rotation=0,texture=null){
  if(!shape.has(key)){
   const geo=key==='box'?new T.BoxGeometry():key==='sphere'?new T.SphereGeometry(1,32,20):
    new T.CylinderGeometry(Number(key),1,1,40)
   shape.set(key,geo)
  }
  const finish=texture===cells?'cells':texture===hull?'hull':texture?'flag':'plain'
  const id=key+finish
  if(!batches.has(id))batches.set(id,{geo:shape.get(key),texture,parts:[]})
  tmp.position.set(x,y,z);tmp.scale.set(w,h,d)
  if(rotation.isQuaternion)tmp.quaternion.copy(rotation)
  else tmp.rotation.set(0,0,rotation)
  tmp.updateMatrix()
  batches.get(id).parts.push([tmp.matrix.clone(),new T.Color(color)])
 }
 const box=(x,y,z,w,h,d,color=white,tex)=>part('box',color,x,y,z,w,h,d,0,tex)
 const sphere=(x,y,z,r,color)=>part('sphere',color,x,y,z,r,r,r)
 function tube(a,b,r,color,end=r,texture=null){
  v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
  const len=v.length(),q=new T.Quaternion().setFromUnitVectors(up,v.normalize())
  part(String(end/r),color,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,len,r,q,texture)
 }
 function array(x,z,dx,dz,length,width,count,split=true){
  const beam=(a,b,offset,span,height,color,tex)=>box(
   x+dx*(a+b)/2+dz*offset,0,z+dz*(a+b)/2+dx*offset,
   dx?b-a:span,height,dz?b-a:span,color,tex)
  const gap=split?width*.105:0,n=split?2:1,strip=(width-gap)/n
  beam(0,length,0,width*.026,.095,metal)
  for(let side=0;side<n;side++){
   const offset=split?(side-.5)*(strip+gap):0
   for(const edge of [-1,1])beam(.55,length,offset+edge*strip*.5,.042,.065,shell)
   for(let i=0;i<count;i++){
    const a=.62+(length-.62)*i/count,b=.62+(length-.62)*(i+1)/count
    beam(a,b-.045,offset,strip-.04,.048,white,cells)
    beam(b-.045,b,offset,strip,.064,metal)
   }
  }
  beam(.44,.63,0,width,.17,gold)
 }
 if(model==='tiangong'){
  // Node at the centre. Laboratory modules run along X, Tianhe along -Z.
  sphere(0,0,0,2.06,shell)
  for(const side of [-1,1]){
   const segment=(a,b,r,c,r2=r,tex)=>tube([a*side,0,0],[b*side,0,0],r,c,r2,tex)
   segment(1.65,2.38,1.49,steel);segment(2.15,2.68,1.5,shell,2.1)
   segment(2.68,10.9,2.1,white,2.1,hull);segment(10.9,11.8,2.1,shell,1.42)
   segment(11.8,14.6,1.42,side>0?metal:shell);segment(14.6,15.2,1.45,gold)
   segment(15.2,18.7,1.64,white,1.64,hull);segment(18.7,19.65,1.55,steel,.84)
   for(const a of [2.75,3.02,6.7,10.15,10.72,12,14.35,15.5,18.45])
    segment(a,a+.105,a<11?2.13:a<15?1.47:1.68,a===6.7?metal:steel)
   for(let k=0;k<10;k++){
    const a=k*Math.PI/5,y=Math.cos(a),z=Math.sin(a)
    tube([3*side,y*2.1,z*2.1],[10.6*side,y*2.1,z*2.1],.046,metal)
    if(k%2===0)tube([11.1*side,y*2,z*2],[14*side,y*1.45,z*1.45],.085,white)
   }
   for(let k=0;k<7;k++){
    const x=(3.55+k*.98)*side
    box(x,2.09,.05,.87,.16,1.43,white)
    box(x,1.88,-.99,.74,.22,.36,k%3?steel:gold)
    box(x,1.38,1.66,.76,.25,.37,metal)
   }
   box(side*5.2,1.99,.96,1,.04,.63,white,emblem)
   for(const d of [-1,1]){
    tube([side*17.95,0,d*1.4],[side*17.95,0,d*2.88],.31,steel)
    array(side*17.95,d*2.65,0,d,25.35,5.25,10)
    box(side*13.46,1.22,d*1.62,3.6,.48,.94,shell)
    for(let k=0;k<6;k++)box(side*(12.2+k*.5),1.53,d*1.6,.37,.25,.74,k%3?metal:dark)
   }
   tube([side*19,0,0],[side*20.65,0,0],.12,metal)
   sphere(side*20.66,0,0,.26,dark)
  }
  const axial=(a,b,r,c,r2=r,tex)=>tube([0,0,a],[0,0,b],r,c,r2,tex)
  axial(-1.7,-6.1,1.75,white,1.75,hull);axial(-6.1,-7,1.75,metal,2.1)
  axial(-7,-12.45,2.1,white,2.1,hull);axial(-12.45,-14.55,1.85,steel)
  for(const z of [-2.3,-5.8,-7.1,-9.65,-12.1,-13.4,-14.3])axial(z,z-.14,z>-6?1.8:z<-12.3?1.93:2.15,metal)
  for(const side of [-1,1]){
   tube([side*1.6,0,-9.7],[side*2.7,0,-9.7],.43,metal)
   array(side*2.7,-9.7,side,0,12.36,3.45,6)
   for(let k=0;k<4;k++)box(side*.74,2.06,-7.8-k*1.25,1.26,.24,1.11,k===3?gold:shell)
  }
  // Tianzhou aft, Shenzhou at the forward port.
  axial(-14.55,-15.4,1,dark);axial(-15.4,-16.1,1,metal,1.66)
  axial(-16.1,-21.4,1.66,shell,1.66,hull);axial(-21.4,-22,1.66,metal,1.35)
  axial(-22,-24.8,1.35,shell);axial(-24.8,-25,.98,dark)
  axial(1.8,2.45,1.28,steel);axial(2.45,5.4,1.1,white,1.1,hull)
  axial(5.4,7.7,.94,metal,1.28);axial(7.7,8.15,1.28,dark)
  axial(8.15,10.6,1.23,white,1.23,hull);axial(10.6,10.85,1.15,gold);axial(10.85,11.04,.91,dark)
  for(const z of [-24.45,-22.15,-21.22,-18.58,-16.48,2.54,5.18,8.44,10.46]){
   const radius=z<-22?1.4:z<0?1.71:z<6?1.14:1.27
   axial(z,z+.1,radius,metal)
  }
  for(const side of [-1,1]){
   for(let i=0;i<5;i++){
    box(side*.74,1.51,-16.94-i*.92,.62,.18,.8,shell)
    box(side*.87,.98,8.46+i*.44,.28,.2,.36,steel)
   }
   tube([0,side*.9,4.23],[0,side*1.14,4.23],.36,metal)
   tube([0,side*1.14,4.23],[0,side*1.16,4.23],.25,dark)
   tube([side*1.02,0,9.4],[side*2,0,9.4],.1,metal)
   tube([side*1.12,0,-23.26],[side*2,0,-23.26],.14,metal)
   array(side*1.25,9.4,side,0,7.35,1.88,5,false)
   array(side*1.3,-23.26,side,0,6.9,2.7,5,false)
  }
  tube([0,1.5,0],[0,2.37,0],1.2,steel)
  tube([0,2.37,0],[0,2.48,0],.98,gold)
  tube([0,2.48,0],[0,2.51,0],.8,dark)
  const arm=[[-1.5,1.8,-4],[-2.8,3,-4],[-6.4,4,.2],[-11,3,2.6],[-11.6,2.1,2.4]]
  arm.forEach((p,i)=>{
   if(i)tube(arm[i-1],p,.186,white)
   sphere(...p,.37,steel)
   tube(p,[p[0],p[1]+.39,p[2]],.23,shell)
  })
 }else{
  box(0,0,0,1.18,1.04,1.3,gold)
  box(0,.56,0,1.24,.1,1.34,white)
  for(const sign of [-1,1]){
   array(sign*.58,0,sign,0,2.42,1.32,4,false)
   box(0,0,sign*.66,1.1,.86,.05,steel)
   tube([sign*.47,0,0],[sign*1.24,0,0],.06,steel)
   for(let i=0;i<5;i++){
    box(-.417+i*.208,0,sign*.695,.189,.79,.022,shell)
    box(sign*.592,.424,i*.24-.48,.036,.094,.185,steel)
   }
   for(const side of [-1,1]){
    box(.552*side,0,sign*.656,.041,1.02,.052,metal)
    tube([side*.32,.84,sign*.32],[0,1.18,0],.012,steel)
   }
   tube([sign*.38,.46,0],[sign*.62,1.26,0],.028,shell)
  }
  tube([0,.54,0],[0,.87,0],.19,dark,.57)
  tube([0,.87,0],[0,.893,0],.56,metal)
  tube([0,1.15,0],[0,1.24,0],.066,gold)
  tube([0,-.46,0],[0,-.96,0],.31,steel,.4)
  tube([0,-.96,0],[0,-1,0],.37,dark)
 }
 for(const {geo,parts,texture} of batches.values()){
  const mat=new T.MeshPhongMaterial({map:texture,shininess:texture===cells?45:18,
   specular:texture===cells?0x637596:0x44484b})
  const batch=new T.InstancedMesh(geo,mat,parts.length)
  parts.forEach(([matrix,color],i)=>{batch.setMatrixAt(i,matrix);batch.setColorAt(i,color)})
  root.add(batch)
 }
 return root
}

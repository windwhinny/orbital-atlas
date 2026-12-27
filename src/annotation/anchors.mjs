// Each resolver writes one world-space point. Registry lookup runs only for the active note.
export function createAnchors({T,world,frame,axis,moon,sunBall,lunar,station,orbit,path,corona,U,RE,RM,RS,visitor}){
 const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),ray=new T.Vector3()
 const table=new Map(),rad=Math.PI/180
 function add(key,body,resolve,occlude=false){table.set(key,{body,resolve,occlude})}
 const local=(body,x,y,z)=>out=>body.localToWorld(out.set(x,y,z))
 function city(key,lat,lon){
  const p=new T.Vector3().setFromSphericalCoords(1,(90-lat)*rad,Math.PI/2+lon*rad)
  add('earth.locations.'+key,world,out=>world.localToWorld(out.copy(p)),true)
 }
 city('beijing',40,116);city('shanghai',31.23,121.47)
 add('earth.center',frame,local(frame,0,0,0))
 for(const k of ['earth.axis','earth.axis.north','earth.axis.tilt'])add(k,axis,local(axis,0,1.13,0),true)
 add('earth.northPole',axis,local(axis,0,1,0),true)
 add('earth.southPole',axis,local(axis,0,-1,0),true)
 function parallel(lat){
  return (out,eye)=>{
   axis.worldToLocal(a.copy(eye));a.y=0
   axis.localToWorld(out.copy(a).normalize().multiplyScalar(Math.cos(lat)).setY(Math.sin(lat)))
  }
 }
 add('earth.equator',axis,parallel(0),true)
 add('earth.tropicOfCancer',axis,parallel(23.44*rad),true)
 add('earth.subsolarPoint',frame,out=>out.copy(frame.position).addScaledVector(U.sun.value,RE),true)
 add('earth.terminator',frame,(out,eye)=>{
  a.subVectors(eye,frame.position)
  a.addScaledVector(U.sun.value,-a.dot(U.sun.value)).normalize()
  out.copy(frame.position).addScaledVector(a,RE)
 },true)
 add('station.center',null,out=>visitor.visible?visitor.getWorldPosition(out):station.getWorldPosition(out),true)
 add('moon.center',moon,local(moon,0,0,0))
 add('moon.illuminatedSide',moon,(out,eye)=>{
  moon.getWorldPosition(out)
  a.subVectors(sunBall.getWorldPosition(b),out).normalize()
  b.subVectors(eye,out).normalize()
  out.addScaledVector(a.add(b).normalize(),RM)
 })
 add('moon.orbit',path,local(path,1,0,0))
 add('sun.center',sunBall,local(sunBall,0,0,0))
 add('sun.corona',corona,local(corona,1.1,0,0))
 function locate(key,eye){
  const item=table.get(key)
  if(!item)return null
  if(key==='station.center'&&!visitor.visible&&!orbit.visible)return null
  for(let p=item.body;p;p=p.parent)if(!p.visible)return null
  item.resolve(v,eye)
  if((item.occlude||key.startsWith('moon.')||key.startsWith('sun.'))&&frame.visible){
   ray.subVectors(v,eye)
   a.subVectors(frame.position,eye)
   const t=Math.min(1,Math.max(0,a.dot(ray)/ray.lengthSq()))
   if(a.addScaledVector(ray,-t).lengthSq()<(RE-.003)**2)return null
  }
  if(key.startsWith('earth.')&&moon.visible&&lunar.visible){
   ray.subVectors(v,eye)
   a.subVectors(moon.position,eye)
   const t=Math.min(1,Math.max(0,a.dot(ray)/ray.lengthSq()))
   if(a.addScaledVector(ray,-t).lengthSq()<(RM-.003)**2)return null
  }
  return v
 }
 return {keys:[...table.keys()],locate}
}

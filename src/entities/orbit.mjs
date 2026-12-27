import {inkMap} from "../rendering/style.mjs"
export function createOrbit({T,V,axis,scene,group,mesh,ring,box,rad,tau,RE,R0}) {
const orbit=group(axis),track=group(orbit),station=group(track)
track.rotation.x=41.5*rad
const rail=ring(track,R0/RE,inkMap.orbit,.92)
function tube(p,r,h,x,y,z){
 const a=mesh(p,new T.CylinderGeometry(r,r,h,20),0xd2dfec,x,y,z);a.rotation.z=Math.PI/2
 mesh(p,new T.CylinderGeometry(r*1.05,r*1.05,h*.1,20),0x54687d,x,y,z).rotation.z=Math.PI/2
}
// Geometry in metres, converted to Earth radii on the orbital map.
tube(station,2.1,17.9,-10.95,0,0);tube(station,2.1,17.9,10.95,0,0)
const core=group(station);core.rotation.z=Math.PI/2;tube(core,2.1,16.6,0,0,0);core.position.y=-6.3
for(const side of [-1,1]){
 box(station,.45,55,.45,0xd8b675,17*side,0,0)
 for(const k of [-1,1])for(let j=0;j<10;j++)
 box(station,4.4,2.4,.16,j%2?0x2660b7:0x336fc9,17*side,k*(3.7+j*2.5),0)
 box(station,11,2.4,.15,0x3c6ac8,side*7.6,-11,0)
}
station.scale.setScalar(.001/RE)
const visitor=station.clone();scene.add(visitor);visitor.scale.setScalar(1);visitor.position.set(0,10,-112);visitor.rotation.set(.26,-.28,.05)
const metal=new T.DirectionalLight(0xfff4e4,2.3);metal.position.set(-2,4,3)
scene.add(metal,new T.AmbientLight(0xbcd5ff,1.15))
visitor.traverse(o=>{if(o.isMesh)o.material=new T.MeshLambertMaterial({color:o.material.color})})
const sats=[]
for(let j=0;j<5;j++){
 const g=group(orbit);g.rotation.set(.25+j*.29,j*1.3,0,'YXZ')
 const R=1+(550+j*325)/RE;const route=ring(g,R,inkMap.orbit,.39)
 for(let i=0;i<7;i++){
  const a=group(g);box(a,.033,.035,.034,0xffdc97,0,0,0);box(a,.116,.022,.008,0x69baff,0,0,0)
  a.scale.setScalar(6/1000/RE/.116);sats.push({a,route,R,offset:i*tau/7+j})
 }
}
return {orbit,track,station,visitor,sats,rail}
}

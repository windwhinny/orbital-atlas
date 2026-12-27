import {saturnRadius,polarRadius} from '../../motion/saturn.mjs'
import {vertex,globeFragment,ringFragment} from './shading.mjs'
import {createIce} from './ice.mjs'
import {debris} from './debris.mjs'

// Independent random streams keep a scrub reproducible across LOD and visit order.
function stream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
export function createSaturn(T,scene){
 const random=stream(119)
 const data=new Uint8Array(256*256)
 for(let i=0;i<data.length;i++)data[i]=random()*256
 const noise=new T.DataTexture(data,256,256,T.RedFormat)
 noise.magFilter=noise.minFilter=T.LinearFilter
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true
 const uniforms={grain:{value:noise},eye:{value:new T.Vector3()},solar:{value:new T.Vector3()}}
 for(const k of ['spin','settled','debrisAmount','phase','spread','tearing','radius','shear','focal','flow'])uniforms[k]={value:0}
 const frame=new T.Group(),system=new T.Group()
 scene.add(frame);frame.add(system)
 const globe=new T.Mesh(new T.SphereGeometry(1,160,88),new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:globeFragment}))
 globe.scale.set(saturnRadius,polarRadius,saturnRadius)
 const sheet=new T.Mesh(new T.RingGeometry(66000,140500,512).rotateX(-Math.PI/2),new T.ShaderMaterial({
  uniforms,vertexShader:vertex,fragmentShader:ringFragment,transparent:true,side:T.DoubleSide,depthWrite:false}))
 sheet.material.forceSinglePass=true;sheet.renderOrder=2
 system.add(globe,sheet)
 const ice=createIce(T,uniforms,stream),inv=new T.Quaternion()
 frame.add(ice.local)
 const guide=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:384},(_,i)=>{
  const a=i*Math.PI/192;return new T.Vector3(Math.sin(a),0,Math.cos(a))
 })),new T.LineBasicMaterial({color:0xaccde6,transparent:true,depthWrite:false,opacity:.6}))
 system.add(guide)
 let trail
 return {frame,system,globe,sheet,guide,ice,uniforms,update(p,m,height,showGuide,footprint,magnified){
  const f=p.state,u=uniforms
  frame.visible=true
  system.position.copy(p.center);system.quaternion.copy(p.rotation)
  u.solar.value.copy(p.light)
  u.eye.value.copy(p.center).negate().applyQuaternion(inv.copy(p.rotation).invert())
  u.spin.value=m.spinAngle;u.focal.value=height/900
  u.settled.value=f.settle;u.flow.value=m.elapsed+m.drift*12
  u.debrisAmount.value=f.debris;u.radius.value=f.radius
  u.phase.value=f.phase;u.shear.value=f.shear;u.spread.value=f.spread;u.tearing.value=f.tearing
  sheet.visible=f.settle>0
  guide.visible=showGuide&&p.anchor.length()>1000
  guide.scale.setScalar(f.radius)
  const breaking=f.debris>0&&f.settle<1
  if(breaking&&!trail){trail=debris(T,u,stream(482));system.add(trail)}
  if(trail)trail.visible=breaking
  ice.local.visible=magnified||footprint.allows(p.anchor,breaking?5500:f.focusSize*2,.7)||p.anchor.length()<6
  if(ice.local.visible)ice.update(p,u.flow.value)
 }}
}

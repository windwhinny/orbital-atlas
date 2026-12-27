import {saturnRadius,polarRadius} from '../../motion/saturn.mjs'
import {vertex,globeFragment,ringFragment,ringVertex} from './shading.mjs'
import {createIce} from './ice.mjs'
import {debris} from './debris.mjs'

// Independent random streams keep a scrub reproducible across LOD and visit order.
function stream(seed){
 return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
}
// Log-spaced triangles bound interpolation error in the metre-scale patch.
// The same sheet reaches the far limb, independent of the camera distance.
function disk(T){
 const pos=[0,0,0],index=[],sectors=96
 for(let i=0;i<50;i++){
  const d=.004*Math.exp(i*.38)
  for(let j=0;j<sectors;j++){
   const a=j*2*Math.PI/sectors
   pos.push(d*Math.sin(a),0,d*Math.cos(a))
   const k=i*sectors+1+j,b=i*sectors+1+(j+1)%sectors
   if(i)index.push(k-sectors,k,b,k-sectors,b,b-sectors)
   else index.push(0,k,b)
  }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3))
 geo.setIndex(index);return geo
}
export function createSaturn(T,scene,loadTexture){
 const random=stream(119)
 const data=new Uint8Array(256*256)
 for(let i=0;i<data.length;i++)data[i]=random()*256
 const noise=new T.DataTexture(data,256,256,T.RedFormat)
 noise.magFilter=noise.minFilter=T.LinearFilter
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.needsUpdate=true
 const uniforms={grain:{value:noise},eye:{value:new T.Vector3()},solar:{value:new T.Vector3()}}
 for(const k of ['spin','settled','debrisAmount','phase','spread','tearing','radius','shear','focal','flow'])uniforms[k]={value:0}
 uniforms.cloudMap={value:null};uniforms.profile={value:null}
 uniforms.mapped={value:0};uniforms.bandMap={value:0}
 for(const [file,key,flag] of [['saturn.jpg','cloudMap','mapped'],['saturn-rings.png','profile','bandMap']]){
  loadTexture(file).then(tex=>{
   if(key==='cloudMap')tex.wrapS=T.RepeatWrapping
   tex.anisotropy=4;uniforms[key].value=tex;uniforms[flag].value=1
  }).catch(error=>console.error(error))
 }
 const frame=new T.Group(),system=new T.Group()
 scene.add(frame);frame.add(system)
 const globe=new T.Mesh(new T.SphereGeometry(1,160,88),new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:globeFragment}))
 globe.scale.set(saturnRadius,polarRadius,saturnRadius)
 const sheet=new T.Mesh(disk(T),new T.ShaderMaterial({
  uniforms,vertexShader:ringVertex,fragmentShader:ringFragment,transparent:true,side:T.DoubleSide,depthWrite:false}))
 sheet.material.forceSinglePass=true;sheet.renderOrder=2
 system.add(globe);frame.add(sheet)
 const turn=new T.Quaternion(),up=new T.Vector3(0,1,0)
 const ice=createIce(T,uniforms,stream),inv=new T.Quaternion()
 frame.add(ice.local)
 const guide=new T.LineLoop(new T.BufferGeometry().setFromPoints(Array.from({length:384},(_,i)=>{
  const a=i*Math.PI/192;return new T.Vector3(Math.sin(a),0,Math.cos(a))
 })),new T.LineBasicMaterial({color:0xaccde6,transparent:true,depthWrite:false,opacity:.6}))
 system.add(guide)
 let trail
 return {frame,system,globe,sheet,guide,ice,uniforms,update(p,m,showGuide,footprint,magnified){
  const f=p.state,u=uniforms
  frame.visible=true
  system.position.copy(p.center);system.quaternion.copy(p.rotation)
  u.solar.value.copy(p.light)
  u.eye.value.copy(p.center).negate().applyQuaternion(inv.copy(p.rotation).invert())
  u.spin.value=m.spinAngle;u.focal.value=footprint.focalLength/1010.5
  u.settled.value=f.settle;u.flow.value=m.elapsed+m.drift*12
  u.debrisAmount.value=f.debris;u.radius.value=f.radius
  u.phase.value=f.phase;u.shear.value=f.shear;u.spread.value=f.spread;u.tearing.value=f.tearing
  globe.visible=footprint.allows(p.center,saturnRadius,1)
  sheet.visible=f.settle>0&&footprint.allows(p.center,141000,1)
  sheet.position.copy(p.anchor)
  sheet.quaternion.copy(p.rotation).multiply(turn.setFromAxisAngle(up,f.phase))
  guide.visible=showGuide&&p.anchor.length()>1000
  guide.scale.setScalar(f.radius)
  const breaking=f.debris>0&&f.settle<1
  if(breaking&&!trail){trail=debris(T,u,stream(482));system.add(trail)}
  if(trail)trail.visible=breaking
  ice.local.visible=magnified||footprint.allows(p.anchor,m.elapsed<26?12000:f.focusSize*2,.7)||p.anchor.length()<18*u.focal.value
  if(ice.local.visible)ice.update(p,u.flow.value)
 }}
}

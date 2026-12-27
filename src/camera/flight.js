function pose(){
 return {p:frame.position.clone(),f:frame.quaternion.clone(),a:axis.quaternion.clone(),g:world.quaternion.clone(),basis:observer.clone()}
}
function remote(){return !!(isOrbitCamera()&&camera.zoom<.45||camera.view||camera.focus===2&&camera.lens>1||camera.section!==2)}
const veil=mesh(scene,ball,0x02050c)
veil.scale.setScalar(10);veil.renderOrder=80;veil.material.side=T.BackSide
veil.material.transparent=true;veil.material.depthTest=veil.material.depthWrite=false;veil.visible=false
function transition(change){
 stopInertia();cancelZoom()
 const start=pose(),old=camera.focus,was=remote(),wasNear=camera.nearby
 change()
 if(!ready||!start.p.length())return
 const jump=was||remote()
 flight={start,time:0,duration:jump?.76:old!==camera.focus||camera.nearby!==wasNear?2.25:1.08,jump,old}
}
function animateCamera(dt){
 const {focus}=camera
 veil.visible=false
 if(!flight)return
 const f=flight
 f.time+=dt
 const u=Math.min(1,f.time/f.duration),k=u*u*u*(10+u*(-15+6*u))
 if(u>=1){flight=null;return}
 if(f.jump){
  veil.visible=true;veil.material.opacity=1-k
  return
 }
 const a=f.start,p=frame.position,dist=Math.exp(T.MathUtils.lerp(Math.log(a.p.length()),Math.log(p.length()),k))
 // Interpolate the viewing elevation independently of altitude so the eye never crosses the crust.
 const down=T.MathUtils.lerp(Math.atan2(-a.p.y,-a.p.z),Math.atan2(-p.y,-p.z),k)
 p.set(0,-Math.sin(down),-Math.cos(down)).multiplyScalar(dist)
 frame.quaternion.slerpQuaternions(a.f,frame.quaternion.clone(),k)
 axis.quaternion.slerpQuaternions(a.a,axis.quaternion.clone(),k)
 world.quaternion.slerpQuaternions(a.g,world.quaternion.clone(),k)
 observer.slerpQuaternions(a.basis,observer.clone(),k)
 if(focus===2)U.horizonLight.value*=k
 if(focus===1&&u<.7)visitor.visible=false
 if(layers.satellites&&focus===0)sp.visible=false
}

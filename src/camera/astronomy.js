function astronomy(){
 const {lunarKind:mode,phase,stage}=motion,{view,lens}=camera,{markers}=layers
 const dist=mode===5?363000:D,delta=stage-2
 // One unit = 1 km. Observer at the sublunar point, or above the orbital plane.
 const alpha=mode===4?phase*pi/4:mode===5?0:pi
 const beta=mode===4?.089*Math.cos(alpha):0
 const h=mode===4?dist*Math.sin(beta):delta*(mode===5?1820:4600)
 const horizontal=Math.sqrt(dist*dist-h*h)
 const m=new V(horizontal*Math.cos(alpha),horizontal*Math.sin(alpha),h)
 const sunPos=new V(AU,0,0)
 mU.map.value=U.moon.value
 mU.shade.value=mode===6?1:0;mU.offset.value=h/RM
 moon.scale.setScalar(RM);sunBall.scale.setScalar(RS)
 path.visible=view===1;path.scale.setScalar(dist)
 path.rotation.x=pi/2
 axis.rotation.z=0;frame.rotation.set(0,0,0);frame.scale.setScalar(RE)
 world.rotation.set(0,motion.angle+camera.yaw,0);U.sun.value.set(1,0,0)
 if(view){
  const depth=view===1?D*3.9:AU*1.65
  frame.position.set(view===1?0:-AU*.5,depth*.075,-depth)
  path.position.copy(frame.position)
  moon.position.copy(frame.position).add(m)
  sunBall.position.copy(frame.position).add(sunPos)
  if(view===2){mark(ep,frame.position);mark(sp,sunBall.position)}
  else {mark(ep,frame.position);mark(mp,moon.position)}
 }else{
  // Point the telescope at the Sun during a solar eclipse, otherwise at the Moon.
  const up=mode===5?new V(1,0,0):m.clone().normalize()
  const right=new V(up.y,-up.x,0).normalize()
  const north=right.clone().cross(up).normalize()
  function local(p){return new V(p.dot(right),p.dot(north),RE-p.dot(up))}
  moon.position.copy(local(m));sunBall.position.copy(local(sunPos))
  if(mode===4&&lens===1){
   const orbitRoll=new V(0,0,1)
   sunBall.position.applyAxisAngle(orbitRoll,1.13*Math.max(0,Math.cos(alpha))**12)
  }
  if(mode===5){moon.position.x=moon.position.y;moon.position.y=0}
  if(mode===6){moon.position.y=0}
  magnify.value=lens
  const a=-Math.atan((lens===1?.187:.073)/lens)
  for(const o of [moon,sunBall])o.position.applyAxisAngle(new V(1,0,0),-a)
  if(lens===1&&markers)mark(mp,mode===5?sunBall.position:moon.position)
 }
 mU.light.value.subVectors(sunBall.position,moon.position).normalize()
}

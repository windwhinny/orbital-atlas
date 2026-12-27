// One observer transform is applied to BOTH geocentric offsets. The same transform
// also carries the inertial sky, lunar orbital plane and lunar surface orientation.
const bodies=createCelestialModel({T,AU,D})
const observer=new T.Quaternion(),orbitBasis=new T.Quaternion(),scratchRotation=new T.Quaternion()
const eX=new V(1,0,0),eY=new V(0,1,0),eZ=new V(0,0,1)
const basisMatrix=new T.Matrix4(),normalEcl=new V(),alongOrbit=new V(),antiX=new V(-1,0,0)
const inertialSky=new T.Quaternion().setFromAxisAngle(eZ,.55)
function earthBasis(){
 const {dec,longitude}=calendar(motion.day)
 const eps=obliquity*rad
 normalEcl.set(0,Math.cos(eps),Math.sin(eps)*Math.cos(longitude)).normalize()
 alongOrbit.crossVectors(normalEcl,antiX)
 orbitBasis.setFromRotationMatrix(basisMatrix.makeBasis(antiX,alongOrbit,normalEcl))
 // Transfer from the sun-fixed season diagram into the equatorial frame.
 orbitBasis.premultiply(scratchRotation.setFromAxisAngle(eZ,-dec))
}
function orbitObserver(){
 observer.copy(frame.quaternion).multiply(axis.quaternion).multiply(orbitBasis)
}
const viewTarget=new V(),aimLocal=new V(),aimWorld=new V(),aimRight=new V(),aimNorth=new V()
function astronomy(){
 const {view,lens}=camera,solar=motion.lunarKind===5
 if(view){
  const depth=view===1?D*3.9:AU*1.65
  frame.position.set(view===1?0:-AU*.5,depth*.075,-depth)
  observer.identity()
 }else{
  magnify.value=lens
  // Eclipse alignment is observed from the subsolar point. For a Moon observation
  // retain the Earth limb and include the parallax of the observer above it.
  const up=Math.atan(T.MathUtils.lerp(.187,.073,T.MathUtils.smoothstep(lens,1,1.65))/lens)
  aimWorld.set(0,Math.sin(up),-Math.cos(up))
  if(solar)frame.position.copy(aimWorld).multiplyScalar(-(RE+.002))
  else horizon()
  const target=solar?bodies.sun:bodies.moon
  const parallel=frame.position.dot(aimWorld)
  const distance=parallel+Math.sqrt(target.lengthSq()-frame.position.lengthSq()+parallel*parallel)
  viewTarget.copy(aimWorld).multiplyScalar(distance).sub(frame.position).normalize()
  aimLocal.copy(target).normalize()
  // In eclipse mode put the cross-track motion horizontally in the eyepiece.
  if(solar)aimRight.copy(eZ)
  else aimRight.crossVectors(aimLocal,eZ).normalize()
  aimNorth.crossVectors(aimRight,aimLocal)
  observer.setFromRotationMatrix(basisMatrix.makeBasis(aimRight,aimNorth,aimLocal.negate())).invert()
  observer.premultiply(scratchRotation.setFromAxisAngle(eX,Math.atan2(viewTarget.y,-viewTarget.z)))
 }
 frame.quaternion.copy(observer).multiply(scratchRotation.copy(orbitBasis).invert())
 axis.rotation.set(0,0,0)
 world.rotation.set(0,motion.angle+camera.yaw,0)
}
const lookNormal=new V(),nearPoint=new V(),farRay=new V()
function diskVisible(position,radius){
 const d=position.length()
 farRay.copy(position).divideScalar(d)
 const depth=frame.position.dot(farRay)
 if(depth<=0||depth>=d)return true
 return nearPoint.copy(frame.position).addScaledVector(farRay,-depth).length()+depth*radius/d>RE
}
function positionBodies(looking){
 const {view,lens}=camera
 sunBall.position.copy(bodies.sun).applyQuaternion(observer).add(frame.position)
 moon.position.copy(bodies.moon).applyQuaternion(observer).add(frame.position)
 sunBall.scale.setScalar(RS);moon.scale.setScalar(RM)
 U.sun.value.subVectors(sunBall.position,frame.position).normalize()
 U.toMoon.value.subVectors(moon.position,frame.position)
 mU.light.value.subVectors(sunBall.position,moon.position).normalize()
 mU.earth.value.copy(U.toMoon.value).negate()
 mU.map.value=U.moon?.value??null
 moon.quaternion.copy(observer).multiply(moonFrame)
 const here=onMoon()
 const detailed=here&&orbitPose.depth<.3*D||lens>=10||moon.position.lengthSq()<(20*RM)**2
 moon.geometry=detailed?moon.userData.high:ball
 mU.terrain.value=+(detailed&&!!mU.relief.value)
 // The lunar orbit is visible at its physical scale on the same dolly.
 const pair=moonOrbitOpacity(orbitPose.depth)
 path.visible=looking&&view===1||pair>0&&markersOn()
 path.material.opacity=looking?.5:.75*pair
 if(path.visible){
  path.position.copy(frame.position);path.scale.setScalar(bodies.moon.length())
  path.quaternion.copy(observer).multiply(bodies.orbitTilt).multiply(scratchRotation.setFromAxisAngle(eX,pi/2))
 }
 if(looking&&view){
  mark(ep,frame.position)
  if(view===2)mark(sp,sunBall.position);else mark(mp,moon.position)
 }else if(looking&&lens===1&&!flight){
  mark(mp,motion.lunarKind===5?sunBall.position:moon.position)
  if(motion.lunarKind===4&&Math.cos(motion.phase*pi/4)>.95)mark(sp,sunBall.position)
 }
 const {longitude}=calendar(motion.day)
 sky.quaternion.copy(observer).multiply(scratchRotation.setFromAxisAngle(eZ,-longitude)).multiply(inertialSky)
 starfield.quaternion.copy(sky.quaternion)
 // Only the optical halo is a billboard. The photosphere is a depth-tested sphere.
 const clear=diskVisible(sunBall.position,RS)&&(!here||otherBodyVisible(sunBall.position,RS,moon.position,RM))
 const tinyMoon=here&&isOrbitCamera()&&orbitPose.depth>.26*D
 const names=!atLargeScale()&&(!here||tinyMoon)&&!flight?.toEarth&&ready&&markersOn()&&camera.section===2&&!looking&&orbitPose.far<.5
 const overlap=names&&moon.position.angleTo(sunBall.position)<.068
 bodyNames.update(bodyNames.sunTag,sunBall.position,names&&clear&&!overlap)
 const moonClear=orbitPose.depth<5*D||moon.position.angleTo(frame.position)>.057
 const trackMoon=names&&moonClear&&diskVisible(moon.position,RM)
 const locateMoon=tinyMoon||pair>0
 bodyNames.update(bodyNames.moonTag,moon.position,trackMoon&&!locateMoon)
 bodyNames.update(bodyNames.moonMark,moon.position,trackMoon&&locateMoon)
 bodyNames.update(bodyNames.earthMark,frame.position,names&&(here||!layers.axis)&&orbitPose.depth>(here?1.15*D:55*RE)&&orbitPose.depth<=15*D)
 if(here&&orbitPose.depth<1.15*D){
  const pixel=-frame.position.z*Math.tan(cam.fov*rad*.5)*2/H
  const show=layers.moonMarkers&&frame.position.z<0&&otherBodyVisible(frame.position,RE,moon.position,RM)
  bodyNames.update(bodyNames.earthTag,frame.position,show)
  if(show){
   const tag=bodyNames.earthTag
   tag.scale.set(128*pixel,96*pixel,1)
   tag.position.y-=RE+19*pixel
  }
 }else bodyNames.earthTag.visible=false
 lookNormal.copy(sunBall.position).normalize().negate()
 corona.visible=clear
 corona.quaternion.setFromUnitVectors(eZ,lookNormal)
 corona.position.copy(sunBall.position)
 glow.visible=clear&&!view&&(here||lens===1)
 if(glow.visible){
  const clearance=nearPoint.crossVectors(moon.position,lookNormal).length()
  const total=moon.position.dot(lookNormal)<0&&clearance<RM-moon.position.length()*RS/sunBall.position.length()
  glow.visible=!total
  glow.scale.setScalar(.52*AU)
  glow.quaternion.copy(corona.quaternion)
  glow.position.copy(sunBall.position).multiplyScalar(.992)
 }
}

const glow=mesh(lunar,new T.PlaneGeometry(1,1),0xffffff)
glow.material=new T.ShaderMaterial({uniforms:{mag:{value:1}},vertexShader,depthWrite:false,transparent:true,blending:T.AdditiveBlending,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;
void main(){
 #include <logdepthbuf_fragment>
 vec2 q=st-.5;
 float r=length(q),a=atan(q.y,q.x);
 float rays=pow(abs(cos(4.*a+.75)),68.)*.53+pow(abs(cos(6.*a)),48.)*.17;
 float f=(exp(-19.*r)*.78+exp(-7.*r)*.28+rays*exp(-8.*r))*(1.-smoothstep(.31,.5,r));
 gl_FragColor=vec4(mix(vec3(1.,.96,.91),vec3(.44,.54,1.),smoothstep(.01,.17,r)),f);
}`})
function horizon(){
 const {lunarKind:mode,phase,stage}=motion
 const down=Math.asin(RE/(RE+650))+.093
 frame.position.set(0,-Math.sin(down),-Math.cos(down)).multiplyScalar(RE+650)
 frame.scale.setScalar(RE);frame.rotation.set(-down+.11,0,0);axis.rotation.z=0
 world.rotation.set(0,motion.angle+camera.yaw-1.14,0)
 U.sun.value.copy(sunBall.position).sub(frame.position).normalize()
 // Retain the solar declination when changing the direction of observation.
 const noon=U.sun.value,normal=new V(0,1,0)
 normal.addScaledVector(noon,-normal.dot(noon)).normalize()
 const dec=calendar(motion.day).dec
 normal.multiplyScalar(Math.cos(dec)).addScaledVector(noon,Math.sin(dec))
 const pole=new V(0,1,0).applyQuaternion(frame.quaternion)
 frame.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(pole,normal))
 glow.visible=mode!==6&&sunBall.position.z<0
 glow.scale.setScalar(AU*.68);glow.position.copy(sunBall.position).multiplyScalar(.992)
 if(mode===5&&stage===2)glow.visible=false
 if(layers.markers&&mode===4&&Math.cos(phase*pi/4)>.95){mark(sp,sunBall.position);mp.material.color.set(0xd6eeff)}
}

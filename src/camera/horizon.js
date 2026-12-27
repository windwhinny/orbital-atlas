import {lunar,vertexShader} from '../runtime/entities.js'
import {RE,T,U,frame,mesh} from '../runtime/setup.js'

const glow=mesh(lunar,new T.PlaneGeometry(1,1),0xffffff)
glow.material=new T.ShaderMaterial({uniforms:{mag:{value:1},glare:{value:1}},vertexShader,depthWrite:false,transparent:true,blending:T.AdditiveBlending,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;uniform float glare;
void main(){
 #include <logdepthbuf_fragment>
 vec2 q=st-.5;
 float r=length(q),a=atan(q.y,q.x);
 float rays=pow(abs(cos(4.*a+.75)),68.)*.53+pow(abs(cos(6.*a)),48.)*.17;
 float f=(exp(-19.*r)*.78+exp(-7.*r)*.28+rays*exp(-8.*r))*(1.-smoothstep(.31,.5,r));
 gl_FragColor=vec4(mix(vec3(1.,.96,.91),vec3(.44,.54,1.),smoothstep(.01,.17,r)),f*glare);
}`})
function horizon(){
 const down=Math.asin(RE/(RE+650))+.093
 frame.position.set(0,-Math.sin(down),-Math.cos(down)).multiplyScalar(RE+650)
 U.horizonLight.value=1
}

export {glow,horizon}

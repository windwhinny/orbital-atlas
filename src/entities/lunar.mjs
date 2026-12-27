export function createLunar({T,V,scene,group,mesh,ring,ball,sky,starfield,optical,magnify,vertexShader,pi,RS}) {
const lunar=group(scene),sunBall=mesh(lunar,ball,0xffdd89)
const mU={mag:magnify,offset:{value:0},map:{value:null},light:{value:new V()},shade:{value:0}}
const moon=new T.Mesh(ball,new T.ShaderMaterial({uniforms:mU,vertexShader,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;varying vec3 n;
uniform sampler2D map;uniform vec3 light;uniform float shade,offset;
void main(){
 #include <logdepthbuf_fragment>
 vec3 a=texture2D(map,st).rgb;
 float d=dot(normalize(n),light);
 vec3 color=a*(.045+1.64*pow(max(0.,d),.46));
 gl_FragColor=vec4(mix(color,color*vec3(.46,.11,.055),shade*(1.-smoothstep(2.42,2.9,length(vec2(n.x,n.y+offset))))),1.);
}`}))
lunar.add(moon)
const path=ring(lunar,1,0x70dcff);path.rotation.x=pi/2
optical(sunBall.material);optical(sky.material);optical(starfield.material)
// Faint radial solar corona outside the photospheric limb.
const corona=mesh(lunar,new T.PlaneGeometry(4,4),0xfff7d9)
corona.material=new T.ShaderMaterial({uniforms:{mag:magnify},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;
void main(){
 #include <logdepthbuf_fragment>
 vec2 q=(st-.5)*4.;float f=length(q);
 float a=atan(q.y,q.x);
 gl_FragColor=vec4(1.,.94,.82,step(1.,f)*(.64+.12*sin(23.*a)+.08*cos(39.*a))*exp(-7.*(f-1.)));
}`})
corona.scale.setScalar(RS)
return {lunar,sunBall,moon,corona,path,mU}
}

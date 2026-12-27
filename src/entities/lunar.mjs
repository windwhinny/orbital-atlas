export function createLunar({T,V,scene,group,mesh,ring,ball,sky,starfield,optical,magnify,vertexShader,pi,RS}) {
const lunar=group(scene),sunBall=mesh(lunar,ball,0xffdd89)
const mU={terrain:{value:0},relief:{value:null},shadows:{value:1},contour:{value:0},mag:magnify,earth:{value:new V()},map:{value:null},light:{value:new V()}}
// LOLA slope components use increasing longitude and latitude. A dedicated
// lunar mesh keeps the silhouette round even near the lunar horizon.
const moonVertex=vertexShader.replace('varying vec2 st;',`varying vec2 st;
varying vec3 east;uniform sampler2D relief;uniform float terrain;`)
 .replace('vec4 p=modelMatrix*vec4(position,1.);',`
  east=mat3(modelMatrix)*vec3(normal.z,0.,-normal.x);
  float h=terrain>.5?(texture2D(relief,uv).b*255.-128.)/11.:0.;
  vec4 p=modelMatrix*vec4(position*(1.+h/1737.4),1.);`)
const moon=new T.Mesh(new T.SphereGeometry(1,256,128),new T.ShaderMaterial({uniforms:mU,vertexShader:moonVertex,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;varying vec3 n;
varying vec3 east;
uniform sampler2D map,relief;uniform vec3 light,earth;
uniform float shadows,contour,terrain;
void main(){
 #include <logdepthbuf_fragment>
 vec3 a=texture2D(map,st).rgb;
 vec3 normal=normalize(n);
 float d=dot(normal,light),incidence=d;
 if(terrain>.5){
  vec3 E=normalize(east),N=cross(normal,E);
  vec2 slopes=(texture2D(relief,st).rg*255.-128.)/360.;
  incidence=dot(normalize(normal-E*slopes.x-N*slopes.y),light);
 }
 float lit=smoothstep(-.025,.024,d);
 float diffuse=pow(max(0.,incidence),.52);
 vec3 color=a*(.053+lit*(.105+1.01*diffuse));
 // Preserve bright highland detail in the 8-bit display.
 vec3 bright=max(color-.78,0.);
 color=min(color,vec3(.78))+.22*(1.-exp(-bright/.22));
 // Earth shadow in world coordinates, including the finite solar disk.
 vec3 toEarth=earth-normalize(n)*1737.4;
 float along=dot(toEarth,light);
 if(along>0.){
  float miss=length(toEarth-along*light);
  float edge=.00465*along;
  float shade=1.-smoothstep(6371.-edge,6371.+edge,miss);
  color=mix(color,color*vec3(.46,.11,.055),shade);
 }
 if(shadows<.5)color=a*clamp(1.+.83*(incidence-d),.5,1.38);
 if(contour>.5){
  float width=max(fwidth(d),.00001);
  float edge=1.-smoothstep(.5*width,1.55*width,abs(d));
  color=mix(color,vec3(.51,.85,1.),edge*.96);
 }
 gl_FragColor=vec4(color,1.);
}`}))
moon.userData.high=moon.geometry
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

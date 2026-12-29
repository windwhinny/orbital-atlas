export function createEarth({T,U,world,RE}) {
U.region={value:new T.Vector4(0,0,0,2)}
U.cutA={value:new T.Vector3()}
U.cutB={value:new T.Vector3()}
const vertexShader=`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 st;
varying vec3 n,v;
uniform float mag;
void main(){
 st=uv;
 n=normalize(mat3(modelMatrix)*normal);
 vec4 p=modelMatrix*vec4(position,1.);
 v=cameraPosition-p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
 gl_Position.xy=gl_Position.xy*mag+projectionMatrix[2].xy*gl_Position.w*(mag-1.);
 #include <logdepthbuf_vertex>
}`
const common=`
#include <logdepthbuf_pars_fragment>

varying vec2 st;
varying vec3 n,v;
uniform vec3 sun;
uniform vec3 cutA,cutB;
void clipSection(){
 if(dot(n,cutA)>0.&&dot(n,cutB)>0.)discard;
}
`
const globe=new T.Mesh(new T.SphereGeometry(1,160,96),new T.ShaderMaterial({uniforms:U,vertexShader,fragmentShader:common+`
uniform sampler2D daymap,nightmap,clouds,sea,climate;
uniform float climateMonth,horizonLight,closeView;
uniform vec4 region;
uniform vec3 toMoon;
uniform float drift,heat,decl;
void main(){
 clipSection();
 vec3 N=normalize(n),V=normalize(v);
 float d=dot(N,sun),rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
 vec2 q=st+vec2(drift,0.);
 float cloud=texture2D(clouds,q).r;
 float shadow=texture2D(clouds,q+vec2(-.001,.0007)).r;
 float ocean=texture2D(sea,st).r;
 vec3 albedo=texture2D(daymap,st).rgb;
 vec3 day=albedo*(1.-.42*shadow)*vec3(1.15,1.15,1.11);
 day+=vec3(1.,.89,.68)*pow(max(dot(reflect(-sun,N),V),0.),62.)*.65*ocean;
 day=mix(day,vec3(1.),cloud*.93);
 day*=pow(max(d,0.),.46)*.99+.11;
 vec3 night=texture2D(nightmap,st).rgb*vec3(1.28,1.09,.87)*(1.-.8*cloud)+.047*albedo+.034*cloud;
 vec3 color=mix(night,day,smoothstep(-.12,.09,d));
 color+=vec3(.19,.49,.86)*rim*smoothstep(-.34,.36,d);
 // Forward scattering along the illuminated limb at grazing angles.
 float forward=pow(max(0.,-dot(V,sun)),6.);
 color+=forward*rim*vec3(.22,.45,.77)*smoothstep(-.24,.15,d);
 color+=vec3(.19,.055,.012)*exp(-abs(d)*24.)*(.35+cloud);

 if(horizonLight>.01){
  float sunGlint=pow(max(0.,dot(reflect(-sun,N),V)),145.);
  color+=horizonLight*(vec3(1.,.89,.66)*sunGlint*(.09+ocean*.57)*(1.-cloud*.65)+
    vec3(.32,.47,.76)*pow(rim,2.)*smoothstep(-.15,.24,d)+vec3(.12,.23,.44)*pow(rim,.44)*smoothstep(-.27,.16,d));
 }
 if(heat>.5){
  float lat=(st.y-.5)*3.141593;
  vec3 ramp;
  if(heat<1.5){
   float k=floor(climateMonth);
   vec2 coord=vec2(st.x+.5/192.,(st.y*180.+.5)/181.);
   float a=texture2D(climate,vec2(coord.x,(mod(k,12.)+coord.y)/12.)).r;
   float b=texture2D(climate,vec2(coord.x,(mod(k+1.,12.)+coord.y)/12.)).r;
   float temp=mix(a,b,fract(climateMonth))*127.5-80.;
   ramp=mix(vec3(32,55,102),vec3(38,127,194),clamp((temp+30.)*.1,0.,1.));
   ramp=mix(ramp,vec3(114,213,235),clamp((temp+20.)*.1,0.,1.));
   ramp=mix(ramp,vec3(160,225,249),clamp((temp+10.)*.1,0.,1.));
   ramp=mix(ramp,vec3(103,207,168),clamp(temp*.1,0.,1.));
   ramp=mix(ramp,vec3(255,195,76),clamp((temp-10.)*.1,0.,1.));
   ramp=mix(ramp,vec3(226,71,42),clamp((temp-20.)*.1,0.,1.))/255.;
  }else{
   float height=clamp(1.-abs(lat-decl)/1.5707963,0.,1.);
   ramp=mix(vec3(.08,.18,.42),vec3(.18,.68,.89),smoothstep(0.,.6,height));
   ramp=mix(ramp,vec3(1.,.79,.23),smoothstep(.6,.98,height));
  }
  float coast=smoothstep(.06,.5,fwidth(ocean));
  // Map hue describes climate or noon elevation. Actual illumination follows the Sun.
  vec3 mapped=mix(ramp,albedo,.24)*(.98-.065*ocean);
  mapped=mix(mapped,vec3(.94,.97,1.),cloud*(.11+.38*closeView));
  mapped=mix(mapped,vec3(.94,.98,1.),.43*coast);
  vec3 lit=mapped*(.61+.43*pow(max(d,0.),.38))+.08*cloud*max(d,0.);
  vec3 dark=night*1.46+mapped*.075+vec3(.004,.012,.034);
  float twilight=smoothstep(-.1,.095,d);
  color=mix(dark,lit,twilight);
  color+=vec3(.21,.072,.018)*exp(-abs(d)*23.)*(.45+cloud);
  if(closeView>.5){
   float width=max(fwidth(lat),.00008);
   float trace=1.-smoothstep(.4*width,1.65*width,abs(lat-decl));
   color=mix(color,vec3(1.,.82,.27),trace*.85);
  }
  color+=vec3(.16,.37,.67)*rim*smoothstep(-.22,.48,d);
 }
 #include <logdepthbuf_fragment>
 // The Moon casts a moving penumbra only on the sun-facing hemisphere.
 if(d>0.&&dot(toMoon,sun)>0.){
  vec3 rel=toMoon-N*6371.;
  float axial=dot(rel,sun);
  float miss=length(rel-axial*sun);
  float solarRadius=axial*.00465;
  float coverage=min(1.,1737.4*1737.4/(solarRadius*solarRadius));
  float shade=coverage*(1.-smoothstep(abs(1737.4-solarRadius),1737.4+solarRadius,miss));
  color*=1.-.93*shade;
 }
 if(region.w<1.){
  float boundary=dot(N,region.xyz)-region.w;
  float f=max(.00015,fwidth(boundary));
  float weight=.22*smoothstep(-f,f,boundary)+.67*(1.-smoothstep(0.,1.8*f,abs(boundary)));
  color=mix(color,vec3(.54,.79,1.),weight);
 }
 gl_FragColor=vec4(color,1.);
}`}))
world.add(globe);globe.visible=false
const haze=new T.Mesh(globe.geometry,new T.ShaderMaterial({uniforms:U,vertexShader,transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,fragmentShader:common+`
void main(){
 clipSection();
 #include <logdepthbuf_fragment>
 float t=abs(dot(normalize(n),normalize(v)));
 gl_FragColor=vec4(.22,.58,1.,.62*smoothstep(-.28,.45,dot(normalize(n),sun))*pow(min(1.,t*t/.0306),5.));
}`}))
haze.scale.setScalar(1+100/RE);globe.add(haze)
U.mag={value:1}
return {vertexShader,globe,haze}
}

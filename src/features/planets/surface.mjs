// A single shared mesh. Angular coordinates stay attached to the planet
// while lighting, limb haze and the phase change with the observer.
export function createPortrait(T){
 const uniforms={
  atlas:{value:null},kind:{value:0},sunward:{value:new T.Vector3()},
  offsetU:{value:0},tint:{value:new T.Color()},loaded:{value:0}
 }
 const material=new T.ShaderMaterial({uniforms,vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec3 n,pos,local;
  varying vec2 st;
  void main(){
   vec4 v=modelViewMatrix*vec4(position,1.);
   pos=v.xyz;n=normalMatrix*normal;local=position;st=uv;
   gl_Position=projectionMatrix*v;
   #include <logdepthbuf_vertex>
  }`,fragmentShader:`
  #include <common>
  #include <logdepthbuf_pars_fragment>
  varying vec3 n,pos,local;
  varying vec2 st;
  uniform vec3 sunward,tint;
  uniform sampler2D atlas;
  uniform float offsetU,loaded;
  uniform int kind;
  float luma(vec3 c){return dot(c,vec3(.299,.587,.114));}
  float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.yzx+33.33);return fract((p.x+p.y)*p.z);}
  float terrain(vec3 p){
   vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
   vec2 k=vec2(0.,1.);
   return mix(mix(mix(hash(i),hash(i+k.yxx),f.x),mix(hash(i+k.xyx),hash(i+k.yyx),f.x),f.y),
    mix(mix(hash(i+k.xxy),hash(i+k.yxy),f.x),mix(hash(i+k.xyy),hash(i+1.),f.x),f.y),f.z);
  }
  void main(){
   #include <logdepthbuf_fragment>
   vec2 uv0=st+vec2(offsetU,0.);
   vec3 normal=normalize(n),eye=normalize(-pos),sun=mat3(viewMatrix)*sunward;
   float incidence=dot(normal,sun),mu=clamp(dot(eye,normal),0.,1.);
   vec3 c=mix(tint,texture2D(atlas,uv0).rgb,loaded);
   float value=luma(c);
   vec3 mist=vec3(0.);
   if(kind==0){
    c=(c-.46)*1.14+.48;
   }else if(kind==1){
    c=mix(c,vec3(value),.35)*1.05;
    mist=vec3(1.,.88,.65);
   }else if(kind==2){
    c=mix(c,vec3(value),.28)*vec3(1.03,1.13,1.20);
    mist=vec3(.60,.76,1.)*.65;
   }else if(kind==3){
    c=(c-.54)*1.12+.54;
    c*=vec3(1.045,.986,.935);
    mist=vec3(.73,.78,.87)*.55;
   }else if(kind==4){
    float lat=normalize(local).y;
    float streak=.004*sin(lat*91.)+.002*sin(lat*198.)+.008*cos(lat*33.)+.007*cos(lat*21.);
    c=c*vec3(.94,.98,1.)+streak+.05*smoothstep(.53,.95,lat);
    mist=vec3(.5,.90,1.);
   }else if(kind==5){
    // Retain cloud contrast but reduce the exaggerated cobalt of the source.
    c=vec3(.525,.70,.80)+(value-.37)*.92+vec3(-.036,.015,.058)*(c.b-c.r);
    mist=vec3(.50,.78,1.);
   }else{
    // PIA11707 has no data at the south pole. Blend to an illustrative
    // low-contrast frost field only at the edge of the surveyed area.
    if(st.y<.37){
     vec3 p=normalize(local)*9.;
     float frost=.52*terrain(p)+.28*terrain(p*4.)+.14*terrain(p*13.)+.06*terrain(p*60.);
     vec3 fill=vec3(.55,.48,.43)+(frost-.5)*.28;
     c=mix(fill,c,smoothstep(.09,.27,value)*smoothstep(.18,.36,st.y));
    }
    c=mix(c,vec3(luma(c)),.20)*1.10;
    mist=vec3(.40,.65,1.)*.55;
   }
   float relief=0.;
   if(kind==0||kind==2||kind==6){
    // Fine photographic contrast, not a measured elevation map.
    float avg=luma(texture2D(atlas,uv0,1.65).rgb);
    relief=clamp((value-avg)*.55,-.07,.07)*loaded;
    if(kind==6)relief*=smoothstep(.33,.43,st.y);
   }
   float day=smoothstep(-.035,.055,incidence);
   float direct=pow(max(incidence,0.),.42);
   float rock=(kind==0||kind==6)?1.:0.;
   float phase=mix(direct,.52*direct+.48*max(incidence,0.)/max(.01,incidence+mu)*1.75,rock);
   float rim=pow(1.-mu,2.6);
   vec3 color=(c+relief)*(.032+day*(.075+1.02*phase))*(1.-.24*rim);
   color+=mist*(.35*rim+.18*pow(1.-mu,12.))*smoothstep(-.12,.35,incidence);
   gl_FragColor=vec4(max(vec3(.005,.007,.012),color),1.);
  }`})
 return new T.Mesh(new T.SphereGeometry(1,224,128),material)
}

// Saturn equatorial coordinates, km. The ring transmission function is
// shared by the visible sheet and the shadow it throws on the cloud tops.
export const vertex=`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 varying vec3 pt;
 void main(){
  pt=position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
  #include <logdepthbuf_vertex>
 }`
export const lighting=`
 uniform sampler2D grain,profile;
 uniform float bandMap;
 uniform vec3 solar,eye;
 uniform float settled,spin;
 float noise2(vec2 p){return texture2D(grain,(p+.5)/256.).r;}
 float waves(vec2 p){
  return .52*noise2(p)+.26*noise2(2.07*p+42.)+.14*noise2(p*4.26)+.08*noise2(p*9.1);
 }
 float band(float r,float a,float b,float w){
  return smoothstep(a-w,a+w,r)*(1.-smoothstep(b-w,b+w,r));
 }
 float ringDensity(float r){
  float c=band(r,74658.,92000.,160.);
  float b=band(r,92000.,117507.,110.);
  float a=band(r,122050.,136780.,120.);
  float cassini=band(r,117507.,122050.,80.);
  float d=.018*band(r,67000.,74400.,500.)+.20*c+.88*b+.55*a+.076*cassini;
  d+=.21*band(r,139520.,140040.,120.);
  d*=1.-.94*band(r,133420.,133770.,45.)-.77*band(r,136470.,136580.,22.);
  d*=1.-.60*band(r,86800.,87700.,60.)-.35*band(r,99300.,100100.,160.);
  float fine=noise2(vec2(r*.0043,3.));
  float medium=waves(vec2(r*.00034,12.));
  d*=.64+.26*fine+.46*medium+.075*sin(.0087*r)+.052*sin(.017*r);
  // Match C/B, Cassini division and A boundaries in the radial atlas.
  float u=r<92000.?mix(.056,.3,(r-74658.)/17342.):
          r<117507.?mix(.3,.673,(r-92000.)/25507.):
          r<122050.?mix(.673,.717,(r-117507.)/4543.):
          mix(.717,.94,(r-122050.)/14730.);
  float detail=texture2D(profile,vec2(u,.5)).a;
  float useMap=bandMap*band(r,74658.,136780.,100.);
  d=mix(d,d*(.45+.48*detail)+.17*detail,useMap);
  return clamp(d,.0,1.);
 }
 // Scale to a unit sphere before intersecting the ray toward the Sun.
 float sunlight(vec3 p){
  vec3 scale=vec3(60268.,54364.,60268.);
  vec3 a=p/scale,b=normalize(solar/scale);
  float t=max(0.,-dot(a,b));
  return smoothstep(.995,1.005,length(a+b*t));
 }`
const common=`
 #include <logdepthbuf_pars_fragment>
 varying vec3 pt;
`+lighting
export const globeFragment=common+`
 uniform sampler2D cloudMap;uniform float mapped;
 void main(){
  #include <logdepthbuf_fragment>
  vec3 u=normalize(pt),size=vec3(60268.,54364.,60268.);
  vec3 p=u*size,n=normalize(u/size),v=normalize(eye-p);
  float lat=asin(clamp(u.y,-1.,1.)),lon=atan(u.z,u.x)+spin;
  float h=lat*1.52;
  vec2 flow=vec2(cos(lon),sin(lon))*7.5;
  float jets=waves(flow+vec2(h*32.,h*9.));
  float curls=waves(flow*3.6+vec2(h*49.,h*95.+jets*1.7));
  float y=lat+.006*(jets-.5)+.003*(curls-.5);
  float z=abs(y);
  float grainy=waves(vec2(1.7,y*52.))-.50;
  float streaks=noise2(vec2(8.,y*210.))-.5;
  float cloud=grainy*.30+streaks*.068+(jets-.5)*.054+(curls-.5)*.058;
  cloud+=.035*sin(46.*y)+.017*sin(109.*y)+.008*sin(392.*y);
  vec3 c=mix(vec3(1.,.899,.716),vec3(.82,.671,.486),smoothstep(.045,.245,z));
  c=mix(c,vec3(.97,.855,.666),band(z,.27,.48,.037));
  c=mix(c,vec3(.70,.57,.44),band(z,.50,.62,.025)*.68);
  c=mix(c,vec3(.89,.795,.645),smoothstep(.61,.72,z));
  c=mix(c,vec3(.56,.566,.53),smoothstep(.72,1.32,z));
  c=mix(c,vec3(.23,.34,.36),smoothstep(1.3,1.52,z));
  c+=cloud*vec3(.94,.97,1.);
  // Wrapped longitude, with gradients taken before the longitude seam.
  vec2 uv=vec2(lon/6.2831853+.5,lat/3.14159265+.5);
  vec2 dx=dFdx(uv),dy=dFdy(uv);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  vec3 clouds=textureGrad(cloudMap,uv,dx,dy).rgb;
  clouds=(clouds-.57)*1.14+.57;
  c=mix(c,clouds*vec3(1.,.987,.974)+cloud*.27,mapped*.87);
  float mu=clamp(dot(n,v),0.,1.),l=dot(n,solar);
  float t=-p.y/solar.y;
  float r=length((p+solar*t).xz);
  float cover=t>0.?ringDensity(r)*settled:0.;
  float shadow=exp(-cover*2.05/max(.2,abs(solar.y)));
  float daylight=pow(max(l,0.),.38)*(.82+.18*mu);
  vec3 rgb=c*(vec3(.032,.036,.052)+daylight*(.135+.90*shadow));
  rgb+=vec3(.068,.08,.115)*smoothstep(-.15,.2,l)*(.5+.5*shadow);
  rgb+=vec3(.29,.41,.57)*pow(1.-mu,3.4)*smoothstep(-.14,.44,l);
  rgb+=vec3(.07,.062,.05)*settled*exp(-abs(lat)*3.)*(1.-daylight);
  gl_FragColor=vec4(rgb,1.);
 }`
export const ringVertex=`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 varying vec3 pt;
 varying vec2 patchXY;
 varying float depthKm;
 uniform float phase,radius;
 void main(){
  patchXY=position.xz;
  vec2 q=patchXY+vec2(0.,radius);
  pt=vec3(q.x*cos(phase)+q.y*sin(phase),0.,q.y*cos(phase)-q.x*sin(phase));
  vec4 v=modelViewMatrix*vec4(position,1.);
  depthKm=length(v.xyz);
  gl_Position=projectionMatrix*v;
  #include <logdepthbuf_vertex>
 }`
export const ringFragment=common+`
 varying vec2 patchXY;
 varying float depthKm;
 uniform float flow,phase,radius,focal;
 void main(){
  #include <logdepthbuf_fragment>
  float r=length(patchXY+vec2(0.,radius));
  if(r<65500.||r>141000.)discard;
  float d=ringDensity(r);
  float width=max(1.,fwidth(r));
  float f=(noise2(vec2(r*.013,58.))-.5)*.22/(1.+width*.003);
  f+=.1*sin(r*.0037)+.05*sin(r*.0018)+.10*(noise2(vec2(.00073*r,22.))-.5);
  vec3 v=eye-pt;float range=depthKm;
  float slant=max(.14,abs(v.y)/max(.00001,range));
  float transmission=1.-exp(-1.3*d/slant);
  float tone=.42+.44*d+f;
  vec3 ice=mix(vec3(.72,.675,.63),vec3(1.,.925,.818),smoothstep(.05,.65,d));
  ice=mix(ice,vec3(.93,.895,.826),smoothstep(122000.,136500.,r)*.67);
  float face=eye.y*solar.y>0.?1.:.55-.28*d;
  float sun=sunlight(pt);
  vec3 rgb=ice*tone*face*(.085+.97*sun)+vec3(.022,.027,.045)*(1.-sun);
  // Sub-pixel ice remains an optical depth. Resolve its texture gradually,
  // then hand it to co-moving grains only in the actual neighbourhood.

  vec2 patchUV=patchXY;
  patchUV.x+=1.5*(flow-44.)/12.*patchUV.y;
  float textureScale=1.-smoothstep(4.,55.,range/focal);
  float fine=waves(patchUV*186.)-.5;
  float grain=noise2(patchUV*475.)-.5;
  rgb*=1.+textureScale*(.56*fine+.9*grain);
  float resolved=(1.-smoothstep(.08,.88,length(patchXY)))*(1.-smoothstep(.15,3.1,range/focal));
  // Smaller unresolved grains still scatter behind the distinct blocks.
  resolved*=.42+.58*(1.-smoothstep(.13,.65,range));
  float fade=1.-resolved;
  fade*=mix(1.,smoothstep(.012,.022,length(patchXY)),1.-smoothstep(.06,.32,range));
  gl_FragColor=vec4(rgb,transmission*settled*fade);
 }`

// A local, cropped block of upper rock (km). Each pair of neighbouring grids
// shares its edge samples. The top and the cut faces move in material space.
function landform(T){
 const positions=[],sides=[],triangles=[]
 function grid(nx,ny,side,coord){
  for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
   const index=positions.length/3
   positions.push(...coord(i/nx,j/ny))
   sides.push(side)
   if(i&&j){
    const a=index-nx-2
    triangles.push(a,a+1,index,a,index,index-1)
   }
  }
 }
 for(const side of [-1,1]){
  const nx=144,nz=168
  grid(nx,nz,side,(u,v)=>[u*50,1,v*56-28])
  for(const z of [-28,28])grid(nx,1,side,(u,v)=>[u*50,v,z])
  for(const x of [0,50])grid(nz,1,side,(u,v)=>[x,v,u*56-28])
 }
 const geo=new T.BufferGeometry()
 geo.setIndex(triangles)
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('halfSign',new T.Float32BufferAttribute(sides,1))
 return geo
}

const noise=`
 float hash(vec2 p){
  vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
  q+=dot(q,q.yzx+33.33);
  return fract((q.x+q.y)*q.z);
 }
 float n(vec2 p){
  vec2 a=floor(p),b=fract(p);
  b=b*b*(3.-2.*b);
  return mix(mix(hash(a),hash(a+vec2(1,0)),b.x),
             mix(hash(a+vec2(0,1)),hash(a+vec2(1)),b.x),b.y);
 }
 float ridges(vec2 p){
  vec2 r=mat2(1.75,1.19,-1.19,1.75)*p;
  return 1.-abs(1.1*n(p)+.56*n(r)+.34*n(2.1*r)-1.);
 }
 uniform float amount;
 uniform vec2 shift;
 uniform int kind;
 varying vec3 point;
 varying vec2 origin;
 varying float cap,wet;
`
const vertexShader=noise+`
 attribute float halfSign;
 void main(){
  float side=halfSign;
  float d=position.x;
  origin=vec2(d*side,position.z);
  // Deformation distributed across the boundary belt, rigid beyond it.
  float x=side*(d+shift.x*min(1.,d/23.));
  vec2 uv=origin+vec2(112.4,33.);
  float rough=n(uv*.24)*.63+n(.63*uv)*.26+.11*n(1.5*uv);
  float ridge=ridges(uv*vec2(.12,.083));
  float facets=ridges(uv*vec2(.31,.215)+4.2);
  float y=.44+rough*.76+pow(ridge,4.)*(.54+1.35*n(uv*.095))+.22*facets;
  wet=0.;
  if(kind==0){
   float axis=3.2*sin(origin.y*.15)+6.*(n(uv*.092)-.5);
   float dist=abs(x-axis);
   float uplift=exp(-dist*dist*.0056);
   float summit=.21+.34*pow(ridge,3.)+.57*n(uv*.117)+.16*rough+.16*pow(facets,2.);
   y+=amount*(uplift*12.8*summit+2.*exp(-dist*.06));
  }else if(kind==1){
   float dist=abs(x-1.8*sin(origin.y*.14)+.95*(rough-.5)) / (.72+.45*amount);
   float trough=1.-smoothstep(2.2,7.8,dist);
   float stepA=1.-smoothstep(6.2,7.8,dist);
   float stepB=1.-smoothstep(10.6,11.8,dist);
   y+=amount*(1.75*(1.-smoothstep(12.,22.,dist))-4.*stepA-2.8*stepB-1.6*trough);
   wet=(1.-smoothstep(1.4,2.6,dist+rough)) * smoothstep(.37,.84,amount);
   y=mix(y,-5.72,wet);
  }else{
   float channel=abs(origin.y-3.*sin(.14*origin.x)-1.6*sin(.39*origin.x));
   wet=1.-smoothstep(.87,1.35,channel);
   y=mix(y+ridge*.86,-.36,1.-smoothstep(.85,5.8,channel));
   y=mix(y,-.31,wet)-.28*exp(-d*1.9);
  }
  cap=position.y;
  point=vec3(x,mix(-13.,y,cap),origin.y+side*shift.y);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(point,1.);
 }
`
const fragmentShader=noise+`
 void main(){
  vec3 norm=normalize(cross(dFdx(point),dFdy(point)));
  vec3 light=normalize(vec3(-.58,.85,.41));
  float sun=max(dot(norm,light),0.);
  float rock=n(origin*1.8),grain=n(origin*4.6);
  vec3 c;
  if(cap>.99999){
   float moss=.74*n(origin*.21)+.23*n(origin*1.3)+.17*grain+.22*n(origin*.063);
   float slope=1.-clamp(norm.y,0.,1.);
   vec3 turf=mix(vec3(.058,.237,.174),vec3(.57,.68,.31),smoothstep(.28,1.18,moss));
   turf=mix(turf,vec3(.78,.67,.41),.46*smoothstep(.47,.94,n(origin*.115)));
   vec3 stone=mix(vec3(.295,.27,.265),vec3(.72,.65,.56),rock*.75+grain*.25);
   float height=point.y+1.8*(rock-.45)+grain*.53;
   c=mix(turf,stone,smoothstep(.12,.63,slope+smoothstep(3.,7.,height)));
   float snow=smoothstep(8.5,10.7,height-4.2*slope);
   c=mix(c,vec3(.935,.96,1.),snow);
   c*=.59+.64*sun;
   c+=vec3(.024,.05,.086)*(1.-sun);
   c*=.92+.085*grain+.072*rock;
   vec3 water=mix(vec3(.044,.27,.38),vec3(.28,.83,.9),.47+.33*rock+.19*grain);
   c=mix(c,water,smoothstep(.24,.86,wet));
   c*=mix(.38,1.,smoothstep(.025,.19,abs(point.x)));
  }else{
   vec2 uv=vec2(origin.x+origin.y,point.y);
   float grit=n(uv*1.45)*.55+.27*n(uv*4.6)+.18*hash(floor(uv*27.));
   float bend=exp(-abs(point.x)*.073);
   float wave=kind==0?bend*(5.+2.8*sin(origin.x*.75)):kind==1? -7.*(1.-smoothstep(4.5,13.,abs(point.x))):0.;
   float h=point.y-wave*amount*(.72+.28*cap)
    +.36*sin(.27*uv.x)+.85*n(uv*.18)+.16*grit;
   float bed=h*.36+.08*n(uv*.36);
   float lamina=fract(bed);
   vec3 mud=mix(vec3(.205,.16,.18),vec3(.45,.31,.24),.6+.4*cos(floor(bed)*2.37));
   vec3 sand=mix(vec3(.52,.35,.24),vec3(.83,.64,.4),.5+.5*cos(floor(bed)*1.3));
   c=mix(mud,sand,.89*smoothstep(.5,.58,lamina));
   c+=.033*sin(h*9.+grit*2.)+.15*(grit-.5);
   c*=.76+.39*sun;
   c*=.6+.51*smoothstep(-13.,-.6,point.y);
   c=mix(c,vec3(.245,.176,.115),smoothstep(.91,.99,cap));
   c*=.56+.44*smoothstep(0.,.23,abs(point.x));
   c=mix(c,vec3(.082,.115,.155),.2);
  }
  gl_FragColor=vec4(c,1.);
 }
`
export function createTerrain(T){
 const uniforms={kind:{value:0},shift:{value:new T.Vector2()},amount:{value:0}}
 const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide})
 const mesh=new T.Mesh(landform(T),material)
 mesh.frustumCulled=false
 return {mesh,sample(index,p){
  uniforms.kind.value=index
  uniforms.shift.value.set(p.x,p.z)
  uniforms.amount.value=p.fraction
 }}
}

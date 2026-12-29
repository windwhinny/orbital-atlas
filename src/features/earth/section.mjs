import {strata} from './interior.mjs'

// Two opaque radial faces meet at the axis. The solid inner core projects
// out of the section as a full sphere. All radii are fractions of RE.
export function createSection(T){
 const root=new T.Group()
 const uniforms={selected:{value:3},bounds:{value:new T.Vector3(...strata.slice(1).map(s=>s.radius))}}
 const vertexShader=`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 varying vec3 p,N,eye;
 void main(){
   p=position;
   N=normalize(mat3(modelMatrix)*normal);
   vec4 at=modelMatrix*vec4(position,1.);
   eye=cameraPosition-at.xyz;
   gl_Position=projectionMatrix*viewMatrix*at;
   #include <logdepthbuf_vertex>
 }`
 const common=`
 #include <logdepthbuf_pars_fragment>
 varying vec3 p,N,eye;
 uniform vec3 bounds;
 uniform float selected;
 float hash(vec2 p){
   vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
   q+=dot(q,q.yzx+33.33);
   return fract((q.x+q.y)*q.z);
 }
 float noise(vec2 p){
   vec2 k=floor(p),u=fract(p);
   u=u*u*(3.-2.*u);
   return mix(mix(hash(k),hash(k+vec2(1.,0.)),u.x),
              mix(hash(k+vec2(0.,1.)),hash(k+vec2(1.)),u.x),u.y);
 }
 float veins(vec2 q){
   mat2 m=mat2(1.61,1.22,-1.22,1.61);
   return .53*noise(q)+.27*noise(m*q)+.13*noise(m*m*q)+.07*noise(m*m*m*q);
 }`
 const face=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader:common+`
 void main(){
   #include <logdepthbuf_fragment>
   float r=length(p),aa=max(fwidth(r),.00015);
   float rim=bounds.x,outer=bounds.y,core=bounds.z;
   float along=abs(p.x),facing=max(0.,dot(normalize(eye),normalize(N)));
   vec2 q=p.xy;
   float warp=veins(q*5.5);
   float v=veins(q*19.+warp*4.);
   float grain=noise(q*220.)-.5;
   float hot=clamp((rim-r)/(rim-outer),0.,1.);
   // A rocky mantle, with subtle concentric grain through the silicates.
   float bands=noise(vec2(r*112.+2.5*v,warp*4.))-.5;
   vec3 mantle=mix(vec3(.36,.115,.082),vec3(.94,.33,.105),hot);
   mantle+=vec3(.32,.20,.12)*(v-.5+.5*bands+.35*grain);
   mantle+=vec3(.20,.145,.052)*exp(-18.*abs(r-outer));
   mantle*=.78+.22*smoothstep(.0,.045,rim-r);
   // A brighter, marbled liquid shell with an incandescent inner edge.
   float t=clamp((outer-r)/(outer-core),0.,1.);
   float metal=veins(q*11.+vec2(v*3.,warp*4.));
   vec3 liquid=mix(vec3(.98,.44,.03),vec3(1.,.83,.24),t);
   liquid+=vec3(.16,.39,.17)*(metal-.45+.32*(v-.5)+.12*grain);
   liquid+=vec3(.14,.19,.31)*exp(-24.*abs(r-core));
   vec3 color=mix(liquid,mantle,smoothstep(outer-aa*.56,outer+aa*.56,r));
   color*=mix(.48,1.,facing)*(1.-.26*exp(-along*20.));
   color=mix(color,vec3(.93,.78,.55)+grain*.1,smoothstep(rim-aa*.5,rim+aa*.5,r));
   float id=r>rim?0.:r>outer?1.:2.;
   float edge=min(abs(r-outer),abs(r-rim));
   float selectedEdge=selected==1.?edge:abs(r-(selected==0.?rim:outer));
   if(selected<2.5){
     color*=id==selected?1.12:.79;
     color+=vec3(.44,.52,.46)*(1.-smoothstep(.25*aa,1.45*aa,selectedEdge));
   }
   color+=vec3(.14,.17,.09)*(1.-smoothstep(.0,aa,edge));
   gl_FragColor=vec4(color,1.);
 }`})
 const disk=new T.CircleGeometry(1,192,-Math.PI*.5,Math.PI)
 const right=new T.Mesh(disk,face),left=new T.Mesh(disk,face)
 const solid=new T.Mesh(new T.SphereGeometry(strata[3].radius,80,48),new T.ShaderMaterial({
  uniforms,vertexShader,fragmentShader:common+`
  void main(){
   #include <logdepthbuf_fragment>
   vec3 n=normalize(N);
   float light=.5+.5*dot(n,normalize(vec3(-.42,.65,.62)));
   float edge=1.-max(0.,dot(n,normalize(eye)));
   float textureValue=veins((p.xy+p.yz*.57)*52.);
   vec3 c=mix(vec3(.98,.49,.055),vec3(1.,.995,.8),light);
   c+=vec3(.03,.08,.20)*(textureValue-.26);
   c+=vec3(.12,.24,.3)*pow(edge,3.);
   gl_FragColor=vec4(c*(selected==3.?1.:.84),1.);
  }`
 }))
 root.add(right,left,solid)
 let lastAngle
 function display(angle,index){
  uniforms.selected.value=index
  if(angle===lastAngle)return
  lastAngle=angle
  const half=angle*Math.PI/360,offset=(angle===180?0:24)*Math.PI/180
  right.rotation.y=half+offset-Math.PI/2
  left.rotation.set(0,Math.PI/2-half+offset,Math.PI)
 }
 return {root,right,left,faces:[right,left],display}
}

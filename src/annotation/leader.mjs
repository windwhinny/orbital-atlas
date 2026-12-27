// One tightly bounded quad. Positions use logical HUD pixels, including in stereo.
export function createLeader({T,parent,quad,vertex,common}){
 const uniforms={...common,bounds:{value:new T.Vector4()},inversePanel:{value:new T.Matrix3()},
  from:{value:new T.Vector2()},to:{value:new T.Vector2()},time:{value:0},age:{value:0},kind:{value:0}}
 const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,transparent:true,depthTest:false,depthWrite:false,fragmentShader:`
  varying vec2 screenUV;
  uniform vec2 screenSize,from,to;
  uniform float time,age,kind;
  float segment(vec2 p,vec2 a,vec2 b){
   vec2 d=b-a;
   return length(p-a-d*clamp(dot(p-a,d)/max(dot(d,d),.01),0.,1.));
  }
  void main(){
   vec2 p=screenUV*screenSize;
   float r=length(p-to),pulse=fract(time*.62);
   float ring=abs(r-8.-pulse*14.);
   float aa=max(.7,fwidth(r)*.64);
   float alpha=(1.-smoothstep(3.,4.+aa,r))+.92*(1.-smoothstep(.5,1.+aa,abs(r-8.)));
   alpha+=(1.-pulse)*.63*(1.-smoothstep(.4,1.3+aa,ring));
   float halo=0.;
   if(kind<.5){
    vec2 elbow=mix(from,to,.22);elbow.y=from.y;
    vec2 d=normalize(to-elbow+vec2(.001)),n=vec2(-d.y,d.x);
    vec2 tip=to-d*14.,base=tip-d*9.;
    float line=min(segment(p,from,elbow),segment(p,elbow,tip));
    line=min(line,min(segment(p,tip,base+n*4.),segment(p,tip,base-n*4.)));
    float stroke=1.-smoothstep(.35,.9+aa,line);
    float draw=1.-smoothstep(age,age+.08,length(p-to)/max(1.,length(from-to)));
    alpha+=stroke*draw;
    halo=(1.-smoothstep(1.,3.8,line))*.56*draw;
   }
   if(alpha+halo<.003)discard;
   gl_FragColor=vec4(mix(vec3(.03,.10,.2),vec3(.74,.88,1.),min(1.,alpha)),min(1.,alpha+halo));
  }`})
 const mesh=new T.Mesh(quad,material)
 mesh.renderOrder=91;mesh.frustumCulled=false;mesh.visible=false;parent.add(mesh)
 function move(x,y,u,v,W,H,t,age,marker){
  const left=Math.min(x,u)-26,top=Math.min(y,v)-26,w=Math.abs(u-x)+52,h=Math.abs(y-v)+52
  uniforms.bounds.value.set(left,H-top-h,w,h)
  uniforms.from.value.set(x,H-y);uniforms.to.value.set(u,H-v)
  uniforms.time.value=t;uniforms.age.value=age;uniforms.kind.value=+marker
  mesh.position.set(((left+w/2)/W-.5)*2.32,(.5-(top+h/2)/H)*1.45,.0001)
  mesh.scale.set(w/W*2.32,h/H*1.45,1);mesh.visible=true
 }
 return {move,hide(){mesh.visible=false},mesh}
}

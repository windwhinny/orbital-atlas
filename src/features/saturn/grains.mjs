// Same rotating plane and scale as the resolved mesh neighbourhood.
// Only the outer annulus uses sphere impostors. Their size is measured in km.
export function grainBelt(T,uniforms,random){
 const count=98000,xyz=new Float32Array(3*count),sizes=new Float32Array(2*count)
 for(let i=0;i<count;i++){
  const r=.125+.89*random()**1.25,a=random()*Math.PI*2
  xyz[i*3]=r*Math.cos(a);xyz[i*3+1]=.009*(random()+random()-1);xyz[i*3+2]=r*Math.sin(a)
  sizes[i*2]=.0004+random()**2.9*.0024;sizes[i*2+1]=random()
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(xyz,3))
 geo.setAttribute('seed',new T.BufferAttribute(sizes,2))
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  attribute vec2 seed;
  uniform float drift,focal,lit,settled;
  uniform vec3 key;
  varying vec4 pebble;
  varying vec3 light;
  void main(){
   vec3 p=position;
   p.x=mod(p.x-1.5*drift*p.z+1.06,2.12)-1.06;
   vec4 v=modelViewMatrix*vec4(p,1.);
   float d=length(p.xz);
   float size=2021.*focal*seed.x/max(.001,-v.z);
   float vis=smoothstep(.38,1.5,size)*(1.-smoothstep(.46,.94,d))*smoothstep(.115,.174,d);
   gl_PointSize=clamp(size,1.,72.);
   gl_Position=projectionMatrix*v;
   #include <logdepthbuf_vertex>
   light=mat3(viewMatrix)*key;
   pebble=vec4(vec3(1.,.95,.89)*(.6+.4*seed.y)*(.12+.88*lit),vis*settled);
  }`,fragmentShader:`
  #include <logdepthbuf_pars_fragment>
  varying vec4 pebble;
  varying vec3 light;
  void main(){
   #include <logdepthbuf_fragment>
   vec2 p=vec2(1.,-1.)*(gl_PointCoord*2.-1.);
   float r=dot(p,p);
   if(r>=1.)discard;
   vec3 n=vec3(p,sqrt(1.-r));
   gl_FragColor=vec4(pebble.rgb*(.21+.78*max(0.,dot(n,light))),pebble.a*(1.-smoothstep(.7,1.,r)));
  }`})
 const belt=new T.Points(geo,material)
 belt.frustumCulled=false;belt.renderOrder=4
 return belt
}

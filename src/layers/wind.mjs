export function createWind({T,frame}){
 const seeds=[]
 for(let i=0;i<460;i++){
  const a=i*2.39996, radius=.15+1.72*Math.sqrt(i/460)
  const offset=Math.random()
  for(const dx of [0,.066])seeds.push(offset,a,radius,dx)
 }
 const geometry=new T.BufferGeometry()
 geometry.setAttribute('seed',new T.Float32BufferAttribute(seeds,4))
 geometry.setAttribute('position',new T.Float32BufferAttribute(new Float32Array(460*6),3))
 const uniforms={clock:{value:0},shield:{value:1}}
 const material=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   attribute vec4 seed;
   uniform float clock,shield;
   void main(){
    float x=fract(seed.x+clock)*5.4-2.7+seed.w;
    float t=min(0.,x), h=max(seed.z,shield*exp(-.5*t*t));
    vec3 p=vec3(x,sin(seed.y)*h,cos(seed.y)*h);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   void main(){
    #include <logdepthbuf_fragment>
    gl_FragColor=vec4(1.,.765,.43,.76);
   }`})
 const node=new T.LineSegments(geometry,material)
 node.frustumCulled=false
 frame.add(node)
 return {node,tick(dt,field){
  uniforms.clock.value=(uniforms.clock.value+dt*.205)%1
  uniforms.shield.value=field?1.35:1.04
 }}
}

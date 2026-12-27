import {lighting} from './shading.mjs'

// Deterministic seeds; every particle has a persistent radial destination.
// Differential mean motion creates a spiral, then collisions damp inclination.
export function debris(T,uniforms,random){
 const count=78000,seeds=new Float32Array(count*4)
 for(let i=0;i<count;i++){
  const band=random()
  seeds[4*i]=band<.13?74800+random()*17000:band<.74?92000+random()*25500:122080+random()*14700
  seeds[4*i+1]=random()*2-1
  seeds[4*i+2]=random()*2-1
  seeds[4*i+3]=random()
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.BufferAttribute(new Float32Array(count*3),3))
 geo.setAttribute('seed',new T.BufferAttribute(seeds,4))
 const points=new T.Points(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   attribute vec4 seed;
   uniform float flow,phase,spread,tearing,debrisAmount,radius,shear,settled,focal;
   varying vec4 tint;
   `+lighting.replace('uniform float settled,spin;','uniform float spin;')+`
   void main(){
    // Stagger the dust release along the two lobes of the disintegrating body.
    float age=flow-(9.1+seed.w*7.9);
    float release=smoothstep(0.,2.8,age);
    float k=clamp(spread*(1.+.15*seed.y*(1.-spread))*release,0.,1.);
    float r=mix(radius+sign(seed.y)*(460.+abs(seed.y)*400.+max(age,0.)*175.)*tearing,seed.x,k);
    float rate=pow(128400./seed.x,1.5)-1.;
    float a=phase+rate*shear*release+seed.z*(.003+.19*k+3.14*settled);
    float y=(seed.w-.5)*2.*(550.+4600.*sin(k*3.14159))*(1.-settled);
    vec3 p=vec3(r*sin(a),y,r*cos(a));
    vec4 view=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*view;
    #include <logdepthbuf_vertex>
    float lum=.45+.54*seed.w;
    gl_PointSize=clamp((.75+seed.w*1.95)*sqrt(300000./max(20.,-view.z))*focal,1.,5.);
    float vis=smoothstep(1.,1200.,-view.z);
    tint=vec4(vec3(1.,.931,.816)*lum*(.105+.93*sunlight(p)),vis*debrisAmount*release*(1.-settled)*(.18+.4*seed.w));
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec4 tint;
   void main(){
    #include <logdepthbuf_fragment>
    vec2 q=gl_PointCoord-.5;
    gl_FragColor=vec4(tint.rgb,tint.a*(1.-smoothstep(.07,.25,dot(q,q))));
   }`}))
 points.frustumCulled=false;points.renderOrder=3
 return points
}

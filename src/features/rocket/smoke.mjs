import {assembly} from './geometry.mjs'
import {ramp} from '../../motion/launch.mjs'

// Billboard particles are expanded and animated in a single GPU draw.
export function smoke(T,parent){
 const root=assembly(T,parent)
 const geo=new T.InstancedBufferGeometry(),plane=new T.PlaneGeometry()
 geo.setIndex(plane.index);geo.setAttribute('position',plane.attributes.position)
 const count=155,seeds=new Float32Array(count*3)
 for(let i=0;i<seeds.length;i++)seeds[i]=(i*.31415927+i*i*.1973)%1
 geo.setAttribute('seed',new T.InstancedBufferAttribute(seeds,3));geo.instanceCount=count
 const uniforms={time:{value:0},alpha:{value:1},water:{value:0}}
 const mesh=new T.Mesh(geo,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
 vertexShader:`
 #include <common>
 #include <logdepthbuf_pars_vertex>
 attribute vec3 seed;uniform float time,water;
 varying vec2 q;varying float light,life;
 void main(){
  q=position.xy*2.;
  float a=seed.y*6.283,age=fract(time*.24+seed.x);
  float d=age*(18.+seed.z*27.);
  float h=3.+age*age*(4.+seed.x*18.)+water*sin(age*3.14)*21.;
  vec4 p=modelViewMatrix*vec4(d*cos(a),h,d*sin(a)*.65,1.);
  p.xy+=position.xy*.001*(5.+age*22.)*(1.-water*.45);
  life=(1.-smoothstep(.55,1.,age))*step(age,time*.24);
  light=seed.z;
  gl_Position=projectionMatrix*p;
  #include <logdepthbuf_vertex>
 }`,
 fragmentShader:`
 #include <logdepthbuf_pars_fragment>
 varying vec2 q;varying float light,life;
 uniform float alpha,water;
 void main(){
  #include <logdepthbuf_fragment>
  float f=length(q)+.08*sin(q.x*14.)*cos(q.y*12.);
  vec3 c=mix(vec3(.51,.57,.65),vec3(1.,.98,.96),.42+.32*q.y+.29*light+water*.28);
  gl_FragColor=vec4(c,alpha*life*(1.-smoothstep(.24,1.,f))*.85);
 }`}))
 mesh.frustumCulled=false;mesh.renderOrder=4;root.add(mesh)
 return {root,update(p){
  const water=p.splash>0,t=water?(p.t-549):p.elapsed
  uniforms.time.value=t;uniforms.water.value=+water
  uniforms.alpha.value=water?1-ramp(t,1,5):1-ramp(t,3,8)
  root.visible=t>0&&uniforms.alpha.value>0
 }}
}

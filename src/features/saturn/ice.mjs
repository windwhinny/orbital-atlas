import {surface,fracture,peel} from './fracture.mjs'
import {grainBelt} from './grains.mjs'
export function createIce(T,uniforms,stream){
 const local=new T.Group(),light={value:new T.Vector3()},lit={value:1}
 const mat=new T.ShaderMaterial({uniforms:{...uniforms,key:light,lit,drift:{value:0},},vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float flow,drift;
  uniform float focal,settled;
  #ifdef PLATE
   attribute vec3 centre;
   attribute vec2 release;
  #endif
  `+peel+`
  varying vec3 face,rock,direction;
  varying float shade;
  void main(){
   vec4 pos=vec4(position,1.);
   vec3 n=normal;
   shade=1.;
   #ifdef PLATE
    float age=max(0.,flow-release.x);
    vec3 start=tidal(centre,min(flow,release.x));
    float split=smoothstep(0.,2.,age);
    mat3 tumble=spinPiece((release.y-.46)*age*split*1.5);
    vec3 fragment=tidal(position-centre,min(flow,release.x));
    pos.xyz=start+escapePath(start,age,release.y)+tumble*fragment*(1.-.58*split)*(1.-smoothstep(3.,7.,age));
    shade=.91+.09*release.y;
    // Keep the intact exterior smooth, exposing sharp edges as it splits.
    if(dot(normal,normalize(position))>.64)n=mix(normalize(position),n,.26+.74*split);
    n=tumble*n;
   #endif
   #ifdef USE_INSTANCING
    vec3 home=instanceMatrix[3].xyz;
    float seed=fract(home.x*4189.);
    shade=.63+.41*seed;
    mat3 tumble=spinPiece(flow*(seed-.51));
    vec3 offset=mat3(instanceMatrix)*(tumble*position);
    vec3 center=home;
    float factor=1.;
    #ifdef SPALL
     float start=8.4+3.1*(1.-abs(normalize(home).z))+5.9*(1.-length(home))+.95*seed;
     float age=max(0.,flow-start);
     center=tidal(home,start);
     center+=escapePath(center,age,seed)+normalize(home)*age*110.;
     factor=smoothstep(0.,.45,age)*(1.-smoothstep(3.,6.,age));
    #else
     center.x=mod(home.x-1.5*drift*home.z+.19,.38)-.19;
     float d=length(center.xz);
     vec3 eyeCenter=(modelViewMatrix*vec4(center,1.)).xyz;
     float pixels=length(instanceMatrix[0].xyz)*2021.*focal/max(.0001,-eyeCenter.z);
     float clearance=smoothstep(.001,.012,-eyeCenter.z);
     factor=clearance*smoothstep(.45,1.6,pixels)*smoothstep(.020,.032,d)*(1.-smoothstep(.128,.18,d))*settled;
    #endif
    pos.xyz=center+offset*factor;
    n=mat3(instanceMatrix)*tumble*n;
   #endif
   vec4 mv=modelViewMatrix*pos;
   rock=position;direction=-mv.xyz;
   face=normalize(normalMatrix*n);
   gl_Position=projectionMatrix*mv;
   #include <logdepthbuf_vertex>
  }`,fragmentShader:`
  #include <logdepthbuf_pars_fragment>
  varying vec3 face,rock,direction;
  varying float shade;
  uniform vec3 key;
  uniform float lit,tearing;
  uniform sampler2D grain;
  float stone(vec3 p){
   vec2 uv=p.xy+floor(p.z)*vec2(41.,17.);
   return mix(texture2D(grain,uv/256.).r,texture2D(grain,(uv+vec2(41.,17.))/256.).r,fract(p.z));
  }
  void main(){
   #include <logdepthbuf_fragment>
   vec3 q=rock*3.;
   float rough=.37*stone(q)+.29*stone(q*2.6)+.17*stone(q*6.)+.11*stone(q*18.)+.06*stone(q*67.);
   float fracture=abs(sin(rock.x*10.+rock.z*4.+rough*18.));
   float line=1.-smoothstep(.025,.14,fracture);
   float albedo=clamp(.48+(rough-.5)*2.6-.115*line,.0,1.);
   vec3 ice=mix(vec3(.27,.235,.209),vec3(.99,.985,1.),albedo);
   vec3 n=normalize(face),v=normalize(direction);
   vec3 sun=mat3(viewMatrix)*key;
   float l=max(0.,dot(n,sun));
   float frost=pow(max(0.,dot(n,normalize(v+sun))),14.);
   vec3 color=ice*(vec3(.215,.248,.295)+vec3(1.,.94,.84)*lit*pow(l,.76))+.19*lit*frost;
   color+=vec3(.1,.13,.18)*pow(1.-max(0.,dot(n,v)),3.);
   gl_FragColor=vec4(color*shade,1.);
  }`})
 const core=new T.Mesh(surface(T,17),mat)
 local.add(core)
 let field,chunks,slabs,belt
 function breakApart(){
  slabs=fracture(T,mat,stream(671));local.add(slabs)
  const random=stream(221),count=3900,pose=new T.Object3D()
  const spall=new T.ShaderMaterial({uniforms:mat.uniforms,defines:{SPALL:1},vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader})
  chunks=new T.InstancedMesh(surface(T,0),spall,count)
  for(let i=0;i<count;i++){
   const a=random()*Math.PI*2,b=random()*2-1,d=Math.sqrt(1-b*b)
   pose.position.set(d*Math.cos(a),d*Math.sin(a),b).multiplyScalar(.23+.77*random())
   pose.rotation.set(random()*6,random()*6,random()*6)
   const size=3+random()**3*33
   pose.scale.set(size,.85*size,1.12*size)
   pose.updateMatrix();chunks.setMatrixAt(i,pose.matrix)
  }
  chunks.frustumCulled=false;local.add(chunks)
 }
 function populate(){
  const random=stream(364),count=13500,pose=new T.Object3D()
  field=new T.InstancedMesh(surface(T,1),mat,count)
  for(let i=0;i<count;i++){
   const size=.00014+.00236*random()**3.2
   pose.position.set(.38*(random()-.5),.008*(random()+random()-1),.38*(random()-.5))
   pose.rotation.set(random()*6,random()*6,random()*6)
   pose.scale.set(size,size*(.6+.40*random()),size*(.68+.5*random()))
   pose.updateMatrix();field.setMatrixAt(i,pose.matrix)
  }
  field.frustumCulled=false;local.add(field)
  belt=grainBelt(T,mat.uniforms,stream(733));local.add(belt)
 }
 return {local,core,update(p,flow){
  const f=p.state,k=f.focusSize
  mat.uniforms.drift.value=p.state.drift
  local.position.copy(p.anchor);local.quaternion.copy(p.rotation)
  light.value.copy(p.light).applyQuaternion(p.rotation)
  const x=f.radius*Math.sin(f.phase),z=f.radius*Math.cos(f.phase),s=p.light
  const d=Math.max(0,-(x*s.x+z*s.z)/(1+.229*s.y*s.y))
  lit.value=.06+.94*T.MathUtils.smoothstep(Math.hypot(x+d*s.x,d*s.y*1.109,z+d*s.z),59960,60570)
  const breaking=flow<26
  if(breaking&&!chunks)breakApart()
  if(chunks){
   chunks.visible=breaking&&flow>8
   slabs.visible=breaking
   slabs.rotation.y=chunks.rotation.y=f.phase
  }
  const stretch=1+.72*T.MathUtils.smoothstep(flow,6.4,14)*(1-T.MathUtils.smoothstep(flow,17,22))
  core.rotation.set(.12*flow,f.phase,.25,'YXZ')
  const r=Math.min(k,136)
  core.scale.set(r,r*.87,r*stretch)
  const resolved=p.anchor.length()<18*uniforms.focal.value&&f.settle>0
  if(resolved&&!field)populate()
  if(field){
   field.visible=belt.visible=resolved
   field.rotation.y=belt.rotation.y=f.phase
  }
 }}
}

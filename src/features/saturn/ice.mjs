// Meshes are authored in km around the tracked body's own floating origin.
// Individual facets, rotating debris and their normals are three-dimensional.
function surface(T,detail){
 const geo=new T.IcosahedronGeometry(1,detail),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const d=1+.095*Math.sin(5*x+y)*Math.cos(6*z-y)+.064*Math.sin(7*y-4*z)+
   .041*Math.cos(x*13+z*12)*Math.cos(y*17)+.024*Math.sin(x*23-y*17+z*31)*Math.cos(x*9+z*14)
  p.setXYZ(i,x*d,y*d,z*d)
 }
 geo.computeVertexNormals()
 return geo
}
export function createIce(T,uniforms,stream){
 const local=new T.Group(),light={value:new T.Vector3()},lit={value:1}
 const mat=new T.ShaderMaterial({uniforms:{...uniforms,key:light,lit,drift:{value:0},stretch:{value:new T.Vector3()}},vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  uniform float flow,drift;
  uniform vec3 stretch;
  varying vec3 face,rock,direction;
  varying float shade;
  void main(){
   vec4 pos=vec4(position,1.);
   vec3 n=normal;
   shade=1.;
   #ifdef USE_INSTANCING
    shade=.54+.5*fract(instanceMatrix[3].x*4189.);
    float a=flow*(shade-.7),c=cos(a),s=sin(a);
    mat2 turn=mat2(c,-s,s,c);
    pos.xy=turn*pos.xy;n.xy=turn*n.xy;
    bool shards=length(instanceMatrix[3].xyz)>10.;
    if(shards){
     pos.xyz*=smoothstep(10.,13.,flow)*(1.-smoothstep(13.,20.,flow));
    }
    pos=instanceMatrix*pos;
    if(shards){
     vec3 center=instanceMatrix[3].xyz*stretch;
     vec3 mvCenter=(modelViewMatrix*vec4(center,1.)).xyz;
     // Cull chunks crossing the near plane or obscuring the tracked core.
     float clearance=smoothstep(110.,540.,-mvCenter.z);
     if(mvCenter.z>modelViewMatrix[3].z)clearance*=smoothstep(.18,.37,length(mvCenter.xy)/max(1.,-mvCenter.z));
     pos.xyz=center+(pos.xyz-instanceMatrix[3].xyz)*clearance;
    }
    if(!shards){
     // First-order Keplerian shear in the co-rotating local patch.
     float tangent=instanceMatrix[3].x-1.5*drift*instanceMatrix[3].z;
     pos.x+=mod(tangent+2.5,5.)-2.5-instanceMatrix[3].x;
    }
    n=mat3(instanceMatrix)*n;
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
   vec3 color=ice*(vec3(.155,.187,.241)+vec3(1.,.94,.84)*lit*pow(l,.76))+.19*lit*frost;
   color+=vec3(.1,.13,.18)*pow(1.-max(0.,dot(n,v)),3.);
   gl_FragColor=vec4(color*shade,1.);
  }`})
 const core=new T.Mesh(surface(T,17),mat)
 local.add(core)
 let field,chunks
 function breakApart(){
  const random=stream(221),count=190,pose=new T.Object3D()
  chunks=new T.InstancedMesh(surface(T,2),mat,count)
  for(let i=0;i<count;i++){
   const a=random()*Math.PI*2,b=random()*2-1,d=Math.sqrt(1-b*b)
   const radius=420+random()*435
   pose.position.set(d*Math.cos(a),d*Math.sin(a),b).multiplyScalar(radius)
   pose.rotation.set(random()*6,random()*6,random()*6)
   const size=35+random()**2*140
   pose.scale.set(size,.85*size,1.12*size)
   pose.updateMatrix();chunks.setMatrixAt(i,pose.matrix)
  }
  chunks.frustumCulled=false;local.add(chunks)
 }
 function populate(){
  const random=stream(364),count=4700,pose=new T.Object3D()
  field=new T.InstancedMesh(surface(T,1),mat,count)
  for(let i=0;i<count;i++){
   const d=.092+2.4*random()**1.68,a=random()*Math.PI*2
   const size=.00018+.00255*random()**3
   pose.position.set(d*Math.sin(a),.009*(random()+random()-1),d*Math.cos(a))
   pose.rotation.set(random()*6,random()*6,random()*6)
   pose.scale.set(size,size*(.5+.47*random()),size*(.64+.59*random()))
   pose.updateMatrix();field.setMatrixAt(i,pose.matrix)
  }
  field.frustumCulled=false;local.add(field)
 }
 return {local,core,update(p,flow){
  const f=p.state,k=f.focusSize
  mat.uniforms.drift.value=p.state.drift
  local.position.copy(p.anchor);local.quaternion.copy(p.rotation)
  light.value.copy(p.light).applyQuaternion(p.rotation)
  const x=f.radius*Math.sin(f.phase),z=f.radius*Math.cos(f.phase),s=p.light
  const d=Math.max(0,-(x*s.x+z*s.z)/(1+.229*s.y*s.y))
  lit.value=.06+.94*T.MathUtils.smoothstep(Math.hypot(x+d*s.x,d*s.y*1.109,z+d*s.z),59960,60570)
  const stretch=1+f.tearing*1.8*(1-T.MathUtils.smoothstep(flow,14,18))
  const breaking=flow>10&&flow<20
  if(breaking&&!chunks)breakApart()
  if(chunks){
   chunks.visible=breaking
   if(breaking){
    const u=T.MathUtils.smoothstep(flow,10,20)
    mat.uniforms.stretch.value.set(.65+u*4,.68+u*.5,.82+u*5)
    chunks.rotation.y=f.phase+u*.74
   }
  }
  core.rotation.set(.14+flow*.09,f.phase+.08*Math.sin(flow),.22,'YXZ')
  core.scale.set(k,k*(.74+.19*T.MathUtils.smoothstep(k,.02,.14)),k*stretch)
  const near=p.anchor.length()<6&&k<.016
  if(near&&!field)populate()
  if(field){
   field.visible=near
   field.rotation.y=f.phase
  }
 }}
}

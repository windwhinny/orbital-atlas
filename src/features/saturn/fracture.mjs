// Each plate occupies a real volume of the parent body. Neighbouring plates
// share their outer vertices until their individual release times.
function displacement(x,y,z){
 return 1+.095*Math.sin(5*x+y)*Math.cos(6*z-y)+.064*Math.sin(7*y-4*z)+
  .041*Math.cos(x*13+z*12)*Math.cos(y*17)+.024*Math.sin(x*23-y*17+z*31)*Math.cos(x*9+z*14)
}
export function surface(T,detail){
 const geo=new T.IcosahedronGeometry(1,detail),p=geo.attributes.position
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
  const d=displacement(x,y,z)
  p.setXYZ(i,x*d,y*d,z*d)
 }
 geo.computeVertexNormals()
 return geo
}
export function fracture(T,mat,random){
 const coords=[],centers=[],times=[]
 const radii=[1,.78,.54,.33,.16]
 for(let layer=0;layer<radii.length-1;layer++){
  const shell=surface(T,6-layer),v=shell.attributes.position
  for(let i=0;i<v.count;i+=3){
   const vertices=[],mean=new T.Vector3()
   for(let j=0;j<3;j++){
    const a=new T.Vector3().fromBufferAttribute(v,i+j)
    vertices[j]=a.clone().multiplyScalar(radii[layer])
    vertices[j+3]=a.clone().multiplyScalar(radii[layer+1])
    mean.add(vertices[j]).add(vertices[j+3])
   }
   mean.divideScalar(6)
   const axial=Math.abs(mean.x)/mean.length()
   const seed=random(),release=8.1+layer*1.85+3.12*(1-axial)+seed*1.14
   for(const k of [0,1,2,5,4,3,0,3,1,1,3,4,1,4,2,2,4,5,2,5,0,0,5,3]){
    const p=vertices[k]
    coords.push(p.x,p.y,p.z);centers.push(mean.x,mean.y,mean.z);times.push(release,seed)
   }
  }
  shell.dispose()
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3))
 geo.setAttribute('centre',new T.Float32BufferAttribute(centers,3))
 geo.setAttribute('release',new T.Float32BufferAttribute(times,2))
 geo.computeVertexNormals()
 const material=new T.ShaderMaterial({vertexShader:mat.vertexShader,fragmentShader:mat.fragmentShader,
  uniforms:mat.uniforms,defines:{PLATE:1}})
 const slabs=new T.Mesh(geo,material)
 slabs.frustumCulled=false
 return slabs
}
// Co-rotating frame: +X follows increasing phase, +Y is the pole, +Z points
// away from Saturn. Both the large plates and the dust enter the same stream.
// Return arc length, height and radial offset in km before bending the path.
export const streamPath=`
 vec3 streamOffset(vec3 origin,float age,float seed){
  float side=sign(origin.x);
  float flight=age*age*(86.+seed*92.);
  float freed=smoothstep(0.,2.4,age);
  float lead=side*(flight+abs(origin.x)*age*.23);
  float across=origin.z*(1.-.45*freed)-.045*lead;
  return vec3(origin.x+lead,origin.y*(1.-.36*freed),across);
 }
`
export const peel=streamPath+`
 vec3 tidal(vec3 p,float t){
  float shear=smoothstep(6.4,14.,t);
  return p*vec3(1.+.92*shear,.92-.29*shear,1.-.34*shear)*805.;
 }
 vec3 escapePath(vec3 origin,float age,float seed,float radius){
  vec3 q=streamOffset(origin,age,seed);
  // Rotate the released fragment around Saturn, retaining the exact initial
  // position at age zero. Half-angle form avoids subtracting two large radii.
  float a=(q.x-origin.x)/radius;
  float h=sin(.5*a),s=sin(a),r=radius+q.z;
  return vec3(origin.x*(1.-2.*h*h)+r*s,q.y,q.z-2.*r*h*h-origin.x*s);
 }
 mat3 spinPiece(float a){
  float c=cos(a),s=sin(a),u=sin(a*.71),v=cos(a*.71);
  return mat3(c,s,0.,-s*v,c*v,u,s*u,-c*u,v);
 }
`

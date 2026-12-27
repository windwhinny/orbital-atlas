// Local coordinates are Earth radii. -X points to the centre of the Sun.
// Rays end at the first intersection with the lit surface, never inside Earth.
export function createSolarRays({T,frame,RE,RS,AU}){
 const node=new T.Group(),source=new T.Vector3(-AU/RE,0,0)
 const points=[],along=[],tips=new T.InstancedMesh(
  new T.ConeGeometry(.018,.078,10),new T.MeshBasicMaterial({color:0xffdc95}),5)
 const head=new T.Object3D(),up=new T.Vector3(0,1,0),p=new T.Vector3()
 for(let i=-2;i<=2;i++){
  const y=i*.46
  const end=new T.Vector3(-Math.sqrt(1-y*y),y,0)
  const dir=source.clone().sub(end).normalize()
  const length=source.distanceTo(end)-RS/RE
  // Subdivision keeps logarithmic depth interpolation stable over 1 AU.
  for(let k=0;k<80;k++)for(const s of [k,k+1]){
   const d=Math.expm1(Math.log1p(length)*s/80)
   p.copy(end).addScaledVector(dir,d)
   points.push(p.x,p.y,p.z);along.push(Math.log1p(d))
  }
  head.position.copy(end).addScaledVector(dir,.42)
  head.quaternion.setFromUnitVectors(up,dir.negate());head.updateMatrix()
  tips.setMatrixAt(i+2,head.matrix)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('rangeLog',new T.Float32BufferAttribute(along,1))
 const phase={value:0}
 const material=new T.ShaderMaterial({uniforms:{phase},depthWrite:false,transparent:true,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   attribute float rangeLog;
   varying float distanceLog;
   void main(){
    distanceLog=rangeLog;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   uniform float phase;
   varying float distanceLog;
   void main(){
    #include <logdepthbuf_fragment>
    float pulse=pow(.5+.5*cos(6.2831853*(distanceLog*1.25+phase)),10.);
    gl_FragColor=vec4(1.,.81+.15*pulse,.46+.24*pulse,.46+.53*pulse);
   }`})
 node.add(new T.LineSegments(geo,material),tips)
 frame.add(node)
 const inverse=new T.Quaternion(),x=new T.Vector3(),y=new T.Vector3(),z=new T.Vector3(),basis=new T.Matrix4()
 function sync(sun,dt){
  inverse.copy(frame.quaternion).invert()
  x.copy(sun).negate()
  z.crossVectors(x,up)
  if(z.lengthSq()<.00001)z.set(0,0,1)
  z.normalize();y.crossVectors(z,x).normalize()
  node.quaternion.setFromRotationMatrix(basis.makeBasis(x,y,z)).premultiply(inverse)
  phase.value=(phase.value+dt*.63)%1
 }
 return {node,sync}
}

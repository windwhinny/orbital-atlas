// Local -X points at the Sun, local +Z is ecliptic north. Each ray has a
// physical source on the photosphere, and the near family ends on Earth.
export function createSolarRays({T,frame,scene,RE,RS,AU}){
 const node=new T.Group(),source=new T.Vector3(-AU/RE,0,0)
 const count=17,segments=80,turn=Math.PI*(3-Math.sqrt(5))
 const points=[],along=[],tips=new T.InstancedMesh(
  new T.ConeGeometry(.014,.059,9),new T.MeshBasicMaterial({color:0xffdb94,transparent:true,opacity:.86}),count)
 const head=new T.Object3D(),up=new T.Vector3(0,1,0),p=new T.Vector3()
 for(let i=0;i<count;i++){
  // Equal projected areas on the illuminated disk, with no preferred meridian.
  const r=Math.sqrt(i/(count-.4)),a=i*turn
  const end=new T.Vector3(-Math.sqrt(1-r*r),r*Math.cos(a),r*Math.sin(a))
  const dir=source.clone().sub(end).normalize()
  const length=source.distanceTo(end)-RS/RE
  for(let k=0;k<segments;k++)for(const s of [k,k+1]){
   const d=Math.expm1(Math.log1p(length)*s/segments)
   p.copy(end).addScaledVector(dir,d)
   points.push(p.x,p.y,p.z);along.push(Math.log1p(d))
  }
  head.position.copy(end).addScaledVector(dir,.42+.27*(i%3))
  head.quaternion.setFromUnitVectors(up,dir.negate());head.updateMatrix()
  tips.setMatrixAt(i,head.matrix)
 }
 const radius={value:RS/AU},phase={value:0},span={value:1},wide={value:0}
 function bundle(xyz,progress,solar){
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('rangeLog',new T.Float32BufferAttribute(progress,1))
  const material=new T.ShaderMaterial({uniforms:{phase,span,wide,radius},defines:{RADIAL:solar?1:0},
   depthWrite:false,transparent:true,
   vertexShader:`
    #include <common>
    #include <logdepthbuf_pars_vertex>
    attribute float rangeLog;
    uniform float span,radius;
    varying float travel;
    void main(){
     travel=rangeLog;
     vec3 pt=position;
     #if RADIAL == 1
      pt*=mix(radius,span,rangeLog);
     #endif
     gl_Position=projectionMatrix*modelViewMatrix*vec4(pt,1.);
     #include <logdepthbuf_vertex>
    }`,
   fragmentShader:`
    #include <logdepthbuf_pars_fragment>
    uniform float phase,wide;
    varying float travel;
    void main(){
     #include <logdepthbuf_fragment>
     #if RADIAL == 1
      float t=travel*2.4-phase;
      float fade=(1.-smoothstep(.62,1.,travel))*smoothstep(.015,.19,travel);
      float base=mix(.075,.30,wide)*fade;
     #else
      float t=travel*1.25+phase;
      float base=mix(.34,.095,smoothstep(1.,5.,travel))*(1.-wide);
     #endif
     float pulse=pow(.5+.5*cos(6.2831853*t),13.);
     gl_FragColor=vec4(1.,.81+.15*pulse,.49+.24*pulse,base*(1.+1.6*pulse));
    }`})
  return new T.LineSegments(geo,material)
 }
 node.add(bundle(points,along,false),tips)
 frame.add(node)
 // A separate, sparse sample over 4π steradians makes emission away from
 // Earth visible too. Fade the illustrative paths before they fill the sky.
 const directions=[],travel=[],samples=61
 for(let i=0;i<samples;i++){
  const z=1-2*(i+.5)/samples,r=Math.sqrt(1-z*z),a=i*turn
  for(let k=0;k<16;k++)for(const j of [k,k+1]){
   directions.push(r*Math.cos(a),r*Math.sin(a),z)
   travel.push(j/16)
  }
 }
 const halo=bundle(directions,travel,true)
 halo.frustumCulled=false;halo.scale.setScalar(AU);halo.visible=false
 scene.add(halo)
 const north=new T.Vector3(0,0,1),inverse=new T.Quaternion(),halfTurn=new T.Quaternion().setFromAxisAngle(north,Math.PI)
 function sync(observer,sunPosition,dt,wideMix,longitude){
  // Keep the distribution in the orbital frame while the user orbits the globe.
  // An arrowhead can fill the viewport while flying past it in low orbit.
  tips.material.opacity=.86*T.MathUtils.smoothstep(frame.position.length()/RE,1.35,2.75)
  inverse.copy(frame.quaternion).invert()
  node.quaternion.copy(inverse).multiply(observer).multiply(halfTurn)
  if(halo.visible){
   halo.position.copy(sunPosition)
   halo.quaternion.copy(observer).multiply(inverse.setFromAxisAngle(north,-longitude))
   span.value=.16+wideMix*1.19
   wide.value=wideMix
  }
  phase.value=(phase.value+dt*.65)%1
 }
 return {node,halo,sync,count,segments,samples}
}

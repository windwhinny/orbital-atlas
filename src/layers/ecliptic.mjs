import {t,textAtlas} from '../i18n/locale.js'
import {inkMap,mapText,guideMaterial} from '../rendering/style.mjs'
// The observer's geocentric basis maps +X to the Sun and +Z to ecliptic north.
// All orbital positions are in km. Only the teaching glyphs use view-dependent lengths.
export function createEcliptic({T,scene,RE,AU,obliquity}){
 const V=T.Vector3,root=new T.Group(),diagram=new T.Group()
 root.add(diagram);scene.add(root);root.visible=false
 const {orbit:blue,normal:mint,angle:gold}=inkMap
 const up=new V(0,1,0),normal=new V(0,0,1)
 function stroke(parent,points,color,opacity=1,depthTest=false,dash=false){
  const options={color,transparent:true,opacity,depthWrite:false,depthTest}
  const material=dash?guideMaterial(T,'normal',{opacity,depthTest}):new T.LineBasicMaterial(options)
  const mesh=new T.Line(new T.BufferGeometry().setFromPoints(points),material)
  if(dash)mesh.computeLineDistances()
  mesh.renderOrder=depthTest?2:7
  parent.add(mesh)
  return mesh
 }
 // Stable near the origin: 1-cos(t) would lose precision at this scale.
 const circle=t=>new V(2*AU*Math.sin(t/2)**2,-AU*Math.sin(t),0)
 const route=[]
 for(let k=-384;k<=384;k++)route.push(circle(Math.PI*Math.sign(k)*(Math.abs(k)/384)**3))
 const track=stroke(root,route,blue,.92,true)
 const plane=referenceGrid(T)
 const {overview,highlightOrbit}=plane.material.uniforms
 plane.renderOrder=1;root.add(plane)
 const length=1.15
 const vertical=stroke(diagram,[new V(0,0,-length),new V(0,0,length)],mint,1,false,true)
 // In an oblique view the far-side orbit remains hidden beyond the surface.
 // Restore only the occluded portion of the local path, never the distant arc.
 const localRoute=route.filter(point=>point.lengthSq()<(.035*AU)**2)
 const underlay=stroke(track,localRoute,blue,.92,true)
 underlay.material.depthFunc=T.GreaterDepth
 underlay.renderOrder=6
 // Reveal the true arc inside the globe. Its endpoints meet the surface,
 // and the midpoint is exactly the geocentre. Never disable depth for the far orbit.
 const crossingAngle=2*Math.asin(RE/(2*AU))
 const innerArc=Array.from({length:33},(_,i)=>circle((i-16)*crossingAngle/16))
 const crossing=new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(innerArc),32,.0055*RE,8,false),
  new T.MeshBasicMaterial({color:blue,transparent:true,opacity:.96,depthTest:false,depthWrite:false}))
 crossing.renderOrder=7;root.add(crossing)

 // At t=0 the orbit derivative is (0,-AU,0). The marker is rigid in the
 // orbital YZ plane, with its origin at Earth. No screen-facing transform.
 const tangent=new V(0,-1,0),elbow=tangent.clone().add(normal)
 const corner=new T.Group();diagram.add(corner)
 const cornerInk=new T.MeshBasicMaterial({color:inkMap.normal,transparent:true,depthTest:false,depthWrite:false})
 const legGeometry=new T.CylinderGeometry(.032,.032,1,10)
 function leg(start,end){
  const segment=new T.Mesh(legGeometry,cornerInk)
  segment.position.lerpVectors(start,end,.5)
  segment.quaternion.setFromUnitVectors(up,end.clone().sub(start))
  segment.renderOrder=10;corner.add(segment)
  return segment
 }
 const alongNormal=leg(tangent,elbow),alongTangent=leg(normal,elbow)
 const joint=new T.Mesh(new T.SphereGeometry(.033,10,8),cornerInk)
 joint.position.copy(elbow);joint.renderOrder=10;corner.add(joint)
 const centre=new T.Mesh(new T.SphereGeometry(.076,16,12),cornerInk)
 centre.renderOrder=11;corner.add(centre)
 // Solid short section prevents the dashed normal ending in a gap at the corner.
 const base=stroke(corner,[new V(),normal],mint)
 const foot=stroke(corner,[new V(),tangent],blue)
 const labelAnchor=new T.Object3D()
 labelAnchor.position.copy(elbow);corner.add(labelAnchor)
 const axisArc=stroke(diagram,Array.from({length:33},()=>new V()),gold)
 axisArc.frustumCulled=false
 const planeMat=new T.MeshBasicMaterial({color:blue,transparent:true,opacity:.93,depthWrite:false})
 const arrows=[]
 for(const side of [-1,1]){
  const tip=new T.Mesh(new T.ConeGeometry(1,1,12),planeMat)
  tip.userData.side=side;root.add(tip);arrows.push(tip)
 }
 function tag(str,color,width){
  const c=document.createElement('canvas')
  c.width=width*3;c.height=84
  const g=c.getContext('2d')
  g.scale(3,3)
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  textAtlas(map,()=>{
   g.clearRect(0,0,width,28)
   mapText(g,t(str),width/2,14,color)
  })
  const s=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false}))
  s.renderOrder=12;s.userData.width=width;scene.add(s)
  return s
 }
 const nameN=tag('黄道面垂线',mint,140),angle=tag('90°',mint,44)
 const nameP=tag('黄道面',blue,78),nameO=tag('公转轨道',blue,84)
 const nameA=tag('地轴  '+obliquity+'°',inkMap.axis,108)
 const tags=[nameN,angle,nameP,nameO,nameA]
 const n=new V(),pole=new V(),u=new V(),w=new V(),p=new V(),inv=new T.Quaternion()
 const direction=new V(),z=new V(0,0,1),previous=new V()
 function text(sprite,pos,dx=0,dy=0){
  const size=-pos.z*.00099
  sprite.visible=size>0
  sprite.position.copy(pos);sprite.position.x+=size*dx;sprite.position.y+=size*dy
  sprite.scale.set(size*sprite.userData.width,size*28,1)
 }
 let lastScale=0
 const candidate=new V(),best=new V()
 const candidates=Array.from({length:56},(_,i)=>circle((i<28?-1:1)*(1.04+i%28*.22)*RE/AU))
 function labelOrbit(center,observer){
  // Pick a point ON the orbit outside the projected globe. Looking along
  // the tangent can hide the entire local segment behind Earth's limb.
  let score=Infinity
  const safeRadius=RE/Math.sqrt(center.lengthSq()-RE*RE)+.035
  for(const sample of candidates){
    candidate.copy(sample).applyQuaternion(observer).add(center)
    if(candidate.z>=-.2*RE)continue
    const x=candidate.x/-candidate.z,y=candidate.y/-candidate.z
    const distance=Math.hypot(x,y-.075)
    if(distance<safeRadius||Math.abs(y)>.32||Math.abs(x)>.48)continue
    const weight=Math.abs(distance-.36)+Math.max(0,x)+Math.abs(y)*.18
    if(weight<score){score=weight;best.copy(candidate)}
  }
  if(score<Infinity)text(nameO,best,0,22)
 }
 function sync(enabled,far,observer,earth,axis,longitude,calendarVisible,flags){
  root.visible=enabled
  for(const tag of tags)tag.visible=false
  if(!enabled)return
  root.position.copy(earth.position);root.quaternion.copy(observer)
  const scale=Math.max(RE,-.104*earth.position.z)
  diagram.scale.setScalar(scale)
  const {axis:showAxis,ecliptic,solarOrbit}=flags
  overview.value=far
  highlightOrbit.value=+solarOrbit
  plane.visible=ecliptic||solarOrbit&&far>.97
  plane.material.uniforms.showGrid.value=+ecliptic
  vertical.visible=ecliptic
  axisArc.visible=showAxis&&ecliptic
  corner.visible=ecliptic&&solarOrbit
  for(const tip of arrows)tip.visible=solarOrbit
  crossing.visible=track.visible=solarOrbit&&far<1
  track.material.opacity=.92*(1-T.MathUtils.smoothstep(far,.97,1))
  plane.position.x=far*AU
  plane.rotation.z=-longitude
  plane.scale.setScalar(T.MathUtils.lerp(scale*2.14,1.29*AU,far))
  if(scale!==lastScale){
   lastScale=scale
   for(const tip of arrows){
    const t=tip.userData.side*T.MathUtils.lerp(1.47*scale/AU,1.24,far)
    tip.position.copy(circle(t))
    tip.quaternion.setFromUnitVectors(up,direction.set(Math.sin(t),-Math.cos(t),0))
    tip.scale.set(.021*scale,.091*scale,.021*scale)
   }
  }
  inv.copy(observer).invert()
  n.copy(normal).applyQuaternion(observer)
  pole.copy(up).applyQuaternion(axis.quaternion).applyQuaternion(earth.quaternion)
  u.crossVectors(n,z)
  if(u.lengthSq()<.00001)u.set(1,0,0)
  u.normalize()
  if(u.x<0)u.negate()
  const side=pole.x<n.x?1:-1
  direction.copy(pole).applyQuaternion(inv)
  if(axisArc.visible&&previous.distanceToSquared(direction)>1e-12){
   previous.copy(direction)
   const attr=axisArc.geometry.attributes.position
   for(let i=0;i<=32;i++){
    p.copy(normal).lerp(direction,i/32).normalize().multiplyScalar(1.065)
    attr.setXYZ(i,p.x,p.y,p.z)
   }
   attr.needsUpdate=true
  }
  const center=earth.position
  if(ecliptic)text(nameN,p.copy(center).addScaledVector(n,scale*.72),side*57,0)
  if(showAxis)text(nameA,p.copy(center).addScaledVector(pole,scale*.76),-side*56,0)
  corner.scale.setScalar(.185+.045*far)
  // Only the glyph stays upright. Its attachment point is the outer 3D vertex.
  labelAnchor.getWorldPosition(p)
  const dx=p.x-p.z*center.x/center.z,dy=p.y-p.z*center.y/center.z
  const radius=Math.hypot(dx,dy)
  if(radius>1e-5)text(angle,p,25*dx/radius,18*dy/radius)
  else text(angle,p,24,14)
  angle.visible=angle.visible&&corner.visible
  nameP.material.opacity=T.MathUtils.smoothstep(Math.abs(far-.65),0,.19)
  if(far>.65){
   const sun=w.set(AU,0,0).applyQuaternion(observer).add(center)
   if(ecliptic)text(nameP,sun,0,-54)
   if(solarOrbit&&!calendarVisible)text(nameO,p.copy(sun).addScaledVector(u,center.x>0?-AU:AU),0,19)
  }else{
   if(ecliptic)text(nameP,p.copy(center).addScaledVector(u,1.42*scale),0,-22)
   if(solarOrbit&&!calendarVisible)labelOrbit(center,observer)
  }
 }
 return {tags,nameO,root,diagram,track,crossing,plane,vertical,corner,foot,base,alongNormal,alongTangent,labelAnchor,angle,axisArc,sync}
}

// Shared anti-aliased grid. Only Earth's circular orbit can be drawn in this shader.
export function referenceGrid(T){
 const overview={value:0}
 const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
  side:T.DoubleSide,transparent:true,depthWrite:false,uniforms:{overview,showGrid:{value:1},highlightOrbit:{value:0}},
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 at;
   void main(){
    at=position.xy;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec2 at;
   uniform float overview,highlightOrbit,showGrid;
   void main(){
    #include <logdepthbuf_fragment>
    float r=length(at);
    vec2 q=at*7.;
    vec2 dist=abs(fract(q+.5)-.5)/max(fwidth(q),vec2(.0001));
    float grid=1.-smoothstep(.1,1.05,min(dist.x,dist.y));
    float fade=1.-smoothstep(.72,1.,r);
    float rim=1.-smoothstep(0.,max(.001,fwidth(r)*1.2),abs(r-.97));
    float offset=abs(r-1./1.29)/max(fwidth(r),.0001);
    float highlight=smoothstep(.97,1.,overview)*(1.-smoothstep(0.,2.,offset));
    gl_FragColor=vec4(.37,.69,1.,showGrid*((.09+.14*grid)*fade+.14*rim*(1.-overview))+.73*highlight*highlightOrbit);
   }`
 }))
 plane.forceSinglePass=true
 return plane
}

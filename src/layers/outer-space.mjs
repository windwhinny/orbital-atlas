// Heliocentric distances in AU. Rounded JPL J2000 elements (a,e,I,L,varpi,node).
// The lesson clock is a repeating model year, not a real-time ephemeris.
export function createOuterSpace({T,scene,AU}){
 const rad=Math.PI/180,V=T.Vector3
 const planets=[
  ['太阳','#ffe3a6',0],['地球','#9cdeff',1,0,0,0,0,0],
  ['木星','#efc399',5.20289,.04839,1.3044,34.3964,14.728,100.474],
  ['土星','#ffe5b0',9.53668,.05386,2.486,49.954,92.599,113.662],
  ['天王星','#95e5f4',19.18916,.04726,.773,313.238,170.954,74.017],
  ['海王星','#86b5ff',30.06992,.00859,1.77,-55.12,44.965,131.784],
  ['火星','#ffa68e',1.52371,.09339,1.85,-4.553,-23.944,49.560],
  ['金星','#f8ddbd',.72334,.00678,3.395,181.979,131.602,76.680],
  ['水星','#c9cdd8',.38710,.20564,7.005,252.25,77.458,48.331]
 ]
 function sprite(text,color){
  const c=document.createElement('canvas')
  c.width=256;c.height=96
  const g=c.getContext('2d')
  g.scale(3,3);g.shadowColor='#030716';g.shadowBlur=8
  if(text){
   g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.font='500 15px system-ui,sans-serif'
   g.fillText(text,42.67,16)
  }else{
   const grad=g.createRadialGradient(42.67,16,0,42.67,16,15)
   grad.addColorStop(0,'#ffffff');grad.addColorStop(.17,color);grad.addColorStop(.22,color+'70');grad.addColorStop(1,color+'00')
   g.fillStyle=grad;g.fillRect(0,0,86,32)
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace
  const o=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false}))
  o.renderOrder=10;scene.add(o);o.visible=false
  return o
 }
 const z=new V(0,0,1),x=new V(1,0,0),rot=new T.Quaternion()
 const system=new T.Group();system.visible=false;system.scale.setScalar(AU);scene.add(system)
 const objects=planets.map(([name,color,a,e,inc,L,peri,node])=>{
  const body={name,mark:sprite('',color),label:sprite(name,color),pos:new V(),x:0,y:0}
  if(!a)return body
  const q=new T.Quaternion().setFromAxisAngle(z,node*rad)
   .multiply(rot.setFromAxisAngle(x,inc*rad)).multiply(rot.setFromAxisAngle(z,(peri-node)*rad))
  const point=(p,E)=>p.set(a*(Math.cos(E)-e),a*Math.sqrt(1-e*e)*Math.sin(E),0).applyQuaternion(q)
  const geo=new T.BufferGeometry().setFromPoints(Array.from({length:256},(_,i)=>point(new V(),Math.PI*i/128)))
  body.ring=new T.LineLoop(geo,new T.LineBasicMaterial({color:name==='地球'?0x9ad9ff:0x90aacf,transparent:true,depthWrite:false}))
  system.add(body.ring)
  body.move=day=>{
   const m=(L-peri)*rad+day*Math.PI*2/(365.25*a**1.5)
   let E=m
   for(let i=0;i<5;i++)E-=(E-e*Math.sin(E)-m)/(1-e*Math.cos(E))
   point(body.pos,E).applyQuaternion(system.quaternion).multiplyScalar(AU).add(system.position)
  }
  return body
 })
 const home={name:'太阳系',mark:sprite('','#fce1a6'),label:sprite('太阳系','#ffebbe'),pos:new V()}
 const core={name:'银心',mark:sprite('','#ffdbb5'),label:sprite('银心','#ffeed8'),pos:new V()}
 const labels=[...objects,home,core],used=[]
 const paths=[[0,-23],[0,24],[41,0],[-41,0],[36,-24],[-36,24],[36,24],[-36,-24],[0,-48],[0,48]]
 for(const r of [56,84,112])for(let i=0;i<12;i++)paths.push([r*Math.cos(i*Math.PI/6),r*Math.sin(i*Math.PI/6)])
 const leaders=new T.BufferGeometry(),ends=new T.BufferAttribute(new Float32Array(11*6),3)
 leaders.setAttribute('position',ends)
 const lines=new T.LineSegments(leaders,new T.LineBasicMaterial({color:0xb2d2e9,transparent:true,opacity:.45,depthWrite:false,depthTest:false}))
 lines.visible=false;lines.frustumCulled=false;lines.renderOrder=9;scene.add(lines)
 let links=0
 let focal=1
 function show(o,alpha,W,H,size=1){
  if(alpha<.005||o.pos.z>=0)return
  const px=-o.pos.z/focal
  const sx=W*.5+o.pos.x/px,sy=H*.5-o.pos.y/px
  if(sx<18||sy<80||sx>W-18||sy>H-75)return
  const {mark,label}=o
  mark.visible=true;mark.material.opacity=alpha;mark.position.copy(o.pos)
  mark.scale.set(85.33*px*size,32*px*size,1)
  o.x=sx;o.y=sy
  for(const [dx,dy] of paths){
   if(o===core&&Math.hypot(dx,dy)<70)continue
   const tx=sx+dx,ty=sy+dy
   if(tx<35||ty<95||tx>W-35||ty>H-103)continue
   if(used.some(a=>Math.abs(tx-a.tx)<53&&Math.abs(ty-a.ty)<21||Math.abs(tx-a.x)<27&&Math.abs(ty-a.y)<14))continue
   label.visible=true;label.material.opacity=alpha
   label.position.copy(o.pos);label.position.x+=dx*px;label.position.y-=dy*px
   label.scale.set(85.33*px,32*px,1)
   if(Math.hypot(dx,dy)>32){
    ends.setXYZ(links++,o.pos.x,o.pos.y,o.pos.z)
    const u=1-16/Math.hypot(dx,dy)
    ends.setXYZ(links++,o.pos.x+dx*px*u,o.pos.y-dy*px*u,o.pos.z)
   }
   o.tx=tx;o.ty=ty;used.push(o);break
  }
 }
 const galacticDisk=createDisk()
 // One disk radius represents 50,000 light years. Use local units rather
 // than sending galactic kilometre coordinates to the GPU.
 function createDisk(){
  const count=86000,xyz=new Float32Array(count*3),rgb=new Float32Array(count*3),sizes=new Float32Array(count)
  let seed=231
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const noise=()=>random()+random()+random()-1.5
  for(let i=0;i<count;i++){
   const bulge=i<19500,d=bulge ? .22*random()**1.15 : .04+.94*random()**1.25
   const arm=i%4
   const a=bulge||random()<.21?random()*6.283:arm*1.571+3.7*Math.log(.08+d)+noise()*(.26+.08/d)+.085*Math.sin(41*d+arm)
   xyz[3*i]=Math.cos(a)*d
   xyz[3*i+1]=noise()*(bulge?.095:.012+.01*d)
   xyz[3*i+2]=Math.sin(a)*d*(bulge?.57:1)
   const warm=bulge||random()<.17,bright=random()**5
   const intensity=(.14+.62*bright)*(bulge?.43:1)
   rgb[3*i]=(warm?1:.47+random()*.25)*intensity
   rgb[3*i+1]=(warm?.76:.71+random()*.18)*intensity
   rgb[3*i+2]=(warm?.5:1)*intensity
   sizes[i]=i%7===0?10+random()*15:1.05+random()*1.9
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(xyz,3))
  geo.setAttribute('tint',new T.BufferAttribute(rgb,3))
  geo.setAttribute('diameter',new T.BufferAttribute(sizes,1))
  const mat=new T.ShaderMaterial({transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,
   uniforms:{alpha:{value:0},size:{value:1}},
   vertexShader:`attribute vec3 tint; attribute float diameter; uniform float size; varying vec3 light;
    void main(){
     vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;
     float s=clamp(size/(-p.z),.5,5.);
     gl_PointSize=diameter*s;
     light=tint*(diameter>8.?.098:.73);
    }`,
   fragmentShader:`varying vec3 light;uniform float alpha;
    void main(){vec2 c=2.*gl_PointCoord-1.;float f=max(0.,1.-dot(c,c));gl_FragColor=vec4(light,alpha*f*f*f);}`})
  const disk=new T.Points(geo,mat)
  disk.visible=false;disk.scale.setScalar(1e8);disk.renderOrder=2;scene.add(disk)
  return disk
 }
 const galPose=new T.Euler(),offset=new V(),north=new V(0,0,1)
 function update({s,stops,frame,sun,observer,longitude,day,yaw,pitch,W,H,fov,markers}){
  const smooth=T.MathUtils.smootherstep
  const galaxy=smooth(s,stops.system.stop,stops.galaxy.stop)
  const fade=smooth(s,stops.system.stop+.04,stops.galaxy.stop-.32)
  const alpha=smooth(s,stops.year.stop,stops.system.enter)*(1-fade)
  system.visible=alpha>0;galacticDisk.visible=galaxy>0
  for(const o of labels)o.label.visible=o.mark.visible=false
  links=0;used.length=0;focal=H*.5/Math.tan(fov*Math.PI/360)
  if(system.visible){
   system.position.copy(sun.position)
   system.quaternion.copy(observer).multiply(rot.setFromAxisAngle(north,-longitude))
   for(const o of objects){
    if(o.ring)o.ring.material.opacity=alpha*(o.name==='地球'?.85:.44)
    if(o.name==='太阳')o.pos.copy(sun.position)
    else if(o.name==='地球')o.pos.copy(frame.position)
    else o.move(day)
    if(markers)show(o,alpha*smooth(s,stops.year.stop+.27,stops.system.enter),W,H,o.name==='太阳'?1.85:1)
   }
  }
  if(galacticDisk.visible){
   const disk=galacticDisk
   disk.quaternion.setFromEuler(galPose.set(.94+pitch,yaw+2.75,0,'XYZ'))
   offset.set(.52,0,0).applyQuaternion(disk.quaternion).multiplyScalar(1e8)
   const depth=(.7+2.26*galaxy)*1e8
   disk.position.set(0,.075*depth,-depth).addScaledVector(offset,galaxy-1)
   disk.material.uniforms.alpha.value=fade
   disk.material.uniforms.size.value=2.95e8*H/900
   home.pos.copy(disk.position).add(offset);core.pos.copy(disk.position)
   if(markers){show(home,fade,W,H,1.4);show(core,fade,W,H)}
  }
  lines.visible=links>0
  if(links){lines.material.opacity=.42*Math.max(alpha,fade);leaders.setDrawRange(0,links);ends.needsUpdate=true}
  return fade
 }
 return {update,objects,system,galacticDisk,home}
}

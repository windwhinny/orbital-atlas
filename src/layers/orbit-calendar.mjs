// Month locations belong to the Sun-centred orbit frame, never to the moving Earth.
// The orbit and calendar use the same longitude function, including the year seam.
export function createOrbitCalendar({T,scene,AU,starts,midpoints,longitudeAt}){
 const V=T.Vector3
 const root=new T.Group(),scale=new T.Group()
 scene.add(root);root.add(scale);scale.scale.setScalar(AU)
 root.visible=false
 function point(day,r=1){
  const a=longitudeAt(day)
  return new V(Math.sin(a)*r,0,Math.cos(a)*r)
 }
 function lines(parent,points,color,opacity,dash=false){
  const options={color,opacity,transparent:true,depthTest:false,depthWrite:false}
  const mat=dash?new T.LineDashedMaterial({...options,dashSize:.021,gapSize:.017}):new T.LineBasicMaterial(options)
  const o=new T.LineSegments(new T.BufferGeometry().setFromPoints(points),mat)
  o.renderOrder=13;o.frustumCulled=false
  if(dash)o.computeLineDistances()
  parent.add(o)
  return o
 }
 const boundaries=starts.slice(0,12).map(day=>point(day))
 const anchors=midpoints.map(day=>point(day))
 const ticks=[]
 for(const v of boundaries)ticks.push(v.clone().multiplyScalar(.975),v.clone().multiplyScalar(1.036))
 lines(scale,ticks,0xbadaff,.93)
 // A thin guide with arrows makes the direction legible even when time is paused.
 // With the axis layer on, its existing grid already supplies this guide.
 const guide=new T.Group();scale.add(guide)
 const ink=new T.MeshBasicMaterial({color:0x8ebfeb,transparent:true,opacity:.72,depthWrite:false})
 const outline=new T.Mesh(new T.TorusGeometry(1,.0035,6,256),ink)
 outline.rotation.x=Math.PI/2;outline.renderOrder=9;guide.add(outline)
 const cone=new T.ConeGeometry(.014,.047,10),up=new V(0,1,0)
 for(const i of [2,6,10]){
  const arrow=new T.Mesh(cone,ink),v=point(midpoints[i]-6)
  arrow.position.copy(v)
  arrow.quaternion.setFromUnitVectors(up,new V(v.z,0,-v.x))
  arrow.renderOrder=10;guide.add(arrow)
 }
 // The highlighted band has one prebuilt span per month. Only its draw range changes.
 const strip=[],steps=32
 for(let m=0;m<12;m++){
  const day=i=>starts[m]+(starts[m+1]-starts[m])*i/steps
  for(let i=0;i<steps;i++){
   const a=point(day(i),.993),b=point(day(i),1.007),c=point(day(i+1),.993),d=point(day(i+1),1.007)
   for(const v of [a,b,c,c,b,d])strip.push(v.x,v.y,v.z)
  }
 }
 const geom=new T.BufferGeometry()
 geom.setAttribute('position',new T.Float32BufferAttribute(strip,3))
 const band=new T.Mesh(geom,new T.MeshBasicMaterial({color:0xffd58c,transparent:true,opacity:.97,side:T.DoubleSide,depthTest:false,depthWrite:false}))
 band.renderOrder=12;scale.add(band)
 const spoke=lines(scale,[new V(0,0,.055),new V(0,0,.96)],0xa7deff,.76,true)

 // One immutable glyph atlas and one quad batch for all labels and the Earth locator.
 const tileW=72,tileH=38,cols=4,rows=10
 const atlas=document.createElement('canvas')
 atlas.width=tileW*cols*3;atlas.height=tileH*rows*3
 const g=atlas.getContext('2d')
 g.scale(3,3);g.textAlign='center';g.textBaseline='middle'
 for(let i=0;i<40;i++){
  if(i===27)continue
  g.save();g.translate((i%cols+.5)*tileW,(Math.floor(i/cols)+.5)*tileH)
  if(i===26){
   const glow=g.createRadialGradient(0,0,2,0,0,18)
   glow.addColorStop(0,'#c9f5ff');glow.addColorStop(.27,'#41b7f4bb');glow.addColorStop(1,'#328aca00')
   g.fillStyle=glow;g.fillRect(-18,-18,36,36)
   g.beginPath();g.arc(0,0,4.5,0,Math.PI*2);g.fillStyle='#e6faff';g.fill()
  }else{
   const active=i>=12&&i<24,hot=i>=28
   const str=i===24?'太阳':i===25?'地球':((hot?i-28:i)%12+1)+'月'
   g.font=(active||i>=24?'650 ':'500 ')+'17px system-ui,sans-serif'
   if(active||hot){
    g.beginPath()
    if(g.roundRect)g.roundRect(-27,-14,54,28,14)
    else g.rect(-27,-14,54,28)
    g.fillStyle=active?'#ffda98':'#c2dcf4';g.fill()
    g.fillStyle='#35240c'
   }else{
    g.strokeStyle='#051020ee';g.lineWidth=3;g.lineJoin='round'
    g.strokeText(str,0,0)
    g.fillStyle=i===24?'#ffe2ab':i===25?'#98e3ff':'#d6e5f6'
   }
   g.fillText(str,0,0)
  }
  g.restore()
 }
 const map=new T.CanvasTexture(atlas)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 const geo=new T.BufferGeometry(),indices=[]
 const xyz=new T.BufferAttribute(new Float32Array(15*12),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(15*8),2)
 for(let i=0;i<60;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3)
 geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);geo.setIndex(indices)
 const labels=new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide}))
 labels.frustumCulled=false;labels.renderOrder=16;root.add(labels)
 const links=lines(root,Array.from({length:24},()=>new V()),0xb5d5fa,.51)
 const ends=links.geometry.attributes.position
 const slots=Array.from({length:15},()=>({x:0,y:0,z:0}))
 function glyph(index,tile){
  for(let j=0;j<4;j++){
   const u=(tile%cols+(j&1))/cols,v=(Math.floor(tile/cols)+(j>>1))/rows
   uv.setXY(index*4+j,u,1-v)
  }
 }
 function place(index,x,y,z){
  const box=slots[index]
  box.x=x;box.y=y;box.z=z
  const factor=-z/focal
  for(let j=0;j<4;j++)xyz.setXYZ(index*4+j,(x+((j&1)-.5)*tileW)*factor,(y+(.5-(j>>1))*tileH)*factor,z)
 }
 const p=new V(),q=new V(),normal=new V(),axisBlocks=[]
 const placements=[]
 for(const pad of [0,32,64,96,128])for(const shift of [0,32,-32,64,-64,96,-96]){
  placements.push({pad,shift,cost:pad+Math.abs(shift)*1.2})
 }
 placements.sort((a,b)=>a.cost-b.cost)
 const earthPositions=[0,.88,-.88,1.57,-1.57,2.33,-2.33,Math.PI]
 let lastHover=-1
 const cache={width:0,height:0,longitude:NaN,pose:new T.Quaternion(),origin:new V()}
 let focal=1,active=-1
 function project(v,out){
  out.copy(v)
  out.x*=focal/-v.z;out.y*=focal/-v.z
  return out
 }
 function conflict(x,y,end){
  for(let i=0;i<end;i++){
   const other=slots[i]
   if(Math.abs(x-other.x)<53&&Math.abs(y-other.y)<30)return true
  }
  for(const other of axisBlocks){
   if(Math.abs(x-other.x)<other.w+26&&Math.abs(y-other.y)<30)return true
  }
  return false
 }
 function pick(x,y){
  if(!root.visible)return -1
  for(let i=0;i<12;i++)if(Math.abs(x-slots[i].x)<26&&Math.abs(y-slots[i].y)<15)return i
  return -1
 }
 function update({path,frame,month,longitude,height,width,fov,axisLabels,bottom,tilt,card,hover}){
  const hot=hover.startsWith('monthTag')?Number(hover.slice(8)):-1
  if(active!==month||lastHover!==hot){
   lastHover=hot;active=month
   geom.setDrawRange(month*steps*6,steps*6)
   for(let i=0;i<12;i++)glyph(i,i===active?i+12:hot===i?i+28:i)
   glyph(12,24);glyph(13,25);glyph(14,26)
   uv.needsUpdate=true
  }
  const box=card?.h||0
  if(root.visible&&cache.longitude===longitude&&cache.height===height&&cache.width===width&&
    cache.pose.equals(path.quaternion)&&cache.origin.equals(path.position)&&cache.bottom===bottom&&
    cache.axis===axisLabels&&cache.tilt===tilt&&cache.fov===fov&&cache.box===box&&cache.left===card?.x)return
  root.visible=true
  Object.assign(cache,{longitude,height,width,bottom,axis:axisLabels,tilt,fov,box,left:card?.x})
  cache.pose.copy(path.quaternion);cache.origin.copy(path.position)
  guide.visible=!axisLabels
  focal=height*.5/Math.tan(fov*Math.PI/360)
  scale.position.copy(path.position);scale.quaternion.copy(path.quaternion)
  spoke.rotation.y=longitude
  let blockCount=0
  if(axisLabels)for(const label of axisLabels){
   if(!label.visible)continue
   project(label.position,p)
   const b=axisBlocks[blockCount]??(axisBlocks[blockCount]={})
   b.x=p.x;b.y=p.y;b.w=label.userData.width*.5
   blockCount++
  }
  axisBlocks.length=blockCount
  // Offset the text along the projected orbit normal, not the radial vector.
  // Near edge-on, separate the near and far sides using their depth.
  const sun=path.position,sy=focal*sun.y/-sun.z
  normal.set(0,1,0).applyQuaternion(path.quaternion)
  const inclination=(normal.y*sun.y+normal.z*sun.z)/-sun.z
  const edge=Math.abs(inclination)<.135
  const top=height/2-94
  function crowded(x,y,end){
   if(Math.abs(x)>width*.5-222||y<bottom||y>top)return true
   if(Math.abs(x)<48&&Math.abs(y-sy-29)<29)return true
   if(box&&Math.abs(x+width/2-card.x-card.w/2)<card.w/2+31&&Math.abs(height/2-y-card.y-card.h/2)<card.h/2+20)return true
   return conflict(x,y,end)
  }
  for(let i=0;i<12;i++){
   const a=anchors[i]
   p.copy(a).multiplyScalar(AU).applyQuaternion(path.quaternion).add(sun)
   q.set(a.z,0,-a.x).applyQuaternion(path.quaternion)
   const x=p.x*focal/-p.z,y=p.y*focal/-p.z
   let dx=q.y-q.z*p.y/p.z,dy=-q.x+q.z*p.x/p.z
   if(dx*x+dy*(y-sy)<0){dx=-dx;dy=-dy}
   const d=Math.hypot(dx,dy)||1
   dx/=d;dy/=d
   if(edge){
    dx=Math.max(-.55,Math.min(.55,x/580))
    dy=(p.z>sun.z?-1:1)*(inclination>0?-1:1)
   }
   let cx=x,cy=y
   for(const {pad,shift} of placements){
    cx=x+dx*(44+pad)-dy*shift
    cy=y+dy*(33+pad)+dx*shift
    if(!crowded(cx,cy,i))break
   }
   // A face-on, zoomed orbit can extend behind the timeline. Put that
   // label on the inside if there is no room on the outside.
   if(crowded(cx,cy,i)){
    for(const {pad,shift} of placements){
     cx=x-dx*(44+pad)-dy*shift
     cy=y-dy*(33+pad)+dx*shift
     if(!crowded(cx,cy,i))break
    }
   }
   place(i,cx,cy,p.z)
   const f=-p.z/focal,shrink=Math.min(.88,1/Math.max(.01,Math.abs(cx-x)/25,Math.abs(cy-y)/16))
   ends.setXYZ(i*2,p.x,p.y,p.z)
   ends.setXYZ(i*2+1,(cx-(cx-x)*shrink)*f,(cy-(cy-y)*shrink)*f,p.z)
  }
  ends.needsUpdate=true
  place(12,0,sy+29,sun.z)
  project(frame.position,p)
  place(14,p.x,p.y,p.z)
  const angle=Math.atan2(sy-p.y,-p.x)
  let x,y
  for(const a of earthPositions){
   x=p.x+Math.cos(angle+a)*44;y=p.y+Math.sin(angle+a)*31
   if(!crowded(x,y,12))break
  }
  place(13,x,y,p.z)
  xyz.needsUpdate=true
 }
 return {root,scale,band,spoke,slots,anchors,boundaries,update,pick,get active(){return active}}
}

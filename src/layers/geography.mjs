// Geographic anchors in degrees, north and east positive. The points are
// label placements within broad regions, not political or geographic centres.
export function createGeography({T,scene,RE}){
 const land=[
  ['亚洲',43,94],['欧洲',53,23],['非洲',5,20],['北美洲',48,-106],
  ['南美洲',-13,-57],['大洋洲',-24,136],['南极洲',-82,30]
 ]
 const oceans=[
  ['太平洋',7,-158],['大西洋',15,-36],['印度洋',-16,77],['北冰洋',84,-25],['南大洋',-62,-15]
 ]
 // A single atlas and a single transparent pass. Geometry is reused on
 // every frame; text is never rasterized again while the Earth spins.
 const w=92,h=36,cols=4,rows=3,atlas=document.createElement('canvas')
 atlas.width=w*cols*3;atlas.height=h*rows*3
 const g=atlas.getContext('2d')
 g.scale(3,3);g.textAlign='center';g.textBaseline='middle'
 const sites=[...land,...oceans].map(([name,lat,lon],i)=>{
  const sea=i>=land.length,x=(i%cols+.5)*w,y=(Math.floor(i/cols)+.5)*h
  const spacing=sea?21:22
  g.font=sea?'500 16px system-ui,sans-serif':'600 17px system-ui,sans-serif'
  g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#071528a8'
  g.fillStyle=sea?'#a6e0ff':'#fffaf1'
  g.shadowColor='#020b19';g.shadowBlur=11
  Array.from(name).forEach((ch,j)=>{
   const cx=x+(j-(name.length-1)*.5)*spacing
   g.strokeText(ch,cx,y);g.fillText(ch,cx,y)
  })
  const dir=new T.Vector3().setFromSphericalCoords(1,(90-lat)*Math.PI/180,(90+lon)*Math.PI/180)
  return {name,dir,visible:false,x:0,y:0,width:name.length*spacing}
 })
 const map=new T.CanvasTexture(atlas);map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false
 const geo=new T.BufferGeometry(),index=[]
 const xyz=new T.BufferAttribute(new Float32Array(sites.length*12),3).setUsage(T.DynamicDrawUsage)
 const uv=new T.BufferAttribute(new Float32Array(sites.length*8),2)
 const tint=new T.BufferAttribute(new Float32Array(sites.length*16).fill(1),4).setUsage(T.DynamicDrawUsage)
 for(let i=0;i<sites.length;i++){
  const j=i*4
  index.push(j,j+1,j+2,j+2,j+1,j+3)
  for(let a=0;a<4;a++)uv.setXY(j+a,(i%cols+(a&1))/cols,1-(Math.floor(i/cols)+1-(a>>1))/rows)
 }
 geo.setIndex(index);geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);geo.setAttribute('color',tint)
 const material=new T.MeshBasicMaterial({map,transparent:true,vertexColors:true,depthTest:false,depthWrite:false})
 const root=new T.Mesh(geo,material)
 root.frustumCulled=false;root.renderOrder=12;scene.add(root)
 const orientation=new T.Quaternion(),normal=new T.Vector3(),p=new T.Vector3()
 const cache={q:new T.Quaternion(),p:new T.Vector3(),valid:false}
 function update(enabled,frame,axis,world,W,H,fov,tab,card,opacity){
  material.opacity=opacity
  if(!enabled||!opacity){root.visible=false;cache.valid=false;return}
  orientation.copy(frame.quaternion).multiply(axis.quaternion).multiply(world.quaternion)
  if(cache.valid&&cache.q.equals(orientation)&&cache.p.equals(frame.position)&&
   cache.W===W&&cache.H===H&&cache.fov===fov&&cache.tab===tab&&
   cache.x===card.x&&cache.y===card.y&&cache.h===card.h)return
  cache.q.copy(orientation);cache.p.copy(frame.position)
  Object.assign(cache,{valid:true,W,H,fov,tab,x:card.x,y:card.y,h:card.h})
  root.visible=false
  const focal=.5*H/Math.tan(fov*Math.PI/360)
  const radius=focal*RE/frame.position.length()
  if(radius<102)return
  // The off-centre perspective silhouette is an ellipse. Keep the
  // entire word inside the limb without rotating the letters.
  const z=frame.position.z,y0=frame.position.y,d=z*z-RE*RE
  // In a low orbit the limb can be outside the viewport.
  const rx=d>0?focal*RE/Math.sqrt(d):Infinity,ry=d>0?rx*Math.sqrt(1+y0*y0/d):Infinity
  const cy=H*.5+(d>0?focal*z*y0/d:0)
  const margin=tab<0?94:tab===0||tab===3?170:248
  const scale=T.MathUtils.smoothstep(radius,102,177)
  for(let i=0;i<sites.length;i++){
   const s=sites[i],j=4*i
   s.visible=false
   for(let k=0;k<4;k++)xyz.setXYZ(j+k,0,0,-1)
   normal.copy(s.dir).applyQuaternion(orientation)
   p.copy(frame.position).addScaledVector(normal,RE)
   const facing=-normal.dot(p)/p.length()
   if(p.z>=0||facing<.07)continue
   const pixel=-p.z/focal
   let dx=p.x/pixel,dy=H*.5-p.y/pixel-cy
   const edge=Math.hypot(dx/rx,dy/ry)
   const room=Math.abs(dx/rx)*(s.width*.5+4)+Math.abs(dy/ry)*15
   const inset=edge>0?Math.min(1,(1-room/rx)/edge):1
   dx*=inset;dy*=inset
   const x=W*.5+dx,y=cy+dy
   if(x<222||x>W-210||y<98||y>H-margin)continue
   if(card?.h&&x>card.x-42&&x<card.x+card.w+42&&y>card.y-22&&y<card.y+card.h+22)continue
   let alpha=scale*T.MathUtils.smoothstep(facing,.07,.29)
   for(let k=0;k<i;k++){
    const other=sites[k]
    if(!other.visible)continue
    const gap=Math.max(Math.abs(other.x-x)-(other.width+s.width)*.5,Math.abs(other.y-y)-20)
    alpha*=T.MathUtils.smoothstep(gap,2,16)
   }
   if(alpha<.015)continue
   s.visible=true;s.x=x;s.y=y;root.visible=true
   for(let k=0;k<4;k++){
    xyz.setXYZ(j+k,(dx+((k&1)-.5)*w)*pixel,(H*.5-y+((k>>1)-.5)*h)*pixel,p.z)
    tint.setW(j+k,alpha)
   }
  }
  if(root.visible){xyz.needsUpdate=true;tint.needsUpdate=true}
 }
 return {root,sites,update}
}

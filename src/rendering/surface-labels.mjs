import {en,t,textAtlas} from '../i18n/locale.js'
import {inkMap,mapText,typography} from './style.mjs'

// Input anchors are degrees, north and east positive. Orientations must be in eye space.
export function createSurfaceLabels({T,scene,radius:RE,entries}){
 // A single atlas and a single transparent pass. Geometry is reused on
 // every frame; text is never rasterized again while the Earth spins.
 const spacing=typography.spacing
 const w=194
 const h=36,cols=4,rows=Math.ceil(entries.length/cols),atlas=document.createElement('canvas')
 atlas.width=w*cols*3;atlas.height=h*rows*3
 const g=atlas.getContext('2d')
 g.scale(3,3);g.textAlign='center';g.textBaseline='middle'
 const sites=entries.map(([name,lat,lon])=>{
  const dir=new T.Vector3().setFromSphericalCoords(1,(90-lat)*Math.PI/180,(90+lon)*Math.PI/180)
  return {name,dir,visible:false,x:0,y:0,width:Array.from(name).length*spacing}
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
 const cache={q:new T.Quaternion(),p:new T.Vector3(),a:new T.Vector3(),b:new T.Vector3(),valid:false}
 // The centre of an ocean name can survive a cut while its last letters
 // cross the opening. Test the text footprint after limb adjustment.
 const ray=new T.Ray(),surface=new T.Sphere(),sample=new T.Vector3()
 function crossesCut(x,y,half,focal){
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
   ray.direction.set(x+i*half,y+j*12,-focal).normalize()
   if(!ray.intersectSphere(surface,sample))return true
   sample.sub(surface.center)
   if(sample.dot(cache.a)>0&&sample.dot(cache.b)>0)return true
  }
  return false
 }
 textAtlas(map,()=>{
  cache.valid=false
  g.clearRect(0,0,w*cols,h*rows)
  g.font=typography.place
  entries.forEach(([name,,,role='text'],i)=>{
   const label=t(name)
   sites[i].width=en?Math.ceil(g.measureText(label).width):name.length*spacing
   mapText(g,label,(i%cols+.5)*w,(Math.floor(i/cols)+.5)*h,inkMap[role],typography.place,en?0:spacing)
  })
 })
 function update(enabled,frame,W,H,fov,margin,card,opacity=1,axis=null,world=null,cutA=null,cutB=null){
  material.opacity=opacity
  if(!enabled||!opacity){
   if(cache.valid)for(const site of sites)site.visible=false
   root.visible=cache.valid=false
   return
  }
  orientation.copy(frame.quaternion)
  if(axis)orientation.multiply(axis.quaternion)
  if(world)orientation.multiply(world.quaternion)
  if(cache.valid&&cache.q.equals(orientation)&&cache.p.equals(frame.position)&&
   cache.cut===!!cutA&&(!cutA||cache.a.equals(cutA)&&cache.b.equals(cutB))&&
   cache.W===W&&cache.H===H&&cache.fov===fov&&cache.margin===margin&&
   cache.x===card.x&&cache.y===card.y&&cache.h===card.h&&cache.w===card.w)return
  cache.q.copy(orientation);cache.p.copy(frame.position)
  cache.cut=!!cutA
  if(cutA){cache.a.copy(cutA);cache.b.copy(cutB);surface.set(frame.position,RE)}
  Object.assign(cache,{valid:true,W,H,fov,margin,w:card.w,x:card.x,y:card.y,h:card.h})
  root.visible=false
  const focal=.5*H/Math.tan(fov*Math.PI/360)
  const radius=focal*RE/frame.position.length()
  if(radius<102){for(const site of sites)site.visible=false;return}
  // The off-centre perspective silhouette is an ellipse. Keep the
  // entire word inside the limb without rotating the letters.
  const z=frame.position.z,y0=frame.position.y,d=z*z-RE*RE
  // In a low orbit the limb can be outside the viewport.
  const rx=d>0?focal*RE/Math.sqrt(d):Infinity,ry=d>0?rx*Math.sqrt(1+y0*y0/d):Infinity
  const cy=H*.5+(d>0?focal*z*y0/d:0)
  const scale=T.MathUtils.smoothstep(radius,102,177)
  for(let i=0;i<sites.length;i++){
   const s=sites[i],j=4*i
   s.visible=false
   for(let k=0;k<4;k++)xyz.setXYZ(j+k,0,0,-1)
   normal.copy(s.dir).applyQuaternion(orientation)
   if(cutA&&normal.dot(cutA)>-.04&&normal.dot(cutB)>-.04)continue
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
   if(cutA&&crossesCut(dx,H*.5-y,s.width/2+4,focal))continue
   const compact=W<1100
   if(x<(compact?s.width/2+6:222)||x>W-(compact?s.width/2+6:210)||y<(compact?76:98)||y>H-(compact?86:margin))continue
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

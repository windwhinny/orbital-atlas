import {en,t} from '../i18n/locale.js'
import {inkMap,locatorStyle,mapText,paintLocator} from '../rendering/style.mjs'

// One atlas for the reticle, subpixel locator and captions. All positions are
// projected from the physical body, including the endpoints used for picking.
export function createBodyNames({T,scene}){
 const {radius,caption}=locatorStyle
 const cols=4,rows=16,w=128,h=40,limit=cols*rows
 const atlas=document.createElement('canvas')
 atlas.width=cols*w*2;atlas.height=rows*h*2
 const g=atlas.getContext('2d'),tiles=new Map()
 const map=new T.CanvasTexture(atlas)
 map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter
 function tile(text,paint){
  if(tiles.has(text))return tiles.get(text)
  let i=tiles.size
  // Keep frequently reused tiles and recycle an idle caption across scenes.
  if(i===limit){
   for(const [name,slot] of tiles){
    if(slot<2||active.some(o=>o.tile===slot))continue
    tiles.delete(name);i=slot;break
   }
  }
  g.setTransform(2,0,0,2,(i%cols+.5)*w*2,(Math.floor(i/cols)+.5)*h*2)
  g.clearRect(-w/2,-h/2,w,h)
  if(paint)paint(g);else mapText(g,text,0,0)
  tiles.set(text,i);map.needsUpdate=true
  return i
 }
 const arcs=tile(':arcs',paintLocator)
 const dot=tile(':dot',c=>{
  const glow=c.createRadialGradient(0,0,1.5,0,0,7)
  glow.addColorStop(0,inkMap.text);glow.addColorStop(1,inkMap.text+'00')
  c.fillStyle=glow;c.fillRect(-7,-7,14,14)
 })
 function register(name){
  return {name,visible:false,x:0,y:0,tx:0,ty:0}
 }
 const geo=new T.BufferGeometry(),indices=[],count=limit*3*4
 const attr=n=>new T.BufferAttribute(new Float32Array(count*n),n).setUsage(T.DynamicDrawUsage)
 const xyz=attr(3),uv=attr(2),color=attr(4)
 for(let i=0;i<count;i+=4)indices.push(i,i+2,i+1,i+2,i+3,i+1)
 geo.setIndex(indices);geo.setAttribute('position',xyz);geo.setAttribute('uv',uv);geo.setAttribute('color',color)
 const batch=new T.Mesh(geo,new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthTest:false,depthWrite:false}))
 batch.frustumCulled=false;batch.renderOrder=15;scene.add(batch)
 const leaders=new T.BufferGeometry(),ends=new T.BufferAttribute(new Float32Array(limit*6),3)
 leaders.setAttribute('position',ends)
 const lines=new T.LineSegments(leaders,new T.LineBasicMaterial({color:inkMap.grid,transparent:true,opacity:.55,depthTest:false,depthWrite:false}))
 lines.frustumCulled=false;lines.renderOrder=14;scene.add(lines)
 const active=[],alternatives=[[0,caption],[0,-caption],[44,0],[-44,0]]
 for(const r of [55,82,112,144])for(let i=0;i<12;i++)alternatives.push([r*Math.sin(i*Math.PI/6),r*Math.cos(i*Math.PI/6)])
 let W,H,focal,vertices,links
 function begin(width,height,fov){
  for(const o of active)o.visible=false
  active.length=vertices=links=0
  W=width;H=height;focal=H*.5/Math.tan(fov*Math.PI/360)
 }
 function separate(a,b){
  if(a.z>=0||b.z>=0)return true
  return Math.hypot(a.x/a.z-b.x/b.z,a.y/a.z-b.y/b.z)*focal>=2*radius+2
 }
 function add(o,p,physicalRadius=0,alpha=1,text=o.name){
  if(alpha<.005||p.z>=0||o.visible||active.length>=limit-2)return
  const scale=focal/-p.z
  o.x=W*.5+p.x*scale;o.y=H*.5-p.y*scale
  if(o.x<0||o.y<0||o.x>W||o.y>H)return
  o.visible=true;o.z=p.z;o.alpha=alpha;o.r=physicalRadius*scale
  const captionText=t(text)
  o.tile=tile(captionText);o.half=captionText.length*(en?5:8)+6
  active.push(o)
 }
 function quad(o,index,x,y,scale=1){
  const px=-o.z/focal
  // Crop unused transparent pixels on the square reticle and dot tiles.
  const width=index===arcs?h:index===dot?16:w,height=index===dot?16:h
  for(let j=0;j<4;j++){
   const dx=((j&1)-.5)*width,dy=((j>>1)-.5)*height
   xyz.setXYZ(vertices,(x-W*.5+dx*scale)*px,(H*.5-y-dy*scale)*px,o.z)
   uv.setXY(vertices,(index%cols+.5+dx/w)/cols,1-(Math.floor(index/cols)+.5+dy/h)/rows)
   color.setXYZW(vertices++,1,1,1,o.alpha)
  }
 }
 function free(o,x,y){
  if(x<o.half||x>W-o.half||y<14||y>H-14)return false
  for(const b of active){
   if(b!==o&&Math.abs(x-b.x)<o.half+radius&&Math.abs(y-b.y)<radius+12)return false
   if(Math.abs(x-b.tx)<o.half+b.half&&Math.abs(y-b.ty)<23)return false
  }
  return true
 }
 function upload(buffer,n){
  buffer.clearUpdateRanges()
  buffer.addUpdateRange(0,n*buffer.itemSize)
  buffer.needsUpdate=true
 }
 function finish(){
  for(const o of active){
   o.tx=o.ty=Infinity
   // At conjunction keep one reticle, retaining the real centre of each object.
   o.ring=o.r<27
   for(const b of active){
    if(b===o)break
    if(b.ring&&(b.x-o.x)**2+(b.y-o.y)**2<(2*radius+2)**2)o.ring=false
   }
   o.size=Math.max(radius,o.r+5)
   if(o.r<1.3)quad(o,dot,o.x,o.y)
   if(o.ring)quad(o,arcs,o.x,o.y,o.size/radius)
  }
  for(const o of active){
   for(const [dx,dy] of alternatives){
    const x=o.x+dx,y=o.y+dy+(dy===caption?o.size-radius:0)
    if(!free(o,x,y))continue
    o.tx=x;o.ty=y
    quad(o,o.tile,x,y)
    if(dx||dy!==caption){
     const length=Math.hypot(dx,dy),px=-o.z/focal
     const a=(o.ring?o.size+2:3)/length,b=1-12/length
     ends.setXYZ(links++,(o.x-W*.5+dx*a)*px,(H*.5-o.y-dy*a)*px,o.z)
     ends.setXYZ(links++,(o.x-W*.5+dx*b)*px,(H*.5-o.y-dy*b)*px,o.z)
    }
    break
   }
  }
  batch.visible=vertices>0;lines.visible=links>0
  if(vertices){
   geo.setDrawRange(0,vertices*1.5)
   upload(xyz,vertices);upload(uv,vertices);upload(color,vertices)
  }
  if(links){leaders.setDrawRange(0,links);upload(ends,links)}
 }
 function hit(o,x,y){return o.visible&&Math.abs(o.tx-x)<o.half+3&&Math.abs(o.ty-y)<14}
 return {register,begin,add,finish,hit,separate,batch,moonTag:register('月球'),earthTag:register('地球'),
  sunTag:register('太阳'),stationTag:register('天宫')}
}

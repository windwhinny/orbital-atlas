import {en,t,textAtlas} from '../i18n/locale.js'
import {inkMap,mapText,typography} from './style.mjs'

// Four captions, their leaders and the small end points share one atlas
// and one batch. Screen coordinates below are relative to the view centre.
export function createSectionLabels(T,scene,strata,RE){
 const w=144,h=36,rows=strata.length+1
 const atlas=document.createElement('canvas')
 atlas.width=w*3;atlas.height=h*rows*3
 const g=atlas.getContext('2d'),map=new T.CanvasTexture(atlas)
 map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false
 g.scale(3,3)
 const labels=strata.map((s,i)=>({name:s.name,radius:(s.radius+(strata[i+1]?.radius??0))/2,visible:false}))
 const cache={a:new T.Vector3(),b:new T.Vector3(),valid:false}
 let maxWidth
 textAtlas(map,()=>{
  cache.valid=false;maxWidth=0
  g.clearRect(0,0,w,h*rows)
  g.font=typography.place
  labels.forEach((label,i)=>{
   const name=t(label.name)
   label.width=en?Math.ceil(g.measureText(name).width):name.length*typography.spacing
   maxWidth=Math.max(maxWidth,label.width)
   mapText(g,name,w/2,(i+.5)*h,inkMap.text,typography.place,en?0:typography.spacing)
  })
  const y=h*(rows-.5)
  g.fillStyle=inkMap.outline;g.fillRect(4,y-1.5,40,3)
  g.fillStyle=inkMap.text;g.fillRect(4,y-.6,40,1.2)
  g.beginPath();g.arc(68,y,3.4,0,Math.PI*2);g.fill()
  g.strokeStyle=inkMap.outline;g.lineWidth=1.2;g.stroke()
 })
 const geometry=new T.BufferGeometry(),indices=[],n=labels.length*16
 const attr=size=>new T.BufferAttribute(new Float32Array(n*size),size).setUsage(T.DynamicDrawUsage)
 const pos=attr(3),uv=attr(2)
 for(let i=0;i<n;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3)
 geometry.setIndex(indices);geometry.setAttribute('position',pos);geometry.setAttribute('uv',uv)
 const root=new T.Mesh(geometry,new T.MeshBasicMaterial({map,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide}))
 root.material.forceSinglePass=true
 root.frustumCulled=false;root.renderOrder=13;root.visible=false;scene.add(root)
 let count,px
 // Draw a tile centred at x,y. Its horizontal axis may be a sloping leader.
 function tile(x,y,dx,dy,height,u,v,width,clipHeight){
  const f=height/Math.hypot(dx,dy)
  for(let i=0;i<4;i++){
   const a=(i&1)-.5,b=(i>>1)-.5
   pos.setXYZ(count,(x+dx*a-dy*f*b)*px,(y+dy*a+dx*f*b)*px,-cache.depth)
   uv.setXY(count++,(u+width*a)/w,1-(v-clipHeight*b)/(h*rows))
  }
 }
 function line(x,y,u,v){
  if(Math.hypot(x-u,y-v)<.5)return
  tile((x+u)/2,(y+v)/2,u-x,v-y,8,24,h*(rows-.5),30,8)
 }
 function hide(){
  if(!cache.valid&&!root.visible)return
  cache.valid=root.visible=false
  for(const label of labels)label.visible=false
 }
 function update(W,H,focal,center,small,avoid,a,b,locate){
  const depth=-center.z
  if(cache.valid&&cache.depth===depth&&cache.focal===focal&&cache.W===W&&cache.H===H&&
     cache.small===small&&cache.a.equals(a)&&cache.b.equals(b)&&
     cache.x===avoid.x&&cache.y===avoid.y&&cache.h===avoid.h&&cache.w===avoid.w)return
  cache.a.copy(a);cache.b.copy(b)
  Object.assign(cache,{depth,focal,W,H,small,x:avoid.x,y:avoid.y,w:avoid.w,h:avoid.h,valid:true})
  count=0;px=depth/focal
  const radius=RE/px,cy=center.y/px,scale=small?.8:1
  const right=W/2-(small?12:204)
  const textX=Math.min(radius+60,right-maxWidth*scale)
  const elbow=textX-(small?19:35),step=Math.max(30,Math.min(70,radius*(small?.35:.265)))
  const top=Math.min(H/2-(small?100:108),cy+step*(small?2.8:2.2))
  for(let i=0;i<labels.length;i++){
   const o=labels[i],y=top-step*i
   o.visible=false
   if(avoid.h&&textX+W/2+maxWidth*scale>avoid.x-12&&elbow+W/2<avoid.x+avoid.w+12&&
     H/2-y>avoid.y-16&&H/2-y<avoid.y+avoid.h+16)continue
   if(!locate(o,i,focal,elbow,cy,radius,small))continue
   if(Math.abs(o.x)>W/2-5||Math.abs(o.y)>H/2-5)continue
   o.visible=true
   line(o.x,o.y,elbow,y)
   line(elbow,y,textX-6,y)
   tile(o.x,o.y,12,0,12,68,h*(rows-.5),12,12)
   tile(textX+o.width*.5*scale,y,w*scale,0,h*scale,w/2,h*(i+.5),w,h)
  }
  root.visible=count>0
  geometry.setDrawRange(0,count*1.5)
  if(count){pos.needsUpdate=true;uv.needsUpdate=true}
 }
 return {root,labels,update,hide}
}

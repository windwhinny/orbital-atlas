import {regions} from '../features/earth/plates/regions.mjs'
import {plateMap,globalLens,changeScale,centerRegion,localLens,plateBox,plateView,aimPlates} from '../camera/plates.js'
import {motionGain,geographicPoint,boundaryAxis,plateModes,plateDuration,plateSample,plateRate} from '../motion/plates.mjs'
import {showPlates,chooseBoundary,plateDemo,playPlates,seekPlates} from '../runtime/plates.js'
import {RE,T,viewport} from '../runtime/setup.js'
import {layers,motion} from '../runtime/state.js'
import {en,t} from '../i18n/locale.js'
import {tool,ink,pill,zone} from './controls.js'
import {cyan,white,muted,label,icon,rect,ctx} from './drawing.js'
import {glass} from './glass.js'
import {safe} from './mobile.js'
import {sessionButtons,languageButton} from './navigation.js'
import {setSlider,hover} from './session.js'
import {enterVR} from '../input/xr.js'

const pose={},colors=['#86daff','#ffd28c']
let tip,center
function direction(x,y,angle,length,width,color,sign){
 ctx.save()
 ctx.translate(x,y);ctx.rotate(sign?0:angle)
 ctx.lineCap='round';ctx.lineJoin='round'
 if(width>2){ctx.shadowColor='#03101d';ctx.shadowBlur=4}
 ctx.beginPath()
 if(sign){
  ctx.arc(0,0,11,0,Math.PI*2)
  if(sign>0){ctx.moveTo(-1,0);ctx.lineTo(1,0)}
  else{ctx.moveTo(-4,-4);ctx.lineTo(4,4);ctx.moveTo(-4,4);ctx.lineTo(4,-4)}
 }else{
  const a=length*.5,b=Math.min(.26*length,15)
  ctx.moveTo(-a,0);ctx.lineTo(a,0)
  ctx.moveTo(a-b,-b*.7);ctx.lineTo(a,0);ctx.lineTo(a-b,b*.7)
 }
 if(width>2){ctx.lineWidth=width+3;ctx.strokeStyle='#051221b8';ctx.stroke()}
 ctx.shadowBlur=0;ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke()
 ctx.restore()
}
let geoFocus,axis,normal
function geographicGuides(small){
 const mode=plateDemo.mode,region=regions[mode],box=plateBox,lens=globalLens(T)
 if(!geoFocus){geoFocus=new T.Vector3();axis=new T.Vector3();normal=new T.Vector3()}
 if(!center){center=new T.Vector3();tip=new T.Vector3()}
 const cx=box.x+box.w/2,cy=box.y+box.h/2
 function project(v,pt){
  if(v.dot(lens.position)<RE)return false
  pt.copy(v).multiplyScalar(RE).project(lens)
  pt.x=cx+pt.x*box.w/2;pt.y=cy-pt.y*box.h/2
  return Math.abs(pt.x-cx)<box.w*.5-12&&Math.abs(pt.y-cy)<box.h*.5-10
 }
 const open=()=>changeScale(mode,true)
 boundaryAxis(region,axis)
 const labelW=small?(en?114:90):(en?184:145)
 for(let i=0;i<2;i++){
  const sign=i?-1:1
  geographicPoint(...region.anchors[i],normal).applyAxisAngle(axis,pose.arc*sign)
  if(!project(normal,center))continue
  normal.applyAxisAngle(axis,.035*sign)
  if(!project(normal,tip))continue
  const angle=Math.atan2(tip.y-center.y,tip.x-center.x)
  const x=center.x,y=center.y
  const length=Math.min(small?42:72,box.h*.118)
  if(layers.plateArrows)direction(x,y,angle,length,small?3.6:5,colors[i],0)
  if(layers.geography){
   const off=(layers.plateArrows?Math.abs(Math.sin(angle))*length/2:0)+(small?22:25)
   const by=y+(i||mode===1?-off:off)
   const bx=Math.max(box.x+labelW*.5,Math.min(x,box.x+box.w-labelW*.5))
   if(Math.abs(by-cy)>box.h/2-11)continue
   const size=small?13:17
   const text=t(region.names[i])
   ctx.font='650 '+size+'px system-ui,sans-serif'
   const width=Math.min(labelW,Math.ceil(ctx.measureText(text).width)+30)
   rect(bx-width/2,by-size*.85,width,size*1.7,'#071722dc',16,colors[i]+'88')
   label(text,bx,by,size,colors[i],'center',650,width-12)
  }
 }
 geographicPoint(region.lat,region.lon,normal)
 if(!project(normal,geoFocus))return
 const x=geoFocus.x,y=geoFocus.y
 // A diamond marks a geographic teaching point, not a celestial locator.
 ctx.save();ctx.translate(x,y);ctx.rotate(Math.PI/4)
 rect(-7,-7,14,14,'#122335',3,white)
 rect(-4,-4,8,8,'#ffe3a1',1)
 ctx.restore()
 zone('plateSpot',x-19,y-19,38,38,open)
 if(!layers.geography)return
 const width=small?(en?121:104):(en?188:174)
 const span=small?29:Math.min(264,box.w/2-width-10)
 const sign=x+span+width<box.x+box.w?1:-1
 const px=x+span*sign,py=y+(mode?1:-1)*(small?40:56)
 const left=sign>0?px:px-width
 if(left<box.x||left+width>box.x+box.w||Math.abs(py-cy)>box.h/2-22)return
 ctx.beginPath();ctx.moveTo(x+8*sign,y);ctx.lineTo(px,py)
 ctx.strokeStyle='#12233587';ctx.lineWidth=3;ctx.stroke()
 ctx.strokeStyle=white;ctx.lineWidth=1.45;ctx.stroke()
 const h=small?32:44
 rect(left,py-h/2,width,h,hover==='plateDetail'?'#f2f9ff':'#d2e9ff',h/2)
 label(region.title,left+width/2-8,py,small?13:17,ink,'center',620,width-32)
 label('›',left+width-16,py-1,small?21:25,ink)
 zone('plateDetail',left,py-22,width,44,open)
}
function arrows(small){
 if(!layers.geography&&!layers.plateArrows)return
 const lens=localLens(T,plateDemo.mode),box=plateBox,m=plateModes[plateDemo.mode]
 if(!tip){tip=new T.Vector3();center=new T.Vector3()}
 for(let i=0;i<2;i++){
  const side=i?1:-1
  center.set(side*(32+pose.x),7,side*pose.z-(plateDemo.mode===2?13:0))
  tip.copy(center)
  tip.x+=side*m.x*9;tip.z+=side*m.z*9
  center.project(lens);tip.project(lens)
  const x=box.x+(center.x+1)*box.w/2,y=box.y+(1-center.y)*box.h/2
  const dx=(tip.x-center.x)*box.w,dy=(center.y-tip.y)*box.h
  const tilt=Math.atan2(dy,dx)
  const endOn=Math.hypot(dx,dy)<.045*Math.min(box.w,box.h)
  const sign=endOn?Math.sign(center.z-tip.z):0
  if(Math.abs(center.x)>.88||Math.abs(center.y)>.8||Math.abs(center.x)<.065&&Math.abs(center.y)<.11)continue
  const len=Math.min(small?40:85,box.w*.132)
  if(layers.plateArrows)direction(x,y,tilt,len,small?3:5,colors[i],sign)
  if(layers.geography){
   const offset=layers.plateArrows?(small?21:30)+(sign?0:Math.abs(Math.sin(tilt))*len*.43):0
   const w=small?(en?106:87):(en?179:140),h=small?23:32,cy=y-offset
   if(cy-h/2<box.y)continue
   const bx=Math.max(box.x+w/2,Math.min(x,box.x+box.w-w/2))
   rect(bx-w/2,cy-h/2,w,h,'#05121de0',h/2,colors[i]+'99')
   label(regions[plateDemo.mode].names[i],bx,cy,small?13:17,colors[i],'center',600,w-12)
  }
 }
}
function modes(x,y,w,h,small){
 glass(x,y,w,h,h/2)
 const step=(w-12)/3
 plateModes.forEach(({name},i)=>{
  const l=x+6+i*step,id='boundary'+i,on=i===plateDemo.mode,cy=y+h/2
  pill(id,l+1,y+5,step-2,h-10,on)
  const size=small?14:18
  const s=en&&small?0:small?11:16
  if(s){
   const cx=l+step/2-(en?53:small?21:30)
   for(const k of [-1,1])direction(cx+k*s*.67,cy,i===2?k*-Math.PI/2:k===-plateModes[i].x?Math.PI:0,s*.95,1.8,on?ink:cyan,0)
  }
  label(name,l+step*.5+s*1.14,cy,size,on?ink:white,'center',on?650:500,step-s*2.5-6)
  zone(id,l,y,step,h,()=>chooseBoundary(i))
 })
}
function options(x,y,w,small,stack){
 const controls=plateMap.local?['立体','侧视','俯视'].map((name,i)=>['plateView'+i,name,()=>aimPlates(i),plateView.angle===i]):
  [['plateHome','全球',()=>centerRegion(plateDemo.mode),true],
   ['plateZoom','放大局部',()=>changeScale(plateDemo.mode,true),false]]
 const switches=[['plateArrows','运动方向',()=>layers.plateArrows=!layers.plateArrows,layers.plateArrows],
  ['plateLabels','标注',()=>layers.geography=!layers.geography,layers.geography]]
 const draw=(item,a,b,c,h)=>tool(item[0],a,b,c,h,item[1],item[2],item[3],small?13:16)
 if(stack){
  const h=small?39:43
  for(const [title,items,l] of [['视角',controls,x],['图层',switches,x+w-(small?112:152)]]){
   const width=small?112:152,height=items.length*h+(small?12:49),top=y-height/2
   glass(l,top,width,height,22)
   if(!small)label(title,l+19,top+24,17,white,'left',600)
   items.forEach((it,i)=>draw(it,l+7,top+(small?6:40)+i*h,width-14,h))
  }
 }else{
  const unit=(w-10)/5.35
  glass(x,y,w,48,24)
  controls.forEach((it,i)=>draw(it,x+5+i*unit*3/controls.length,y+2,unit*3/controls.length,44))
  rect(x+5+unit*3,y+14,1,20,'#ffffff46',0)
  draw(switches[0],x+6+unit*3,y+2,unit*1.35-1,44)
  draw(switches[1],x+5+unit*4.35,y+2,unit,44)
 }
}
function timeline(cx,bottom,w,small,short){
 const clock=motion.plates,mode=plateModes[plateDemo.mode],region=regions[plateDemo.mode]
 const title=plateMap.local?mode.feature:region.title
 const x=cx-w/2,h=short?61:small?98:106,y=bottom-h
 const elapsed=en?(pose.years/1e6).toFixed(2)+' Myr':(pose.years/1e4).toFixed(1)+' 万年'
 const delta=(en?'Slip ':'相对位移 ')+pose.km.toFixed(1)+' km'
 const rate=plateRate+(en?' cm/yr':' cm/年')
 if(!short){
  label(title,cx,y-(small?54:62),small?19:23,white,'center',650)
  label(!plateMap.local?region.note:en&&small?['The continents push together and rise.','The land sinks as the plates pull apart.','The valley shifts along the fault.'][plateDemo.mode]:mode.note,cx,y-(small?28:30),small?14:16,muted,'center',450,w-8)
 }
 glass(x,y,w,h,small?22:27)
 const cy=y+(short?31:small?67:70),left=x+(small?31:42)
 if(!short){
  label(elapsed,x+22,y+26,small?14:17,cyan,'left',600,w*.31)
  label(rate,cx-(small?10:0),y+26,small?13:16,muted,'center',500,w*.23)
  label(delta,x+w-22,y+26,small?14:17,white,'right',550,w*.37)
 }
 const again=clock.elapsed>=plateDuration
 rect(left-20,cy-20,40,40,hover==='platePlay'?'#e6f4ff':'#bddcf5',20)
 if(again)icon('reset',left,cy,21,ink)
 else if(clock.playing){
  for(const k of [-1,1])rect(left+k*4-2,cy-7,4,14,ink,1)
 }else{
  ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(left-5,cy-9);ctx.lineTo(left+9,cy);ctx.lineTo(left-5,cy+9);ctx.fill()
 }
 zone('platePlay',left-23,cy-22,46,44,playPlates)
 const reset=x+w-30
 icon('reset',reset,cy,19,hover==='plateReset'?white:muted)
 zone('plateReset',reset-22,cy-22,44,44,()=>seekPlates(0))
 tool('plateRate',reset-80,cy-22,56,44,clock.rate+'×',()=>clock.rate=clock.rate===2?.5:clock.rate*2,false,small?15:17)
 const start=left+44,span=reset-102-start,v=span*pose.fraction
 setSlider({plates:true,x:start,w:span,y:cy-21,touchHeight:42})
 rect(start,cy-2.5,span,5,'#ffffff3d',3)
 if(v>0)rect(start,cy-2.5,v,5,cyan,3)
 for(let j=0;j<=4;j++)rect(start+span*j/4-1,cy-6,2,12,muted,1)
 rect(start+v-8,cy-8,16,16,white,8)
 if(short){
  const scale=plateMap.local?(en?'Relief exaggerated':'起伏放大'):(en?'Motion ×':'位移放大 ')+motionGain+(en?'':' 倍')
  label([t(title),scale,elapsed,delta].join('  ·  '),cx,y-14,13,white,'center',500,w)
 }
}
export function plateHud(W,H,small){
 const left=small?safe.left+10:30,right=small?W-safe.right-10:W-30
 const top=small?safe.top+6:20,bottom=small?H-safe.bottom-10:H-25
 const w=right-left,cx=(left+right)/2,short=small&&bottom-top<490,stack=!small||short&&w>565
 const backW=small?(en?110:86):152
 const cy=top+(small?22:26)
 glass(left,cy-21,backW,42,21)
 tool('plateBack',left,cy-22,backW,44,'‹  '+t(plateMap.local?'返回全球':'返回地球'),()=>plateMap.local?changeScale(plateDemo.mode,false):showPlates(false),false,small?14:17)
 const extra=small&&viewport.vrAvailable?58:0
 if(!small)sessionButtons()
 else{
  languageButton(right-extra,cy,50,38)
  if(extra)tool('vr',right-52,cy-22,52,44,'VR',enterVR)
 }
 const titleX=left+backW+(small?12:24)
 label('板块运动',titleX,small?cy:cy-3,small?17:23,white,'left',650,small?right-extra-titleX-60:215)
 const subtitle=plateMap.local?'局部示意 · 起伏放大':(en?'Globe · Motion ×':'全球示意 · 位移放大 ')+motionGain+(en?'':' 倍')
 if(!short)label(subtitle,small?cx:titleX,small?top+64:cy+24,small?13:14,muted,small?'center':'left',450,small?w:245)
 const mw=Math.min(w,small?400:484),my=small?top+(short?47:85):top+3
 modes(cx-mw/2,my,mw,small?46:58,small)
 const start=my+(small?50:73)+(stack?0:53),end=bottom-(short?88:small?167:191)
 options(left,stack?(start+end)/2:my+51,w,small,stack)
 const pad=stack?(small?113:160):0
 const height=Math.max(65,Math.min(end-start,(w-2*pad)*.93))
 const width=Math.max(100,w-2*pad)
 Object.assign(plateBox,{x:cx-width/2,y:(start+end-height)/2,w:width,h:height})
 plateSample(plateDemo.mode,motion.plates.elapsed,pose)
 if(plateMap.fade<.01){
  if(plateMap.local)arrows(small)
  else geographicGuides(small)
 }
 timeline(cx,bottom,Math.min(w,small?526:680),small,short)
}

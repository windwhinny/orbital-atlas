import {camera,layers,motion} from '../runtime/state.js'
import {launchPose,duration} from '../motion/launch.mjs'
import {flyToScale} from '../camera/zoom.js'
import {H,W} from './layout.js'
import {glass} from './glass.js'
import {ctx,cyan,white,muted,label,rect,icon} from './drawing.js'
import {tool,zone,ink,pill,divider} from './controls.js'
import {parentMotion} from './orbit.js'
import {setSlider} from './session.js'

const views=[['升空跟拍','rocket'],['箭体跟随','sight'],['轨迹总览','globe'],['地面定点','station']]
const modes=[['真实外观','rocket'],['热力图','temp'],['燃料透视','field']]
function list(left,title,items,index,change){
 const x=left?26:W-182,y=H*.5-86
 glass(x,y,156,left?207:212,22)
 label(title,x+20,y+24,17,white,'left',600)
 function option(i,name,glyph,on,top,fn){
  const id=(left?'launchCam':'launchLayer')+i
  pill(id,x+9,top,138,35,on)
  icon(glyph,x+30,top+17,18,on?ink:muted)
  label(name,x+48,top+17,16,on?ink:white,'left',on?600:450)
  zone(id,x+5,top-2,146,39,fn)
 }
 items.forEach(([name,glyph],i)=>option(i,name,glyph,index===i,y+43+i*39,()=>change(i)))
 if(!left){
  divider(x+8,y+161,140)
  option(3,'飞行轨迹','sat',layers.launchPath,y+168,()=>layers.launchPath=!layers.launchPath)
 }
}
function telemetry(p){
 const x=W/2-277,y=25
 glass(x,y,554,68,21)
 const items=[['飞行阶段',p.phase],['高度',p.h<1?Math.round(p.h*1000)+' m':p.h.toFixed(1)+' km'],['速度',p.v.toFixed(2)+' km/s'],['模拟时间','T+'+Math.floor(p.t)+' s']]
 for(let i=0;i<4;i++){
  const a=x+[24,184,310,434][i]
  if(i)rect(a-16,y+15,1,38,'#e1efff33',0)
  label(items[i][0],a,y+18,13,muted,'left')
  label(items[i][1],a,y+43,18,i?white:cyan,'left',600)
 }
}
function layerKey(p){
 const x=W-266,y=H/2+139
 if(layers.launchMode===2){
  glass(x,y,240,109,18)
  for(let i=0;i<2;i++){
   const v=i?p.fuel2:p.fuel1,top=y+20+i*31
   label(i?'二级':'一级',x+17,top,15,white,'left')
   rect(x+60,top-3,110,6,'#ffffff33',3)
   if(v>.01)rect(x+60,top-3,110*v,6,cyan,3)
   label(Math.round(v*100)+'%',x+223,top,14,white,'right')
  }
  for(let i=0;i<2;i++){
   rect(x+19+i*100,y+81,10,10,i?'#5adcf6':'#ffa338',3)
   label(i?'氧化剂':'燃料',x+38+i*100,y+86,14,muted,'left')
  }
 }else if(layers.launchMode===1){
  glass(x,y,240,98,18)
  label('相对热度 · 示意',x+16,y+20,15,white,'left',550)
  const g=ctx.createLinearGradient(x+46,0,x+194,0)
  ;['#1037ac','#14deff','#ffd344','#ff3511'].forEach((c,i)=>g.addColorStop(i/3,c))
  rect(x+46,y+44,148,6,g,3)
  label('低',x+24,y+47,13);label('高',x+216,y+47,13)
  label(p.h>95?'高空稀薄，气动加热减弱':p.heat>.07?'迎风面压缩空气，头部升温':p.engine?'发动机与尾焰温度较高':'气动加热随速度和密度变化',x+120,y+75,14,muted)
 }
}
export function launchPanels(){
 const m=motion.launch,end=duration(m.orbit),p=launchPose(m.elapsed,m.orbit)
 list(true,'视角',views,camera.launchView,i=>{
  camera.launchView=i;camera.yaw=-2;camera.pitch=-.12;flyToScale('rocket')
 })
 list(false,'图层',modes,layers.launchMode,i=>layers.launchMode=i)
 telemetry(p);layerKey(p)
 const x=W/2-377,y=H-140
 parentMotion(377)
 glass(x,y,754,117,23)
 const done=m.elapsed>=end
 tool('launchPlay',x+13,y+9,100,40,m.playing?'暂停':done?'重新发射':m.elapsed?'继续':'点火发射',()=>{
  if(done)m.elapsed=0
  m.playing=!m.playing
 },true)
 icon('reset',x+137,y+29,18,cyan)
 zone('launchReset',x+117,y+8,40,42,()=>{m.playing=false;m.elapsed=0})
 for(let i=0;i<2;i++)tool('launchRoute'+i,x+175+i*110,y+10,108,38,i?'入轨释放':'亚轨道落海',()=>{
  if(m.orbit!==!!i)Object.assign(m,{orbit:!!i,elapsed:0,playing:false})
 },m.orbit===!!i,15)
 ;[.25,1,2,5].forEach((v,i)=>tool('launchRate'+i,x+487+i*63,y+11,61,36,v+'×',()=>m.rate=v,m.rate===v,15))
 const start=x+34,span=686,u=m.elapsed/end
 rect(start,y+68,span,4,'#d8e6fa50',2)
 if(u)rect(start,y+68,span*u,4,cyan,2)
 const stops=m.orbit?[[0,'点火'],[19,'一级分离'],[37,'入轨开舱'],[43,'释放'],[53,'展翼'],[82,'绕行一周']]:
  [[0,'点火'],[19,'一级分离'],[28,'关机分离'],[34,'最高点'],[42,'再入'],[56,'落海']]
 for(const [t,name] of stops){
  const pos=start+t/end*span
  rect(pos-2,y+66,4,8,white,2)
  label(name,pos,y+94,13,t<=m.elapsed?white:muted,t===end?'right':'center')
  zone('launchJump'+t,pos-(t===end?65:25),y+81,t===end?77:50,30,()=>{m.elapsed=t;m.playing=false})
 }
 rect(start+span*u-7,y+63,14,14,white,7)
 setSlider({launch:true,x:start,w:span,y:y+49})
 const ax=x+770
 glass(ax,H-115,282,92,22)
 label('近地速度参考',ax+16,H-94,14,cyan,'left',600)
 label('第一宇宙速度   7.9 km/s · 环绕',ax+16,H-68,15,white,'left')
 label('第二宇宙速度 11.2 km/s · 逃逸',ax+16,H-45,15,white,'left')
 const tip=camera.launchView===3&&p.h>.04?'火箭已离开发射台上空，切换「升空跟拍」或「轨迹总览」继续观察。':p.splash?'试验舱落海。对比入轨路线，观察横向加速的作用。':p.release>.9?'卫星以约 7.67 km/s 横向飞行，在 400 km 高度绕地球运行。':
  !p.orbit&&p.t>=220?'横向速度不足，轨迹与地表相交，试验舱将落入海中。':
  p.t<10?'向上飞能升高，向前加速才能入轨。拖动时间轴可回看分离。':
  p.t<145?'一级燃烧推进剂，火箭逐渐转向，积累横向速度。':
  p.t<155?'一级耗尽后脱落，减轻二级继续加速时的负担。':
  p.t<510?'二级持续加速。真空里没有空气，发动机依靠自带的氧化剂工作。':
  '发动机关机，载荷舱打开。卫星与二级分离后展开太阳翼。'
 ctx.save();ctx.shadowColor='#061329';ctx.shadowBlur=6;ctx.lineWidth=3;ctx.strokeStyle='#0c192999'
 ctx.font='500 16px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.strokeText(tip,W/2,y-21)
 label(tip,W/2,y-21,16,white);ctx.restore()
}

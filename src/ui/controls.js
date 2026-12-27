import {cams,earthLayerRows} from '../features/earth/controls.mjs'
import {setDay} from '../runtime/motion.js'
import {stops,zoomTree} from '../camera/ranges.js'
import {currentScale,flyToScale} from '../camera/zoom.js'
import {enterVR} from '../input/xr.js'
import {calendar,phases,seasons,starts,terms} from '../motion/calendar.js'
import {cameraChoice,choose,flipLayer,navigate,setCamera} from '../runtime/commands.js'
import {registry} from '../runtime/registry.js'
import {pi,r,rad,tau} from '../runtime/setup.js'
import {baseLayers,camera,lastScene,layers,motion} from '../runtime/state.js'
import {ctx,cyan,icon,label,lunarModes,muted,rect,white} from './drawing.js'
import {glass} from './glass.js'
import {H,W} from './layout.js'
import {bodySelector} from './moon.js'
import {actions,hover,setSlider,setTab,slide,tab} from './session.js'

function zone(id,x,y,w,h,fn){actions.push({id,x,y,w,h,fn})}
function row(items,y,h=44,width=842){
 const w=width/items.length,x=(W-width)/2
 items.forEach(([name,fn,on],i)=>{
  const id='ctrl'+i,l=x+i*w
  pill(id,l+3,y,w-6,h,on)
  label(name,l+w/2,y+h/2,Math.min(18,(w-14)/Math.max(1,name.length)),on?ink:white)
  zone(id,l+2,y,w-4,h,fn)
 })
}
function breadcrumb(){
 ctx.save()
 ctx.shadowColor='#010712ea';ctx.shadowBlur=5;ctx.shadowOffsetY=1
 const trail=zoomTree.breadcrumb(camera.body),section=trail.length-1
 const x=38
 ctx.save();ctx.translate(x+20,45);ctx.strokeStyle=cyan;ctx.lineWidth=1.6
 for(const [a,b,t] of [[13,13,0],[21,6,-.56]]){ctx.beginPath();ctx.ellipse(0,0,a,b,t,0,tau);ctx.stroke()}
 ctx.beginPath();ctx.arc(10,-13,2,0,tau);ctx.fillStyle=cyan;ctx.fill();ctx.restore()
 label('星野',x+54,45,21,white,'left',700)
 ctx.save();ctx.font='13px monospace';ctx.fillStyle=muted;ctx.textBaseline='middle'
 Array.from('ORBITAL ATLAS').forEach((ch,i)=>ctx.fillText(ch,x+111+9*i,45));ctx.restore()
 let cursor=x
 trail.forEach((node,i)=>{
  const name=stops[node].name
  if(node===camera.body){bodySelector(cursor,i);return}
  const id='level'+i,w=name.length*18
  label(name,cursor,90,18,i===section||hover===id?cyan:muted,'left')
  zone(id,cursor-6,70,w+14,40,()=>navigate(i))
  cursor+=w+20
  if(i<section){label('›',cursor,90,22,'#ffffff89');cursor+=20}
 })
 ctx.restore()
 zoomRail()
 if(!r.xr.isPresenting){
  rect(W-146,25,116,40,hover==='vr'?'#e0efff':'#d7e8f9',20,'#ffffff9c')
  icon('vr',W-122,45,20,ink);label('进入 VR',W-77,45,16,ink,'center',650)
  zone('vr',W-148,21,120,48,enterVR)
 }
}
const ink='#112437'
function pill(id,x,y,w,h,on,rounded=h/2){
 const hot=hover===id
 if(!on&&!hot)return
 rect(x,y,w,h,on?(hot?'rgba(232,244,255,.97)':'rgba(194,220,244,.92)'):'rgba(255,255,255,.112)',rounded,on?'#e6f2ff78':'#ffffff3d')
}
function divider(x,y,w){
 const g=ctx.createLinearGradient(x,y,x+w,y)
 g.addColorStop(0,'#ffffff00');g.addColorStop(.48,'#ffffff36');g.addColorStop(1,'#ffffff00')
 rect(x,y,w,1,g,0)
}
function tool(id,x,y,w,h,text,fn,on=false,size=16){
 pill(id,x+1,y+2,w-2,h-4,on)
 label(text,x+w/2,y+h/2,size,on?ink:white,'center',on?580:400)
 zone(id,x,y,w,h,fn)
}
function sidebars(){
 const h=camera.focus===2?200:126,x=26,y=(H-h)/2,w=158
 glass(x,y,w,h,23)
 label('视角',x+20,y+23,17,white,'left',600)
 cams.forEach(([i,name,glyph],j)=>{
  const id='camera'+i,top=y+40+j*39,active=i===camera.focus&&!camera.view
  pill(id,x+9,top+2,w-18,35,active)
  icon(glyph,x+30,top+19.5,19,active?ink:muted)
  label(name,x+49,top+19.5,16,active?ink:white,'left',active?580:400)
  zone(id,x+5,top,w-10,39,()=>cameraChoice(i))
 })
 if(camera.focus===2){
  divider(x+8,y+122,w-16)
  tool('pair',x+8,y+127,70,32,'地月',()=>setCamera({view:camera.view===1?0:1}),camera.view===1,15)
  tool('system',x+80,y+127,70,32,'地日',()=>setCamera({view:camera.view===2?0:2}),camera.view===2,15)
  tool('lens',x+8,y+159,142,34,'望远镜   '+Number(camera.lens.toFixed(1))+'×',()=>setCamera({view:0,lens:camera.lens<10?10:camera.lens<50?50:1}),!camera.view&&camera.lens!==1,15)
 }
 const width=144,left=W-26-width,footer=43+35*earthLayerRows.length+2
 const height=footer+47,top=(H-height)/2
 glass(left,top,width,height,24)
 label('图层',left+19,top+23,17,white,'left',600)
 icon('reset',left+width-26,top+23,16,hover==='clear'?white:muted)
 zone('clear',left+width-49,top+3,43,38,()=>Object.assign(layers,baseLayers))
 earthLayerRows.forEach(([key,name,glyph],i)=>{
  const id='layer'+(i+1),on=layers[key],y=top+43+i*35
  pill(id,left+9,y+2,width-18,31,on)
  icon(glyph,left+30,y+17.5,18,on?ink:muted)
  label(name,left+49,y+17.5,16,on?ink:white,'left',on?580:400)
  zone(id,left+5,y,width-10,35,()=>flipLayer(key))
 })
 divider(left+8,top+footer,width-16)
 tool('heatKind',left+9,top+footer+6,61,34,layers.heatKind===1?'气温':'光照',()=>{layers.heatKind=3-layers.heatKind},layers.heat,15)
 tool('markers',left+73,top+footer+6,62,34,'标记',()=>layers.markers=!layers.markers,layers.markers,15)
}
function motionBar(){
 const m=motion,{month,date,dec}=calendar(m.day),deg=dec/rad
 const baseX=W/2-262.5,y=H-78,rate=['慢','标准','快','实时']
 const lunarTags=m.lunarKind===4?phases:m.lunarKind===5?['食前','日偏食','日全食','日偏食','食后']:['食前','月偏食','月全食','月偏食','食后']
 const event=lunarTags[m.lunarKind===4?Math.round(m.phase)%8:m.stage]
 const info=[
  ['自转','spinning','spinSpeed',rate[m.spinSpeed]],
  ['绕日','orbiting','orbitSpeed',(month+1)+'月'+date+'日'],
  ['地月','auto','lunarSpeed',event],
  ['天宫','satelliteRunning','satelliteSpeed',rate[m.satelliteSpeed]]
 ]
 const order=layers.satellites||tab===3?[1,0,2,3]:[1,0,2]
 glass(baseX,y,525,56,28)
 if(order.length===4)glass(baseX+535,y,187,56,28)
 order.forEach((i,j)=>{
  const [name,key,speed,value]=info[i]
  const l=baseX+9+j*169+(j===3?28:0),open=tab===i,id='motion'+i
  if(open||hover===id)rect(l+2,y+7,165,42,open?'#ffffff1f':'#ffffff12',21,'#ffffff25')
  const run=m[key]
  const fg=run?cyan:white
  rect(l+9,y+13,30,30,run?'#bcdafe2b':'#ffffff12',15,hover==='run'+i?'#ffffffcc':run?'#b8daff4a':'#ffffff36')
  if(run){for(const off of [19,26])rect(l+off,y+22,3,12,fg,1)}
  else {ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(l+20,y+22);ctx.lineTo(l+30,y+28);ctx.lineTo(l+20,y+34);ctx.fill()}
  zone('run'+i,l,y+4,46,48,()=>{if(key==='auto'&&!m.auto)m.phasePlayback='step';m[key]=!m[key]})
  label(name,l+48,y+28,16,white,'left',550)
  label(value,l+115,y+28,15,open?cyan:muted)
  ctx.beginPath();ctx.moveTo(l+148,y+(open?26:30));ctx.lineTo(l+152,y+(open?30:26));ctx.lineTo(l+156,y+(open?26:30));ctx.lineWidth=1.35;ctx.strokeStyle=muted;ctx.stroke()
  zone(id,l+46,y+4,122,48,()=>setTab(open?-1:i))
  if(j<2)rect(l+168.5,y+18,1,20,'#ffffff22',0)
 })
 if(tab<0)return
 const x=W/2-427,[name,key,speed]=info[tab]
 const rates=[['180 秒','60 秒','20 秒','实时'],['120 秒','48 秒','20 秒','实时'],['6 秒','3 秒','1.5 秒'],['180 秒','60 秒','20 秒','实时']][tab]
 const height=tab===1?137:tab===2?(m.lunarKind===4?145:103):64
 const start=y-height-10
 glass(x,start,854,height,24)
 function speeds(l,t,width){
  rates.forEach((v,i)=>tool('rate'+i,l+width*i,t,width-5,36,v,()=>m[speed]=i,m[speed]===i,16))
 }
 if(tab===1){
  const direct=Math.abs(deg)<.05?'赤道':(deg>0?'北纬 ':'南纬 ')+Math.abs(deg).toFixed(1)+'°'
  const hours=24*Math.acos(-Math.tan(40*rad)*Math.tan(dec))/pi
  label('直射 '+direct+'　北纬 40° 昼长 '+hours.toFixed(1)+' h　正午 '+(50+deg).toFixed(1)+'°',x+20,start+25,16,white,'left')
  speeds(x+496,start+7,87)
  setSlider({x:x+26,w:802,y:start+47})
  rect(slide.x,start+54,802,5,'#ffffff35',3)
  rect(slide.x,start+54,Math.max(1,802*m.day/365),5,cyan,3)
  starts.forEach((d,i)=>{
   const px=slide.x+802*d/365
   rect(px-1,start+50,2,12,'#e2eae4',1)
   if(i<12)label((i+1)+'月',px+33,start+73,14,i===month?'#e0f5ff':muted)
  })
  for(const d of terms)rect(slide.x+802*d/365-2,start+50,4,12,'#9ecdf3',2)
  rect(slide.x+802*m.day/365-9,start+47,18,18,cyan,9)
  seasons.forEach((n,i)=>tool('term'+i,x+16+i*207,start+89,201,38,n,()=>setDay(terms[i]),Math.floor(m.day)===terms[i]))
 }else if(tab===2){
  ;[4,5,6].forEach((v,i)=>tool('kind'+v,x+15+i*107,start+9,100,36,lunarModes[v],()=>{m.lunarKind=v;m.timer=0;m.phasePlayback='step'},m.lunarKind===v))
  label('每步',x+486,start+27,16,muted)
  speeds(x+532,start+9,102)
  if(m.lunarKind===4){
   setSlider({x:x+164,y:start+50,w:652,moon:true})
   label('月球轨道角 '+Math.round(m.phase*45)+'°',x+82,start+68,16,cyan)
   rect(slide.x,start+65,slide.w,6,'#ffffff35',3)
   rect(slide.x,start+65,Math.max(1,slide.w*m.phase/8),6,cyan,3)
   for(let i=0;i<=8;i++)rect(slide.x+i*slide.w/8-1,start+61,2,14,muted,1)
   rect(slide.x+slide.w*m.phase/8-9,start+59,18,18,'#ffd679',9)
  }
  const n=lunarTags.length,w=824/n
  lunarTags.forEach((tag,i)=>tool('phase'+i,x+16+i*w,start+(m.lunarKind===4?95:55),w-6,38,tag,()=>{
   if(m.lunarKind===4)m.phase=i;else m.stage=i
   m.timer=0
  },i===(m.lunarKind===4?Math.round(m.phase)%8:m.stage),16))
 }else{
  label(tab===0?'地球自转周期':'天宫绕地周期',x+24,start+32,18,white,'left')
  speeds(x+210,start+14,156)
 }
}
function lessonBar(){
 const items=registry.list(camera.body)
 if(!items.length)return
 const widths=items.map(item=>item.title.length*15+56)
 const w=widths.reduce((sum,n)=>sum+n,0)+14,x=(W-w)/2,y=20
 glass(x,y,w,48,24)
 let l=x+7
 items.forEach(({id,button,title,icon:glyph},j)=>{
  const width=widths[j],active=lastScene.get(camera.body)===id
  pill(button,l+1,y+6,width-2,36,active)
  icon(glyph,l+21,y+24,18,active?ink:muted)
  label(title,l+width/2+11,y+24,16,active?ink:white,'center',active?580:430)
  zone(button,l,y-1,width,50,()=>choose(id))
  l+=width
 })
}
function legend(){
 const x=W-170,y=H/2+195
 glass(x,y,144,47,18)
 const g=ctx.createLinearGradient(x+12,0,x+132,0)
 ;['#203766','#267fc2','#72d5eb','#a0e1f9','#67cfa8','#ffc34c','#e2472a'].forEach((c,i)=>g.addColorStop(i/6,c))
 rect(x+12,y+10,120,6,g,3)
 label('−30°',x+11,y+30,14,white,'left');label('0°',x+72,y+30,14);label('30°C',x+132,y+30,14,white,'right')
}

// The breadcrumb selects a body. This rail selects a range on that body's path.
function zoomRail(){
 const path=zoomTree.path(camera.body),active=currentScale()
 const spanOf=id=>stops[id].name.length>3?78:stops[id].name.length===3?60:44
 const width=12+path.reduce((w,id)=>w+spanOf(id),0)
 let x=W-(r.xr.isPresenting?28:158)-width
 glass(x,24,width,42,21)
 x+=6
 for(const id of path){
  const name=stops[id].name,span=spanOf(id)
  const key='range-'+id,on=id===active
  pill(key,x,29,span,32,on)
  label(name,x+span/2,45,14,on?ink:muted,'center',on?600:450)
  zone(key,x,23,span,44,()=>flyToScale(id))
  x+=span
 }
}
function outerPanels(){
 const galaxy=currentScale()==='galaxy'
 const title=galaxy?'银河系':'太阳系'
 const text=galaxy?'旋臂结构示意  ·  太阳系距银心约 2.6 万光年':'八大行星轨道  ·  亮点为位置标记'
 label(title,W/2,45,21,white,'center',600)
 glass(W/2-221,H-80,442,54,27)
 label(text,W/2,H-53,16,white)
}

export {breadcrumb,divider,ink,legend,lessonBar,motionBar,outerPanels,pill,sidebars,tool,zone}

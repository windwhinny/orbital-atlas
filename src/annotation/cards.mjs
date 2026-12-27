export function createCards({ctx,glass,label,rect,tool,zone,icon,white,muted,cyan,ink,format,director:d,ask,motion,camera}){
 const box={x:0,y:0,w:306,h:0}
 const cache=new Map()
 function linesOf(text){
  if(cache.has(text))return cache.get(text)
  ctx.font='400 16px system-ui,sans-serif'
  const lines=['']
  for(const ch of text){
   if(!'，。？！、；：'.includes(ch)&&ctx.measureText(lines[lines.length-1]+ch).width>254)lines.push('')
   lines[lines.length-1]+=ch
  }
  if(cache.size>64)cache.clear()
  cache.set(text,lines)
  return lines
 }
 function draw(W,H,xr,side,hidden,hover){
  const note=d.note,step=d.index,tour=step>=0,question=d.question
  const left=W-(xr?162:292)
  if(!tour){
   glass(left,25,128,40,20)
   icon('seasons',left+24,45,18,cyan)
   label('北京四季课',left+78,45,16,hover==='teach'?white:cyan)
   zone('teach',left,21,128,48,d.start)
  }
  if(!note||!note.content.title){box.h=0;return}
  const customDate=tour&&!question&&note.patch&&(Math.floor(motion.day)!==note.patch.motion.day||!motion.tilt)
  const {title,value,description}=customDate?{
   title:'北京 · {{earth.date}}',value:'正午 {{beijing.noon}}°   白昼 {{beijing.hours}} 小时',
   description:'拖动日期，比较太阳高度和白昼时长。切换讲解步骤可回到预设日期。'
  }:note.content
  const lines=description?linesOf(format(description)):[]
  const extra=note.comparison&&!customDate?68:0
  const w=box.w,h=105+lines.length*24+extra+(tour||question?55:8)
  const compact=camera.focus===0&&!camera.nearby&&h<=208&&H>=870
  const x=compact?32:side==='right'?W-198-w:198,y=compact?115:Math.max(124,Math.min(H*.143,H-249-h))
  Object.assign(box,{x,y,h})
  glass(x,y,w,h,22)
  const caption=hidden?'目标在视野外或被遮挡':question?'课堂提问':tour?'北京四季课    0'+(step+1)+' / 0'+d.total:'观察提示'
  label(caption,x+20,y+24,14,cyan,'left',550)
  label('×',x+w-24,y+23,23,hover==='dismiss'?white:muted)
  zone('dismiss',x+w-48,y,48,45,question?d.resume:d.close)
  const heading=format(title),key=format(value)
  ctx.save();ctx.font='600 22px system-ui,sans-serif';ctx.fillStyle=white;ctx.textAlign='left'
  ctx.fillText(heading,x+19,y+53,w-38)
  ctx.fillStyle=cyan;ctx.font='550 16px system-ui,sans-serif';ctx.fillText(key,x+20,y+80,w-40);ctx.restore()
  lines.forEach((line,i)=>label(line,x+20,y+107+i*24,16,white,'left',400))
  if(extra){
   const top=y+118+lines.length*24
   for(const [i,name,noon,hours] of [[0,'夏至','73.4°','14.8 h'],[1,'冬至','26.6°','9.2 h']]){
    const cy=top+i*28
    label(name,x+20,cy,15,muted,'left')
    label(noon,x+70,cy,16,white,'left')
    rect(x+133,cy-3,i?65:104,6,i?'#a4c3e7':'#f1d298',3)
    label(hours,x+w-16,cy,15,white,'right')
   }
  }
  const base=y+h-48
  if(question)tool('resume',x+15,base,w-30,39,'返回讲解',d.resume,true)
  else if(tour){
   if(step>0)tool('prev',x+9,base,70,39,'上一步',d.prev,false,16)
   tool('pause',x+80,base,62,39,d.playing?'暂停':'继续',d.toggle)
   tool('ask',x+143,base,69,39,'提问',ask)
   tool('next',x+211,base,86,39,step===d.total-1?'完成':'下一步',d.next,true)
  }
  zone('noteCard',x,y,w,h,()=>{})
 }
 return {box,draw}
}

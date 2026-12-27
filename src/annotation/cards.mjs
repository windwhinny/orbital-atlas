export function createCards({ctx,glass,label,tool,zone,white,muted,cyan,format,getDirector,camera}){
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
 function draw(W,H,side,hidden,hover){
  const d=getDirector(),note=d.note,step=d.index,tour=step>=0,question=d.question
  if(!note||!note.content.title){box.h=0;return}
  const {title,value,description}=note.content
  const lines=description?linesOf(format(description)):[]
  const w=box.w,h=105+lines.length*24+(tour||question?55:8)
  const compact=camera.focus===0&&!camera.nearby&&h<=208&&H>=870
  const x=compact?32:side==='right'?W-198-w:198,y=compact?115:Math.max(124,Math.min(H*.143,H-249-h))
  Object.assign(box,{x,y,h})
  glass(x,y,w,h,22)
  const caption=hidden?'目标在视野外或被遮挡':question?'课堂提问':tour?'讲解    '+(step+1)+' / '+d.total:'观察提示'
  label(caption,x+20,y+24,14,cyan,'left',550)
  label('×',x+w-24,y+23,23,hover==='dismiss'?white:muted)
  zone('dismiss',x+w-48,y,48,45,question?d.resume:d.close)
  const heading=format(title),key=format(value)
  ctx.save();ctx.font='600 22px system-ui,sans-serif';ctx.fillStyle=white;ctx.textAlign='left'
  ctx.fillText(heading,x+19,y+53,w-38)
  ctx.fillStyle=cyan;ctx.font='550 16px system-ui,sans-serif';ctx.fillText(key,x+20,y+80,w-40);ctx.restore()
  lines.forEach((line,i)=>label(line,x+20,y+107+i*24,16,white,'left',400))
  const base=y+h-48
  if(question)tool('resume',x+15,base,w-30,39,'返回讲解',d.resume,true)
  else if(tour){
   if(step>0)tool('prev',x+10,base,90,39,'上一步',d.prev,false,16)
   tool('pause',x+105,base,90,39,d.playing?'暂停':'继续',d.toggle)
   tool('next',x+211,base,86,39,step===d.total-1?'完成':'下一步',d.next,true)
  }
  zone('noteCard',x,y,w,h,()=>{})
 }
 return {box,draw}
}

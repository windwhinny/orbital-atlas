import {en,t} from '../i18n/locale.js'
export function createCards({ctx,glass,label,rawLabel,tool,zone,white,muted,cyan,format,getDirector,camera}){
 const box={x:0,y:0,w:306,h:0}
 const cache=new Map()
 function linesOf(text){
  if(cache.has(text))return cache.get(text)
  ctx.font='400 16px system-ui,sans-serif'
  const lines=['']
  for(const ch of text.match(/[a-zA-Z0-9’.-]+|./gu)??[]){
   if(!'，。？！、；：'.includes(ch)&&ctx.measureText(lines[lines.length-1]+ch).width>254)lines.push('')
   lines[lines.length-1]+=ch
  }
  if(cache.size>64)cache.clear()
  cache.set(text,lines)
  return lines
 }
 function draw(W,H,side,hidden,hover,area=null){
  const d=getDirector(),note=d.note,step=d.index,tour=step>=0,question=d.question
  if(!note||!note.content.title){box.h=0;return}
  const {title,value,description}=note.content
  const local=str=>format(note.builtin?t(str):str)
  const lines=description?linesOf(local(description)):[]
  const w=306,footer=tour||question?55:8
  const line=area?Math.max(15,Math.min(24,(area.h-footer-90)/Math.max(1,lines.length))):24
  const h=(area?90:105)+lines.length*line+footer
  const compact=camera.focus===0&&h<=208&&H>=870
  const x=area?area.x+(area.w>600?0:(area.w-w)/2):compact?32:side==='right'?W-198-w:198
  const y=area?area.y:compact?115:Math.max(124,Math.min(H*.143,H-249-h))
  Object.assign(box,{x,y,h})
  glass(x,y,w,h,22)
  const caption=hidden?'目标在视野外或被遮挡':question?'课堂提问':tour?(en?'Lesson    ':'讲解    ')+(step+1)+' / '+d.total:'观察提示'
  label(caption,x+20,y+24,14,cyan,'left',550)
  label('×',x+w-24,y+23,23,hover==='dismiss'?white:muted)
  zone('dismiss',x+w-48,y,48,45,question?d.resume:d.close)
  const heading=local(title),key=local(value)
  ctx.save();ctx.font='600 22px system-ui,sans-serif';ctx.fillStyle=white;ctx.textAlign='left'
  ctx.fillText(heading,x+19,y+(area?47:53),w-38)
  ctx.fillStyle=cyan;ctx.font='550 16px system-ui,sans-serif';ctx.fillText(key,x+20,y+(area?69:80),w-40);ctx.restore()
  lines.forEach((text,i)=>rawLabel(text,x+20,y+(area?91:107)+i*line,Math.min(16,line-1),white,'left',400,264))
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

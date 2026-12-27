import {references,spinRates} from '../features/planets/controls.mjs'
import {layers} from '../runtime/state.js'
import {ink,pill,tool,zone} from './controls.js'
import {muted,white,icon,label} from './drawing.js'
import {glass} from './glass.js'
import {H,W} from './layout.js'

export function choices(x,title,rows){
 const y=(H-54-39*rows.length)/2
 glass(x,y,152,54+39*rows.length,21)
 label(title,x+20,y+23,16,muted,'left',550)
 rows.forEach(([id,text,glyph,selected,fn],i)=>{
  const t=y+43+i*39,col=selected?ink:white
  pill(id,x+9,t,134,35,selected,14);icon(glyph,x+31,t+17,18,col)
  label(text,x+49,t+17,16,col,'left',selected?600:480)
  zone(id,x+6,t-1,140,38,fn)
 })
}

export function planetPanel(id,extra=[]){
 const flags=layers.planetLayers[id]
 const rows=flags?references.map(([key,name,glyph])=>
  [key,name,glyph,flags[key],()=>flags[key]=!flags[key]]):[]
 choices(W-178,'图层',[...rows,...extra])
}
export function spinTools(clock,x,y,width,button='run0'){
 const w=(width-90)/4
 tool(button,x,y,84,38,clock.spin?'暂停自转':'开启自转',()=>clock.spin=!clock.spin,clock.spin,15)
 spinRates.forEach((text,i)=>tool('rate'+i,x+90+i*w,y,w-1,38,text,()=>clock.spinSpeed=i,clock.spinSpeed===i,14))
}

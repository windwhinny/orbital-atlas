import {cutAngles,strata} from '../features/earth/interior.mjs'
import {faceCut} from '../runtime/commands.js'
import {layers} from '../runtime/state.js'
import {en,t} from '../i18n/locale.js'
import {glass} from './glass.js'
import {ctx,label,muted,white} from './drawing.js'
import {ink,pill,tool,zone} from './controls.js'
import {stratum,selectStratum} from './session.js'

export function cutTools(){
 return [...cutAngles.map(a=>['cut'+a,a+'°',()=>layers.cutAngle=a,layers.cutAngle===a]),
  ['faceCut','切口朝向我',faceCut,false]]
}

export function sectionControls(H){
 const y=H/2+77
 glass(26,y,158,116,22)
 label('剖切角度',46,y+22,16,white,'left',600)
 cutTools().forEach(([id,name,fn,on],i)=>{
  if(i===3)tool(id,35,y+75,140,32,name,fn,false,15)
  else tool(id,34+47*i,y+39,47,34,name,fn,on,14)
 })
}

export function sectionLegend(x,y,w,small=false){
 const narrow=w<300,columns=narrow?2:4,step=small?36:40
 const top=y+8,base=top+step*(4/columns),h=base-y+(narrow?59:small?54:66)
 const span=(w-16)/columns
 const selected=strata[stratum]
 glass(x,y,w,h,22)
 strata.forEach(({color,name},i)=>{
  const id='stratum'+i,active=i===stratum
  const l=x+8+i%columns*span,b=top+Math.floor(i/columns)*step
  pill(id,l+1,b+1,span-2,step-2,active)
  const s=small?13:16
  const text=t(name)
  ctx.font='550 '+s+'px system-ui,sans-serif'
  const width=Math.min(span-26,ctx.measureText(text).width)
  const cx=l+(span-width-16)/2
  ctx.beginPath();ctx.arc(cx+5,b+step/2,5,0,Math.PI*2)
  ctx.fillStyle=color;ctx.fill();ctx.strokeStyle='#00000055';ctx.lineWidth=1;ctx.stroke()
  label(name,cx+16,b+step/2,s,active?ink:white,'left',550,span-26)
  zone(id,l,b,span,step,()=>selectStratum(i))
 })
 const depth=(en?'Depth ~':'深度约 ')+selected.depth+'–'+selected.end+' km'
 const center=x+w/2
 if(narrow){
  label(depth,center,base+15,13,white,'center',500,w-12)
  label(selected.material,center,base+36,13,muted,'center',500,w-12)
 }else{
  label(depth+'   ·   '+t(selected.material),center,base+(small?13:17),small?14:17,white,'center',550,w-22)
  label(selected.note,center,base+(small?34:43),small?13:15,muted,'center',400,w-24)
 }
 zone('sectionLegend',x,y,w,h,()=>{})
}

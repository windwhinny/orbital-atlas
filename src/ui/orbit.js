import {en,t} from '../i18n/locale.js'
import {fleet} from '../features/orbit/fleet.mjs'
import {selectBody} from '../runtime/targets.js'
import {flight} from '../camera/flight.js'
import {stops} from '../camera/ranges.js'
import {camera,motion} from '../runtime/state.js'
import {H,W} from './layout.js'
import {glass} from './glass.js'
import {hover} from './session.js'
import {ctx,cyan,white,muted,label,rect} from './drawing.js'
import {tool,zone} from './controls.js'

function playback(id,x,y,playing,toggle){
 rect(x-17,y-17,34,34,hover===id?'#cbdef060':'#c2dcf429',17,'#d5edff50')
 if(playing)for(const dx of [-5,2])rect(x+dx,y-6,3,12,cyan,1)
 else{
  ctx.fillStyle=cyan;ctx.beginPath();ctx.moveTo(x-4,y-7);ctx.lineTo(x+7,y);ctx.lineTo(x-4,y+7);ctx.fill()
 }
 zone(id,x-21,y-21,42,42,toggle)
}
function strip(x,y,w,title,id,playing,toggle,speed,change){
 glass(x,y,w,92,22)
 playback('run'+id,x+30,y+28,playing,toggle)
 label(title,x+58,y+28,17,white,'left',570)
 const span=(w-20)/4
 ;['慢速','标准','快速','实时'].forEach((text,i)=>
  tool('speed'+id+'-'+i,x+10+span*i,y+48,span,34,text,()=>change(i),speed===i,14))
}
export function parentMotion(offset){
 strip(W/2-offset-278,H-115,262,'地球自转',0,motion.spinning,()=>motion.spinning=!motion.spinning,
  motion.spinSpeed,v=>motion.spinSpeed=v)
}
export function craftMotion(){
 const item=stops[camera.body],sat=motion.satellites[item.index]
 parentMotion(176)
 strip(W/2-176,H-115,352,en?t(item.name)+' orbit':item.name+'绕地公转',3,
  sat?sat.playing:motion.satelliteRunning,
  ()=>{if(sat)sat.playing=!sat.playing;else motion.satelliteRunning=!motion.satelliteRunning},
  sat?sat.speed:motion.satelliteSpeed,
  v=>{if(sat)sat.speed=v;else motion.satelliteSpeed=v})
 label(item.altitude+' km',W/2+72,H-87,14,muted,'right')
 for(const step of [-1,1]){
  const id=step<0?'previousCraft':'nextCraft',x=W/2+124+step*21,y=H-87
  rect(x-17,y-17,34,34,hover===id?'#cbdef060':'#c2dcf429',17,'#d5edff50')
  label(step<0?'‹':'›',x,y-1,23,cyan)
  zone(id,x-21,y-21,42,42,()=>adjacentCraft(step))
 }
}

export function adjacentCraft(step){
  const item=stops[camera.body]
  const pending=flight?.direct&&stops[flight.destination]
  const focus=pending?.model?pending:item
  const i=fleet.findIndex(obj=>obj.id===focus.id)
  selectBody(fleet[(i+step+fleet.length)%fleet.length].id)
 }

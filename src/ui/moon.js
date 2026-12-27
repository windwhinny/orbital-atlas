import {setLunarPhase} from '../runtime/motion.js'
import {earthLitPercent,stepLunarLens} from '../camera/moon.js'
import {stops,zoomTree} from '../camera/ranges.js'
import {phases} from '../motion/calendar.js'
import {flipLayer} from '../runtime/commands.js'
import {pi} from '../runtime/setup.js'
import {camera,layers,motion} from '../runtime/state.js'
import {lunarViewpoint,selectBody} from '../runtime/targets.js'
import {divider,ink,lessonBar,pill,tool,zone} from './controls.js'
import {ctx,cyan,icon,label,lunarModes,muted,rect,white} from './drawing.js'
import {glass} from './glass.js'
import {H,W} from './layout.js'
import {bodyMenu,hover,setBodyMenu,setSlider,slide} from './session.js'

function bodySelector(x,level){
 const name=stops[camera.body].name,id='level'+level
 const lit=hover===id||bodyMenu,span=name.length*16
 const arrow=x+Math.max(46,span+15)
 if(lit)rect(x-9,73,arrow-x+33,34,'#b2d9ff20',17)
 label(name,x,90,18,cyan,'left',570)
 ctx.beginPath()
 const sign=bodyMenu?-1:1
 ctx.moveTo(arrow,90-2*sign);ctx.lineTo(arrow+5,90+3*sign);ctx.lineTo(arrow+10,90-2*sign)
 ctx.strokeStyle=cyan;ctx.lineWidth=1.6;ctx.stroke()
 zone(id,x-8,69,arrow-x+29,43,()=>setBodyMenu(!bodyMenu))
}
function drawBodyMenu(){
 const x=200,y=114,w=296
 const primary=zoomTree.entities.filter(o=>!o.model||o.model==='tiangong')
 glass(x,y,w,406,20)
 primary.forEach(({id,name,icon:glyph},i)=>{
  const key='select'+id,cy=y+28+i*39,on=camera.body===id,c=on?ink:white
  pill(key,x+8,cy-17,w-16,34,on)
  icon(glyph,x+29,cy,18,c)
  label(name,x+50,cy,16,c,'left')
  if(id==='station')label('地球轨道',x+w-44,cy,13,on?ink:muted,'right')
  if(on)label('✓',x+w-27,cy,15,ink)
  zone(key,x+6,cy-18,w-12,36,()=>selectBody(id))
 })
 divider(x+12,y+166,w-24)
 label('地球卫星',x+18,y+188,15,white,'left',580)
 label('教学编号',x+w-18,y+188,13,muted,'right')
 for(const item of zoomTree.entities){
  if(item.model!=='satellite')continue
  const {index,id}=item,key='select'+id,l=x+12+index%7*39,t=y+205+Math.floor(index/7)*38,on=camera.body===id
  pill(key,l,t,36,34,on,10)
  label(item.name.slice(-2),l+18,t+17,15,on?ink:white)
  zone(key,l,t,36,35,()=>selectBody(id))
 }
}
function moonPanels(){
 const horizon=camera.focus===2,x=26,y=H/2-83,w=158
 glass(x,y,w,166,22)
 label('视角',x+19,y+22,17,white,'left',600)
 ;['默认视角','月球望地'].forEach((name,i)=>{
  const selected=i===+horizon,top=y+40+i*38,id='moonView'+i
  pill(id,x+9,top,w-18,35,selected)
  icon(i?'sight':'moon',x+30,top+17,18,selected?ink:muted)
  label(name,x+49,top+17,16,selected?ink:white,'left')
  zone(id,x+7,top,w-14,36,()=>lunarViewpoint(i*2))
 })
 divider(x+7,y+119,w-14)
 if(horizon)tool('earthLens',x+8,y+124,w-16,35,'望远镜   '+Number(camera.lens.toFixed(1))+'×',()=>{
  stepLunarLens()
 },camera.lens>1,15)
 else for(let i=0;i<2;i++)
  tool('face'+i,x+9+71*i,y+124,69,35,i?'背面':'正面',()=>lunarViewpoint(0,i*pi),false,15)
 const right=W-170,top=H/2-44,on=layers.moonMarkers
 glass(right,top,144,88,22)
 label('图层',right+19,top+22,17,white,'left',600)
 pill('moonMarkers',right+9,top+40,126,36,on)
 icon('sight',right+30,top+58,18,on?ink:muted)
 label('标记',right+49,top+58,16,on?ink:white,'left',on?580:400)
 zone('moonMarkers',right+6,top+38,132,41,()=>flipLayer('moonMarkers'))
 lessonBar()
 moonMotion()
}
function moonMotion(){
 const x=W/2-336,y=H-128
 const phase=motion.lunarKind===4?motion.phase:motion.lunarKind===5?0:4
 const angle=Math.floor(phase*45)
 const playing=motion.auto&&motion.lunarKind===4
 glass(x,y,672,105,24)
 rect(x+14,y+11,36,36,hover==='lunaRun'?'#c2dcf456':'#c2dcf429',18,'#d5edff50')
 if(playing){for(const dx of [27,34])rect(x+dx,y+22,3,14,cyan,1)}
 else{ctx.fillStyle=cyan;ctx.beginPath();ctx.moveTo(x+28,y+21);ctx.lineTo(x+40,y+29);ctx.lineTo(x+28,y+37);ctx.fill()}
 zone('lunaRun',x+9,y+6,46,44,()=>{setLunarPhase(phase);if(!playing)motion.phasePlayback='continuous';motion.auto=!playing})
 label('月球公转',x+62,y+29,17,white,'left',570)
 label(angle+'°',x+145,y+29,16,cyan,'left')
 const fraction=earthLitPercent()
 const caption=motion.lunarKind!==4?lunarModes[motion.lunarKind]+'演示':camera.focus===2?'地球亮面  '+fraction+'%':'地球所见 · '+phases[Math.round(phase)%8]
 label(caption,x+212,y+29,15,muted,'left')
 ;['慢速','标准','快速'].forEach((name,i)=>tool('lunaRate'+i,x+431+i*75,y+11,71,36,name,()=>motion.lunarSpeed=i,motion.lunarSpeed===i,15))
 setSlider({x:x+30,y:y+47,w:612,lunar:true})
 rect(slide.x,y+57,slide.w,4,'#ffffff35',2)
 rect(slide.x,y+57,phase/8*slide.w,4,cyan,2)
 for(let i=0;i<=8;i++){
  const px=slide.x+slide.w*i/8
  rect(px-.8,y+54,1.6,10,muted,1)
  if(i%2===0){
   label(phases[i%8],px,y+81,14,white)
   zone('lunaPhase'+i,px-25,y+69,50,26,()=>setLunarPhase(i%8))
  }
 }
 rect(slide.x+slide.w*phase/8-8,y+51,16,16,'#d7ecff',8)
}

export {bodySelector,drawBodyMenu,moonPanels}

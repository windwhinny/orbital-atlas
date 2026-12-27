import {en,t} from '../i18n/locale.js'
import {ringInsetVisible} from '../layers/saturn.js'
import {frameSun} from '../camera/planet.js'
import {closeCraft} from '../camera/approach.js'
import {camera,layers,motion} from '../runtime/state.js'
import {selectBody} from '../runtime/targets.js'
import {formationEnd,stages,sampleRings} from '../motion/saturn.mjs'
import {glass} from './glass.js'
import {cyan,muted,white,icon,label,rect,ctx} from './drawing.js'
import {choices,planetPanel,spinTools} from './planet.js'
import {tool,zone} from './controls.js'
import {H,W} from './layout.js'
import {setSlider} from './session.js'

export const explanations=[
 '一颗冰质卫星绕土星运行，轨道逐渐靠近土星。',
 '潮汐作用使冰块逐渐松动，内外侧碎片开始错开。',
 '冰块逐层剥离，沿轨道向前后延展开来。',
 '内侧碎片绕行更快，外侧更慢。它们逐渐拉成环带，碰撞使环带变薄。',
 '星环主要由水冰颗粒组成。点击环带，跟随模拟中最大的冰块。'
]
export function saturnPanels(){
 const m=motion.saturn,ring=camera.body==='rings',index=sampleRings(m).phaseIndex
 choices(26,'聚焦',[
  ['planetFocus','土星','saturn',!ring,()=>{if(!ring)frameSun(true);selectBody('saturn')}],
  ['ringFocus',m.elapsed<17?'母卫星':'星环','rings',ring,()=>selectBody('rings')],
  ...ring?[]:[['frameSun','看太阳','solar',false,()=>{selectBody('saturn');frameSun()}]]
 ])
 planetPanel(camera.body,[
  ['ringLabels','标记','sight',layers.ringLabels,()=>layers.ringLabels=!layers.ringLabels],
  ['ringGuide','焦点轨道','axis',layers.ringGuide,()=>layers.ringGuide=!layers.ringGuide]
 ])
 const x=W/2-366,y=H-149
 glass(x,y,732,126,24)
 const done=m.elapsed>=formationEnd
 tool('ringPlay',x+14,y+12,108,38,m.playing?'暂停':done?'演示形成':m.elapsed?'继续':'开始演示',()=>{
  if(done){m.elapsed=0;m.drift=0}
  m.playing=!m.playing
 },true,16)
 icon('reset',x+145,y+31,18,cyan)
 zone('ringReset',x+126,y+10,38,42,()=>Object.assign(m,{elapsed:0,drift:0,playing:false}))
 label('星环形成',x+184,y+31,18,white,'left',600)
 label('潮汐解体假说',x+(en?330:276),y+31,14,muted,'left')
 ;[.5,1,2,4].forEach((v,i)=>tool('formationRate'+i,x+478+i*60,y+14,57,34,v+'×',()=>m.rate=v,m.rate===v,15))
 const l=x+47,span=638,u=m.elapsed/formationEnd
 rect(l,y+71,span,4,'#c6def144',2);if(u)rect(l,y+71,span*u,4,cyan,2)
 for(const [t,name] of stages){
  const px=l+span*t/formationEnd
  rect(px-1,y+68,3,10,white,2)
  label(name,px-(en&&t===formationEnd?12:0),y+100,14,t<=m.elapsed?white:muted,'center',500,102)
  zone('ringJump'+t,px-42,y+85,84,32,()=>Object.assign(m,{elapsed:t,drift:0,playing:false}))
 }
 rect(l+span*u-7,y+66,14,14,white,7)
 setSlider({rings:true,x:l,w:span,y:y+54})
 const a=x-338
 glass(a,y,326,126,21)
 label('土星自转',a+17,y+25,16,white,'left',560)
 spinTools(m,a+8,y+38,310,'spinSaturn')
 label('环粒绕行',a+17,y+100,16,white,'left')
 if(!done)label('随演化',a+285,y+100,14,muted)
 else tool('driftIce',a+250,y+83,69,34,m.drifting?'暂停':'开启',()=>m.drifting=!m.drifting,false,15)
 if(ringInsetVisible){
  const left=x+748
  glass(left,y-8,232,134,21)
  label('母卫星 · 放大观察',left+116,y+107,14,cyan)
  zone('magnifyMoon',left,y-8,232,134,()=>selectBody('rings'))
 }
 const tip=ring&&done&&closeCraft()?'正在跟随一块约 24 米宽的模拟冰块。拖动可环视，滚轮可拉远。':explanations[index]
 ctx.save();ctx.shadowColor='#030713';ctx.shadowBlur=8
 ctx.font='500 16px system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.lineWidth=3;ctx.strokeStyle='#030713af';ctx.strokeText(t(tip),W/2,y-24)
 label(tip,W/2,y-24,16,white);ctx.restore()
}

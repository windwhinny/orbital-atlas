import {showPlates} from '../runtime/plates.js'
import {en,t} from '../i18n/locale.js'
import {sectionLegend} from './interior.js'
import {sectionVisible} from '../layers/interior.js'
import {director} from '../runtime/directors.js'
import {ringInsetVisible} from '../layers/saturn.js'
import {camera,layers,motion} from '../runtime/state.js'
import {navigate} from '../runtime/commands.js'
import {selectBody} from '../runtime/targets.js'
import {stops,zoomTree} from '../camera/ranges.js'
import {atLargeScale,currentScale} from '../camera/zoom.js'
import {enterVR} from '../input/xr.js'
import {layerRows,motionGroups,viewRows,detailText} from './mobile-controls.js'
import {brand,menuFor,languageButton} from './navigation.js'
import {adjacentCraft} from './orbit.js'
import {zone,ink} from './controls.js'
import {glass} from './glass.js'
import {ctx,label,icon,rect,cyan,white,muted} from './drawing.js'
import {viewport} from '../runtime/setup.js'
import {bodyMenu,setBodyMenu,menuBounds,setSlider,mobileInset,mobileArea,drawer,setDrawer,fold} from './session.js'
import {W,H} from './layout.js'

export const safe={}
const peers=()=>zoomTree.visibleChildren('system').filter(o=>o.portrait||o.id==='earth'||o.id==='saturn')
let lastBody,groupIndex=0,lastOuter
export function mobileInsets(scale){
 const style=window.getComputedStyle(document.documentElement)
 for(const edge of ['top','bottom','left','right'])safe[edge]=(Number.parseFloat(style.getPropertyValue('--'+edge))||0)*scale
}
function toggle(key){setDrawer(drawer===key?'':key)}
function button([id,text,fn,on,glyph],x,y,w,h,bar=false){
 text=t(text)
 const c=on?ink:white,s=w<87?13:14
 if(fn&&(on||!bar))rect(x+3,y+3,w-6,h-6,on?'#c2dcf4ed':'#ffffff10',bar?22:13,on?'#eff9ff85':'#ffffff16')
 ctx.font='550 '+s+'px system-ui,sans-serif'
 const width=ctx.measureText(text).width,show=glyph&&width+36<w
 if(show)icon(glyph,x+w/2-width/2-2,y+h/2,18,on?ink:cyan)
 ctx.fillStyle=c;ctx.textAlign='center';ctx.textBaseline='middle'
 ctx.fillText(text,x+w/2+(show?12:0),y+h/2,w-(show?36:10))
 if(fn)zone(id,x,y,w,h,fn)
}
function row(items,x,y,w,h,bar=false){
 items.forEach((item,i)=>button(item,x+i*w/items.length,y,w/items.length,h,bar))
}
function heading(left,right){
 const compact=H-safe.bottom-safe.top<500&&right-left>585
 const y=safe.top+29
 const scaleLogo=Math.min(.78,(right-left-(viewport.vrAvailable?148:66))/(en?193:228))
 ctx.save();ctx.shadowColor='#020610';ctx.shadowBlur=7;ctx.translate(left,y);ctx.scale(scaleLogo,scaleLogo);brand(0,0);ctx.restore()
 const showVR=viewport.vrAvailable
 if(showVR){
  glass(right-74,y-18,74,36,18)
  button(['vr','VR',enterVR,false,'vr'],right-74,y-22,74,44,true)
 }
 const langRight=right-(showVR?82:0)
 languageButton(langRight,y,56,36)
 const trail=zoomTree.breadcrumb(camera.body)
 let x=left+(compact?(en?163:182):0),cy=compact?y:y+41
 ctx.font='550 14px system-ui,sans-serif'
 const span=trail.map(id=>Math.ceil(ctx.measureText(t(stops[id].name)).width)+16)
 const width=span.reduce((a,b)=>a+b)+trail.length*14+8
 const scale=Math.min(1,((compact?langRight-65:right)-x)/width)
 ctx.save();ctx.shadowColor='#010616';ctx.shadowBlur=6
 trail.forEach((id,i)=>{
  const last=i===trail.length-1,w=(span[i]+(last?17:0))*scale
  if(last)rect(x,cy-16,w,32,'#9bcffe21',16,'#dcefff35')
  label(stops[id].name,x+w/2-(last?8:0),cy,14*scale,last?cyan:white,'center',550)
  if(last)label(bodyMenu?'⌃':'⌄',x+w-14,cy-2,15,cyan)
  zone('level'+i,x,cy-20,w,40,()=>{
   if(last){setDrawer('');setBodyMenu(!bodyMenu)}
   else{fold();navigate(i)}
  })
  x+=w
  if(!last){label('›',x+7*scale,cy-1,18,muted);x+=14*scale}
 })
 ctx.restore()
 return cy+24
}
function selector(x,w,bottom){
 const entries=menuFor('system').rows
 const columns=w>480?4:w>385?3:2
 const count=Math.ceil(entries.length/columns)
 const step=Math.min(48,Math.floor((bottom-safe.top-110)/count))
 const height=count*step+58,y=bottom-height
 Object.assign(menuBounds,{x,y,w,h:height})
 glass(x,y,w,height,24)
 label('选择天体',x+18,y+24,17,white,'left',600)
 label('×',x+w-26,y+23,24,muted)
 zone('selectClose',x+w-52,y,52,46,fold)
 const span=(w-20)/columns
 entries.forEach(({item},i)=>{
  button(['select'+item.id,item.name,()=>{fold();selectBody(item.id)},camera.body===item.id,item.icon],
    x+10+i%columns*span,y+47+Math.floor(i/columns)*step,span,step)
 })
}
function controls(item,x,w,end,top){
 let rows
 if(drawer==='motion'){
  const groups=motionGroups(item)
  groupIndex=Math.min(groupIndex,groups.length-1)
  rows=groups[groupIndex][1]()
  if(item.id==='earth')rows.push([['plates','板块运动',()=>showPlates(true),false,'plates']])
  if(groups.length>1)rows.unshift(groups.map(([text],i)=>['motion'+i,text,()=>groupIndex=i,i===groupIndex]))
 }else rows=drawer==='view'?viewRows(item):layerRows(item)
 const step=Math.min(47,(end-top-18)/rows.length)
 const h=18+step*rows.length,y=end-h
 glass(x,y,w,h,23)
 rows.forEach((items,i)=>{
  const t=y+9+i*step
  if(Array.isArray(items))row(items,x+8,t,w-16,step)
  else if(typeof items==='string')label(items,x+w/2,t+step/2,13,muted)
  else{
   const length=w-54,l=x+27,cy=t+step/2,v=length*items.fraction
   setSlider({x:l,y:t,w:length,...items.options,touchHeight:step})
   rect(l,cy-2,length,4,'#ffffff35',2)
   if(items.ticks)items.ticks.forEach(day=>rect(l+length*day/365-1,cy-5,2,10,muted,1))
   if(v>0)rect(l,cy-2,v,4,cyan,2)
   rect(l+v-8,cy-8,16,16,'#e2f1ff',8,'#97c6ee')
  }
 })
 zone('sheet',x,y,w,h,()=>{})
}
function dock(item,outer){
 if(outer)return currentScale()==='galaxy'?[['galaxy','银河系 · 旋臂示意']]:
  [['orbitPlanets',motion.orbiting?'暂停公转':'播放公转',()=>motion.orbiting=!motion.orbiting,motion.orbiting,'ellipse']]
 const view=['mobileView',item.system==='saturn'?'聚焦':'视角',()=>toggle('view'),drawer==='view','sight']
 const timing=['mobileMotion',item.portrait?'自转':'运动',()=>toggle('motion'),drawer==='motion','ellipse']
 const stack=['mobileLayers','图层',()=>toggle('layers'),drawer==='layers','stack']
 if(item.model)return [['previousCraft','‹ 上一颗',()=>adjacentCraft(-1)],timing,['nextCraft','下一颗 ›',()=>adjacentCraft(1)]]
 if(item.portrait){
  const list=peers(),i=list.indexOf(item),n=list.length
  const prev=list[(i+n-1)%n],next=list[(i+1)%n]
  return [['previousPlanet','‹ '+t(prev.name),()=>selectBody(prev.id)],timing,stack,['nextPlanet',t(next.name)+' ›',()=>selectBody(next.id)]]
 }
 return [view,timing,stack]
}
export function mobileHud(){
 const outer=atLargeScale(),item=stops[camera.body]
 if(lastBody!==item||outer!==lastOuter){setDrawer('');groupIndex=0;lastBody=item;lastOuter=outer}
 const left=safe.left+14,right=W-safe.right-14,center=(left+right)/2
 const top=heading(left,right),bottom=H-safe.bottom-14
 const landscape=right-left>570&&W>H*1.36
 const width=Math.min(540,right-left)
 const sideWidth=Math.min(336,Math.max(271,(right-left-H*.56)/2))
 const size=landscape?136:Math.min(168,width*.43)
 Object.assign(mobileInset,{x:landscape?left:right-size,y:top+6,w:size,h:size*107/220})
 if(bodyMenu){selector(center-width/2,width,bottom);return}
 const buttons=dock(item,outer)
 const w=Math.min(width,buttons.length===1?216:buttons.length*120+14)
 const y=bottom-56
 Object.assign(mobileArea,{x:left,y:top,w:right-left,h:y-8-top})
 glass(center-w/2,y,w,56,28)
 row(buttons,center-w/2+6,y+5,w-12,46,true)
 for(let i=1;i<buttons.length;i++)rect(center-w/2+6+(w-12)*i/buttons.length,y+19,1,18,'#ffffff26',0)
 if(drawer){
  const span=landscape?sideWidth:width
  controls(item,landscape?right-span:center-span/2,span,y-8,top)
 }
 else if(!outer){
  if(ringInsetVisible&&item.id==='saturn'){
   const {x,y,w,h}=mobileInset
   glass(x,y,w,h+24,14)
   label('母卫星 · 放大观察',x+w/2,y+h+8,12,cyan)
   zone('magnifyMoon',x,y,w,h+24,()=>selectBody('rings'))
  }
  const tip=t(detailText(item))
  if(tip){
   ctx.save();ctx.font='500 13px system-ui,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center'
   ctx.fillStyle=white;ctx.shadowColor='#010716';ctx.shadowBlur=7
   if(ctx.measureText(tip).width>width-6){
    const half=Math.ceil(tip.length/2)
    const mid=en?tip.lastIndexOf(' ',half+4)+1||half:half
    ctx.fillText(tip.slice(0,mid),center,y-40,width-6)
    ctx.fillText(tip.slice(mid),center,y-20,width-6)
   }else ctx.fillText(tip,center,y-19,width-6)
   ctx.restore()
  }
  if(item.id==='earth'&&layers.heat&&layers.heatKind===1){
   const g=ctx.createLinearGradient(center-55,0,center+55,0)
   ;['#203766','#267fc2','#a0e1f9','#67cfa8','#ffc34c','#e2472a'].forEach((c,i)=>g.addColorStop(i/5,c))
   rect(center-55,y-21,110,5,g,3)
   label('−30°',center-66,y-18,12,white,'right');label('30°C',center+66,y-18,12,white,'left')
  }
  if(item.id==='earth'&&sectionVisible&&!director.note){
   if(landscape)sectionLegend(left,Math.max(top,H/2-68),Math.min(242,sideWidth-40),true)
   else sectionLegend(center-width/2,y-108-(layers.heat&&layers.heatKind===1?30:0),width,true)
  }
 }
}

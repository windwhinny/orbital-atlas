import {plateDemo,seekPlates} from '../runtime/plates.js'
import {plateHud} from './plates.js'
import {fold,folded,mobileArea,tab} from './session.js'
import {sectionControls,sectionLegend} from './interior.js'
import {sectionVisible} from '../layers/interior.js'
import {mobileHud,mobileInsets} from './mobile.js'
import {saturnPanels} from './saturn.js'
import {portraitPanel} from './portraits.js'
import {formationEnd} from '../motion/saturn.mjs'
import {launchPanels} from './launch.js'
import {launchDuration,clamp01} from '../motion/launch.mjs'
import {craftMotion,parentMotion} from './orbit.js'
import {stops} from '../camera/ranges.js'
import {setDay,setLunarPhase} from '../runtime/motion.js'
import {atLargeScale,markersOn} from '../camera/zoom.js'
import {stopInertia} from '../input/inertia.js'
import {bodyTarget} from '../input/picking.js'
import {orbitCalendar} from '../layers/environment.js'
import {midpoints} from '../motion/calendar.js'
import {director} from '../runtime/directors.js'
import {T,r,viewport} from '../runtime/setup.js'
import {camera,layers,motion} from '../runtime/state.js'
import {onMoon} from '../runtime/targets.js'
import {cards,hiddenTarget,side} from '../runtime/teaching.js'
import {breadcrumb,drawBodyMenu} from './navigation.js'
import {legend,motionBar,outerPanels,sidebars} from './controls.js'
import {board,ctx,panel} from './drawing.js'
import {invalidateGlass,resetPanes} from './glass.js'
import {moonPanels} from './moon.js'
import {actions,beginHud,bodyMenu,displayDay,hover,invalidate,setBodyMenu,slide} from './session.js'

function refresh(){
 beginHud();resetPanes()
 ctx.clearRect(0,0,W,H)
 if(plateDemo.open){
  cards.box.h=0
  plateHud(W,H,compact)
  texture.needsUpdate=true
  return
 }
 if(compact){
  mobileHud()
  if(folded()&&!atLargeScale())cards.draw(W,H,side,hiddenTarget,hover,mobileArea)
  else cards.box.h=0
  texture.needsUpdate=true
  return
 }
 const menuStart=breadcrumb()
 if(atLargeScale())outerPanels()
 else if(stops[camera.body].portrait)portraitPanel(stops[camera.body])
 else if(stops[camera.body].system==='saturn')saturnPanels()
 else if(stops[camera.body].launch)launchPanels()
 else if(stops[camera.body].model)craftMotion()
 else if(onMoon()){moonPanels();parentMotion(336)}
 else{
  sidebars();motionBar()
  if(layers.heat&&layers.heatKind===1)legend()
  if(sectionVisible&&!bodyMenu){
   sectionControls(H)
   if(tab<0)sectionLegend(W/2-270,H-207,540)
  }
 }
 if(!atLargeScale()&&!bodyMenu)cards.draw(W,H,side,hiddenTarget,hover)
 if(bodyMenu)drawBodyMenu(menuStart)
 texture.needsUpdate=true
}
function layout(){
 invalidateGlass()
 const xr=r.xr.isPresenting
 const small=!xr&&viewport.compact
 if(compact!==small||xr)fold()
 compact=small
 const unit=Math.max(1,360/viewport.width,362/viewport.height)
 W=xr?1440:small?viewport.width*unit:Math.max(1440,Math.round(900*viewport.width/viewport.height))
 H=xr?900:W*viewport.height/viewport.width
 if(small)mobileInsets(unit)
 if(texture)texture.dispose()
 const scale=xr?1.25:small?Math.min(2.5,devicePixelRatio)/unit:Math.min(1.6,Math.max(1,devicePixelRatio*viewport.width/W))
 board.width=Math.round(W*scale);board.height=Math.round(H*scale)
 ctx.setTransform(board.width/W,0,0,board.height/H,0,0)
 texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace
 texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
 panel.material.map=texture;panel.material.needsUpdate=true
 refresh()
}
function seek(x){
 if(!slide)return
 if(slide.plates){seekPlates((x-slide.x)/slide.w);return}
 if(slide.rings){
  Object.assign(motion.saturn,{elapsed:clamp01((x-slide.x)/slide.w)*formationEnd,playing:false,drift:0})
  invalidate();return
 }
 if(slide.launch){
  const m=motion.launch
  m.elapsed=clamp01((x-slide.x)/slide.w)*launchDuration
  invalidate();return
 }
 if(slide.lunar){setLunarPhase((x-slide.x)/slide.w*8);return}
 if(slide.moon){
  const next=T.MathUtils.clamp((x-slide.x)/slide.w*8,0,7.9999)
  if(Math.round(next*45)!==Math.round(motion.phase*45)){motion.phase=next;motion.timer=0;refresh()}
  return
 }
 setDay((x-slide.x)/slide.w*365)
 if(displayDay!==Math.floor(motion.day))invalidate()
}
const monthTargets=midpoints.map((day,i)=>({id:'monthTag'+i,fn:()=>setDay(day)}))
function target(x,y){
 if(bodyMenu){
  const row=actions.find(a=>(a.id==='vr'||a.id==='language'||a.id.startsWith('select')||a.id.startsWith('level'))&&x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)
  return row||{id:'closeMenu',fn:()=>setBodyMenu(false)}
 }
 const button=actions.find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)
 if(button||plateDemo.open)return button
 if(compact&&!folded())return {id:'fold',fn:fold}
 if(orbitCalendar?.root.visible&&markersOn()&&!r.xr.isPresenting){
  const month=monthTargets[orbitCalendar.pick(x-W/2,H/2-y)]
  if(month)return month
 }
 return bodyTarget(x,y)
}
function hit(x,y){
 stopInertia()
 if(!bodyMenu&&slide&&x>=slide.x-20&&x<=slide.x+slide.w+20&&y>=slide.y&&y<=slide.y+(slide.touchHeight??(slide.lunar?21:slide.launch?30:38))){director.pause();seek(x);return 'slide'}
 const a=target(x,y)
 if(a){
  // A drag or pinch can start on the central marker without opening it.
  if(a.body||a.section||a.id==='plateSpot'&&!r.xr.isPresenting)return 'body'
  if(!['language','prev','next','pause','dismiss','resume','noteCard'].includes(a.id))director.pause()
  a.fn();refresh();return 'button'
 }
 return ''
}
function pixel(e){return [e.clientX*W/viewport.width,e.clientY*H/viewport.height]}

export let compact=false
let texture,W=1440,H=900

export {H,W,hit,layout,pixel,refresh,seek,target}

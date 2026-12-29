import {plateDemo} from './plates.js'
import {t} from '../i18n/locale.js'
import {createAnchors} from '../annotation/anchors.mjs'
import {earthTilt} from '../camera/astronomy.js'
import {createAxisGuide} from '../annotation/axis-guide.mjs'
import {createCards} from '../annotation/cards.mjs'
import {createLeader} from '../annotation/leader.mjs'
import {createProjection} from '../annotation/projection.mjs'
import {createValidator} from '../annotation/schema.mjs'
import {flight,remote} from '../camera/flight.js'
import {atLargeScale} from '../camera/zoom.js'
import {createBindings} from '../motion/bindings.mjs'
import {calendar} from '../motion/calendar.js'
import {director} from './directors.js'
import {corona,lunar,moon,orbit,path,ready,station,vehicles,sunBall} from './entities.js'
import {RE,RM,RS,T,U,V,axis,cam,frame,magnify,obliquity,r,rad,world} from './setup.js'
import {camera,layers,motion} from './state.js'
import {onMoon} from './targets.js'
import {tool,zone} from '../ui/controls.js'
import {ctx,cyan,label,rawLabel,muted,panel,white} from '../ui/drawing.js'
import {frosted,glass,glassCommon,glassQuad,paneVertex} from '../ui/glass.js'
import {folded} from '../ui/session.js'
import {H,W,compact,refresh} from '../ui/layout.js'
import {bodyMenu,hudDirty,invalidate,tab} from '../ui/session.js'

const bindings=createBindings({T,U,lunar,sunBall,motion,calendar,obliquity})
const anchors=createAnchors({T,world,frame,axis,moon,sunBall,lunar,station,vehicles,orbit,path,corona,U,RE,RM,RS})
const projectAnchor=createProjection({T,cam,panel,anchors,magnify})
const validateNote=createValidator(anchors.keys,bindings.values)
const guideAxis=createAxisGuide({T,frame,earthTilt})
const makeLeader=()=>createLeader({T,parent:frosted,quad:glassQuad,vertex:paneVertex,common:glassCommon})
const regionNormal=new V()
const pointerLine=makeLeader(),secondaryMark=makeLeader()
let side='left',hiddenTarget=false,previousNote,age=0
const cards=createCards({ctx,glass,label,rawLabel,tool,zone,white,muted,cyan,format:str=>bindings.format(str,t),getDirector:()=>director,camera})
window.orbitalAtlas=Object.freeze({
 listAnchors:()=>anchors.keys.slice(),
 annotate:data=>director.show(validateNote(data)),clear:()=>director.close(),
 play:steps=>{
  if(!Array.isArray(steps)||!steps.length)throw TypeError('请提供讲解步骤')
  director.start(steps.map(validateNote))
 },
 next:()=>director.next(),previous:()=>director.prev(),pause:()=>director.pause(),
 interrupt:data=>director.interrupt(validateNote(data)),
 resume:()=>{if(director.question)director.resume();else if(!director.playing)director.toggle()},
 status:()=>({step:director.index+1,playing:director.playing&&!director.question,anchor:director.note?.anchor,hidden:hiddenTarget})
})
function updateTeaching(t,xr,dt){
 const note=director.note
 if(previousNote!==note){
  previousNote=note;hiddenTarget=false;age=0;side=note?.placement==='right'?'right':'left';invalidate()
 }
 age+=dt
 pointerLine.hide();secondaryMark.hide()
 const active=!plateDemo.open&&note&&(!compact||folded())&&!bodyMenu&&!atLargeScale()&&camera.section===2&&ready
 const showAxis=!!active&&!onMoon()&&note.anchor.startsWith('earth.axis')&&camera.focus===0&&!remote()&&!flight
 guideAxis(showAxis&&!layers.axis)
 U.region.value.w=2
 if(!active){if(hudDirty)refresh();return}
 const eye=xr?panel.position:cam.position
 const visible=p=>p&&p.x>24&&p.x<W-24&&p.y>85&&p.y<H-(compact||tab<0?85:233)&&(compact||
  !(p.x<192&&Math.abs(p.y-H/2)<130)&&!(p.x>W-184&&Math.abs(p.y-H/2)<245))
 if(note.type==='region'){
  const point=anchors.locate(note.anchor,eye)
  if(point){
   const n=regionNormal.subVectors(point,frame.position).normalize()
   U.region.value.set(n.x,n.y,n.z,Math.cos(note.radius*rad))
  }
 }
 const p=projectAnchor(note.anchor,eye,xr,W,H)
 const hidden=!visible(p)||!!(flight?.jump&&flight.time<.32)
 if(hiddenTarget!==hidden){hiddenTarget=hidden;invalidate()}
 if(!compact&&!hidden&&(!note.placement||note.placement==='auto')){
  if(side==='left'&&p.x<553){side='right';invalidate()}
  if(side==='right'&&p.x>W-553){side='left';invalidate()}
 }
 if(hudDirty)refresh()
 const b=cards.box
 if(!hidden&&note.type!=='caption'){
  const marker=!b.h&&note.type!=='arrow'
  const x=compact&&b.h?Math.max(b.x+12,Math.min(p.x,b.x+b.w-12)):marker?p.x:b.h?(b.x<W/2?b.x+b.w:b.x):p.x-90
  const y=compact&&b.h?b.y+(p.y<b.y?0:b.h):marker?p.y:b.h?b.y+Math.min(b.h-28,93):p.y-48
  if(!b.h||p.x<b.x-12||p.x>b.x+b.w+12||p.y<b.y-12||p.y>b.y+b.h+12)
   pointerLine.move(x,y,p.x,p.y,W,H,t*.001,age*2.6,marker)
 }
 if(note.highlight&&note.highlight.target!==note.anchor){
  const q=projectAnchor(note.highlight.target,eye,xr,W,H)
  if(visible(q))secondaryMark.move(q.x,q.y,q.x,q.y,W,H,t*.001,1,true)
 }
}

export {bindings,cards,hiddenTarget,side,updateTeaching,validateNote}

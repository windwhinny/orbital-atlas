const bindings=createBindings({T,U,lunar,sunBall,motion,calendar})
const anchors=createAnchors({T,world,frame,axis,moon,sunBall,lunar,station,orbit,path,corona,U,RE,RM,RS,visitor})
const projectAnchor=createProjection({T,cam,panel,anchors,magnify})
const validateNote=createValidator(anchors.keys,bindings.values)
const guideAxis=createAxisGuide({T,axis,frame,rad})
const makeLeader=()=>createLeader({T,parent:frosted,quad:glassQuad,vertex:paneVertex,common:glassCommon})
const regionNormal=new V()
const pointerLine=makeLeader(),secondaryMark=makeLeader()
let lastHud=0,hudDirty=false,side='left',hiddenTarget=false,previousNote,age=0
function invalidate(){hudDirty=true}
const director=createDirector({
 steps:beijingLesson(),invalidate,
 save:()=>({state:JSON.parse(JSON.stringify(state)),tab,mode}),
 restore:saved=>{transition(()=>applyPatch(saved.state));tab=saved.tab;mode=saved.mode},
 enter:patch=>{transition(()=>applyPatch(patch));tab=1;mode=1}
})
const ask=()=>director.interrupt({anchor:'earth.locations.beijing',content:{
 title:'什么是太阳高度角？',value:'北京正午约 {{beijing.noon}}°',
 description:'从地平线向上量到太阳的角度。太阳刚升起时约为 0°，在头顶正上方时是 90°。'
}})
const cards=createCards({ctx,glass,label,rect,tool,zone,icon,white,muted,cyan,ink,format:bindings.format,director,ask,motion,camera})
window.orbitalAtlas=Object.freeze({
 listAnchors:()=>anchors.keys.slice(),
 annotate:data=>director.show(validateNote(data)),clear:director.close,
 play:director.start,next:director.next,previous:director.prev,pause:director.pause,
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
 const active=note&&!onMoon()&&camera.section===2&&ready
 const showAxis=!!active&&note.anchor.startsWith('earth.axis')&&camera.focus===0&&!remote()&&!camera.nearby&&!flight
 guideAxis(showAxis&&!layers.axis,motion.tilt,showAxis?calendar(motion.day).longitude:0,layers.axis)
 U.region.value.w=2
 if(!active){if(hudDirty)refresh();return}
 const eye=xr?r.xr.getCamera().position:cam.position
 const visible=p=>p&&p.x>24&&p.x<W-24&&p.y>85&&p.y<H-(tab<0?85:233)&&
  !(p.x<192&&Math.abs(p.y-H/2)<130)&&!(p.x>W-184&&Math.abs(p.y-H/2)<245)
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
 if(!hidden&&(!note.placement||note.placement==='auto')){
  if(side==='left'&&p.x<553){side='right';invalidate()}
  if(side==='right'&&p.x>W-553){side='left';invalidate()}
 }
 if(hudDirty)refresh()
 const b=cards.box
 if(!hidden&&note.type!=='caption'){
  const marker=!b.h&&note.type!=='arrow'
  const x=marker?p.x:b.h?(b.x<W/2?b.x+b.w:b.x):p.x-90
  const y=marker?p.y:b.h?b.y+Math.min(b.h-28,93):p.y-48
  if(!b.h||p.x<b.x-12||p.x>b.x+b.w+12||p.y<b.y-12||p.y>b.y+b.h+12)
   pointerLine.move(x,y,p.x,p.y,W,H,t*.001,age*2.6,marker)
 }
 if(note.highlight&&note.highlight.target!==note.anchor){
  const q=projectAnchor(note.highlight.target,eye,xr,W,H)
  if(visible(q))secondaryMark.move(q.x,q.y,q.x,q.y,W,H,t*.001,1,true)
 }
}

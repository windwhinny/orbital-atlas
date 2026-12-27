function refresh(){
 lastHud=performance.now();hudDirty=false
 paneCount=0;panes.forEach(o=>o.visible=false)
 actions=[];slide=null;displayDay=Math.floor(motion.day)
 ctx.clearRect(0,0,W,H)
 breadcrumb()
 if(camera.section!==2){
  const solar=camera.section===1
  label(solar?'太阳系  ·  地球公转轨道':'银河系  ·  星空全景',W/2,55,20)
  glass(W/2-210,H-96,420,72)
  row([[solar?'返回银河系':'进入太阳系',()=>navigate(solar?0:1)],['返回地球',()=>navigate(2),true]],H-83,46,396)
 }else if(onMoon())moonPanels()
 else{
  sidebars();motionBar();lessonBar()
  cards.draw(W,H,r.xr.isPresenting,side,hiddenTarget,hover)
  if(layers.heat&&layers.heatKind===1)legend()
 }
 if(bodyMenu)drawBodyMenu()
 texture.needsUpdate=true
}
function layout(){
 dirtyGlass=true
 const xr=r.xr.isPresenting
 W=xr?1440:Math.max(1440,Math.round(900*innerWidth/innerHeight))
 H=xr?900:Math.round(W*innerHeight/innerWidth)
 if(texture)texture.dispose()
 const scale=xr?1.25:Math.min(1.6,Math.max(1,devicePixelRatio*innerWidth/W))
 board.width=Math.round(W*scale);board.height=Math.round(H*scale)
 ctx.setTransform(board.width/W,0,0,board.height/H,0,0)
 texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace
 texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
 panel.material.map=texture;panel.material.needsUpdate=true
 refresh()
}
function seek(x){
 if(!slide)return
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
  const row=actions.find(a=>a.id.startsWith('select')&&x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)
  return row||{id:'closeMenu',fn:()=>bodyMenu=false}
 }
 const button=actions.find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)
 if(button)return button
 if(orbitCalendar?.root.visible&&layers.markers&&!r.xr.isPresenting){
  const month=monthTargets[orbitCalendar.pick(x-W/2,H/2-y)]
  if(month)return month
 }
 return bodyTarget(x,y)
}
function hit(x,y){
 stopInertia()
 if(!bodyMenu&&slide&&x>=slide.x-20&&x<=slide.x+slide.w+20&&y>=slide.y&&y<=slide.y+(slide.lunar?21:38)){director.pause();seek(x);return 'slide'}
 const a=target(x,y)
 if(a){
  if(a===moonTarget||a===earthTarget)return 'body'
  if(!['teach','ask','prev','next','pause','dismiss','resume','noteCard'].includes(a.id))director.pause()
  a.fn();if(hudDirty||!a.id.startsWith('lesson'))refresh();return 'button'}
 return ''
}
function pixel(e){return [e.clientX*W/innerWidth,e.clientY*H/innerHeight]}

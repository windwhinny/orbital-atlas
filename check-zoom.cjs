// Check real wheel events, then step the same camera loop deterministically.
const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setViewport({width:1440,height:900})
  await page.goto(process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await page.waitForFunction('ready')
  await page.evaluate(()=>{
   motion.satellites.forEach(sat=>sat.playing=false)
   motion.saturn.spin=motion.spinning=motion.satelliteRunning=false
   window.beforeZoom=JSON.stringify([layers,motion])
  })
  async function click(id){
   const [x,y]=await page.evaluate(id=>{
    const a=actions.find(b=>b.id===id)
    return [a.x+a.w/2,a.y+a.h/2]
   },id)
   await page.mouse.click(x,y)
  }
  for(const pitch of [-.12,.24]){
   const focus=2
   await page.evaluate(value=>{camera.pitch=value},pitch)
   await click('camera'+focus)
   await page.waitForFunction('!flight&&camera.focus==='+focus)
   await page.mouse.move(715,405)
   await page.mouse.wheel({deltaY:100})
   await page.waitForFunction('camera.focus===0&&!flight&&zoomGoal===null&&orbitPose.depth<6*RE')
   await page.mouse.wheel({deltaY:875})
   await page.waitForFunction('currentScale()==="pair"&&path.visible&&zoomGoal===null')
   const ok=await page.evaluate(()=>bodyNames.moonTag.visible&&bodyNames.earthTag.visible&&
    orbitPose.center===0&&camera.section===2&&beforeZoom===JSON.stringify([layers,motion]))
   if(!ok)throw Error('Moon framing or settings after camera '+focus)
   // Just past the trigger. End the gesture here, before the solar distance.
   await page.mouse.wheel({deltaY:1000})
   await page.waitForFunction('orbitPose.center===1&&zoomGoal===null&&currentScale()==="year"')
  }
  const result=await page.evaluate(()=>{
   r.setAnimationLoop(null)
   let count=0
   function check(ok,msg){if(!ok)throw Error(msg);count++}
   function frameStep(){
    advanceZoom(1/60);renderWorld(1/60)
    if(frame.position.length()<=RE||veil.visible)throw Error('invalid flight geometry or cut')
    if(Math.abs(sunBall.position.distanceTo(frame.position)-AU)>.001)throw Error('lost Sun')
    if(Math.abs(moon.position.distanceTo(frame.position)-bodies.moon.length())>.001)throw Error('lost Moon')
   }
   function settle(){
    for(let i=0;i<480;i++){
     frameStep()
     if(!flight&&opticalGoal===null&&zoomGoal===null)return
    }
    throw Error('zoom never settled')
   }
   zoomBy(1.04);settle()
   check(orbitPose.center===1,'hysteresis')
   zoomBy(1.23);settle()
   check(orbitPose.center===0,'return to Earth focus')
   for(const preset of [{focus:2,pitch:.3},{focus:2,yaw:.2},{focus:2},{focus:2,lens:10},{focus:2,view:1},{focus:2,view:2}]){
    Object.assign(camera,earthView,{zoom:yearZoom},preset)
    flight=null;renderWorld(0)
    if(preset.lens){
     zoomBy(.2);settle()
     check(Math.abs(camera.lens-2)<.001&&camera.focus===2,'premature telescope exit')
     zoomBy(.5);settle()
     check(camera.lens===1&&camera.focus===2,'1x boundary')
    }
    const start=frame.position.clone()
    zoomBy(.99);frameStep()
    check(!flight,'trackpad jitter')
    zoomBy(.9);frameStep()
    check(flight?.pullback&&camera.focus===0&&!camera.view&&!('nearby' in camera),'missing handoff')
    check(frame.position.distanceTo(start)<start.length()*.002,'first frame jump')
    settle()
    if(preset.view===1)check(path.visible&&currentScale()==='pair','pair shortcut')
    else if(preset.view===2)check(orbitPose.center===1,'solar shortcut')
    else check(orbitPose.depth<6*RE&&orbitPose.center===0,'stale solar zoom')
    check(beforeZoom===JSON.stringify([layers,motion]),'camera changed lesson state')
   }
   Object.assign(camera,earthView,{focus:2,zoom:1});renderWorld(0)
   zoomBy(.04)
   let seenEarth=false,seenMoon=false
   for(let i=0;i<420;i++){
    frameStep()
    if(!flight&&orbitPose.depth<6*RE)seenEarth=true
    if(seenEarth&&path.visible&&currentScale()==='pair')seenMoon=true
   }
   check(seenMoon&&orbitPose.center===1,'lost queued travel')
   zoomBy(4);settle()
   zoomBy(Math.exp(-1.12)/camera.zoom);settle()
   layers.markers=false;renderWorld(0)
   check(!path.visible&&!bodyNames.moonTag.visible&&!bodyNames.earthTag.visible,'marks hidden')
   layers.markers=layers.solarOrbit=layers.axis=true;renderWorld(0)
   check(path.visible&&orbitCalendar.root.visible,'independent axis')
   r.render(scene,cam)
   check(!r.getContext().getError(),'WebGL error')
   return count
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Both wheel routes and '+result+' zoom checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

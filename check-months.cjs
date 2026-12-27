// Exercise the interactive annual view through the same build as the desktop preview.
const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setViewport({width:1440,height:900})
  const base=process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href
  await page.goto(base+'?axis=1&play=1')
  await page.waitForFunction('ready && orbitCalendar?.root.visible && motion.orbiting && motion.day>0')
  await page.evaluate(()=>{
   motion.satellites.forEach(sat=>sat.playing=false)
   motion.orbiting=motion.saturn.spin=motion.spinning=motion.satelliteRunning=false;setDay(0);refresh();renderWorld(0)
   const labels=orbitCalendar.slots
   if([11,0,1].some(i=>labels[i].z>=0)||actions.some(a=>a.id==='yearView'))throw Error('default orbit labels')
   window.initialState=JSON.stringify([layers,motion,camera.focus,camera.section])
   window.travel=[]
   const watch=()=>{travel.push(orbitPose.center);if(orbitPose.center<1)requestAnimationFrame(watch)}
   watch()
  })
  await page.mouse.move(720,410)
  await page.mouse.wheel({deltaY:2600})
  await page.waitForFunction('zoomGoal===null&&orbitPose.center===1',{timeout:16000})
  await page.evaluate(()=>{
   if(!travel.some(f=>f>.1&&f<.9)||travel.some((v,i)=>i&&v<travel[i-1]))throw Error('unexpected camera jump')
   if(initialState!==JSON.stringify([layers,motion,camera.focus,camera.section]))throw Error('zoom changed settings')
   r.setAnimationLoop(null);refresh()
  })
  for(let i=11;i>=0;i--){
   const [x,y]=await page.evaluate(i=>[W/2+orbitCalendar.slots[i].x,H/2-orbitCalendar.slots[i].y],i)
   await page.mouse.click(x,y)
   const ok=await page.evaluate(i=>{
    renderWorld(0)
    return motion.day===midpoints[i]&&orbitCalendar.active===i&&!motion.orbiting&&tab===1
   },i)
   if(!ok)throw Error('Cannot select month '+(i+1))
  }
  const count=await page.evaluate(()=>{
   let count=0
   function check(ok,msg){if(!ok)throw Error(msg);count++}
   function draw(){renderWorld(0);updateTeaching(500,false,0);r.render(scene,cam)}
   const model=orbitCalendar,worldPoint=v=>model.scale.localToWorld(v.clone())
   for(const axis of [false,true]){
    layers.solarOrbit=layers.ecliptic=layers.axis=axis
    for(let i=0;i<12;i++){
     camera.yaw=i*.39;camera.pitch=i*.19-1.05
     setDay(starts[i]);draw()
     check(model.active===i,'month boundary')
     check(worldPoint(model.boundaries[i]).distanceTo(frame.position)<.001,'start position')
     setDay(midpoints[i]);draw()
     check(worldPoint(model.anchors[i]).distanceTo(frame.position)<.001,'midpoint position')
     check(model.spoke.localToWorld(new V(0,0,1)).distanceTo(frame.position)<.001,'sun-earth line')
     check(model.scale.getWorldPosition(new V()).distanceTo(sunBall.position)<.001,'solar centre')
     check(model.band.geometry.drawRange.start===i*model.band.geometry.drawRange.count,'active band')
     for(let j=0;j<12;j++){
      const a=model.slots[j]
      check(a.z<0&&model.pick(a.x,a.y)===j,'label collision '+i+' '+j+' axis '+axis)
      check(a.y>=248-H/2&&a.y<=H/2-94,'panel overlap')
     }
     setDay(starts[i+1]-.001);draw()
     check(model.active===i,'last instant in month')
    }
   }
   Object.assign(camera,{yaw:-2,pitch:-.12,zoom:yearZoom})
   layers.solarOrbit=layers.ecliptic=layers.axis=false;motion.orbiting=true
   motion.day=364.99;tickMotion(.02);draw()
   check(model.active===0,'December to January')
   const boundary=worldPoint(model.boundaries[3])
   const index=5,s=model.slots[index]
   const keep=JSON.stringify([layers,camera,motion.orbitSpeed])
   hit(W/2+s.x,H/2-s.y);draw()
   check(model.active===index&&motion.orbiting,'click during playback')
   check(keep===JSON.stringify([layers,camera,motion.orbitSpeed]),'independent settings')
   seek(slide.x+.82*slide.w);draw()
   check(model.active===9&&motion.orbiting,'timeline sync')
   check(boundary.distanceTo(worldPoint(model.boundaries[3]))<.001,'month drift during playback')
   layers.markers=false;draw()
   check(!model.root.visible&&model.pick(0,0)===-1,'markers toggle')
   layers.markers=layers.solarOrbit=layers.ecliptic=layers.axis=true;motion.orbiting=false
   const stable=JSON.stringify([layers,motion])
   zoomBy(1/yearZoom)
   let prior=1,steps=0
   const lastPose=observer.clone()
   while(zoomGoal!==null&&steps++<300){
    advanceZoom(1/60);renderWorld(0)
    const {center,depth}=orbitPose
    check(lastPose.angleTo(observer)<.11,'inward camera spin')
    lastPose.copy(observer)
    check(prior>=center&&prior-center<.04,'smooth reverse centre')
    const target=frame.position.clone().lerp(sunBall.position,center)
    check(target.distanceTo(new V(0,.075*depth,-depth))<.00001,'zoom pivot')
    check(Math.abs(sunBall.position.distanceTo(frame.position)-AU)<.00001,'orbit scale')
    prior=center
   }
   check(steps<300&&prior===0&&camera.zoom===1,'returned to Earth')
   check(stable===JSON.stringify([layers,motion]),'wheel changed simulation')
   for(let m=0;m<12;m++){
    setDay(midpoints[m]);renderWorld(0)
    for(const i of [m,(m+1)%12,(m+11)%12]){
     const a=model.slots[i]
     check(a.z<0&&model.pick(a.x,a.y)===i,'local label '+m+' '+i)
    }
    check(model.slots.filter(a=>a.z<0).length===3,'out of frame labels')
   }
   zoomBy(.01);advanceZoom(.03);const at=camera.zoom
   zoomBy(1.1);advanceZoom(.03)
   check(camera.zoom>at,'immediate reversal');cancelZoom()
   camera.zoom=.36;setDay(364.999);renderWorld(0)
   const before=observer.clone()
   setDay(0);renderWorld(0)
   check(observer.angleTo(before)<.001,'year seam')
   camera.zoom=1;layers.solarOrbit=layers.ecliptic=layers.axis=false;draw()
   check(!model.root.visible,'axis off near Earth')
   function settle(){for(let i=0;zoomGoal!==null&&i<540;i++){advanceZoom(1/60);renderWorld(0)}draw()}
   navigate(1);settle()
   check(!model.root.visible&&outerSpace.system.visible&&orbitPose.center===1,'solar breadcrumb')
   navigate(2);settle()
   check(camera.zoom===1&&orbitPose.center===0,'return from solar breadcrumb')
   check(!r.getContext().getError(),'GL error')
   return count
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log(count+12+' orbit calendar checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

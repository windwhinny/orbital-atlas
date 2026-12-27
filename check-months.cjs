// Exercise the interactive annual view through the same build as the desktop preview.
const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--allow-file-access-from-files','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setViewport({width:1440,height:900})
  const base=process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href
  await page.goto(base+'?year=1&play=1')
  await page.waitForFunction('ready && orbitCalendar?.root.visible && motion.orbiting && motion.day>0')
  await page.evaluate(()=>{r.setAnimationLoop(null);motion.orbiting=false;refresh()})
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
    layers.axis=axis
    for(let i=0;i<12;i++){
     camera.yearYaw=i*.39;camera.yearPitch=i*.19-1.05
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
      check(model.pick(a.x,a.y)===j,'label collision '+i+' '+j)
      check(a.y>=248-H/2&&a.y<=H/2-94,'panel overlap')
     }
     setDay(starts[i+1]-.001);draw()
     check(model.active===i,'last instant in month')
    }
   }
   Object.assign(camera,{yearYaw:0,yearPitch:.57,yearZoom:1})
   layers.axis=false;motion.orbiting=true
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
   layers.markers=true;camera.year=false;draw()
   check(!model.root.visible,'near view')
   camera.section=1;draw()
   check(model.root.visible,'solar overview')
   check(!r.getContext().getError(),'GL error')
   return count
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log(count+12+' orbit calendar checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

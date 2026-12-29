// CORE-021 / SCENE-023–024 / UI-035–036 / TECH-014–015. Real clicks and WebGL output.
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const pp=require('puppeteer-core')
;(async()=>{
 const browser=await pp.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.setViewport({width:1440,height:900})
  await p.setOfflineMode(true)
  await p.goto(pathToFileURL(__dirname+'/assets/index.html').href)
  await p.waitForFunction('ready')
  await p.evaluate(()=>{
   r.setAnimationLoop(null)
   motion.spinning=false;motion.satelliteRunning=false;motion.saturn.spin=false
   for(const satellite of motion.satellites)satellite.playing=false
   window.drawPlatesTest=()=>{
    renderWorld(0);updateTeaching(performance.now(),false,0);illuminate(0,false);r.render(scene,cam)
    if(r.getContext().getError())throw Error('WebGL')
   }
   drawPlatesTest()
   if(plateDemo.open||plateWindow)throw Error('eager relief')
  })
  const click=async id=>{
   const [x,y]=await p.evaluate(id=>{
    const a=actions.find(o=>o.id===id)
    if(!a)throw Error('missing '+id)
    return [a.x+a.w/2,a.y+a.h/2]
   },id)
   await p.mouse.click(x,y)
   await p.evaluate(()=>drawPlatesTest())
  }
  const state=()=>p.evaluate(()=>JSON.stringify([camera,layers,{...motion,plates:null},stratum]))
  await click('layer10')
  await click('cut120')
  await click('stratum1')
  const initial=await state()
  await click('plates')
  assert(await p.evaluate(()=>plateWindow.pane.visible&&plateDemo.open&&slide.plates&&
   !motion.plates.playing&&!actions.some(a=>a.id==='layer10')&&!target(720,451)&&
   !plateMap.local&&plateWindow.globe.mesh.visible&&!plateWindow.relief))
  const globePixels=()=>p.evaluate(()=>{
   drawPlatesTest()
   const gl=r.getContext(),out=new Uint8Array(360*300*4)
   gl.readPixels(540,360,360,300,gl.RGBA,gl.UNSIGNED_BYTE,out)
   let light=0,blue=0
   for(let i=0;i<out.length;i+=4){
    if(out[i]>140&&out[i+1]>100)light++
    if(out[i+2]>out[i]*1.2)blue++
   }
   return {light,blue}
  })
  const startGlobe=await globePixels()
  assert(startGlobe.light>20000&&startGlobe.blue>2000,JSON.stringify(startGlobe))
  const finishTransition=()=>p.evaluate(()=>{
   for(let i=0;i<7;i++){renderWorld(.2);updateTeaching(performance.now(),false,.2)}
   drawPlatesTest()
  })
  await p.mouse.move(720,390);await p.mouse.down()
  await p.mouse.move(821,430,{steps:4});await p.mouse.up()
  await finishTransition()
  assert(await p.evaluate(()=>!plateMap.local&&Math.abs(plateMap.pitch-regions[0].lat*rad)>.08))
  await click('plateHome')
  await click('platePlay')
  await p.evaluate(()=>{tickMotion(5);drawPlatesTest()})
  await click('platePlay')
  assert(await p.evaluate(()=>!motion.plates.playing&&motion.plates.elapsed===5))
  await click('plateRate')
  await click('platePlay')
  const seek=async u=>{
   const [x,y]=await p.evaluate(u=>[slide.x+slide.w*u,slide.y+slide.touchHeight/2],u)
   await p.mouse.click(x,y);await p.evaluate(()=>drawPlatesTest())
  }
  await seek(.5)
  assert(await p.evaluate(()=>!motion.plates.playing&&motion.plates.rate===2&&
   motion.plates.elapsed===10&&plateWindow.globe.mesh.material.uniforms.angle.value===250/RE))
  const moved=await globePixels()
  assert(Math.abs(moved.light-startGlobe.light)>500,JSON.stringify({startGlobe,moved}))
  await click('plateDetail')
  await p.evaluate(()=>{renderWorld(.35);drawPlatesTest()})
  assert(await p.evaluate(()=>plateMap.zoom>1&&!plateMap.local&&motion.plates.elapsed===10))
  await finishTransition()
  assert(await p.evaluate(()=>plateMap.local&&!plateMap.fade&&!plateWindow.globe.mesh.visible&&
   motion.plates.elapsed===10&&plateWindow.relief.mesh.material.uniforms.shift.value.x===-5))
  const pixels=()=>p.evaluate(()=>{
   drawPlatesTest()
   const gl=r.getContext(),out=new Uint8Array(1024*560*4)
   gl.readPixels(208,232,1024,560,gl.RGBA,gl.UNSIGNED_BYTE,out)
   let snow=0,water=0,land=0
   for(let i=0;i<out.length;i+=4){
    const r=out[i],g=out[i+1],b=out[i+2]
    if(r>184&&g>192&&b>198)snow++
    if(b>131&&g>123&&g>r*2&&b>g)water++
    if(g>60&&g>b&&r>39)land++
   }
   return {snow,water,land}
  })
  await seek(0)
  const start=await pixels()
  await seek(1)
  const mountain=await pixels()
  assert(mountain.snow>start.snow+4000&&mountain.land>30000,JSON.stringify({mountain,start}))
  await click('boundary1')
  const valley=await pixels()
  assert(valley.water>start.water+1200&&valley.land>30000,JSON.stringify({valley,start}))
  assert(await p.evaluate(()=>plateWindow.relief.mesh.material.uniforms.shift.value.x===10))
  await click('boundary2')
  await click('plateView2')
  const slip=await pixels()
  assert(slip.water>valley.water*.5&&slip.land>30000,JSON.stringify(slip))
  assert(await p.evaluate(()=>plateWindow.relief.mesh.material.uniforms.shift.value.y===10&&
   plateView.angle===2&&motion.plates.elapsed===20))
  await seek(.5);await seek(1)
  assert.deepEqual(await pixels(),slip)
  assert(await p.evaluate(()=>{
   const original=r.render
   let submissions=0
   r.render=function(scene,...args){if(scene===plateWindow.world)submissions++;return original.call(this,scene,...args)}
   try{drawPlatesTest();drawPlatesTest()}finally{r.render=original}
   return submissions===0
  }))
  await click('plateArrows');await click('plateLabels')
  await click('language')
  assert(await p.evaluate(()=>!layers.geography&&!layers.plateArrows&&motion.plates.elapsed===20&&!en))
  await click('plateArrows');await click('plateLabels')
  await click('plateView1')
  await p.mouse.move(500,370);await p.mouse.down()
  await p.mouse.move(663,463,{steps:3});await p.mouse.up()
  await p.mouse.wheel({deltaY:-180})
  await p.waitForFunction('plateView.zoom>1&&plateView.angle===-1')
  await click('platePlay')
  assert(await p.evaluate(()=>motion.plates.playing&&!motion.plates.elapsed))
  await p.evaluate(()=>{tickMotion(11);drawPlatesTest()})
  assert(await p.evaluate(()=>!motion.plates.playing&&motion.plates.elapsed===20))
  await click('plateReset');await seek(.25)
  assert(await p.evaluate(()=>motion.plates.elapsed===5&&!motion.plates.playing&&motion.plates.rate===2))
  const counts=await p.evaluate(()=>[r.info.memory.geometries,r.info.memory.textures])
  await click('plateBack');await finishTransition()
  assert(await p.evaluate(()=>!plateMap.local&&plateWindow.globe.mesh.visible&&plateDemo.mode===2&&motion.plates.elapsed===5))
  await click('platePlay')
  for(const deltaY of [-850,850]){
   await p.mouse.move(630,370)
   await p.mouse.wheel({deltaY})
   await p.waitForFunction(()=>{renderWorld(.1);return plateMap.zoom!==1&&plateMap.zoom!==11})
   await finishTransition()
   assert.equal(await p.evaluate(()=>plateMap.local),deltaY<0)
   assert(await p.evaluate(()=>motion.plates.playing&&motion.plates.elapsed===5&&motion.plates.rate===2))
  }
  await click('platePlay')
  await click('plateBack')
  assert.equal(await state(),initial)
  assert(await p.evaluate(()=>sectionVisible&&!plateWindow.pane.visible&&!plateDemo.open&&layers.cutAngle===120))
  for(let i=0;i<3;i++){
   await click('plates')
   assert(await p.evaluate(()=>motion.plates.elapsed===5&&plateDemo.mode===2))
   await click('boundary1')
   assert(await p.evaluate(()=>plateMap.pitch===regions[1].lat*rad&&plateMap.yaw===(regions[1].lon+90)*rad))
   await click('boundary2')
   await click('plateSpot');await finishTransition()
   assert(await p.evaluate(()=>plateMap.local&&plateWindow.relief.mesh.visible))
   await click('plateBack');await finishTransition()
   await click('plateBack')
  }
  assert.deepEqual(await p.evaluate(()=>[r.info.memory.geometries,r.info.memory.textures]),counts)
  assert.deepEqual(errors,[])
  console.log('Plate motion, three terrain changes, time, gestures, reuse and Earth return passed',{start,mountain,valley,slip})
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

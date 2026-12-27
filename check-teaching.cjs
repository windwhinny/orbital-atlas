const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const b=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await b.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setViewport({width:1440,height:900,hasTouch:true})
  await page.goto(pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await page.waitForFunction('ready')
  const count=await page.evaluate(()=>{
   r.setAnimationLoop(null)
   let count=0
   const api=orbitalAtlas
   function check(ok,msg){if(!ok)throw Error(msg);count++}
   function press(id){
    const a=actions.find(a=>a.id===id)
    if(!a)throw Error('missing '+id)
    hit(a.x+a.w/2,a.y+a.h/2)
   }
   function draw(xr=false){
    panel.visible=xr;flight=null;renderWorld(0)
    updateTeaching(900,xr,.5);illuminate(900,xr);r.render(scene,cam)
    check(!r.getContext().getError(),'WebGL')
   }
   draw()
   const before=JSON.stringify(state)
   check(!actions.some(a=>a.id==='teach')&&typeof dot==='undefined','no default course or city pin')
   const steps=['earth.axis','earth.axis.tilt','earth.center'].map(anchor=>({anchor,content:{title:'观察',value:'{{earth.date}}'}}))
   const ask=()=>api.interrupt({anchor:'earth.axis',content:{title:'提问'}})
   api.play(steps)
   cameraChoice(0)
   api.resume()
   // Exercise the interpolation, including equivalent Euler angles across +/- pi.
   for(let i=0;i<96;i++)renderWorld(1/60)
   check(!flight&&world.quaternion.angleTo(new T.Quaternion().setFromAxisAngle(new V(0,1,0),motion.angle))<1e-6,'spin after flight')
   draw()
   check(api.status().step===1&&api.status().playing,'start')
   check(pointerLine.mesh.visible,'guide')
   const version=texture.version
   for(let i=0;i<100;i++)updateTeaching(i,false,.016)
   check(texture.version===version,'stationary text redrawn')
   press('pause');director.tick(10);check(api.status().step===1,'pause')
   press('next');draw()
   check(bindings.values['earth.axialTilt']==='23.44'&&pointerLine.mesh.visible,'pole')
   const s=JSON.stringify(state)
   ask();draw();director.tick(18);press('resume')
   check(api.status().step===2&&!api.status().playing&&s===JSON.stringify(state),'return to paused step')
   press('pause');director.tick(9.5);draw()
   check(api.status().step===3&&api.status().anchor===steps[2].anchor,'advance')
   press('prev');draw();check(api.status().step===2,'back')
   press('dismiss');draw();check(JSON.stringify(state)===before,'restore previous state')
   const anchors={day:'earth.axis',seasons:'earth.axis.tilt',satellites:'station.center',phases:'moon.center',solar:'sun.center',lunar:'moon.center'}
   for(const [id,anchor] of Object.entries(anchors)){
    check(choose('earth.'+id),'internal preset '+id);draw()
    check(api.status().anchor===anchor,'scene '+id)
    press('dismiss');draw()
    check(!pointerLine.mesh.visible,'clear')
   }
   check(choose('earth.day'),'day preset');draw()
   check(pointerLine.mesh.visible&&!layers.axis,'annotation independent of layer')
   press('camera2');draw()
   check(api.status().anchor==='earth.axis','preserve when switching cameras')
   press('camera0');draw()
   const after=JSON.stringify(state)
   api.annotate({type:"region",anchor:"earth.northPole",radius:12});draw()
   check(U.region.value.w<1,"region shader")
   api.clear();draw();check(U.region.value.w===2,"region cleared")
   for(const anchor of api.listAnchors()){
    api.annotate({anchor,content:{title:'测试'}})
    draw()
    check(after===JSON.stringify(state),'read only '+anchor)
   }
   for(const data of [{anchor:'not-a-target'},{anchor:'earth.axis',content:{title:'{{constructor}}'}},{anchor:'earth.axis',content:{title:'x'.repeat(100)}}]){
    let rejected=false
    try{api.annotate(data)}catch{rejected=true}
    check(rejected,'validate data')
   }
   api.annotate({anchor:'earth.locations.beijing',content:{title:'北京'}})
   camera.yaw=.46;motion.angle=-3.95;motion.day=171;draw()
   const to=pointerLine.mesh.material.uniforms.to.value,x=to.x
   motion.angle+=.2;draw();check(pointerLine.mesh.visible&&Math.abs(to.x-x)>5,'follow earth spin')
   motion.angle+=Math.PI;draw();check(!pointerLine.mesh.visible&&api.status().hidden,'occlusion')
   api.clear();draw()
   // Intersect the same 3D panel and controls used by WebXR.
   const ray=r.xr.getController(0)
   function trigger(id){
    const a=actions.find(o=>o.id===id)
    const v=panel.localToWorld(new V(((a.x+a.w/2)/W-.5)*2.32,(.5-(a.y+a.h/2)/H)*1.45,0))
    ray.quaternion.setFromUnitVectors(new V(0,0,-1),v.normalize());ray.visible=true;ray.updateMatrix()
    ray.dispatchEvent({type:'selectstart'});ray.dispatchEvent({type:'selectend'})
   }
   draw(true);api.play(steps);draw(true);trigger('next');draw(true)
   check(api.status().step===2&&pointerLine.mesh.visible,'xr teaching')
   ask();draw(true);check(director.question,'xr question')
   trigger('resume');draw(true);trigger('dismiss');draw(false)
   check(api.status().step===0,'xr exit')
   camera.yaw=0;camera.zoom=1
   // The scene clock is frozen above. Restore just the zoom integrator.
   r.setAnimationLoop(()=>advanceZoom(1/60))
   return count
  })
  await page.mouse.move(720,400);await page.mouse.down()
  await page.mouse.move(805,420,{steps:5});await page.mouse.up()
  await page.mouse.wheel({deltaY:-160})
  await page.waitForFunction('camera.zoom>1 && camera.yaw>.1 && pts.size===0', {timeout:2500})
  await page.touchscreen.touchStart(690,390)
  await page.touchscreen.touchMove(580,390);await page.touchscreen.touchEnd()
  await page.waitForFunction('camera.yaw<.05 && pts.size===0',{timeout:2500})
  const session=await page.createCDPSession()
  for(const d of [30,80,0])await session.send('Input.dispatchTouchEvent',{type:d===30?'touchStart':d?'touchMove':'touchEnd',touchPoints:d?[{x:700-d,y:350,id:1},{x:700+d,y:350,id:2}]:[]})
  await page.waitForFunction('camera.zoom>1.5 && pts.size===0',{timeout:2500})
  if(errors.length)throw Error(errors.join('\n'))
  console.log(count+3+' teaching and gesture checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const b=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const p=await b.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.setViewport({width:1440,height:900})
  await p.goto(process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await p.waitForFunction('ready')
  const click=async id=>{
   const a=await p.evaluate(id=>actions.find(a=>a.id===id),id)
   if(!a)throw Error('missing '+id)
   await p.mouse.click(a.x+a.w/2,a.y+a.h/2)
  }
  const wait=async expr=>{
   try{await p.waitForFunction('!flight&&zoomGoal===null&&('+expr+')',{timeout:16000})}
   catch{throw Error('waiting for '+expr+' at '+await p.evaluate(()=>[camera.body,camera.zoom,currentScale(),vehicles.id]))}
  }
  await click('level2');await click('selectrocket')
  await wait("camera.body==='rocket'&&pad?.root.visible&&rocket?.root.visible")
  await click('launchPlay')
  await p.waitForFunction('motion.launch.elapsed>.25')
  await click('launchPlay')
  await click('launchLayer2');await click('launchCam1')
  await wait("!motion.launch.playing&&layers.launchMode===2&&camera.launchView===1")
  const slidePoint=await p.evaluate(()=>[slide.x,slide.y+18,slide.w])
  const [x,y,w]=slidePoint
  await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+w*.5,y,{steps:6});await p.mouse.up()
  await p.waitForFunction('Math.abs(motion.launch.elapsed-41)<.2')
  await click('launchRoute0');await click('launchJump34')
  await wait("!motion.launch.orbit&&motion.launch.elapsed===34&&layers.launchMode===2&&camera.launchView===1")
  await click('launchRoute1');await click('launchReset')
  await click('launchCam0')
  await p.mouse.move(740,400);await p.mouse.wheel({deltaY:3200})
  await wait("currentScale()==='earth'&&!pad.root.visible&&!rocket.root.visible")
  await click('launchCam0')
  await wait("currentScale()==='rocket'&&pad.root.visible")
  const report=await p.evaluate(()=>{
   r.setAnimationLoop(null)
   let checks=0
   function test(ok,msg){if(!ok)throw Error(msg);checks++}
   function draw(dt=3){
    renderWorld(dt);r.render(scene,cam);test(!r.getContext().getError(),'WebGL')
    return r.info.render.calls
   }
   const m=motion.launch
   const frames={}
   layers.launchMode=0;frames.pad=draw()
   test(rocket.root.visible&&pad.root.visible&&dome.sky.visible,'ground assets')
   m.elapsed=1.1;frames.lift=draw()
   test(cloud.root.visible&&launchCamera.sample.engine===1,'ignition')
   const snap=JSON.stringify([motion,camera])
   layers.launchMode=2;draw()
   test(snap===JSON.stringify([motion,camera]),'cutaway mutated simulation')
   m.elapsed=13;frames.cutaway=draw()
   test(!pad.root.visible&&launchCamera.sample.fuel1<.5&&launchCamera.sample.fuel2===1,'fuel')
   layers.launchMode=1;frames.hot=draw()
   test(rocket.shock.visible&&launchCamera.sample.heat>.4,'aerothermal layer')
   m.elapsed=21;draw()
   test(rocket.lower.group.visible&&rocket.lower.group.position.y<0&&launchCamera.sample.engine===2,'staging')
   m.elapsed=32;frames.vacuum=draw()
   test(!rocket.lower.group.visible&&!rocket.shock.visible&&!dome.sky.visible&&!pad.root.visible,'vacuum')
   m.elapsed=42;draw();test(rocket.halves[0].position.x>7&&rocket.halves[1].position.x< -7,'cover')
   m.elapsed=54;draw();test(rocket.sat.wings.every(w=>w.visible)&&launchCamera.sample.h===400,'wings')
   const saved=JSON.stringify([motion,layers])
   camera.launchView=2;frames.orbit=draw()
   test(saved===JSON.stringify([motion,layers])&&!rocket.root.visible&&paths[1].root.visible,'overview')
   layers.launchPath=false;draw();test(!paths[1].root.visible,'path toggle')
   layers.launchPath=true
   for(const orbit of [false,true]){
    let last=-1,a=1,b=1
    for(let i=0;i<=duration(orbit)*10;i++){
     const p=launchPose(i/10,orbit)
     test(p.h>=0&&p.t>=last&&Number.isFinite(p.v)&&p.v>=0,'motion')
     test(p.fuel1<=a&&p.fuel2<=b&&p.fuel1>=0&&p.fuel2>=0,'monotone fuel')
     last=p.t;a=p.fuel1;b=p.fuel2
    }
   }
   const start=launchPose(54,true),end=launchPose(82,true)
   test(Math.abs(end.angle-start.angle-2*Math.PI)<1e-7&&Math.abs(end.v-7.67)<.01,'circular orbit')
   Object.assign(m,{orbit:false,elapsed:55})
   camera.launchView=0;frames.splash=draw()
   test(seaSurface.visible&&!rocket.root.visible&&!pad.root.visible&&launchCamera.sample.h===0,'impact')
   m.elapsed=0;draw();test(rocket.lower.group.visible&&rocket.lower.group.position.y===0&&pad.root.visible,'rewind')
   for(const view of [0,1,2,3]){
    camera.launchView=view
    for(const elapsed of [0,1,21,40,52]){
     m.elapsed=elapsed
     for(let i=0;i<100;i++){
      camera.zoom=Math.exp(i*.042)
      renderWorld(.04)
      test(frame.position.length()>RE&&Number.isFinite(launchCamera.pointer.z),'underground')
     }
    }
   }
   camera.zoom=yearZoom;draw()
   test(!globe.layers.test(cam.layers)&&!moon.layers.test(cam.layers)&&!launchRoot.visible,'subpixel cull')
   test(!footprint.allows(new V(0,0,-D),.19)&&!footprint.allows(new V(100,0,-1),.01),'size and frustum')
   test(footprint.allows(new V(0,0,-100),.01,1,50),'telescope factor')
   camera.zoom=1;draw();test(globe.layers.test(cam.layers),'restore globe')
   selectBody('moon')
   for(let i=0;i<500;i++){advanceZoom(.04);renderWorld(.04);if(!flight&&zoomGoal===null)break}
   draw();test(onMoon()&&!launchRoot.visible&&!pad.root.visible,'Moon scope')
   return {checks,frames}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Launch and culling passed',JSON.stringify(report))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

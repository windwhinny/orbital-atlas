// Desktop integration test. Simulate the headset API and tracked poses only.
// The renderer, WebXRManager, session lifecycle, two controllers and HUD are real app code.
const pp=require('puppeteer-core'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await pp.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,420))})
  await p.setViewport({width:1440,height:900})
  await p.goto(process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await p.waitForFunction('ready')
  await p.evaluate(()=>{
   const dimensions=['innerWidth','innerHeight']
   const saved=dimensions.map(key=>Object.getOwnPropertyDescriptor(window,key))
   for(const key of dimensions)Object.defineProperty(window,key,{configurable:true,value:0})
   window.dispatchEvent(new Event('resize'))
   if(!Number.isFinite(W+H+cam.aspect)||!viewport.pending)throw Error('zero viewport')
   dimensions.forEach((key,i)=>Object.defineProperty(window,key,saved[i]))
  })
  await p.waitForFunction('!viewport.pending&&W===1440&&H===900',{timeout:4000})
  await p.evaluate(()=>{
   const gl=r.getContext()
   gl.makeXRCompatible=async()=>{}
   window.XRWebGLLayer=class{
    framebuffer=null
    framebufferWidth=1440
    framebufferHeight=720
    getViewport(v){return {x:v.eye==='left'?0:720,y:0,width:720,height:720}}
   }
   class Headset extends EventTarget{
    visibilityState='visible'
    renderState={}
    environmentBlendMode='opaque'
    inputSources=['left','right'].map((handedness,i)=>({handedness,targetRayMode:'tracked-pointer',gripSpace:{i},targetRaySpace:{i},gamepad:{axes:[0,0,0,0]}}))
    poses=[null,null]
    ended=0
    async requestReferenceSpace(){return {}}
    updateRenderState(patch){Object.assign(this.renderState,patch)}
    requestAnimationFrame(fn){this.next=fn;return 1}
    cancelAnimationFrame(){this.next=null}
    async end(){this.ended++;this.dispatchEvent(new Event('end'))}
    frame(){
     return {session:this,getPose:space=>this.poses[space.i],getViewerPose:()=>({views:this.inputSources.map(({handedness},i)=>({
      eye:handedness,transform:{matrix:new T.Matrix4().makeTranslation(this.offset||0,.045,0).multiply(new T.Matrix4().makeRotationY(this.turn||0)).multiply(new T.Matrix4().makeTranslation(i?.032:-.032,0,0)).elements},
      projectionMatrix:new T.PerspectiveCamera(82,1,.025,1e8).projectionMatrix.elements
     }))})}
    }
    fire(type,i=0){this.dispatchEvent(Object.assign(new Event(type),{inputSource:this.inputSources[i],frame:this.frame()}))}
    aim(i,x,y){
     const start=new V(i?.22:-.22,-.14,-.31)
     const goal=panel.localToWorld(hudPoint(new V(),x/W,y/H))
     const q=new T.Quaternion().setFromUnitVectors(new V(0,0,-1),goal.sub(start).normalize())
     this.poses[i]={transform:{matrix:new T.Matrix4().compose(start,q,new V(1,1,1)).elements}}
    }
    click(id,i=0){
     const a=actions.find(a=>a.id===id)
     if(!a)throw Error('missing '+id)
     this.aim(i,a.x+a.w/2,a.y+a.h/2);this.fire('selectstart',i);this.fire('selectend',i)
    }
    tick(){this.next(performance.now(),this.frame())}
    connect(){
     this.dispatchEvent(Object.assign(new Event('inputsourceschange'),{added:this.inputSources,removed:[]}))
     this.aim(0,610,405);this.aim(1,830,425);this.tick()
    }
   }
   Object.defineProperty(navigator,'xr',{configurable:true,value:{requestSession:async kind=>{
    if(kind!=='immersive-vr')throw Error('mode')
    return window.headset=new Headset()
   }}})
   motion.spinning=motion.satelliteRunning=motion.saturn.spin=false
   motion.satellites.forEach(s=>s.playing=false)
   refresh()
  })
  async function enter(){
   const a=await p.evaluate(()=>actions.find(o=>o.id==='vr'))
   await p.mouse.click(a.x+a.w/2,a.y+a.h/2)
   await p.waitForFunction('r.xr.isPresenting&&panel.visible',{timeout:5500})
   await p.evaluate(()=>headset.connect())
  }
  await enter()
  const checks=await p.evaluate(()=>{
   let checks=0
   function test(ok,msg){checks++;if(!ok)throw Error(msg)}
   const h=headset,vr=()=>actions.find(a=>a.id==='vr')
   test(r.xr.getCamera().cameras.length===2&&vr().fn===exitVR,'stereo exit')
   h.click('language',1);test(document.documentElement.lang==='zh'&&r.xr.isPresenting,'language in VR')
   h.click('language',0);test(document.documentElement.lang==='en'&&r.xr.isPresenting,'restore in VR')
   const vertices=panel.geometry.attributes.position,point=new V()
   for(let i=0;i<vertices.count;i+=31){
    if(Math.abs(point.fromBufferAttribute(vertices,i).length()-1.65)>1e-5)throw Error('HUD radius')
   }
   test(vertices.count>4000,'subdivided HUD')
   h.offset=.14;h.turn=-.55;h.tick()
   test(panel.position.distanceTo(new V(.14,.045,0))<1e-6,'eye midpoint')
   test(Math.abs(panel.rotation.y)<1e-6,'turn toward a fixed panel')
   h.fire('squeezestart');h.tick()
   test(Math.abs(panel.rotation.y-h.turn)<1e-5,'recall bearing')
   const rays=layers.rays
   h.click('layer6',1);test(layers.rays!==rays,'right edge hit')
   h.click('layer6',0);test(layers.rays===rays,'left hand restore')
   h.turn=h.offset=0;h.tick();h.fire('squeezestart');h.tick()
   h.click('plates',1);h.tick()
   test(plateDemo.open&&plateWindow.pane.visible&&slide.plates,'plate model')
   h.click('boundary2',0);h.click('plateZoom',1)
   for(let i=0;i<7;i++){advanceRegion(.2);h.tick()}
   h.click('plateView2',1);h.tick()
   test(plateDemo.mode===2&&plateView.angle===2&&r.xr.enabled,'strike-slip from above')
   h.click('plateBack',1)
   for(let i=0;i<7;i++){advanceRegion(.2);h.tick()}
   test(!plateMap.local&&plateWindow.globe.mesh.visible,'global scale')
   h.click('plateBack',1);h.tick()
   test(!plateDemo.open&&!plateWindow.pane.visible,'back from plate model')
   h.click('layer10',1);h.tick()
   test(sectionVisible&&sectionLabels.labels.every(o=>o.visible),'earth cutaway and names in VR')
   h.click('layer7');h.tick()
   test(!sectionLabels.root.visible&&sectionVisible,'hide labels in VR')
   h.click('cut120',0);h.click('stratum2',1)
   test(layers.cutAngle===120&&stratum===2,'VR cut angle and outer core')
   h.click('clear',0);h.tick()
   test(!sectionVisible&&!layers.interior,'restore whole Earth in VR')
   for(const i of [0,1]){
    test(r.xr.getController(i).visible&&r.xr.getControllerGrip(i).visible,'tracking')
    const before=JSON.stringify([motion,layers]),yaw=camera.yaw,pitch=camera.pitch
    h.aim(i,720,430);h.fire('selectstart',i)
    h.aim(i,721,429);h.tick()
    test(camera.yaw===yaw&&camera.pitch===pitch,'jitter')
    h.aim(i,820,480);h.tick()
    test(Math.abs(camera.yaw-yaw-.5)<1e-5&&Math.abs(camera.pitch-pitch-.25)<1e-5,'drag '+i)
    h.click('layer1',1-i)
    test(!layers.heat,'second hand')
    h.aim(i,720,430);h.tick();h.fire('selectend',i)
    h.aim(i,1050,680);h.tick()
    test(Math.abs(camera.yaw-yaw)<1e-5&&Math.abs(camera.pitch-pitch)<1e-5,'release')
    test(before===JSON.stringify([motion,layers]),'changed simulation')
   }
   h.aim(0,1460,380);h.fire('selectstart')
   const off=camera.yaw
   h.aim(0,1570,380);h.tick();h.fire('selectend')
   test(camera.yaw>off+.05,'off-panel drag')
   const yaw=camera.yaw
   h.click('layer1');test(layers.heat,'layer button')
   h.click('layer1');h.click('motion1')
   const skyBefore=sky.quaternion.clone(),poleBefore=frame.quaternion.clone().multiply(axis.quaternion)
   const sunBefore=U.sun.value.clone()
   h.aim(1,slide.x+8,slide.y+10);h.fire('selectstart',1)
   h.aim(1,slide.x+slide.w*.75,slide.y+10);h.tick()
   test(scrubbing()&&Math.abs(motion.day-273.75)<.02&&camera.yaw===yaw,'scrub')
   test(skyBefore.angleTo(sky.quaternion)<1e-6&&poleBefore.angleTo(frame.quaternion.clone().multiply(axis.quaternion))<1e-6,'XR slider rotated sky or axis')
   test(Math.abs(new V(0,0,1).applyQuaternion(observer).x)<1e-8&&sunBefore.angleTo(U.sun.value)>1,'XR ecliptic or Sun')
   h.fire('selectend',1);test(!scrubbing(),'release slider')
   h.aim(0,720,440);h.fire('selectstart')
   h.poses[0]=null;h.tick()
   h.aim(0,900,420);h.tick()
   test(camera.yaw===yaw,'tracking loss')
   h.fire('selectstart');h.fire('squeezestart',1);h.aim(0,650,400);h.tick()
   test(camera.yaw===yaw,'recenter')
   h.click('level2');test(bodyMenu,'selector')
   h.click('selectstation')
   for(let i=0;i<180&&zoomGoal!==null;i++){advanceZoom(1/60);renderWorld(1/60)}
   refresh();h.tick()
   h.click('nextCraft',1)
   for(let i=0;i<24&&flight;i++){advanceZoom(1/60);renderWorld(1/60)}
   h.tick()
   test(vehicles.id==='sat-01'&&!flight&&zoomGoal===null&&currentScale()==='sat-01','XR direct satellite')
   h.click('level3');test(bodyMenu,'satellite selector')
   h.click('vr',1)
   test(h.ended===1&&!r.xr.isPresenting&&!panel.visible&&vr().fn===enterVR,'exit')
   test(cam.fov===48&&cam.position.length()===0&&Math.abs(cam.aspect-1.6)<.001&&!bodyMenu,'restore')
   test(r.getContext().getError()===0,'WebGL error')
   return checks
  })
  await enter()
  await p.evaluate(async()=>{
   const h=headset
   h.aim(0,720,410);h.fire('selectstart')
   await h.end()
   if(panel.visible||r.xr.isPresenting||scrubbing()||actions.find(o=>o.id==='vr').fn!==enterVR)throw Error('system end')
  })
  const before=await p.evaluate(()=>camera.yaw)
  await p.mouse.move(720,435);await p.mouse.down();await p.mouse.move(812,435,{steps:5});await p.mouse.up()
  if(await p.evaluate(()=>camera.yaw)===before)throw Error('desktop drag')
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Simulated XR stereo, both triggers, slider, exit, re-entry and desktop passed',checks)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

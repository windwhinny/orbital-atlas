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
  const controls=await p.evaluate(()=>actions.map(a=>a.id))
  if(controls.some(id=>id.startsWith('launchRoute'))||await p.evaluate(()=> 'orbit' in motion.launch))throw Error('obsolete route selector')
  if(controls.filter(id=>id.startsWith('launchJump')).join()!=='launchJump0,launchJump19,launchJump37,launchJump43,launchJump53,launchJump82')throw Error('wrong mission timeline')
  await click('launchJump43')
  await wait("motion.launch.elapsed===43&&!motion.launch.playing&&layers.launchMode===2&&camera.launchView===1")
  await click('launchJump82')
  await wait("motion.launch.elapsed===82&&launchCamera.sample.phase==='卫星在轨'")
  await click('launchPlay')
  await wait("motion.launch.playing&&motion.launch.elapsed<5")
  await click('launchReset')
  await wait("motion.launch.elapsed===0&&!motion.launch.playing")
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
   // Check real print pixels after unwrapping the cylinder into metres.
   for(const stage of [rocket.lower,rocket.upper]){
    const shell=stage.group.children.find(o=>o.material?.uniforms?.skin)
    const {radiusTop,height}=shell.geometry.parameters
    const image=shell.material.uniforms.skin.value.image
    const {width:w,height:h}=image
    const aspect=(2*Math.PI*radiusTop/w)/(height/h)
    test(Math.abs(aspect-1)<.002,'shell texel aspect')
    const rgba=image.getContext('2d').getImageData(0,0,w,h).data
    for(const mid of [w/4,3*w/4]){
     function ink(top,bottom){
      let left=w,right=-1,start=h,end=-1
      for(let y=Math.ceil(top*h);y<bottom*h;y++){
       for(let x=mid-w/8;x<mid+w/8;x++){
        const i=4*(x+y*w)
        if(rgba[i]>80||rgba[i+1]>110)continue
        left=Math.min(left,x);right=Math.max(right,x)
        start=Math.min(start,y);end=Math.max(end,y)
       }
      }
      test(right>left&&end>start,'missing shell print')
      return {ratio:aspect*(right-left+1)/(end-start+1),start,end}
     }
     for(const glyph of [ink(.24,.37),ink(.37,.53)]){
      test(glyph.ratio>.78&&glyph.ratio<1.22,'distorted shell glyph '+glyph.ratio)
     }
     const serial=ink(.53,.79)
     test(serial.start>.58*h&&serial.end<.78*h,'serial crosses shell band')
    }
   }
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
   test(saved===JSON.stringify([motion,layers])&&!rocket.root.visible&&launchPath.root.visible,'overview')
   layers.launchPath=false;draw();test(!launchPath.root.visible,'path toggle')
   layers.launchPath=true
   for(const rate of [.25,1,2,5]){
    let last=-1,a=1,b=1
    const task={playing:true,elapsed:0,rate}
    for(let i=0;i<=Math.ceil(launchDuration*10/rate);i++){
     const p=launchPose(task.elapsed)
     test(p.h>=0&&p.t>=last&&Number.isFinite(p.v)&&p.v>=0,'motion')
     test(p.fuel1<=a&&p.fuel2<=b&&p.fuel1>=0&&p.fuel2>=0,'monotone fuel')
     last=p.t;a=p.fuel1;b=p.fuel2
     advanceLaunch(task,.1,false)
    }
    test(!task.playing&&task.elapsed===82&&launchPose(task.elapsed).phase==='卫星在轨','mission endpoint '+rate)
   }
   const start=launchPose(54),end=launchPose(82)
   test(Math.abs(end.angle-start.angle-2*Math.PI)<1e-7&&Math.abs(end.v-7.67)<.01,'circular orbit')
   m.elapsed=launchDuration
   camera.launchView=0;frames.complete=draw()
   test(rocket.sat.wings.every(w=>w.visible)&&rocket.root.visible&&!pad.root.visible&&launchCamera.sample.h===400,'orbital finish')
   m.elapsed=0;draw();test(rocket.lower.group.visible&&rocket.lower.group.position.y===0&&pad.root.visible,'rewind')
   // Exercise the actual focus, overview and fixed-pad paths. Measure relative
   // apparent size rather than zoom, which is constant between local presets.
   const arrivals={}
   function approach(name,from,to,elapsed,close,hz){
    m.elapsed=elapsed
    Object.assign(camera,{pitch:-.12,yaw:-2,launchView:from<0?to:from})
    if(from<0){
     Object.assign(camera,{body:'earth',zoom:1});renderWorld(5);selectBody('rocket')
    }else{
     camera.zoom=zoomTree.zoom('rocket');renderWorld(5);camera.launchView=to;flyToScale('rocket')
    }
    const before=JSON.stringify([layers,motion])
    let first,end,direction,turn,prev=0,peak=0,pixels=0
    for(let i=0;i<hz*5;i++){
     advanceZoom(1/hz);renderWorld(1/hz)
     const range=launchCamera.pointer.length(),size=close/range
     test(frame.position.length()>RE&&Number.isFinite(range),name+' invalid eye')
     if(rocket.root.visible)test(rocket.root.scale.x===.001,name+' rescaled model')
     if(name==='earth'&&!pixels&&range<1.2&&range>.9){
      // Visibility flags alone cannot detect a sky sphere painted over the pad.
      test(pad.root.visible&&rocket.root.visible&&dome.sky.visible,'descent geometry')
      const gl=r.getContext()
      function sample(){
       const data=new Uint8Array(320*320*4)
       r.render(scene,cam)
       gl.readPixels((gl.drawingBufferWidth-320)/2,(gl.drawingBufferHeight-320)/2,320,320,gl.RGBA,gl.UNSIGNED_BYTE,data)
       return new Uint32Array(data.buffer)
      }
      const full=sample()
      pad.root.visible=rocket.root.visible=false
      const sky=sample()
      pad.root.visible=rocket.root.visible=true
      for(let j=0;j<sky.length;j++)if(full[j]!==sky[j])pixels++
     }
     if(size>=.1&&first===undefined){first=i;direction=frame.position.clone()}
     if(size>=.9&&end===undefined){end=i;turn=direction.angleTo(frame.position)}
     peak=Math.max(peak,size-prev);prev=size
    }
    const seconds=(end-first)/hz
    arrivals[name]=+seconds.toFixed(2)
    test(seconds>=(from===3?.8:.95)&&peak*hz<1.25&&turn>.25,name+' late pop '+[seconds,peak*hz,turn])
    test(Math.abs(prev-1)<.02&&rocket.root.visible,name+' missed target')
    test(before===JSON.stringify([layers,motion]),name+' changed layer or motion')
    if(name==='earth')test(pixels>200,'sky obscures pad '+pixels)
   }
   approach('earth',-1,0,0,.142,60)
   approach('fixed',-1,3,0,.159,24)
   approach('follow',2,0,0,.142,30)
   approach('stage',2,1,32,.082,24)
   approach('payload',2,1,60,.02952,60)
   approach('deployed',2,1,54,.02952,30)
   approach('padToStage',3,1,32,.082,60)
   m.elapsed=0
   camera.launchView=0;cancelZoom();renderWorld(5)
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
   return {checks,frames,arrivals}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Launch and culling passed',JSON.stringify(report))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

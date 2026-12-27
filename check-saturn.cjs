const pp=require('puppeteer-core'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const b=await pp.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  const p=await b.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,600))})
  await p.setViewport({width:1440,height:900})
  await p.goto((process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)+'?body=saturn')
  await p.waitForFunction('ready && saturnScene?.frame.visible && saturnScene.uniforms.mapped.value && saturnScene.uniforms.bandMap.value')
  const click=async id=>{
   const a=await p.evaluate(id=>actions.find(a=>a.id===id),id)
   if(!a)throw Error('missing '+id)
   await p.mouse.click(a.x+a.w/2,a.y+a.h/2)
  }
  await click('frameSun')
  await p.waitForFunction('!bearing&&bodyNames.sunTag.visible&&glow.visible')
  await p.evaluate(()=>{
   const tag=bodyNames.sunTag
   if(bodyTarget(tag.tx,tag.ty)?.body!=='sun'||sunBall.scale.x!==RS||!sunBall.layers.test(cam.layers))throw Error('visible physical Sun and pick')
   if(Math.abs(sunBall.position.distanceTo(satPose.center)-satPose.offset.length())>.01)throw Error('solar range')
  })
  await click('planetFocus')
  await p.waitForFunction('!bearing&&!bodyNames.sunTag.visible')
  await click('level2')
  await p.evaluate(()=>{
   const get=id=>actions.find(a=>a.id==='select'+id)
   if(get('saturn').x!==get('earth').x||get('rings').x!==get('moon').x)throw Error('saturn hierarchy')
  })
  await click('selectsaturn')
  await click('ringPlay')
  await p.waitForFunction('motion.saturn.playing&&motion.saturn.elapsed>.1')
  await click('ringPlay')
  const [x,y]=await p.evaluate(()=>[slide.x+.5*slide.w,slide.y+16])
  await p.mouse.click(x,y)
  await p.waitForFunction('!motion.saturn.playing&&Math.abs(motion.saturn.elapsed-22)<.2')
  await click('ringJump44')
  await click('driftIce')
  await click('spinSaturn')
  await click('ringGuide')
  await p.waitForFunction('saturnScene.guide.visible&&!motion.saturn.drifting&&!motion.saturn.spin')
  await click('ringGuide')
  const xy=await p.evaluate(()=>{
   const a=new V(-110000,0,0).applyQuaternion(satPose.rotation).add(satPose.center).project(cam)
   const x=W/2*(1+a.x),y=H/2*(1-a.y)
   if(bodyTarget(x,y)?.body!=='rings')throw Error('ring picking '+[x,y])
   return [x,y]
  })
  await p.mouse.click(...xy)
  await p.waitForFunction("camera.body==='rings'&&zoomGoal===null&&saturnScene.ice.local.visible",{timeout:16000})
  await p.mouse.move(705,405);await p.mouse.down();await p.mouse.move(768,402,{steps:4});await p.mouse.up()
  await p.mouse.wheel({deltaY:-300})
  await p.waitForFunction('zoomGoal===null&&satPose.anchor.length()<.055')
  const report=await p.evaluate(()=>{
   r.setAnimationLoop(null)
   let checks=0
   function test(ok,msg){if(!ok)throw Error(msg);checks++}
   function settle(){
    for(let i=0;i<1500;i++){
     advanceZoom(1/60);renderWorld(1/60)
     if(!flight&&zoomGoal===null){refresh();return}
    }
    throw Error('zoom timeout '+camera.body)
   }
   function draw(){
    renderWorld(0);r.render(scene,cam)
    test(!r.getContext().getError(),'WebGL')
    return r.info.render.calls
   }
   const m=motion.saturn,S=saturnScene
   const before=JSON.stringify([layers,motion])
   const calls={ice:draw()}
   test(Math.abs(camera.yaw+2)>.05&&S.ice.local.children.some(x=>x.isInstancedMesh&&x.visible&&x.count>1000),'ice field')
   camera.pitch=-.12;camera.yaw=-2
   zoomBy(.035);settle()
   test(camera.body==='rings'&&currentScale()==='saturn','parent scale')
   selectBody('saturn');settle()
   test(before===JSON.stringify([layers,motion]),'settings mutated')
   Object.assign(m,{elapsed:44,drift:0})
   calls.complete=draw()
   // Sample the actual WebGL framebuffer, away from the interface.
   const g=r.getContext(),rgba=new Uint8Array(4*9*9)
   function pixel(v){
    v.applyQuaternion(satPose.rotation).add(satPose.center).project(cam)
    const x=Math.round((v.x+1)*g.drawingBufferWidth/2),y=Math.round((v.y+1)*g.drawingBufferHeight/2)
    g.readPixels(x-4,y-4,9,9,g.RGBA,g.UNSIGNED_BYTE,rgba)
    let sum=0
    for(let i=0;i<rgba.length;i+=4)sum+=rgba[i]+rgba[i+1]+rgba[i+2]
    return Math.round(sum/(81*3))
   }
   function at(x,y,z){return pixel(new V(x,y,z))}
   const day=at(-44000,8000,40000),night=at(53900,0,26500)
   const dark=at(95600,0,-56000),bright=at(-95600,0,-56000)
   test(day>night+50,'terminator '+[day,night])
   test(bright>dark+50,'projected shadow '+[bright,dark])
   test(solarBodies.size===11&&solarBodies.get('saturn')===satPose,'shared solar system')
   const light=satPose.light.clone()
   const sunBearing=Math.atan2(light.x,light.z)
   camera.yaw=Math.PI-sunBearing-2
   camera.pitch=-Math.asin(light.y)-.52
   draw()
   test(!glow.visible&&!bodyNames.sunTag.visible&&!corona.visible,'Saturn blocks solar glare')
   camera.pitch=-.12
   camera.yaw+=1.2;draw()
   test(satPose.light.distanceTo(light)<1e-8,'light rotated with viewer')
   camera.yaw=-2
   let prev=Infinity
   for(let i=0;i<=440;i++){
    m.elapsed=i/10;renderWorld(0)
    const f=satPose.state
    test(f.radius<=prev&&f.radius>122000&&f.focusSize>=.0119,'unstable orbit')
    test(satPose.anchor.distanceTo(satPose.center)>122000,'anchor inside planet')
    prev=f.radius
   }
   for(const t of [0,10,15,22,33,44,15,0]){
    m.elapsed=t;calls[t]=draw()
    test(!!detail?.inset.visible===(t<19),'magnified view')
    updateTeaching(1200,false,0)
    test(actions.some(a=>a.id==='magnifyMoon')===(t<19),'magnifier hit zone')
    test(S.sheet.visible===(t>26),'sheet phase')
    test(S.system.children.some(n=>n.isPoints&&n.visible)===(t>11&&t<43),'debris phase')
    if(t===15)test(S.ice.local.children.some(n=>n.isInstancedMesh&&n.visible),'tidal breakup')
   }
   const shell=S.ice.local.children.find(o=>o.geometry?.attributes.release)
   const times=shell.geometry.attributes.release
   const freed=t=>{let n=0;for(let i=0;i<times.count;i+=24)if(times.getX(i)<t)n++;return n}
   test(freed(8)===0&&freed(10)>0&&freed(12)>freed(10)&&freed(15)>freed(12)&&freed(18)===times.count/24,'progressive surface loss')
   // Measure actual GPU output along the tangent, across the orbit and
   // out of the plane. Rendering each population alone prevents a bright
   // dust trail from masking a transverse plume of bigger fragments.
   const cloud=S.system.children.find(n=>n.isPoints)
   const chips=S.ice.local.children.find(n=>n.isInstancedMesh&&n.material.defines?.SPALL)
   const size=240,target=new T.WebGLRenderTarget(size,size)
   const scan=new Uint8Array(size*size*4),lens=new T.OrthographicCamera(-6000,6000,6000,-6000,1,35000)
   const background=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),prior=r.getRenderTarget()
   const stream=[]
   try{
    r.setRenderTarget(target);r.setClearColor(0,0)
    for(const t of [12,15,17,15]){
     m.elapsed=t;renderWorld(0);S.frame.updateWorldMatrix(true,true)
     const f=satPose.state,orientation=satPose.rotation
     const radial=new V(Math.sin(f.phase),0,Math.cos(f.phase)).applyQuaternion(orientation)
     const normal=new V(0,1,0).applyQuaternion(orientation)
     const stats=[]
     for(const top of [true,false]){
      lens.position.copy(satPose.anchor).addScaledVector(top?normal:radial,18000)
      lens.up.copy(top?radial:normal)
      lens.lookAt(satPose.anchor)
      for(const body of t<15?[shell,chips]:[shell,chips,cloud]){
       r.render(body,lens)
       r.readRenderTargetPixels(target,0,0,size,size,scan)
       let along=0,across=0,front=0,back=0
       for(let i=0;i<scan.length;i+=4){
        if(scan[i+3]<2)continue
        const x=(i/4)%size+.5-size/2,y=Math.floor(i/(4*size))+.5-size/2
        along+=x*x;across+=y*y
        if(x>25)front++
        if(x< -25)back++
       }
       const ratio=Math.sqrt(along/Math.max(across,1))
       const key=[t,top,body===shell?'shell':body===chips?'chips':'dust',ratio,front,back]
       test(ratio>2&&Math.min(front,back)>12,'orbital stream '+key)
       stats.push([Math.round(ratio*100),front,back])
      }
     }
     stream.push(stats)
    }
    test(JSON.stringify(stream[1])===JSON.stringify(stream[3]),'scrubbing changed the stream')
    test(!g.getError(),'stream GPU readback')
   }finally{
    r.setRenderTarget(prior);r.setClearColor(background,alpha);target.dispose()
   }
   m.elapsed=44
   const frozen=JSON.stringify([layers,motion])
   selectBody('rings')
   let start,end,last=0,max=0,mid=0,far=0
   for(let i=0;i<360;i++){
    advanceZoom(1/60);renderWorld(1/60)
    const distance=satPose.anchor.length(),size=.0636/distance
    const particles=S.ice.local.visible&&S.ice.local.children.some(n=>n.isPoints&&n.visible)
    if(distance>100){far++;test(!particles&&S.sheet.visible,'premature rocks')}
    if(distance<3&&distance>.2){mid++;test(particles&&S.sheet.visible,'grain transition')}
    test(satPose.center.length()>60268,'under surface')
    if(!start&&size>.1)start=i
    if(!end&&size>.9)end=i
    max=Math.max(max,size-last);last=size
   }
   test(far>12&&mid>20,'missing intermediate scales '+[far,mid])
   test(end-start>=60&&max<.021&&Math.abs(last-1)<.002,'late zoom pop '+[start,end,max,last])
   for(const id of ['saturn','system','galaxy','system','saturn','rings']){
    flyToScale(id);settle()
    test(currentScale()===id&&camera.body==='rings','scale '+id)
    if(id==='system')test(outerSpace.system.visible&&outerSpace.objects[3].mark.visible,'system marker')
   }
   for(const id of ['earth','saturn','moon','rings','rocket','saturn']){
    selectBody(id);settle()
    test(camera.body===id&&currentScale()===id,'transfer '+id)
    test(S.frame.visible===(id==='saturn'||id==='rings'),'leaked model '+id)
   }
   test(frozen===JSON.stringify([layers,motion]),'changed settings on transfer')
   return {checks,day,night,bright,dark,calls,mid,far,stream:stream[1],approach:(end-start)/60}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Saturn passed',JSON.stringify(report))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

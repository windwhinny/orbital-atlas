// Real pointer input for entity selection, then frame stepping for deterministic geometry checks.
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
  await p.evaluate(()=>{
   motion.orbitTime=0;motion.saturn.spin=motion.spinning=motion.satelliteRunning=false
   motion.satellites.forEach(s=>{s.angle=0;s.playing=false})
   window.saved=JSON.stringify([motion,layers])
   const x=id=>actions.find(a=>a.id===id).x
   if(!(x('motion1')<x('motion0')&&x('motion0')<x('motion2')))throw Error('Earth control order')
  })
  await click('level2');await click('selectstation')
  await wait("vehicles.id==='station'&&currentScale()==='station'")
  await click('nextCraft');await wait("vehicles.id==='sat-01'")
  await click('previousCraft');await wait("vehicles.id==='station'")
  const yaw=await p.evaluate(()=>{
   if(saved!==JSON.stringify([motion,layers]))throw Error('selection mutated settings')
   return camera.yaw
  })
  await p.mouse.move(720,450);await p.mouse.down()
  await p.mouse.move(855,390,{steps:6});await p.mouse.up()
  await p.mouse.wheel({deltaY:-260})
  await wait("camera.zoom>zoomTree.zoom('station')*1.25")
  const rotated=await p.evaluate(old=>{
   const pos=vehicles.active.position
   return Math.abs(old-camera.yaw)>.1&&Math.hypot(pos.x,pos.y)<1e-8&&pos.length()<stops.station.range
  },yaw)
  if(!rotated)throw Error('drag or wheel lost station')
  await p.mouse.wheel({deltaY:3150})
  await wait("camera.body==='station'&&currentScale()==='earth'&&!vehicles.id")
  await p.mouse.wheel({deltaY:-2890});await wait("vehicles.id==='station'")
  await click('run0');await click('speed3-2');await click('run3')
  await wait('motion.spinning&&motion.satelliteRunning&&motion.satelliteSpeed===2&&motion.orbitTime<0')
  await click('level2')
  await wait("camera.body==='earth'&&cam.near===.025")
  await click('layer2')
  const dot=await p.evaluate(()=>{
   stopInertia()
   for(let i=0;i<24;i++){
    camera.yaw=i*Math.PI/12;renderWorld(0)
    const v=new V().fromArray(coords,9).project(cam)
    const x=W/2*(1+v.x),y=H/2*(1-v.y)
    if(target(x,y)?.body==='sat-04')return [x,y]
   }
   throw Error('satellite 04 is not pickable from its orbit')
  })
  await p.mouse.click(...dot)
  await wait("vehicles.id==='sat-04'")
  await click('run3');await click('speed3-0')
  await wait('motion.satellites[3].angle<0&&motion.satellites[3].speed===0')
  const report=await p.evaluate(()=>{
   r.setAnimationLoop(null)
   let checks=0
   const check=(ok,name)=>{if(!ok)throw Error(name);checks++}
   check(motion.satelliteRunning&&motion.satelliteSpeed===2&&motion.satellites[2].angle===0,'independent clocks')
   function settle(){
    for(let i=0;i<640;i++){
     advanceZoom(1/60);renderWorld(1/60)
     check(frame.position.length()>RE&&moon.position.length()>RM,'intersected surface flying to '+camera.body)
     if(!flight&&zoomGoal===null){refresh();return}
    }
    throw Error('flight timeout')
   }
   function draw(){r.render(scene,cam);check(!r.getContext().getError(),'WebGL error');return r.info.render.calls}
   const before=JSON.stringify([layers,motion]),calls={}
   const list=zoomTree.entities.filter(n=>n.model)
   for(const item of list){
    const yaw=camera.yaw,pitch=camera.pitch,origin=camera.body
    selectBody(item.id)
    let swap=false,blended=false
    for(let i=0;i<24;i++){
     advanceZoom(1/60);renderWorld(1/60)
     check(zoomGoal===null&&currentScale()===camera.body,'detour through parent scale')
     check(camera.body===origin||camera.body===item.id,'unexpected intermediate body')
     check(vehicles.id===camera.body&&frame.position.length()>RE,'lost orbital anchor')
     if(veil.visible&&veil.material.opacity>0&&veil.material.opacity<1)blended=true
     if(!swap&&camera.body===item.id){
      check(veil.visible&&veil.material.opacity===1,'visible pose cut')
      swap=true
     }
     if(!flight)break
    }
    check(swap&&blended&&!flight&&!veil.visible&&camera.yaw===yaw&&camera.pitch===pitch,'instant peer transition')
    refresh();settle()
    const model=vehicles.active
    check(model.visible&&vehicles.id===item.id,'wrong model '+item.id)
    check(!actions.some(a=>/^(range-|lesson|moonScene)/.test(a.id)),'unexpected vehicle shortcut')
    check(actions.find(a=>a.id==='run0').x<actions.find(a=>a.id==='run3').x,'parent control')
    for(const pitch of [-1.35,0,1.35]){
     camera.pitch=pitch;camera.yaw+=1.79;renderWorld(0)
     check(Math.abs(model.position.distanceTo(frame.position)-RE-item.altitude)<1e-7,'wrong orbit')
     check(model.position.distanceTo(new V(0,0,-item.range))<1e-7,'wrong pivot')
    }
    if(!calls[item.model]){
     const full=draw()
     model.visible=false;const base=draw();model.visible=true
     calls[item.model]={full,base}
    }
   }
   check(JSON.stringify([layers,motion])===before,'flight mutated simulation')
   const press=id=>{
    const a=actions.find(b=>b.id===id)
    check(!!a,'missing '+id)
    hit(a.x+a.w/2,a.y+a.h/2)
   }
   // Repeat the command before the fade ends, then take over with a wheel.
   press('nextCraft');press('nextCraft');settle()
   check(camera.body==='sat-01'&&vehicles.id==='sat-01','latest target wins')
   press('nextCraft');renderWorld(.04);zoomBy(1.12);settle()
   check(camera.body==='sat-01'&&camera.zoom>zoomTree.zoom('sat-01')&&!veil.visible,'wheel takeover')
   for(const id of ['moon','station','sat-01','moon']){
    if(id==='sat-01'){
     press('level3')
     check(!actions.some(a=>a.id.startsWith('selectsat-')),'numbered craft leaked into station menu')
     press('level3')
     selectBody(id)
    }else{press('level3');press('select'+id)}
    settle()
    check(camera.body===id&&!bodyMenu,'sibling '+id)
    check(currentScale()===id&&!veil.visible,'wrong peer stop '+id)
    check(JSON.stringify([layers,motion])===before,'sibling flight changed settings')
   }
   check(actions.find(a=>a.id==='run0').x<actions.find(a=>a.id==='lunaRun').x,'Moon parent control')
   selectBody('earth');settle()
   // An endpoint-only test misses a camera that finishes turning before
   // the physical model becomes legible. Sample the actual moving anchor.
   const approach=[]
   function approachCheck(id,hz,behind){
    motion.orbitTime=behind?-2.5:0
    camera.pitch=-.12;camera.yaw=-2;camera.zoom=1
    layers.satellites=false;layers.markers=true
    renderWorld(0)
    const snapshot=JSON.stringify([layers,motion])
    selectBody(id)
    const item=stops[id],dt=1/hz
    const marker=item.index<0?bodyNames.stationTag:satelliteTags[item.index]
    let last=0,peak=0,start=0,finish=0,normal,rotation=0,seen=false,overlap=false
    const earthDirection=new V()
    let i=0
    for(;i<6*hz&&zoomGoal!==null;i++){
     advanceZoom(dt);renderWorld(dt)
     check(frame.position.length()>RE,'camera inside Earth')
     seen||=marker.visible
     if(!vehicles.id)continue
     overlap||=marker.visible
     const model=vehicles.active,pos=model.position
     check(model.scale.x===.001&&model.scale.y===.001&&model.scale.z===.001,'scaled vehicle')
     check(Math.abs(pos.distanceTo(frame.position)-RE-item.altitude)<1e-7,'anchor drift')
     const size=item.range/pos.length()
     check(size>=last-1e-8,'approach reversed')
     peak=Math.max(peak,size-last);last=size
     earthDirection.copy(frame.position).normalize()
     if(!start&&size>=.1){start=i;normal=earthDirection.clone()}
     if(!finish&&size>=.9){finish=i;rotation=earthDirection.angleTo(normal)}
    }
    check(seen&&overlap&&!marker.visible,'gap between marker and mesh')
    check(zoomGoal===null&&Math.abs(last-1)<1e-8,'wrong arrival')
    check(start>0&&(finish-start)*dt>=1,'abrupt approach')
    check(peak<=1.15*dt,'single frame scale jump')
    check(rotation>.35,'camera stopped before the craft resolved')
    check(snapshot===JSON.stringify([layers,motion]),'flight changed parameters')
    approach.push([id,hz,(finish-start)*dt,peak,rotation])
    selectBody('earth');settle()
   }
   approachCheck('station',60,false)
   approachCheck('station',24,true)
   approachCheck('sat-04',30,false)
   layers.markers=false
   selectBody('station')
   for(let i=0;i<125;i++){
    advanceZoom(1/60);renderWorld(1/60)
    check(!bodyNames.stationTag.visible,'disabled marker appeared')
   }
   const distance=vehicles.active.position.length()
   zoomBy(.9);advanceZoom(1/60);renderWorld(1/60)
   check(vehicles.active.position.length()>distance,'reverse input ignored')
   selectBody('earth');settle();layers.markers=true
   camera.pitch=-.12;camera.yaw=-2;camera.zoom=1;layers.satellites=true;motion.orbitTime=0
   renderWorld(0);refresh()
   const at=v=>{
    const p=v.clone().project(cam)
    return bodyTarget(W*(1+p.x)/2,H*(1-p.y)/2)?.body
   }
   check(at(stationPosition)==='station','station picking')
   check(sats.some(({a,index})=>at(a.getWorldPosition(new V()))===list[index+1].id),'satellite picking')
   motion.orbitTime=-2.5;renderWorld(0)
   check(!bodyNames.stationTag.visible&&at(stationPosition)!=='station','occlusion')
   return {checks,calls,approach}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Vehicle navigation passed',JSON.stringify(report))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

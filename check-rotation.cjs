// CORE-016 / UI-023. Exercise hit testing, simulation and actual world transforms.
const pp=require('puppeteer-core'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const b=await pp.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  const page=await b.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(-350))})
  await page.setViewport({width:1440,height:900})
  await page.goto(process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await page.waitForFunction('ready')
  const result=await page.evaluate(()=>{
   r.setAnimationLoop(null)
   let checks=0
   function check(ok,msg){if(!ok)throw Error(camera.body+' '+msg);checks++}
   function press(key){
    const a=actions.find(o=>o.id===key)
    check(a&&a.x>=0&&a.y>=0&&a.x+a.w<=W&&a.y+a.h<=H,'location '+key)
    check(hit(a.x+a.w*.5,a.y+a.h*.5)==='button','click '+key)
    renderWorld(0)
   }
   function settle(){
    for(let i=0;i<800;i++){
     advanceZoom(1/60);renderWorld(1/60)
     if(zoomGoal===null&&!flight){refresh();return}
    }
    throw Error('stalled '+camera.body)
   }
   const periodsDays={earth:.99726968,venus:-243.018,mars:1.02595676,mercury:58.6462,jupiter:.41354,saturn:.44401,uranus:-.71833,neptune:.67125,pluto:-6.3872}
   const calls={},pristine=JSON.stringify(layers)
   for(const [id,days] of Object.entries(periodsDays)){
    const home=id==='earth',ringed=id==='saturn'
    selectBody(id);settle()
    check(camera.body===id&&JSON.stringify(layers)===pristine,'navigation')
    const p=solarBodies.get(id),state=home?motion:ringed?motion.saturn:motion.spins[p.model.index]
    const angle=()=>home?motion.angle:state.spinAngle
    const run=ringed?'spinSaturn':'run0'
    const flags=home?layers:layers.planetLayers[id]
    const keys=home?['layer3','layer8','layer9']:['axis','ecliptic','solarOrbit']
    const snap=JSON.stringify([camera,motion])
    for(const [j,key] of keys.entries()){
     press(key)
     const enabled=[flags.axis,flags.ecliptic,flags.solarOrbit]
     check(enabled.filter(Boolean).length===1&&enabled[j],'isolation '+key)
     const g=home?ecliptic:planetGuides
     const seen=home?[lines.visible,g.plane.visible,g.track.visible]:[g.pole.visible,g.grid.visible,g.route.visible]
     check(g.root.visible&&seen.join()===enabled.join(),'solo '+key)
     press(key)
     check(!g.root.visible,'off '+key)
    }
    keys.forEach(press)
    check(JSON.stringify([camera,motion])===snap,'layer writes outside domain')
    const settings=JSON.stringify([layers,camera])
    const sunBefore=sunBall.position.clone()
    if(home)press('motion0')
    if(!(home?motion.spinning:state.spin))press(run)
    for(const [i,period] of [180,60,20,Math.abs(days)*86400].entries()){
     press('rate'+i)
     const before=angle()
     tickMotion(.5);renderWorld(0)
     check(Math.abs(angle()-before-Math.sign(days)*Math.PI/period)<1e-10,'period '+period)
    }
    press(run)
    const paused=angle()
    tickMotion(1);renderWorld(0)
    check(angle()===paused&&sunBefore.distanceTo(sunBall.position)<.001,'pause or light')
    check(JSON.stringify([layers,camera])===settings,'motion writes outside domain')
    r.render(scene,cam)
    calls[id]=r.info.render.calls
    check(!r.getContext().getError(),'WebGL')
    if(!home){
     const g=planetGuides
     check(g.pole.quaternion.angleTo(p.rotation)<1e-6&&g.band.rotation.y===paused,'pole and equator')
     if(ringed)check(saturnScene.uniforms.spin.value===paused,'ring spin')
     else check(portraitMesh.quaternion.angleTo(p.rotation.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0,1,0),paused)))<1e-6,'map spin')
     const pole=new V(0,1,0).applyQuaternion(p.inertial)
     check(Math.abs(pole.angleTo(p.orbit.normal)/rad-p.model.tilt)<1e-6,'tilt')
     for(const day of [0,172,360]){
      motion.day=day;renderWorld(0)
      const rot=observer.clone().multiply(new T.Quaternion().setFromAxisAngle(new V(0,0,1),-calendar(day).longitude))
      check(g.grid.quaternion.angleTo(rot)<1e-6,'ecliptic')
      const route=g.route.matrix
      check(new V().applyMatrix4(route).distanceTo(p.center)<.001,'planet origin')
      const future=p.orbit.at(new V(),day+.001).sub(p.orbit.at(new V(),day)).normalize().applyQuaternion(rot)
      check(future.angleTo(new V(0,1,0).transformDirection(route))<.0001,'tangent')
      const other=new V(-2,0,0).applyMatrix4(route)
      const b=other.clone().lerp(p.center,.5)
      check(Math.abs(b.distanceTo(sunBall.position)/AU-p.orbit.a*p.orbit.e)<1e-6,'solar focus')
     }
     motion.day=0
     flyToScale('system');settle()
     check(g.wideGrid.visible&&!g.grid.visible&&!g.pole.visible&&g.wideGrid.position.distanceTo(sunBall.position)<.01,'system plane')
     check(!outerSpace.objects.find(o=>o.id===id).ring.visible&&g.route.visible,'duplicate ellipse')
     selectBody(id);settle()
     check(g.grid.visible&&g.pole.visible&&g.route.visible,'return')
    }
    keys.forEach(press)
    check(JSON.stringify(layers)===pristine,'restore')
   }
   return {checks,calls}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('CORE-016 UI-023 passed',JSON.stringify(result))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

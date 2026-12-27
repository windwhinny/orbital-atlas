const pp=require('puppeteer-core'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const b=await pp.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  const page=await b.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,420))})
  await page.setViewport({width:1440,height:900})
  await page.goto((process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)+'?body=jupiter')
  await page.waitForFunction('ready&&portraitMesh?.material.uniforms.loaded.value')
  const click=async id=>{
   const button=await page.evaluate(id=>actions.find(a=>a.id===id),id)
   if(!button)throw Error('missing '+id)
   await page.mouse.click(button.x+button.w/2,button.y+button.h/2)
  }
  await click('level2')
  await page.evaluate(()=>{
   const list=actions.filter(a=>a.id.startsWith('select'))
   if(list.some(a=>a.y+a.h>H||a.x+a.w>W)||list.some(a=>a.id.startsWith('selectsat-'))||list.length!==zoomTree.entities.filter(n=>n.inMenu!==false).length)throw Error('menu items')
  })
  await click('selectmars')
  await page.waitForFunction("camera.body==='mars'&&zoomGoal===null&&portraitMesh.material.uniforms.loaded.value")
  await page.mouse.wheel({deltaY:-240})
  await page.waitForFunction('zoomGoal===null&&camera.zoom>1.2')
  const report=await page.evaluate(async()=>{
   r.setAnimationLoop(null)
   let count=0
   const calls={},gl=r.getContext(),pixel=new Uint8Array(4)
   function test(ok,msg){if(!ok)throw Error(msg+' '+camera.body);count++}
   function settle(){
    for(let i=0;i<800;i++){
     advanceZoom(1/60);renderWorld(1/60)
     if(zoomGoal===null&&!flight){refresh();return}
    }
    throw Error('stalled '+camera.body)
   }
   function brightness(){
    renderWorld(0);r.render(scene,cam)
    gl.readPixels(720,450,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    test(!gl.getError(),'WebGL')
    return pixel[0]+pixel[1]+pixel[2]
   }
   const initial=JSON.stringify([motion,layers])
   const mesh=portraitMesh
   for(const id of ['jupiter','saturn','earth','mars']){
    const previous=camera.body
    if(id==='jupiter')actions.find(a=>a.id==='nextPlanet').fn()
    else selectBody(id)
    let frames=0
    do{
     advanceZoom(1/60);renderWorld(1/60)
     test(!atLargeScale()&&zoomGoal===null,'planet detour')
     test(camera.body===previous||camera.body===id,'planet waypoint')
    }while(flight&&++frames<30)
    test(!flight&&!veil.visible&&camera.body===id&&camera.zoom===1,'direct planet arrival')
    refresh()
   }
   for(const id of ['mercury','venus','mars','jupiter','uranus','neptune','pluto']){
    selectBody(id);settle()
    for(let i=0;i<300&&!mesh.material.uniforms.loaded.value;i++){
     await new Promise(resolve=>setTimeout(resolve,15));renderWorld(0)
    }
    const model=stops[id].portrait,u=mesh.material.uniforms
    test(mesh===portraitMesh&&mesh.visible&&u.loaded.value&&u.atlas.value.image.width>=2048,'texture')
    test(camera.body===id&&currentScale()===id&&mesh.scale.x===model.radius&&mesh.scale.y===model.polar,'shape')
    test(!slide&&!orbit.visible&&!lines.visible&&!actions.some(a=>a.id==='ringGuide'),'controls')
    test(u.sunward.value.angleTo(sunBall.position.clone().sub(mesh.position))<1e-6,'solar direction')
    const day=brightness();calls[id]=r.info.render.calls
    camera.yaw+=Math.PI
    const night=brightness()
    test(day>160&&night<60,'lighting '+[day,night])
    camera.yaw-=Math.PI
    zoomBy(6);settle()
    test(mesh.position.length()>model.radius&&mesh.position.length()<1.15*model.radius,'close zoom')
    flyToScale('system');settle()
    test(!mesh.visible&&currentScale()==='system'&&camera.body===id,'LOD')
    const target=outerSpace.objects.find(o=>o.name===model.name)
    test(target.mark.visible&&bodyTarget(target.mark.tx,target.mark.ty)?.body===id,'picking')
   }
   test(initial===JSON.stringify([motion,layers]),'changed settings')
   const button=actions.find(a=>a.id==='orbitPlanets')
   button.fn();motion.day=364.99
   renderWorld(0)
   const obj=outerSpace.objects.find(o=>o.name==='木星')
   const delta=obj.pos.clone().sub(sunBall.position).applyQuaternion(outerSpace.system.quaternion.clone().invert())
   tickMotion(.01);renderWorld(.01)
   const after=obj.pos.clone().sub(sunBall.position).applyQuaternion(outerSpace.system.quaternion.clone().invert())
   test(motion.day<1&&delta.distanceTo(after)>1&&delta.distanceTo(after)<.02*AU,'year boundary')
   button.fn()
   return {count,calls}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('SCENE-015 UI-020 passed',JSON.stringify(report))
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

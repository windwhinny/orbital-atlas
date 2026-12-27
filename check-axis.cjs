// Real pointer/scroll input plus fixed-frame sweeps of the shared zoom tree.
const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const b=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const p=await b.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.setViewport({width:1440,height:900})
  const base=process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href
  await p.goto(base+'?body=moon')
  await p.waitForFunction('ready && onMoon() && mU.terrain.value===1')
  async function click(id){
   const a=await p.evaluate(id=>actions.find(a=>a.id===id),id)
   if(!a)throw Error('missing '+id)
   await p.mouse.click(a.x+a.w*.5,a.y+a.h*.5)
  }
  const wait=s=>p.waitForFunction('!flight && zoomGoal===null && '+s,{timeout:18500})
  // Numbered craft remain in the universe tree, outside the menu.
  await click('level3')
  await p.evaluate(()=>{
   renderWorld(0)
   if(lunarSites.sites.some(p=>p.visible&&p.x>menuBounds.x&&p.x<menuBounds.x+menuBounds.w&&p.y>menuBounds.y&&p.y<menuBounds.y+menuBounds.h))throw Error('Moon label behind menu')
   const get=id=>actions.find(a=>a.id==='select'+id)
   const rows=actions.filter(a=>a.id.startsWith('select'))
   const craft=zoomTree.entities.filter(item=>item.model==='satellite')
   if(craft.length!==35||craft.some(item=>get(item.id)))throw Error('satellite menu policy')
   if(rows.length!==zoomTree.entities.length-craft.length||new Set(rows.map(a=>a.id)).size!==rows.length)throw Error('incomplete entity menu')
   if(get('sun').x!==get('earth').x||get('moon').x!==get('station').x||get('moon').x<=get('earth').x||
      get('rocket').x!==get('moon').x)throw Error('menu hierarchy')
   for(const a of rows)if(target(a.x+a.w/2,a.y+a.h/2)?.id!==a.id)throw Error('unreachable '+a.id)
  })
  await click('level2')
  await wait("camera.body==='earth'&&!bodyMenu")
  await click('level2');await click('selectmoon')
  await wait("onMoon()&&currentScale()==='moon'")
  await p.mouse.move(718,411)
  await p.mouse.wheel({deltaY:870})
  await wait("onMoon() && currentScale()==='pair' && path.visible && bodyNames.earthTag.visible && bodyNames.moonTag.visible")
  await p.mouse.wheel({deltaY:-870})
  await wait("onMoon() && currentScale()==='moon' && lunarSites.root.visible && Math.abs(camera.zoom-1)<.002")
  await p.mouse.wheel({deltaY:870});await wait("onMoon() && path.visible")
  const xy=await p.evaluate(()=>{
   const v=frame.position.clone().project(cam)
   return [(1+v.x)*W/2,(1-v.y)*H/2]
  })
  await p.mouse.click(...xy)
  await wait("camera.body==='earth' && camera.zoom===1 && currentScale()==='earth'")
  await p.mouse.wheel({deltaY:2600});await wait("orbitPose.center===1 && currentScale()==='year'")
  const sun=await p.evaluate(()=>{
   const v=sunBall.position.clone().project(cam)
   return [(1+v.x)*W/2,(1-v.y)*H/2]
  })
  await p.mouse.click(...sun)
  await wait("camera.body==='sun' && currentScale()==='system' && outerSpace.system.visible")
  await click('level0')
  await wait("currentScale()==='galaxy' && outerSpace.galacticDisk.visible")
  await click('level2');await click('selectmoon')
  await wait("onMoon() && currentScale()==='moon' && camera.zoom===1")
  const result=await p.evaluate(()=>{
   r.setAnimationLoop(null)
   let n=0
   function check(v,s){if(!v)throw Error(s);n++}
   function settle(){
    let i=0
    do{advanceZoom(1/60);renderWorld(1/60)}while((flight||zoomGoal!==null||opticalGoal!==null)&&i++<720)
    check(i<720,'settle');refresh();r.render(scene,cam)
    check(!r.getContext().getError(),'render')
   }
   // Invalid focus and cross-axis navigation are no-ops even mid-flight.
   lunarViewpoint(2)
   const oldFlight=flight,snapshot=JSON.stringify(state)
   for(const id of ['pair','year','system','galaxy','unknown','__proto__']){
    check(selectBody(id)===false&&JSON.stringify(state)===snapshot&&flight===oldFlight,'invalid focus '+id)
   }
   settle()
   const original={...motion}
   for(const phasePlayback of ['step','continuous']){
    for(const body of ['earth','moon','sun']){
     selectBody(body);settle()
     Object.assign(motion,{phasePlayback,auto:true,lunarKind:4,phase:1,timer:0,lunarSpeed:1})
     for(let j=0;j<60;j++)tickMotion(1/60)
     check(Math.abs(motion.phase-(phasePlayback==='step'?1:4/3))<1e-8,'clock coupled to '+body)
     if(body==='sun'){flyToScale('pair');check(zoomGoal===null,'cross-axis range')}
    }
   }
   Object.assign(motion,original)
   const saved=JSON.stringify([layers,motion])
   for(const leaf of ['moon','earth','sun']){
    selectBody(leaf);settle()
    const route=zoomTree.path(leaf)
    check(route.join(' ')===(leaf==='sun'?'system galaxy':leaf+' pair year system galaxy'),'route')
    for(const id of [...route,...route.slice().reverse()]){
     flyToScale(id);settle()
     check(currentScale()===id&&camera.body===leaf,'focus changed')
     check(!actions.some(o=>/^(range-|lesson|moonScene)/.test(o.id)),'unexpected shortcut on '+leaf+'/'+id)
     check(actions.every(o=>o.y>=70||o.id==='vr'||o.id==='language'||o.id.startsWith('level')),'unexpected header hit area')
     check(saved===JSON.stringify([layers,motion]),'settings lost')
     if(id==='pair')check(path.visible&&bodyNames.earthTag.visible&&bodyNames.moonTag.visible,'pair')
     if(id==='year')check(orbitPose.center===1&&orbitCalendar.root.visible,'pivot')
     if(id==='system')check(outerSpace.system.visible&&outerSpace.objects.length===10&&!outerSpace.galacticDisk.visible,'solar')
     if(id==='galaxy')check(!outerSpace.system.visible&&outerSpace.home.mark.visible,'galaxy')
    }
   }
   zoomBy(6);settle();check(camera.zoom===zoomTree.zoom('system'),'Sun went below its leaf')
   selectBody('moon');settle()
   lunarViewpoint(2);settle();camera.lens=4;renderWorld(0)
   zoomBy(Math.exp(-1.04)/4);settle()
   check(camera.focus===0&&currentScale()==='pair'&&path.visible,'horizon wheel remainder')
   zoomBy(.02);advanceZoom(.04);const interrupted=camera.zoom
   zoomBy(1.15);advanceZoom(.04);check(camera.zoom>interrupted,'reverse wheel');cancelZoom()
   for(let phase=0;phase<8;phase++){
    motion.phase=phase
    camera.yaw=portraitYaw();camera.pitch=.06
    let last=null
    for(let i=0;i<=120;i++){
     camera.zoom=Math.exp(-i/100);renderWorld(0)
     if(last)check(last.angleTo(observer)<.2,'lunar rotation jumped '+[phase,i,last.angleTo(observer)])
     last=observer.clone()
     check(frame.position.length()>RE&&moon.position.length()>RM&&!veil.visible,'body intersection')
     check(Math.abs(frame.position.distanceTo(moon.position)-D)<.001,'body scale changed')
    }
   }
   camera.zoom=Math.exp(-.505)
   let prior=null
   for(let i=0;i<201;i++){
    motion.phase=(i*.08)%8
    renderWorld(0)
    if(prior)check(prior.angleTo(observer)<.08,'phase seam during zoom')
    prior=observer.clone()
   }
   return n
  })
  if(errors.length)throw Error(errors.join('; '))
  console.log(result+' zoom-tree checks plus live wheel and body picking passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

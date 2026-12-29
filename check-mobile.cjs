// Real browser touch dispatch, followed by a layout sweep of the entity catalog.
const pp=require('puppeteer-core'),path=require('path'),{pathToFileURL}=require('url')
;(async()=>{
 const browser=await pp.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  const size=(width,height)=>p.setViewport({width,height,isMobile:true,hasTouch:true,deviceScaleFactor:2})
  await size(390,844)
  await p.goto(process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await p.waitForFunction('ready&&compact',{timeout:9500})
  const check=async (code)=>{if(!await p.evaluate(code))throw Error(code)}
  const tap=async id=>{
   const [x,y]=await p.evaluate(id=>{
    const a=actions.find(o=>o.id===id)
    if(!a)throw Error('missing '+id)
    return [(a.x+a.w/2)*innerWidth/W,(a.y+a.h/2)*innerHeight/H]
   },id)
   await p.touchscreen.tap(x,y)
  }
  await check('folded()&&!slide&&!actions.some(a=>/^(camera|layer|run)/.test(a.id))&&cam.fov>48')
  const state=()=>p.evaluate(()=>JSON.stringify([camera,layers,motion.spinning,motion.orbiting,motion.day]))
  const initial=await state()
  await tap('mobileView');await check('actions.some(a=>a.id==="camera2")')
  await tap('mobileLayers');await check('!actions.some(a=>a.id==="camera2")')
  if(await state()!==initial)throw Error('drawer changed simulation')
  await check('!layers.rays&&!beam.node.visible')
  await tap('language');await check('document.documentElement.lang==="zh"&&drawer==="layers"')
  await tap('language');await check('document.documentElement.lang==="en"&&drawer==="layers"')
  await tap('layer6');await p.waitForFunction('layers.rays&&beam.node.visible')
  await tap('clear');await p.waitForFunction('!layers.rays&&!beam.node.visible')
  await tap('layer10');await p.waitForFunction('sectionVisible&&actions.some(a=>a.id==="cut180")')
  await tap('cut180');await check('layers.cutAngle===180')
  await tap('mobileLayers');await tap('stratum2')
  await check('folded()&&stratum===2&&sectionVisible')
  await p.waitForFunction('sectionLabels?.labels.every(o=>o.visible)')
  await tap('mobileLayers');await tap('layer7');await tap('mobileLayers')
  await p.waitForFunction('!layers.geography&&!sectionLabels.root.visible&&stratum===2&&sectionVisible')
  await tap('mobileLayers');await tap('clear');await p.waitForFunction('!sectionVisible&&!layers.interior')
  await tap('layer1');await check('layers.heat')
  await check('getComputedStyle(board).webkitTapHighlightColor==="rgba(0, 0, 0, 0)"')
  await tap('mobileMotion');await tap('plates')
  await p.waitForFunction('plateDemo.open&&plateWindow?.pane.visible')
  await tap('boundary1');await tap('plateZoom')
  await p.waitForFunction('plateMap.local&&plateMap.fade===0')
  await tap('plateView2');await tap('platePlay')
  await p.waitForFunction('motion.plates.elapsed>0')
  await tap('platePlay');await tap('plateBack')
  await p.waitForFunction('!plateMap.local&&plateMap.zoom===1')
  await tap('plateBack')
  await check('!plateDemo.open&&!motion.plates.playing&&layers.heat')
  await tap('mobileMotion');await tap('term1');await check('motion.day===171&&layers.heat')
  const touch=await p.createCDPSession()
  const send=(type,...points)=>touch.send('Input.dispatchTouchEvent',{type,touchPoints:points.map(([x,y],id)=>({x,y,id}))})
  const y=await p.evaluate(()=>slide.y+slide.touchHeight/2)
  await send('touchStart',[75,y]);await send('touchMove',[290,y]);await send('touchEnd')
  await check('motion.day>250&&motion.day<325&&layers.heat')
  await p.touchscreen.tap(175,250);await check('folded()&&!slide')
  const yaw=await p.evaluate(()=>camera.yaw)
  await send('touchStart',[135,379]);await send('touchMove',[220,380]);await send('touchEnd')
  await check('Math.abs(camera.yaw-('+yaw+'))>.05')
  await send('touchStart',[140,369],[250,369]);await send('touchMove',[106,369],[280,369]);await send('touchEnd')
  await p.waitForFunction('camera.zoom>1.02',{timeout:3500})
  await tap('level2');await check('bodyMenu&&actions.some(a=>a.id==="selectmoon")&&!actions.some(a=>a.id==="selectsat-01")')
  await tap('selectmoon');await p.waitForFunction('camera.body==="moon"&&!flight&&zoomGoal===null',{timeout:8500})
  await tap('mobileLayers');await check('actions.some(a=>a.id==="moonMarkers")')
  await size(844,390);await p.waitForFunction('W===844&&H===390&&cam.fov===48')
  await check('camera.body==="moon"&&layers.heat')
  await p.evaluate(()=>{r.setAnimationLoop(null);fold();refresh()})
  let count=0
  for(const [w,h,left,top,bottom] of [[320,568,0,0,0],[393,852,0,47,34],[568,320,0,0,0],[667,375,0,0,0],[844,390,44,0,21],[768,1024,0,20,20]]){
   await size(w,h)
   count+=await p.evaluate(({w,h,left,top,bottom})=>{
    for(const [edge,v] of Object.entries({left,right:left,top,bottom}))document.documentElement.style.setProperty('--'+edge,v+'px')
    size();layout()
    const unit=W/w
    if(!compact||Math.abs(H/h-unit)>.001)throw Error(['aspect',w,h,W,H,innerWidth,innerHeight])
    let checks=0
    const verify=()=>{
     for(const a of actions){
      if(!(a.w>0&&a.h>0&&a.x>=left*unit&&a.y>=top*unit&&a.x+a.w<=W-left*unit+.01&&a.y+a.h<=H-bottom*unit+.01))throw Error([w,camera.body,a.id,'safe bounds'])
      if(a.id!=='sheet'&&target(a.x+a.w/2,a.y+a.h/2)?.id!==a.id)throw Error([w,camera.body,a.id,'overlap'])
      checks++
     }
    }
    const click=id=>{actions.find(a=>a.id===id).fn();refresh();verify()}
    for(const item of Object.values(stops)){
     if(!zoomTree.isEntity(item.id)||item.inMenu===false&&item.id!=='sat-04')continue
     Object.assign(camera,{body:item.id,focus:0,view:0,zoom:zoomTree.zoom(zoomTree.path(item.id)[0])})
     fold();refresh();verify()
     if(!folded())throw Error('expanded')
     click('level'+(zoomTree.breadcrumb(item.id).length-1));click('selectClose')
     for(const key of ['mobileView','mobileLayers','mobileMotion']){
      if(!actions.some(a=>a.id===key))continue
      click(key)
      if(key==='mobileMotion')for(const a of actions.filter(a=>/^motion\d/.test(a.id)))click(a.id)
      click(key)
      if(key==='mobileMotion'&&item.id==='earth'){
       click(key);click('plates');click('boundary2');click('plateBack')
      }
     }
    }
    Object.assign(camera,{body:"earth",zoom:1})
    return checks
   },{w,h,left,top,bottom})
  }
  await size(1440,900);await p.evaluate(()=>{size();layout()})
  await check('!compact&&actions.some(a=>a.id==="layer1")&&!actions.some(a=>a.id==="mobileLayers")')
  if(errors.length)throw Error(errors.join(' '))
  console.log('Touch, pinch, timeline, drawers, orientation and '+count+' safe-area hit checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

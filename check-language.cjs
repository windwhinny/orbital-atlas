// UI-031. Inspect the text sent to the real HUD and texture canvases.
const assert=require('node:assert/strict')
const pp=require('puppeteer-core'),path=require('node:path'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await pp.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--disable-background-networking','--enable-unsafe-swiftshader']})
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  await p.setViewport({width:1440,height:900})
  await p.evaluateOnNewDocument(()=>{
   window.drawn=new Set()
   const proto=CanvasRenderingContext2D.prototype,paint=proto.fillText
   proto.fillText=function(text,...args){
    window.drawn.add(String(text))
    return paint.call(this,text,...args)
   }
  })
  await p.goto(process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await p.waitForFunction('ready')
  const click=async id=>{
   const [x,y]=await p.evaluate(id=>{
    const a=actions.find(o=>o.id===id)
    return [(a.x+a.w/2)*innerWidth/W,(a.y+a.h/2)*innerHeight/H]
   },id)
   await p.mouse.click(x,y)
  }
  const lang=()=>p.evaluate(()=>document.documentElement.lang)
  const snapshot=()=>p.evaluate(()=>JSON.stringify([state,tab,bodyMenu,window.orbitalAtlas.status()]))
  assert.equal(await lang(),'en')
  await p.evaluate(()=>{
   r.setAnimationLoop(null)
   Object.assign(layers,{heat:true,solarOrbit:true,axis:true,ecliptic:true})
   renderWorld(0)
   for(let i=0;i<4;i++){setTab(i);refresh()}
   window.orbitalAtlas.play([{anchor:'earth.axis',content:{title:'Test'}}])
   setBodyMenu(true);refresh()
  })
  const before=await snapshot()
  assert.deepEqual(await p.evaluate(()=>['Earth','View','Heat map','Moon','Mars','Tiangong','Jun','Ecliptic normal','Annotations'].filter(s=>!drawn.has(s))),[])
  await p.evaluate(()=>drawn.clear())
  await click('language')
  assert.equal(await lang(),'zh')
  assert.equal(await snapshot(),before)
  assert.deepEqual(await p.evaluate(()=>['地球','视角','热力图','月球','火星','天宫','6月','黄道面垂线','标注'].filter(s=>!drawn.has(s))),[])
  await p.reload()
  await p.waitForFunction('ready')
  assert.equal(await lang(),'zh')
  await p.evaluate(()=>{r.setAnimationLoop(null);drawn.clear()})
  await click('language')
  assert.equal(await lang(),'en')
  const unknown=await p.evaluate(()=>{
   for(const body of ['earth','moon','station','sat-01','rocket','mars','saturn','rings']){
    camera.body=body
    for(const focus of [0,2]){
     camera.focus=focus
     for(const mode of [4,5,6]){
      motion.lunarKind=mode
      layers.launchMode=mode-4
      setTab(mode===4?1:2);refresh()
     }
    }
   }
   Object.assign(camera,{body:'earth',focus:0})
   for(const scene of registry.list('earth'))choose(scene.id)
   return Array.from(drawn).filter(s=>s!=='中文'&&/\p{Script=Han}/u.test(s))
  })
  assert.deepEqual(unknown,[])
  assert.deepEqual(errors,[])
  console.log('Language switching, persistence, live lesson, HUD and map labels passed')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})

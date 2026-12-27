// Verify the actual WebGL output and pointer hit regions at fixed poses.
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
  await p.evaluate(()=>{
   const check=(ok,label)=>{if(!ok)throw Error(label)}
   const {moonTag:m,sunTag:s,earthTag:e,stationTag:t,batch}=bodyNames
   r.setAnimationLoop(null)
   function draw(){
    for(let i=0;i<640;i++){
     advanceZoom(1/60);renderWorld(1/60)
     if(!flight&&zoomGoal===null)break
    }
    r.render(scene,cam)
    check(!r.getContext().getError(),'WebGL')
   }
   function labeled(tag){
    check(tag.visible&&Number.isFinite(tag.ty)&&bodyNames.hit(tag,tag.tx,tag.ty),'label '+tag.name+' in '+currentScale())
   }
   cameraChoice(2);motion.phase=0;motion.lunarKind=4;draw()
   for(const tag of [m,s]){
    labeled(tag)
    check(tag.ring&&tag.ty-tag.y===33,'reticle '+tag.name)
    check(bodyTarget(tag.tx,tag.ty)?.body===(tag===m?'moon':'sun'),'pick '+tag.name)
   }
   // Verify the rendered silhouette on dark sky, including all four gaps.
   const gl=r.getContext(),pixels=new Uint8Array(36*36*4)
   gl.readPixels(Math.round(m.x)-18,900-Math.round(m.y)-18,36,36,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   for(let i=0;i<8;i++){
    let peak=0
    const x=Math.round(17.5+14*Math.cos(i*Math.PI/4)),y=Math.round(17.5+14*Math.sin(i*Math.PI/4))
    for(let dx=-2;dx<=2;dx++)for(let dy=-2;dy<=2;dy++){
     const k=4*((y+dy)*36+x+dx)
     peak=Math.max(peak,Math.min(pixels[k],pixels[k+1],pixels[k+2]))
    }
    check(i%2?peak<105:peak>110,'arc or gap '+i+' intensity '+peak)
   }
   const version=batch.material.map.version
   draw();check(batch.material.map.version===version,'unchanged atlas uploaded')
   layers.markers=false;draw()
   check(!batch.visible&&!m.visible&&!s.visible&&!bodyNames.hit(m,m.tx,m.ty),'hidden labels')
   layers.markers=true;motion.lunarKind=5;motion.stage=2;draw()
   check(m.visible&&m.ring&&!s.visible,'eclipse overlap')
   motion.lunarKind=4;motion.phase=1;camera.view=1;draw()
   labeled(m);labeled(e)
   camera.view=2;draw();labeled(s);labeled(e)
   cameraChoice(0);draw();camera.zoom=yearZoom;draw();labeled(s);labeled(e)
   camera.zoom=zoomTree.zoom('system');draw()
   for(const o of outerSpace.objects)labeled(o.mark)
   camera.zoom=outerZoom;draw();labeled(outerSpace.home.mark)
   camera.zoom=1;layers.satellites=true;motion.orbitTime=-.2;draw();labeled(t)
   check(bodyTarget(t.tx,t.ty)?.body==='station','station caption')
   selectBody('moon');draw();lunarViewpoint(2);draw();labeled(e)
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('UI-015 · shared locators, pixels, picks, eclipse, scale transitions and atlas reuse OK')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

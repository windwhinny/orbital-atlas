// SCENE-022 / UI-033 / UI-034. Exercise the real HUD, visible faces and pointer routing.
const assert=require('node:assert/strict')
const puppeteer=require('puppeteer-core'),{pathToFileURL}=require('node:url')
;(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await browser.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setViewport({width:1440,height:900})
  await page.goto(pathToFileURL(__dirname+'/assets/index.html').href)
  await page.waitForFunction('ready')
  await page.evaluate(()=>{
   r.setAnimationLoop(null)
   window.drawCut=()=>{
    renderWorld(0);updateTeaching(0,false,0);illuminate(0,false);r.render(scene,cam)
    if(r.getContext().getError())throw Error('WebGL error')
   }
   drawCut()
  })
  const click=async id=>{
   const pos=await page.evaluate(id=>{
    const a=actions.find(a=>a.id===id)
    if(!a)throw Error('missing '+id)
    return [a.x+a.w/2,a.y+a.h/2]
   },id)
   await page.mouse.click(...pos)
   await page.evaluate(()=>drawCut())
  }
  const snapshot=()=>page.evaluate(()=>JSON.stringify([camera,motion,frame.position,frame.scale,U.sun.value]))
  const initial=await snapshot()
  assert(await page.evaluate(()=>!layers.interior&&!sectionVisible&&!sectionModel))
  await click('layer10')
  assert.equal(await snapshot(),initial)
  const labels=()=>page.evaluate(()=>{
   if(!sectionVisible||!layers.geography)throw Error('missing section')
   const {root,labels}=sectionLabels
   const gl=r.getContext(),pixel=new Uint8Array(4),focal=H*.5/Math.tan(cam.fov*rad*.5)
   drawCut()
   if(!root.visible||labels.length!==4||labels.map(o=>o.name).join()!=='地壳,地幔,外核,内核')throw Error('section names')
   labels.forEach(({visible,x,y},i)=>{
    if(!visible||pickSection(x,y,focal)?.id!=='pickStratum'+i)throw Error('label points to wrong layer '+i)
    gl.readPixels(Math.floor(W/2+x),Math.floor(H/2+y),1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    if(Math.min(...pixel)<220)throw Error('missing anchor pixel '+i+' '+pixel)
   })
   return root.material.map.uuid
  })
  const atlas=await labels()
  await click('layer7')
  assert.equal(await snapshot(),initial)
  assert(await page.evaluate(()=>!geography.root.visible&&!sectionLabels.root.visible&&sectionVisible&&
   !layers.geography&&layers.markers&&stratum===3&&actions.some(a=>a.id==='stratum3')))
  const points=await page.evaluate(()=>{
   if(strata.map(s=>s.end).join()!=='30,2890,5150,6371')throw Error('boundaries')
   const gl=r.getContext(),pixel=new Uint8Array(4)
   drawCut()
   const pos=[0,.36,.72].map((fraction,i)=>{
    const point=sectionModel.right.localToWorld(new V(fraction,0,0)).project(cam)
    const x=Math.round((1+point.x)*W/2),y=Math.round((1-point.y)*H/2)
    gl.readPixels(x,H-y-1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
    if(bodyTarget(x,y)?.id!=='pickStratum'+(3-i))throw Error('wrong hit '+i)
    return {x,y,color:Array.from(pixel)}
   })
   const [core,metal,mantle]=pos.map(o=>o.color)
   if(!(core[2]>metal[2]+40&&metal[1]>mantle[1]+35&&mantle[0]>mantle[2]))throw Error('section colors '+JSON.stringify(pos))
   return pos
  })
  for(const i of [1,2,0]){
   const {x,y}=points[i]
   await page.mouse.click(x,y)
   assert.equal(await page.evaluate(()=>stratum),3-i)
  }
  await click('layer7')
  assert.equal(await labels(),atlas)
  await click('markers')
  assert.equal(await labels(),atlas)
  await click('markers')
  for(const i of [0,2,3,1]){
   await click('stratum'+i)
   assert.equal(await page.evaluate(()=>stratum),i)
  }
  for(const a of [120,180,90]){
   await click('cut'+a)
   assert.equal(await labels(),atlas)
   assert(Math.abs(await page.evaluate(()=>180-U.cutA.value.angleTo(U.cutB.value)/rad)-a)<1e-5)
   assert.equal(await snapshot(),initial)
  }
  await page.mouse.move(points[0].x,points[0].y)
  await page.mouse.down()
  await page.mouse.move(points[0].x+110,points[0].y,{steps:3})
  await page.mouse.up()
  assert(await page.evaluate(()=>stratum===1&&camera.yaw!==layers.cutYaw))
  await page.evaluate(()=>{
   camera.yaw=layers.cutYaw+Math.PI;drawCut()
   if(bodyTarget(W/2,H/2-76)?.section||sectionLabels.root.visible)throw Error('through back of Earth')
  })
  const back=await snapshot()
  await click('faceCut')
  assert.equal(await snapshot(),back)
  assert(await page.evaluate(()=>bodyTarget(W/2,H/2-76)?.id==='pickStratum3'))
  await page.evaluate(()=>{
   const saved=JSON.stringify(layers),angle=motion.angle,normal=U.cutA.value.clone()
   tickMotion(1);drawCut()
   if(angle===motion.angle||!normal.equals(U.cutA.value))throw Error('spin coupling')
   const root=sectionModel.root,resources=r.info.memory.geometries
   for(const view of [{focus:2},{focus:0,zoom:.2},{zoom:1,body:'moon'}]){
    Object.assign(camera,view);drawCut()
    if(sectionVisible||root.visible||sectionLabels.root.visible||U.cutA.value.length()||actions.some(a=>a.id==='faceCut'))throw Error('left cut visible')
    Object.assign(camera,{body:'earth',zoom:1,focus:0});drawCut()
    if(!sectionVisible||sectionModel.root!==root||JSON.stringify(layers)!==saved)throw Error('return')
   }
   const count=r.info.memory.geometries
   for(let i=0;i<8;i++){flipLayer('interior');drawCut()}
   if(r.info.memory.geometries!==count||count<resources)throw Error('resource churn')
  })
  await click('clear')
  assert(await page.evaluate(()=>!sectionVisible&&!layers.interior&&!actions.some(a=>a.id==='stratum0')))
  assert.deepEqual(errors,[])
  console.log('Earth cutaway, pixels, strata, orbit, scope and reuse passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

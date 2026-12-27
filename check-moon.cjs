const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const browser=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--allow-file-access-from-files','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.setViewport({width:1440,height:900})
  const base=process.env.ATLAS_URL||pathToFileURL(path.join(__dirname,'assets/index.html')).href
  await p.goto(base)
  await p.waitForFunction('ready')
  async function press(id){
   const pos=await p.evaluate(id=>{
    const a=actions.find(a=>a.id===id)
    if(!a)throw Error('missing '+id)
    return [a.x+a.w/2,a.y+a.h/2]
   },id)
   await p.mouse.click(...pos)
  }
  async function body(){
   const xy=await p.evaluate(()=>{
    const v=(onMoon()?frame:moon).position.clone().project(cam)
    const mag=onMoon()?1:magnify.value
    return [(1+v.x*mag)*W/2,(1-v.y*mag)*H/2]
   })
   await p.mouse.click(...xy)
  }
  await p.evaluate(()=>{
   motion.satelliteRunning=motion.spinning=false
   layers.satellites=layers.axis=layers.heat=true
   window.saved=JSON.stringify([camera,motion,layers])
   refresh()
  })
  await body()
  await p.waitForFunction('onMoon()&&!flight&&mU.terrain.value===1',{timeout:8500})
  await p.evaluate(()=>{
   if(['lesson0','camera1','layer2','motion3','run3','teach'].some(id=>actions.some(a=>a.id===id)))throw Error('Earth UI leaked')
   if(orbit.visible||ecliptic.root.visible||visitor.visible||beam.node.visible||U.heat.value)throw Error('Earth overlay leaked')
  })
  await press('moonView1')
  await p.waitForFunction('!flight&&camera.focus===2')
  await press('earthLens')
  await p.waitForFunction('camera.lens===2')
  await body()
  await p.waitForFunction('!onMoon()&&!flight')
  await p.evaluate(()=>{
   if(saved!==JSON.stringify([camera,motion,layers])||cam.fov!==48)throw Error('return changed Earth')
  })
  await press('level2');await press('selectmoon')
  await p.waitForFunction('onMoon()&&!flight')
  await p.mouse.move(717,385);await p.mouse.down()
  await p.mouse.move(802,398,{steps:5});await p.mouse.up()
  await p.mouse.wheel({deltaY:-180})
  await p.waitForFunction('camera.zoom>1.1&&!lunarZoomGoal')
  await press('moonLayer1');await press('moonLayer0')
  await press('lunaRate2');await press('lunaRun')
  await p.waitForFunction('motion.phase>1.03')
  await press('lunaRun')
  await p.mouse.move(414,831);await p.mouse.down()
  await p.mouse.move(720,831,{steps:5});await p.mouse.up()
  const n=await p.evaluate(()=>{
   r.setAnimationLoop(null);stopInertia()
   let n=0
   function check(ok,s){if(!ok)throw Error(s);n++}
   check(!motion.auto&&motion.lunarSpeed===2&&Math.abs(motion.phase-4)<.01,'lunar timeline')
   check(layers.terminator&&!layers.moonShadow,'layer independence')
   function draw(){flight=null;renderWorld(0);r.render(scene,cam)}
   function pixels(){
    draw()
    const gl=r.getContext(),buffer=new Uint8Array(650*620*4)
    gl.readPixels(395,155,650,620,gl.RGBA,gl.UNSIGNED_BYTE,buffer)
    return buffer
   }
   const diff=(a,b)=>a.reduce((s,v,i)=>s+(Math.abs(v-b[i])>6),0)
   Object.assign(camera,{zoom:1,yaw:0,pitch:0})
   motion.phase=2;layers.moonMarkers=false
   const contour=pixels();layers.terminator=false;const plain=pixels()
   check(diff(contour,plain)>550,'terminator not drawn')
   layers.moonShadow=true;const shade=pixels()
   check(diff(shade,plain)>80000,'shadow toggle')
   layers.relief=false
   check(diff(shade,pixels())>4000,'terrain toggle')
   Object.assign(layers,moonLayers)
   const sun=new V(),dir=new V()
   for(const focus of [0,2]){
    lunarViewpoint(focus,0)
    for(let i=0;i<16;i++){
     motion.phase=i/2;draw()
     check(Math.abs(moon.position.distanceTo(frame.position)-D)<1e-6,'distance')
     check(Math.abs(sunBall.position.distanceTo(frame.position)-AU)<1e-5,'solar distance')
     check(nearAxis.clone().applyQuaternion(observer).dot(dir.set(1,0,0).applyQuaternion(moon.quaternion))>.999999,'locked hemisphere')
     check(mU.light.value.dot(sun.subVectors(sunBall.position,moon.position).normalize())>.999999,'illumination')
     if(focus===2){
      const p=frame.position.clone().project(cam)
      check(Math.abs(p.x)<.001&&p.y>.1&&p.y<.29&&bodyNames.earthTag.visible,'Earth aim')
      check(Math.abs(moon.position.length()-RM-82)<1e-6,'eye altitude')
     }else{
      check(Math.abs(moon.position.x)<1e-6&&moon.position.z<0,'focus')
      check(lunarSites.sites.some(o=>o.tag.visible),'lunar geography')
     }
    }
   }
   selectBody('earth');camera.yaw=-Math.PI/2;camera.pitch=-.39+Math.atan(.075)
   motion.phase=0;draw()
   check(!bodyTarget(W/2,H/2-75),'hidden Moon selected')
   Object.assign(camera,{focus:2,lens:10});motion.phase=1;draw()
   const v=moon.position.clone().project(cam)
   check(bodyTarget((1+v.x*10)*W/2,(1-v.y*10)*H/2)===moonTarget,'eyepiece picking')
   selectBody('moon');draw();navigate(1);draw();navigate(2);draw()
   check(!onMoon()&&camera.body==='earth','breadcrumb')
   check(!r.getContext().getError(),'WebGL')
   return n
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log('Moon navigation by body and menu, gestures and '+n+' render checks passed')
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

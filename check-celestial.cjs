const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const b=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--allow-file-access-from-files','--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const page=await b.newPage(),errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.setViewport({width:1440,height:900})
  await page.goto(pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await page.waitForFunction('ready')
  const result=await page.evaluate(()=>{
   r.setAnimationLoop(null)
   const gl=r.getContext()
   let count=0
   function check(ok,why){if(!ok)throw Error(why);count++}
   function draw(){
    renderWorld(0);illuminate(300,false);r.render(scene,cam)
    check(gl.getError()===gl.NO_ERROR,'GL error')
   }
   function pixelBlock(p){
    const v=p.clone().project(cam),data=new Uint8Array(16*16*4)
    gl.readPixels(Math.round(720*(v.x+1))-8,Math.round(450*(v.y+1))-8,16,16,gl.RGBA,gl.UNSIGNED_BYTE,data)
    return data
   }
   function invariant(){
    const E=frame.position,S=sunBall.position,M=moon.position
    check(lunar.visible&&moon.visible&&sunBall.visible,'missing body')
    check(Math.abs(S.distanceTo(E)-AU)<1e-5,'solar distance')
    check(Math.abs(M.distanceTo(E)-(motion.lunarKind===5?363000:D))<1e-5,'lunar distance')
    check(sunBall.scale.x===RS&&moon.scale.x===RM&&frame.scale.x===RE,'radius')
    check(S.clone().sub(E).normalize().distanceTo(U.sun.value)<1e-8,'Earth lighting')
    check(S.clone().sub(M).normalize().distanceTo(mU.light.value)<1e-8,'Moon lighting')
    check(S.clone().normalize().distanceTo(bindings.sunlight)<1e-8,'UI lighting')
    check(Math.abs(S.distanceTo(M)-bodies.sun.distanceTo(bodies.moon))<.001,'rigid geometry')
   }
   function beams(){
    const positions=beam.node.children[0].geometry.getAttribute('position')
    for(let i=0;i<5;i++){
     const start=beam.node.localToWorld(new V().fromBufferAttribute(positions,i*160+159))
     const end=beam.node.localToWorld(new V().fromBufferAttribute(positions,i*160))
     check(Math.abs(start.distanceTo(sunBall.position)-RS)<10,'ray source on photosphere')
     check(Math.abs(end.distanceTo(frame.position)-RE)<.002,'ray end on ground')
     check(end.sub(frame.position).dot(U.sun.value)>0,'ray hit night side')
    }
   }
   draw();invariant();beams()
   const angles=[]
   for(const obj of [moon,sunBall]){
    const point=obj.position.clone().project(cam)
    check(Math.abs(point.x)<.78&&Math.abs(point.y)<.8&&obj.geometry.type==='SphereGeometry','visible 3D body on startup')
    const angle=2*Math.asin(obj.scale.x/obj.position.length())/rad
    angles.push(angle);check(angle>.44&&angle<.56,'angular diameter')
   }
   // Prove visible fragments come from each sphere, even with every marker hidden.
   layers.rays=layers.markers=false
   draw()
   check(!bodyNames.moonTag.visible&&!beam.node.visible,'overlay toggle')
   for(const obj of [moon,sunBall]){
    const on=pixelBlock(obj.position)
    obj.visible=false;r.render(scene,cam)
    const off=pixelBlock(obj.position)
    check(on.some((x,i)=>x>off[i]+20),'sphere has no visible pixels')
    obj.visible=true;r.render(scene,cam)
   }
   const s=sunBall.position.clone(),m=moon.position.clone()
   motion.angle+=1.54;renderWorld(0)
   check(s.distanceTo(sunBall.position)<1e-7&&m.distanceTo(moon.position)<1e-7,'spin changed celestial positions')
   layers.markers=layers.rays=true
   camera.yaw=-Math.PI/2;camera.pitch=-.39+Math.atan(.075)
   draw()
   check(!bodyNames.sunTag.visible&&!glow.visible&&!corona.visible,'backlit Earth must occlude light')
   check(!anchors.locate('sun.center',new V()),'sun annotation visible through Earth')
   const hidden=pixelBlock(sunBall.position)
   sunBall.visible=false;r.render(scene,cam)
   check(pixelBlock(sunBall.position).every((v,i)=>v===hidden[i]),'photosphere shines through Earth')
   sunBall.visible=true
   motion.phase=0;draw()
   check(!bodyNames.moonTag.visible&&!anchors.locate('moon.center',new V()),'moon seen through Earth')
   for(const day of [0,78,171,265,355]){
    motion.day=day
    for(const focus of [0,1]){
     camera.focus=focus;camera.yaw=day*.05;camera.pitch=day*.002-.4
     renderWorld(0);invariant();beams()
     const pole=new V(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion)
     check(Math.abs(pole.dot(U.sun.value)-Math.sin(calendar(day).dec))<1e-8,'seasonal declination')
    }
   }
   for(const focus of [0,2,1,0]){
    cameraChoice(focus)
    for(let i=0;i<11;i++){renderWorld(.23);invariant()}
   }
   for(const kind of [4,5,6]){
    motion.lunarKind=kind;motion.phase=1;motion.stage=2
    for(const view of [0,1,2]){
     Object.assign(camera,{focus:2,view,lens:view?1:50})
     draw();invariant()
     if(!view&&kind===5)check(sunBall.position.angleTo(moon.position)<1e-7,'total eclipse misaligned')
    }
   }
   camera.year=true;draw();invariant()
   return {count,angles}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log(result.count+' celestial checks passed. Initial Moon and Sun diameters in degrees',result.angles)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const b=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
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
    const stride=beam.segments*2
    check(positions.count===stride*beam.count,'incomplete ray bundle')
    const cloud=[]
    for(let i=0;i<beam.count;i++){
     const start=beam.node.localToWorld(new V().fromBufferAttribute(positions,i*stride+stride-1))
     const end=beam.node.localToWorld(new V().fromBufferAttribute(positions,i*stride))
     cloud.push(end.clone().sub(frame.position).normalize())
     check(Math.abs(start.distanceTo(sunBall.position)-RS)<10,'ray source on photosphere')
     check(Math.abs(end.distanceTo(frame.position)-RE)<.002,'ray end on ground')
     check(end.sub(frame.position).dot(U.sun.value)>0,'ray hit night side')
    }
    const volume=cloud[0].dot(cloud[1].clone().cross(cloud[2]))
    check(Math.abs(volume)>.01,'the illuminated footprint is coplanar')
   }
   // Default illumination is independent of the optional teaching rays.
   draw();invariant()
   check(!layers.rays&&!beam.node.visible&&!beam.halo.visible&&!beam.link.visible,'rays visible on startup')
   const raysButton=actions.find(a=>a.id==='layer6')
   hit(raysButton.x+raysButton.w/2,raysButton.y+raysButton.h/2)
   draw();invariant();beams()
   check(beam.node.visible&&!beam.halo.visible&&!beam.link.visible,'near rays must hit Earth only')
   // CORE-018. Holding the camera and spin still must also hold the map,
   // ecliptic and stars still. Date scrubs and zoom must be path independent.
   {
    const saved={...camera},day=motion.day,angle=motion.angle
    const axes={axis:layers.axis,ecliptic:layers.ecliptic}
    layers.axis=layers.ecliptic=true
    for(const zoom of [1,zoomTree.zoom('pair'),.18,yearZoom]){
     Object.assign(camera,{zoom,yaw:.87,pitch:-.24})
     motion.day=78;renderWorld(0)
     const basis=frame.quaternion.clone().multiply(axis.quaternion)
     const normal=new V(0,0,1).applyQuaternion(observer),stars=sky.quaternion.clone()
     const grid=ecliptic.root.quaternion.clone().multiply(ecliptic.plane.quaternion)
     const sun=U.sun.value.clone(),origin=frame.position.clone()
     check(Math.abs(normal.x)<1e-9&&normal.y>0,'ecliptic roll')
     for(const date of [171,265,355,364.99,0,120,78]){
      motion.day=date;renderWorld(0)
      const north=new V(0,0,1).applyQuaternion(observer)
      check(north.distanceTo(normal)<1e-9,'ecliptic wobble')
      check(grid.angleTo(ecliptic.root.quaternion.clone().multiply(ecliptic.plane.quaternion))<1e-6,'grid drift')
      check(basis.angleTo(frame.quaternion.clone().multiply(axis.quaternion))<1e-6,'axis or meridian drift')
      check(stars.angleTo(sky.quaternion)<1e-6&&stars.angleTo(starfield.quaternion)<1e-6,'star drift')
      if(orbitPose.center===0)check(origin.distanceTo(frame.position)<1e-6,'moving geocentre')
      const expected=sun.clone().applyAxisAngle(normal,calendar(date).longitude)
      check(expected.distanceTo(U.sun.value)<1e-8,'sun azimuth')
     }
    }
    // UI-025. The physical rays and pole are the only direction cues.
    Object.assign(camera,{zoom:1,focus:2});renderWorld(0)
    check(!scene.children.some(o=>o.visible&&o.children.some(c=>c.visible&&c instanceof T.ArrowHelper)),'floating horizon arrows')
    Object.assign(camera,saved);Object.assign(layers,axes)
    motion.angle=angle;motion.day=day;draw()
   }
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
   // Probe the same two surface patches six months apart in the
   // actual framebuffer. The rays layer is off and the map is stationary.
   {
    const yaw=camera.yaw,pitch=camera.pitch,day=motion.day,geo=layers.geography
    camera.yaw=-1.35;camera.pitch=-.06;layers.geography=false
    function brightness(offset){
     const pixel=pixelBlock(frame.position.clone().add(new V(offset*RE,0,0)))
     return pixel.reduce((sum,x,i)=>sum+(i%4===3?0:x),0)/(16*16*3)
    }
    for(const kind of [0,1,2]){
     layers.heat=!!kind;layers.heatKind=kind||1
     motion.day=78;draw()
     const left=brightness(-.63),right=brightness(.63)
     motion.day=265;draw()
     check(left>brightness(-.63)+15&&brightness(.63)>right+15,'seasonal shadow '+kind)
    }
    Object.assign(layers,{geography:geo,heat:false,heatKind:1})
    Object.assign(camera,{yaw,pitch});motion.day=day;draw()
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
    for(const focus of [0,2]){
     camera.focus=focus;camera.yaw=day*.05;camera.pitch=day*.002-.4
     renderWorld(0);invariant();beams()
     const pole=new V(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion)
     check(Math.abs(pole.dot(U.sun.value)-Math.sin(calendar(day).dec))<1e-8,'seasonal declination')
    }
   }
   for(const focus of [0,2,0,2,0]){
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
   Object.assign(camera,{focus:0,view:0,lens:1,zoom:yearZoom});draw();invariant()
   const mix=beam.halo.material.uniforms.wide
   check(beam.halo.visible&&beam.link.visible&&!beam.node.visible&&mix.value===1,'wide solar radiation')
   const link=beam.link.geometry.attributes.position
   check(Math.abs(beam.link.localToWorld(new V().fromBufferAttribute(link,link.count-1)).distanceTo(sunBall.position)-RS)<25,'Earth link missed Sun')
   check(Math.abs(beam.link.localToWorld(new V().fromBufferAttribute(link,0)).distanceTo(frame.position)-RE)<.01,'Earth link missed Earth')
   const vectors=beam.halo.geometry.attributes.position
   const octants=new Set()
   for(let i=0;i<vectors.count;i+=32){
    const v=new V().fromBufferAttribute(vectors,i)
    check(Math.abs(v.length()-1)<1e-6,'radial unit vector')
    octants.add((v.x>0?1:0)+(v.y>0?2:0)+(v.z>0?4:0))
   }
   check(octants.size===8,'emission does not cover the sphere')
   layers.rays=false;draw()
   check(!beam.node.visible&&!beam.link.visible&&!beam.halo.visible,'wide toggle')
   layers.rays=true
   let lastMix=1,blends=0
   for(let i=100;i>=0;i--){
    camera.zoom=Math.exp(-i/100);renderWorld(0)
    check(mix.value<=lastMix&&lastMix-mix.value<.08,'radiation discontinuity')
    if(mix.value>0&&mix.value<1){
     blends++
     check(beam.node.visible&&beam.halo.visible&&beam.link.visible,'lost ray during transition')
    }
    lastMix=mix.value
   }
   check(blends>15&&lastMix===0&&!beam.halo.visible,'near return')
   layers.solarOrbit=layers.ecliptic=layers.axis=true
   for(const year of [false,true])for(const day of [0,78,171,265,355]){
    motion.day=day
    Object.assign(camera,{zoom:year?yearZoom:1,yaw:day*.011,pitch:.1})
    draw()
    const {root,plane,vertical,foot,corner,base,axisArc,track,crossing,labelAnchor,alongNormal,alongTangent}=ecliptic
    check(root.visible&&axisArc.visible&&track.visible!==year,'axis geometry visibility')
    const dir=(o,v)=>v.transformDirection(o.matrixWorld)
    const normal=dir(vertical,new V(0,0,1))
    const pole=dir(axis,new V(0,1,0))
    check(normal.dot(dir(plane,new V(0,0,1)))>.9999999,'normal missing plane')
    const geocentre=frame.position
    const centre=corner.getWorldPosition(new V())
    const tangent=track.localToWorld(new V().fromBufferAttribute(track.geometry.attributes.position,385))
     .sub(track.localToWorld(new V().fromBufferAttribute(track.geometry.attributes.position,383))).normalize()
    check(centre.distanceTo(geocentre)<1e-6,'corner origin is not Earth centre')
    check(crossing.visible===!year,'cutaway visibility')
    check(crossing.localToWorld(crossing.geometry.parameters.path.getPoint(.5)).distanceTo(centre)<1e-5,'cutaway misses centre')
    check(tangent.dot(dir(foot,new V(0,-1,0)))>.999999,'corner leg not fixed to orbit tangent')
    check(normal.dot(dir(base,new V(0,0,1)))>.999999,'vertical leg direction')
    check(Math.abs(normal.dot(tangent))<1e-7,'orbit tangent must be perpendicular')
    check(dir(alongNormal,new V(0,1,0)).dot(normal)>.999999,'upright side of marker')
    check(dir(alongTangent,new V(0,1,0)).dot(tangent)>.999999,'horizontal side of marker')
    const diagonal=labelAnchor.getWorldPosition(new V()).sub(centre).normalize()
    check(diagonal.dot(normal.clone().add(tangent).normalize())>.999999,'label attachment moved off corner')
    check(Math.abs(normal.dot(U.sun.value))<1e-7,'Earth and Sun not in ecliptic')
    check(Math.abs(pole.dot(normal)-Math.cos(23.44*rad))<1e-7,'obliquity')
    const trackPoints=track.geometry.attributes.position
    for(const index of [0,201,383,384,385,651]){
     const point=track.localToWorld(new V().fromBufferAttribute(trackPoints,index))
     check(Math.abs(point.distanceTo(sunBall.position)-AU)<25,'orbit radius changed')
     check(Math.abs(point.sub(frame.position).dot(normal))<.001,'orbit off the ecliptic')
    }
    check(beam.halo.visible===year&&beam.node.visible!==year,'distance-specific rays')
    if(year)check(beam.halo.position.distanceTo(sunBall.position)<.01,'displaced solar emission')
    if(year)check(orbitPose.path.position.distanceTo(sunBall.position)<.01,'year view centre')
   }
   // A screen-facing square would pass the 3D orthogonality test alone.
   // Project the actual corners from two fixed camera poses, with the date held still.
   function projectedAngle(year,yaw,pitch){
    Object.assign(camera,{zoom:year?yearZoom:1,yaw,pitch})
    motion.day=171
    draw()
    const {corner,labelAnchor,angle}=ecliptic
    const project=v=>{
     const p=v.project(cam)
     return new T.Vector2(p.x*cam.aspect,p.y)
    }
    const middle=project(corner.getWorldPosition(new V()))
    const ab=project(corner.localToWorld(new V(0,-1,0))).sub(middle).normalize()
    const ac=project(corner.localToWorld(new V(0,0,1))).sub(middle).normalize()
    const gap=project(labelAnchor.getWorldPosition(new V())).distanceTo(project(angle.position.clone()))*450
    check(angle.visible&&gap>12&&gap<30,'label next to 3D corner')
    return Math.acos(ab.dot(ac))/rad
   }
   for(const year of [false,true]){
    // Preserve the two test bearings relative to the June orbit tangent.
    // The default camera no longer follows the Sun from Jan 1 to June.
    const delta=longitudeAt(171)-longitudeAt(0)
    const acute=projectedAngle(year,-1-delta,.53),obtuse=projectedAngle(year,-2.44-delta,.52)
    check(acute<75&&obtuse>110,'marker projection '+year+' '+acute+' '+obtuse)
    console.log(year?'overview':'close-up',acute.toFixed(1),obtuse.toFixed(1))
   }
   motion.day=355;camera.yaw=0;draw()
   const saved=JSON.stringify([motion,camera])
   layers.rays=layers.solarOrbit=layers.ecliptic=layers.axis=false;draw()
   check(!beam.node.visible&&!beam.halo.visible&&!ecliptic.root.visible&&!northArrow.visible,'hidden geometry')
   check(saved===JSON.stringify([motion,camera]),'layers mutated simulation')
   const before=observer.clone()
   rotateCamera(.38,-.31);zoomBy(1.12);advanceZoom(1/60);draw()
   check(before.angleTo(observer)>.1&&camera.zoom>yearZoom,'orbit camera controls')
   check(motion.day===355,'year camera changed date')
   return {count,angles}
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log(result.count+' celestial checks passed. Initial Moon and Sun diameters in degrees',result.angles)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})

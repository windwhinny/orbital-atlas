// Run with Node, puppeteer-core and Chrome. CHROME_BIN overrides the local Mac default.
const puppeteer=require('puppeteer-core')
const {pathToFileURL}=require('url'),path=require('path')
;(async()=>{
 const b=await puppeteer.launch({executablePath:process.env.CHROME_BIN||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',args:['--enable-unsafe-swiftshader','--disable-background-networking']})
 try{
  const p=await b.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await p.setViewport({width:1440,height:900})
  await p.goto(pathToFileURL(path.join(__dirname,'assets/index.html')).href)
  await p.waitForFunction('ready',{timeout:12000})
  const result=await p.evaluate(()=>{
   // Freeze the clock for exact before/after comparisons, including live positions.
   r.setAnimationLoop(null)
   let count=0
   const check=(ok,msg)=>{if(!ok)throw Error(msg);count++}
   const snapshot=o=>JSON.stringify(o)
   const press=id=>{
    const a=actions.find(b=>b.id===id)
    if(!a)throw Error('No control '+id)
    hit(a.x+a.w/2,a.y+a.h/2)
   }
   function draw(){flight=null;renderWorld(0);r.render(scene,cam);check(!r.getContext().getError(),'GL error')}
   const only=(group,fn)=>{
    const other=Object.keys(state).filter(k=>k!==group).map(k=>state[k])
    const before=snapshot(other);fn();check(before===snapshot(other),'Unexpected mutation outside '+group)
   }
   check(!actions.some(a=>/^(lesson|moonScene|range-)/.test(a.id)),'retired header controls')
   check(actions.every(a=>a.y>=70||a.id==='vr'||a.id==='language'||a.id.startsWith('level')),'empty header hit area')
   check(registry.list('earth').length===6,'preserve internal Earth presets')
   check(actions.filter(a=>a.id.startsWith('motion')).every(a=>a.y>H-90),'bottom controls')
   const layerKeys=['heat','satellites','axis','field','wind','rays','geography','ecliptic','solarOrbit','interior']
   check(earthLayerRows.length===10&&actions.filter(a=>a.id.startsWith('layer')).length===10,'ten independent layers')
   check(layerKeys.every((key,i)=>earthLayerRows.some(row=>row[0]===key&&row[3]===i+1)),'stable layer IDs')
   check(!actions.some(a=>['layer0','teach'].includes(a.id)),'removed controls')
   check(!('night' in layers||'clouds' in layers||'nightOn' in U||'cloudsOn' in U),'permanent lighting and clouds')
   // Turn the globe all the way around and tip it to see both polar regions.
   const positions={...camera},seen=new Set()
   for(const pitch of [-1.35,-.7,0,.7,1.35]){
    for(let i=0;i<24;i++){
     Object.assign(camera,{pitch,yaw:i*pi/12})
     renderWorld(0)
     const q=frame.quaternion.clone().multiply(axis.quaternion).multiply(world.quaternion)
     const shown=geography.sites.filter(s=>s.visible)
     for(const a of shown){
      seen.add(a.name)
      const normal=a.dir.clone().applyQuaternion(q)
      check(normal.dot(frame.position)<-RE,'backside geography')
      for(const b of shown)if(a!==b)check(Math.abs(a.x-b.x)>(a.width+b.width)*.5||Math.abs(a.y-b.y)>20,'overlapping geography')
     }
    }
   }
   check(seen.size===12&&['亚洲','欧洲','非洲','大洋洲','南极洲','南美洲','北美洲','太平洋','大西洋','印度洋','北冰洋','南大洋'].every(n=>seen.has(n)),'missing regions')
   Object.assign(camera,positions);draw()
   check(geography.root.visible,'missing earth labels')
   only('layers',()=>press('layer7'));draw()
   check(!geography.root.visible&&layers.markers&&layers.moonMarkers,'geography switch')
   press('layer7');press('markers');draw()
   check(geography.root.visible&&!layers.markers,'independent geography')
   press('markers');camera.zoom=yearZoom;draw()
   check(!geography.root.visible,'labels at solar scale')
   Object.assign(camera,positions);draw()
   press('layer4')
   press('motion0');press('rate2');press('run0')
   press('motion1')
   check(!actions.some(a=>['oneDay','tilt'].includes(a.id))&&!('turnLeft' in motion||'tilt' in motion),'removed orbit experiments')
   press('term2');press('rate0')
   press('motion2');press('phase3');press('rate2')
   press('camera2')
   const expected=JSON.parse(snapshot(state))
   Object.assign(expected.camera,{focus:0});expected.motion.spinning=true
   check(choose('earth.day'),'internal day preset');check(snapshot(state)===snapshot(expected),'daylight patch')
   press('camera2')
   expected.layers.heat=true;expected.motion.orbiting=true
   check(choose('earth.seasons'),'internal seasons preset');check(snapshot(state)===snapshot(expected),'seasons patch')
   check(motion.day===265&&motion.phase===3&&motion.spinSpeed===2&&motion.orbitSpeed===0,'preserved motion')
   for(const i of [0,2,0,2,0]){
    only('camera',()=>press('camera'+i))
    check(lastScene.get('earth')==='earth.seasons'&&tab===1&&!!slide,'time bar survived')
    check(slide.y>H-225&&slide.y<H-96,'timeline above bottom controls')
    draw()
    check(U.heat.value===1&&magnetic.visible,'overlays visible')
    for(let k=0;k<layerKeys.length;k++){
     const key=layerKeys[k],before=layers[key]
     only('layers',()=>press('layer'+(k+1)));check(layers[key]!==before,'layer toggle')
     only('layers',()=>press('layer'+(k+1)))
    }
    only('motion',()=>{press('term1');press('rate2')})
    check(motion.day===171&&motion.orbitSpeed===2&&motion.orbiting,'date and rate')
   }
   only('motion',()=>press('run0'))
   const angleBefore=motion.angle
   tickMotion(1);check(motion.day>171&&motion.angle===angleBefore,'paused spin only')
   press('run1');press('run0')
   const d=motion.day
   tickMotion(1);check(motion.day===d&&motion.angle!==angleBefore,'paused orbit only')
   only('camera',()=>press('camera2'));only('layers',()=>press('layer1'))
   check(choose('earth.seasons'),'internal seasons preset');check(camera.focus===0&&layers.heat&&motion.orbiting,'reapply same preset')
   check(choose('earth.solar'),'internal solar preset');draw();press('lens');draw();press('lens');draw()
   check(choose('earth.lunar'),'internal lunar preset');draw();press('pair');draw();press('system');draw()
   check(choose('earth.phases'),'internal phases preset');draw();only('motion',()=>seek(slide.x+slide.w*.5))
   check(motion.phase===4,'lunar slider')
   check(choose('earth.satellites'),'internal satellites preset');draw();check(!actions.some(a=>['closeup','camera1'].includes(a.id)),'retired station views')
   only('camera',()=>{press('level0');check(zoomGoal===outerZoom,'galaxy route');press('level2');press('selectearth');check(zoomGoal===1,'focus return');cancelZoom()})
   // Exercise the actual raycast route using a synthetic WebXR controller pose.
   panel.visible=true;panel.updateMatrixWorld(true)
   const ray=r.xr.getController(0)
   function aim(x,y){
    const v=panel.localToWorld(hudPoint(new V(),x/W,y/H))
    ray.quaternion.setFromUnitVectors(new V(0,0,-1),v.normalize());ray.visible=true;ray.updateMatrix()
   }
   function trigger(id){
    const a=actions.find(o=>o.id===id);aim(a.x+a.w/2,a.y+a.h/2)
    ray.dispatchEvent({type:'selectstart'});ray.dispatchEvent({type:'selectend'})
   }
   trigger('motion1');only('camera',()=>trigger('camera2'));only('layers',()=>trigger('layer6'))
   check(camera.focus===2&&lastScene.get('earth')==='earth.satellites'&&tab===1&&slide,'ray camera and timeline')
   aim(slide.x,slide.y+9);ray.dispatchEvent({type:'selectstart'})
   aim(slide.x+slide.w,slide.y+9);pointers[0]();ray.dispatchEvent({type:'selectend'})
   check(motion.day>364&&!scrubbing(),'ray slider')
   // The panel colour and its thin bevel must reverse together. Sample the empty header area
   // of the right panel and the unobstructed vertical edges at the common 1440x900 layout.
   cameraChoice(0);camera.pitch=0;camera.zoom=1;panel.visible=false
   const gl=r.getContext()
   function lighting(yaw,xr){
    camera.yaw=yaw;flight=null;renderWorld(0)
    panel.visible=xr
    if(xr){
     // Look directly at the right-hand pane, then sample its projected
     // tangent edges. Its pixels no longer match the flat desktop canvas.
     cam.fov=55;cam.lookAt(hudPoint(new V(),1342/W,.5));cam.updateProjectionMatrix()
    }
    dirtyGlass=true;illuminate(0,xr);r.render(scene,cam)
    function luma(x,y,w,h){
     if(xr){
      let total=0
      const rgba=new Uint8Array(4)
      for(let j=0;j<h;j++)for(let i=0;i<w;i++){
       const p=hudPoint(new V(),(x+i+.5)/W,(y+j+.5)/H).project(cam)
       gl.readPixels(Math.floor(720*(1+p.x)),Math.floor(450*(1+p.y)),1,1,gl.RGBA,gl.UNSIGNED_BYTE,rgba)
       total+=rgba[1]
      }
      return total/(w*h)
     }
     const data=new Uint8Array(w*h*4)
     gl.readPixels(x,900-y-h,w,h,gl.RGBA,gl.UNSIGNED_BYTE,data)
     let sum=0;for(let i=0;i<data.length;i+=4)sum+=data[i+1]
     return sum/(w*h)
    }
    const rim=luma(1270,360,2,100)-luma(1412,360,2,100)
    const header=actions.find(a=>a.id==='clear').y+3
    const fill=luma(1277,header,12,6)-luma(1394,header,12,6)
    check(!gl.getError(),'glass GL errors')
    return {rim,fill}
   }
   for(const xr of [false,true]){
    const a=lighting(0,xr),b=lighting(Math.PI,xr)
    check(a.rim>10&&b.rim< -10,'directional rim '+JSON.stringify({xr,a,b}))
    check(a.fill>4&&b.fill< -4,'matching fill '+JSON.stringify({xr,a,b}))
   }
   return count
  })
  if(errors.length)throw Error(errors.join('\n'))
  console.log(result+' checks passed')
 }finally{await b.close()}
})()

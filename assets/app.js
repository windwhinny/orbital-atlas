const $=id=>document.getElementById(id), T=THREE, scene=new T.Scene(), cam=new T.PerspectiveCamera(48,1,.025,2e9)
const r=new T.WebGLRenderer({logarithmicDepthBuffer:true,antialias:true,alpha:false})
document.body.prepend(r.domElement)
r.xr.enabled=true
r.xr.setReferenceSpaceType('local')
scene.background=new T.Color(0x02050c)
const frame=new T.Group(),axis=new T.Group(),world=new T.Group()
scene.add(frame);frame.add(axis);axis.add(world)
axis.rotation.z=-23.44*Math.PI/180
let ready=false
function size(){
 if(r.xr.isPresenting)return
 r.setPixelRatio(Math.min(devicePixelRatio,1.7));r.setSize(innerWidth,innerHeight)
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
}
size();onresize=size
const stars=[]
for(let i=0;i<5800;i++)stars.push(...new T.Vector3().randomDirection().multiplyScalar(1.4e9).toArray())
const starfield=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:1600000,color:0xb2d5ff,opacity:.6,transparent:true}));scene.add(starfield)
const U={closeView:{value:0},horizonLight:{value:0},nightOn:{value:1},climateMonth:{value:0},sun:{value:new T.Vector3()},heat:{value:0},decl:{value:0},drift:{value:0},cloudsOn:{value:1}}
const RE=6371, RM=1737.4, RS=695700, AU=149597870.7, D=384400, R0=RE+400

const magnify={value:1}
function optical(m){
 m.onBeforeCompile=shader=>{
  shader.uniforms.mag=magnify
  shader.vertexShader='uniform float mag;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.xy=gl_Position.xy*mag+projectionMatrix[2].xy*gl_Position.w*(mag-1.);')
 }
}
const vertexShader=`
#include <common>
#include <logdepthbuf_pars_vertex>
varying vec2 st;
varying vec3 n,v;
uniform float mag;
void main(){
 st=uv;
 n=normalize(mat3(modelMatrix)*normal);
 vec4 p=modelMatrix*vec4(position,1.);
 v=cameraPosition-p.xyz;
 gl_Position=projectionMatrix*viewMatrix*p;
 gl_Position.xy=gl_Position.xy*mag+projectionMatrix[2].xy*gl_Position.w*(mag-1.);
 #include <logdepthbuf_vertex>
}`
const common=`
#include <logdepthbuf_pars_fragment>

varying vec2 st;
varying vec3 n,v;
uniform vec3 sun;
`
const globe=new T.Mesh(new T.SphereGeometry(1,160,96),new T.ShaderMaterial({uniforms:U,vertexShader,fragmentShader:common+`
uniform sampler2D daymap,nightmap,clouds,sea,climate;
uniform float climateMonth,nightOn,horizonLight,closeView;
uniform float drift,cloudsOn,heat,decl;
void main(){
 vec3 N=normalize(n),V=normalize(v);
 float d=dot(N,sun),rim=pow(1.-clamp(dot(N,V),0.,1.),3.);
 vec2 q=st+vec2(drift,0.);
 float cloud=texture2D(clouds,q).r*cloudsOn;
 float shadow=texture2D(clouds,q+vec2(-.001,.0007)).r*cloudsOn;
 float ocean=texture2D(sea,st).r;
 vec3 albedo=texture2D(daymap,st).rgb;
 vec3 day=albedo*(1.-.42*shadow)*vec3(1.15,1.15,1.11);
 day+=vec3(1.,.89,.68)*pow(max(dot(reflect(-sun,N),V),0.),62.)*.65*ocean;
 day=mix(day,vec3(1.),cloud*.93);
 day*=pow(max(d,0.),.46)*.99+.11;
 vec3 night=texture2D(nightmap,st).rgb*vec3(1.28,1.09,.87)*(1.-.8*cloud)+.047*albedo+.034*cloud;
 vec3 color=nightOn>.5?mix(night,day,smoothstep(-.12,.09,d)):mix(albedo,vec3(1.),cloud*.85)*(.68+.36*max(dot(N,V),0.));
 color+=vec3(.19,.49,.86)*rim*smoothstep(-.34,.36,d);
 color+=nightOn*vec3(.19,.055,.012)*exp(-abs(d)*24.)*(.35+cloud);

 if(horizonLight>.01){
  float sunGlint=pow(max(0.,dot(reflect(-sun,N),V)),145.);
  color+=horizonLight*(vec3(1.,.89,.66)*sunGlint*(.09+ocean*.57)*(1.-cloud*.65)+
    vec3(.32,.47,.76)*pow(rim,2.)*smoothstep(-.15,.24,d)+vec3(.12,.23,.44)*pow(rim,.44)*smoothstep(-.27,.16,d));
 }
 if(heat>.5){
  float lat=(st.y-.5)*3.141593;
  vec3 ramp;
  if(heat<1.5){
   float k=floor(climateMonth);
   vec2 coord=vec2(st.x+.5/192.,(st.y*180.+.5)/181.);
   float a=texture2D(climate,vec2(coord.x,(mod(k,12.)+coord.y)/12.)).r;
   float b=texture2D(climate,vec2(coord.x,(mod(k+1.,12.)+coord.y)/12.)).r;
   float temp=mix(a,b,fract(climateMonth))*127.5-80.;
   ramp=mix(vec3(32,55,102),vec3(38,127,194),clamp((temp+30.)*.1,0.,1.));
   ramp=mix(ramp,vec3(114,213,235),clamp((temp+20.)*.1,0.,1.));
   ramp=mix(ramp,vec3(160,225,249),clamp((temp+10.)*.1,0.,1.));
   ramp=mix(ramp,vec3(103,207,168),clamp(temp*.1,0.,1.));
   ramp=mix(ramp,vec3(255,195,76),clamp((temp-10.)*.1,0.,1.));
   ramp=mix(ramp,vec3(226,71,42),clamp((temp-20.)*.1,0.,1.))/255.;
  }else{
   float height=clamp(1.-abs(lat-decl)/1.5707963,0.,1.);
   ramp=mix(vec3(.08,.18,.42),vec3(.18,.68,.89),smoothstep(0.,.6,height));
   ramp=mix(ramp,vec3(1.,.79,.23),smoothstep(.6,.98,height));
  }
  float coast=smoothstep(.06,.5,fwidth(ocean));
  // Map hue describes climate or noon elevation. Actual illumination follows the Sun.
  vec3 mapped=mix(ramp,albedo,.24)*(.98-.065*ocean);
  mapped=mix(mapped,vec3(.94,.97,1.),cloud*(.11+.38*closeView));
  mapped=mix(mapped,vec3(.94,.98,1.),.43*coast);
  vec3 lit=mapped*(.61+.43*pow(max(d,0.),.38))+.08*cloud*max(d,0.);
  vec3 dark=night*1.46+mapped*.075+vec3(.004,.012,.034);
  float twilight=smoothstep(-.1,.095,d);
  color=nightOn>.5?mix(dark,lit,twilight):mapped;
  color+=nightOn*vec3(.21,.072,.018)*exp(-abs(d)*23.)*(.45+cloud);
  if(closeView>.5){
   float width=max(fwidth(lat),.00008);
   float trace=1.-smoothstep(.4*width,1.65*width,abs(lat-decl));
   color=mix(color,vec3(1.,.82,.27),trace*.85);
  }
  color+=vec3(.16,.37,.67)*rim*smoothstep(-.22,.48,d);
 }
 #include <logdepthbuf_fragment>
 gl_FragColor=vec4(color,1.);
}`}))
world.add(globe);globe.visible=false
const haze=new T.Mesh(globe.geometry,new T.ShaderMaterial({uniforms:U,vertexShader,transparent:true,depthWrite:false,side:T.BackSide,blending:T.AdditiveBlending,fragmentShader:common+`
void main(){
 #include <logdepthbuf_fragment>
 float t=abs(dot(normalize(n),normalize(v)));
 gl_FragColor=vec4(.22,.58,1.,.62*smoothstep(-.28,.45,dot(normalize(n),sun))*pow(min(1.,t*t/.0306),5.));
}`}))
haze.scale.setScalar(1+100/RE);globe.add(haze)
U.mag={value:1}
const loader=new T.TextureLoader()
Promise.all(['daymap','nightmap','clouds','sea','moon','sky','climate'].map(async name=>{
 const tex=await loader.loadAsync(name+(name==='climate'?'.png':'.jpg'))
 if(name==='climate'){
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.flipY=false;tex.wrapS=T.RepeatWrapping
  U.climate={value:tex};return
 }
 tex.wrapS=T.RepeatWrapping;tex.anisotropy=2;if(U[name])U[name].value=tex;else U[name]={value:tex}
})).then(()=>{sky.material.map=U.sky.value;sky.material.needsUpdate=true;ready=globe.visible=true; r.compile(scene,cam); if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(ok=>document.title=ok?"星野 · 地球 | VR 就绪":"星野 · 地球 | 平面模式");$('status').textContent=''}).catch(()=>{$('status').textContent='影像加载失败，请重新打开应用'})
const lines=new T.Group();axis.add(lines)
const line=points=>lines.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x73edff})))
line([new T.Vector3(0,-1.19,0),new T.Vector3(0,1.19,0)])
line(Array.from({length:181},(_,i)=>new T.Vector3(Math.cos(i*Math.PI/90)*1.004,0,Math.sin(i*Math.PI/90)*1.004)))
const V=T.Vector3, pi=Math.PI, rad=pi/180, tau=pi*2
const mesh=(parent,geo,color,x=0,y=0,z=0)=>{
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));parent.add(m);m.position.set(x,y,z);return m
}
function group(parent){const g=new T.Group();parent.add(g);return g}
const ball=new T.SphereGeometry(1,64,40)
const sky=mesh(scene,ball,0xababbd);sky.scale.setScalar(1.6e9);sky.material.side=T.BackSide;sky.rotation.z=.55
function ring(parent,radius,color,opacity=.5){
 const p=Array.from({length:128},(_,i)=>new V(radius*Math.cos(i*pi/64),0,radius*Math.sin(i*pi/64)))
 const o=new T.LineLoop(new T.BufferGeometry().setFromPoints(p),new T.LineBasicMaterial({color,transparent:true,opacity}))
 parent.add(o);return o
}
const box=(p,w,h,d,col,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),col,x,y,z)
const orbit=group(axis),track=group(orbit),station=group(track)
track.rotation.x=41.5*rad
const rail=ring(track,R0/RE,0xffcb72,.92)
function tube(p,r,h,x,y,z){
 const a=mesh(p,new T.CylinderGeometry(r,r,h,20),0xd2dfec,x,y,z);a.rotation.z=pi/2
 mesh(p,new T.CylinderGeometry(r*1.05,r*1.05,h*.1,20),0x54687d,x,y,z).rotation.z=pi/2
}
// Geometry in metres, converted to Earth radii on the orbital map.
tube(station,2.1,17.9,-10.95,0,0);tube(station,2.1,17.9,10.95,0,0)
const core=group(station);core.rotation.z=pi/2;tube(core,2.1,16.6,0,0,0);core.position.y=-6.3
for(const side of [-1,1]){
 box(station,.45,55,.45,0xd8b675,17*side,0,0)
 for(const k of [-1,1])for(let j=0;j<10;j++)
 box(station,4.4,2.4,.16,j%2?0x2660b7:0x336fc9,17*side,k*(3.7+j*2.5),0)
 box(station,11,2.4,.15,0x3c6ac8,side*7.6,-11,0)
}
station.scale.setScalar(.001/RE)
const visitor=station.clone();scene.add(visitor);visitor.scale.setScalar(1);visitor.position.set(0,10,-112);visitor.rotation.set(.26,-.28,.05)
const metal=new T.DirectionalLight(0xfff4e4,2.3);metal.position.set(-2,4,3)
scene.add(metal,new T.AmbientLight(0xbcd5ff,1.15))
visitor.traverse(o=>{if(o.isMesh)o.material=new T.MeshLambertMaterial({color:o.material.color})})
const sats=[]
for(let j=0;j<5;j++){
 const g=group(orbit);g.rotation.set(.25+j*.29,j*1.3,0,'YXZ')
 const R=1+(550+j*325)/RE;const route=ring(g,R,0x76caff,.39)
 for(let i=0;i<7;i++){
  const a=group(g);box(a,.033,.035,.034,0xffdc97,0,0,0);box(a,.116,.022,.008,0x69baff,0,0,0)
  a.scale.setScalar(6/1000/RE/.116);sats.push({a,route,R,offset:i*tau/7+j})
 }
}
const lunar=group(scene),sunBall=mesh(lunar,ball,0xffdd89)
const mU={mag:magnify,offset:{value:0},map:{value:null},light:{value:new V()},shade:{value:0}}
const moon=new T.Mesh(ball,new T.ShaderMaterial({uniforms:mU,vertexShader,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;varying vec3 n;
uniform sampler2D map;uniform vec3 light;uniform float shade,offset;
void main(){
 #include <logdepthbuf_fragment>
 vec3 a=texture2D(map,st).rgb;
 float d=dot(normalize(n),light);
 vec3 color=a*(.045+1.64*pow(max(0.,d),.46));
 gl_FragColor=vec4(mix(color,color*vec3(.46,.11,.055),shade*(1.-smoothstep(2.42,2.9,length(vec2(n.x,n.y+offset))))),1.);
}`}))
lunar.add(moon)
const path=ring(lunar,1,0x70dcff);path.rotation.x=pi/2
optical(sunBall.material);optical(sky.material);optical(starfield.material)
// Faint radial solar corona outside the photospheric limb.
const corona=mesh(lunar,new T.PlaneGeometry(4,4),0xfff7d9)
corona.material=new T.ShaderMaterial({uniforms:{mag:magnify},transparent:true,depthWrite:false,blending:T.AdditiveBlending,vertexShader,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;
void main(){
 #include <logdepthbuf_fragment>
 vec2 q=(st-.5)*4.;float f=length(q);
 float a=atan(q.y,q.x);
 gl_FragColor=vec4(1.,.94,.82,step(1.,f)*(.64+.12*sin(23.*a)+.08*cos(39.*a))*exp(-7.*(f-1.)));
}`})
corona.scale.setScalar(RS)
const targets=[]
function pin(color){
 const o=mesh(scene,new T.RingGeometry(.84,1,36),color)
 o.material.transparent=true;o.material.depthTest=false;o.renderOrder=5
 targets.push(o);return o
}
const ep=pin(0x77eaff),mp=pin(0xfff4b7),sp=pin(0xffbf46)
const northArrow=new T.ArrowHelper(new V(0,1,0),new V(),1,0x87ebff);scene.add(northArrow)
const marks=new T.BufferGeometry(),coords=new Float32Array(35*3)
marks.setAttribute('position',new T.BufferAttribute(coords,3))
const locators=new T.Points(marks,new T.PointsMaterial({color:0x7ee7ff,size:5,sizeAttenuation:false}))
locators.frustumCulled=false;scene.add(locators)
function mark(o,v){
 o.visible=layers.markers&&v.z<0;o.position.copy(v);o.scale.setScalar(-v.z*.013)
}
const dot=mesh(world,new T.SphereGeometry(.022,12,8),0xffab32)
dot.position.setFromSphericalCoords(1.012,50*rad,pi/2+116*rad)
// The close view keeps sunlight horizontal. The axial projection changes in this frame only.
const seasonArt=group(frame)
const latBand=group(axis)
const directRing=mesh(latBand,new T.TorusGeometry(1,.008,8,160),0xffcc4d)
directRing.rotation.x=pi/2
for(const sign of [-1,1]){
 const tropic=ring(latBand,1.005*Math.cos(rad*23.44),0xfff3d4,.52)
 tropic.position.y=sign*Math.sin(rad*23.44)
}
const polar=mesh(latBand,new T.CylinderGeometry(.008,.008,2.3,10),0xb5f8ff)
polar.material.transparent=true;polar.material.opacity=.77;polar.material.depthTest=false;polar.renderOrder=3
mesh(latBand,new T.ConeGeometry(.038,.09,16),0x94f4ff,0,1.18,0)
for(let i=-2;i<=2;i++){
 const y=i*.298, end=-Math.sqrt(1-y*y)-.07
 const arrow=new T.ArrowHelper(new V(1,0,0),new V(-1.87,y,0),end+1.87,0xffdc87,.078,.049)
 seasonArt.add(arrow)
}
function caption(parent,str,w,x,y,col){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112
 const g=canvas.getContext('2d');g.font='bold 70px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(str,256,56)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false}))
 sprite.position.set(x,y,0);sprite.scale.set(w,w*112/512,1);sprite.renderOrder=6;parent.add(sprite)
}
caption(seasonArt,'太阳光',.93,-1.54,.792,'#ffda87')
caption(seasonArt,'白昼',.92,-1.25,-.82,'#ffdf97')
caption(seasonArt,'黑夜',.92,1.25,-.82,'#a8caff')
caption(latBand,'北',.84,.145,1.14,'#a6f3ff')
// These three records keep their identities for the lifetime of the app.
// The selected lesson and expanded toolbar are UI hints, never simulation inputs.
const camera={focus:0,view:0,lens:1,year:false,nearby:false,section:2,zoom:1,pitch:0,yaw:0}
const baseLayers={night:true,heat:false,satellites:false,axis:false,field:false,wind:false,rays:false,clouds:true,heatKind:1,markers:true}
const layers={...baseLayers}
const motion={
 spinning:true,spinSpeed:1,angle:-3.36,orbiting:false,orbitSpeed:1,day:0,tilt:true,
 lunarKind:4,phase:0,stage:1,auto:false,timer:0,lunarSpeed:1,
 satelliteRunning:true,satelliteSpeed:1,orbitTime:0,turnLeft:0
}
const state={camera,layers,motion}
const layerKeys=['night','heat','satellites','axis','field','wind','rays','clouds']
const periods=[180,60,20,86400],years=[120,48,20,31556926],lunarSteps=[6,3,1.5],satPeriods=[180,60,20,tau*Math.sqrt(R0**3/398600.44)]
const earthView={focus:0,view:0,lens:1,year:false,nearby:false}
const lunarView={...earthView,focus:2}
const scenes={
 0:{camera:earthView,layers:{night:true},motion:{spinning:true}},
 1:{camera:earthView,layers:{heat:true},motion:{orbiting:true}},
 2:{camera:earthView,layers:{satellites:true,markers:true},motion:{satelliteRunning:true}},
 4:{camera:lunarView,motion:{lunarKind:4,phase:1}},
 5:{camera:lunarView,motion:{lunarKind:5,stage:1}},
 6:{camera:lunarView,motion:{lunarKind:6,stage:2}}
}
function applyPatch(patch){
 for(const key of ['camera','layers','motion']){
  if(patch[key])Object.assign(state[key],patch[key])
 }
}
let mode=-1,tab=-1,displayDay=-1
const turnDuration=16
function showDay(){
 if(motion.turnLeft){motion.turnLeft=0;return}
 Object.assign(motion,{spinning:false,orbiting:false,turnLeft:turnDuration})
}
function tickMotion(dt){
 if(motion.turnLeft&&motion.spinning)motion.turnLeft=0
 if(motion.turnLeft>0){
  const d=Math.min(dt,motion.turnLeft)
  motion.angle+=tau*d/turnDuration;motion.turnLeft-=d
  if(!motion.turnLeft)refresh()
 }else if(motion.spinning)motion.angle+=tau*dt/periods[motion.spinSpeed]
 if(motion.orbiting&&!(tab===1&&scrubbing()))motion.day=(motion.day+dt*365/years[motion.orbitSpeed])%365
 if(motion.satelliteRunning)motion.orbitTime=(motion.orbitTime-tau*dt/satPeriods[motion.satelliteSpeed])%tau
 if(motion.auto&&!(tab===2&&scrubbing())){
  motion.timer+=dt
  if(motion.timer>=lunarSteps[motion.lunarSpeed]){moveMoon(1);refresh()}
 }
 if(Math.floor(motion.day)!==displayDay)refresh()
}
function moveMoon(step){
 if(motion.lunarKind===4)motion.phase=(Math.floor(motion.phase)+step+8)%8
 else motion.stage=(motion.stage+step+5)%5
 motion.timer=0
}
function setDay(d){motion.day=T.MathUtils.clamp(d,0,364.9999)}
const names=['昼夜','四季','卫星轨道','天宫舷窗','月相','日食','月食']
const seasons=['春分','夏至','秋分','冬至'],phases=['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月']
// Day zero is January 1. Equal solar-longitude quarters anchored to typical civil dates.
const starts=[0,31,59,90,120,151,181,212,243,273,304,334,365]
const terms=[78,171,265,355]
const midpoints=starts.slice(0,12).map((d,i)=>(d+starts[i+1])/2)
function calendar(d){
 const month=starts.findLastIndex?starts.findLastIndex(v=>v<=d):starts.filter(v=>v<=d).length-1
 const index=terms.filter(t=>t<=d).length-1
 const a=index<0?terms[3]-365:terms[index],b=index===3?365+terms[0]:terms[index+1]
 const longitude=(index+(d-a)/(b-a))*pi/2
 const dec=motion.tilt?Math.asin(Math.sin(rad*23.44)*Math.sin(longitude)):0
 const m=midpoints.filter(v=>v<=d).length-1
 const start=m<0?midpoints[11]-365:midpoints[m],end=m===11?365+midpoints[0]:midpoints[m+1]
 return {month,date:Math.floor(d)-starts[month]+1,longitude,dec,climateMonth:m+(d-start)/(end-start)+12}
}
const board=$('board'),ctx=board.getContext('2d')
let texture,W=1440,H=900,actions=[],slide=null,hover=''
const panel=mesh(scene,new T.PlaneGeometry(2.32,1.45),0xffffff)
panel.material.transparent=true;panel.material.depthTest=false;panel.material.depthWrite=false;panel.renderOrder=100
panel.visible=false;panel.position.set(0,0,-1.45)
const cyan='#c6ffdb',white='#fafbf9',muted='#c8d0d2'
let flight=null,clock=0
const levels=['银河系','太阳系','地球']
const cams=['默认视角','空间站视角','地球望月']
const layerNames=['昼夜','热力图','卫星','地轴','地磁场','太阳风','太阳光线','云层']
const lessons=[0,1,2,4,5,6]
const icons={
 globe:'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M2 12h20M12 2c-7 6-7 14 0 20c7-6 7-14 0-20',
 station:'M1 7h6v10H1zM17 7h6v10h-6zM7 12h10M10 5h4v14h-4zM1 12h6M17 12h6',
 sight:'M2 19Q12 13 22 19M4 22Q12 17 20 22M15 2a6 6 0 1 0 6 8a6 6 0 0 1-6-8',
 day:'M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20M12 2v20M12 6h4M12 10h6M12 14h6M12 18h4',
 temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 10v8M18 6h3M18 10h2',
 sat:'M3 14c6 11 19 4 18-3S8 1 4 6S2 19 10 20M5 18L19 5M11 10l3 3M5 14l5 5M14 5l5 5',
 axis:'M16 1L8 23M4 9l16 6M12 4a8 8 0 1 0 .1 0',
 field:'M12 7c-12-14-14 23 0 10C26 30 24-7 12 7zM12 7v10M12 8c-7-6-7 14 0 8c7 6 7-14 0-8',
 wind:'M2 8h12a3 3 0 1 0-3-3M2 12h18a2 2 0 1 0-2-2M3 16h11a3 3 0 1 1-3 3',
 rays:'M2 5h18l-3-3M2 12h20l-3-3M2 19h18l-3-3',
 cloud:'M6 18a4 4 0 0 1-1-8a7 7 0 0 1 13-1a4.5 4.5 0 0 1 0 9Z',
 seasons:'M12 2v20M2 12h20M5 5l14 14M19 5L5 19M12 7a5 5 0 1 0 .1 0',
 moon:'M14 2a10 10 0 1 0 8 13A10 10 0 0 1 14 2z',
 solar:'M12 5a7 7 0 1 0 .1 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.5 1.5M18 18l2 2M20 4l-2 2M6 18l-2 2',
 lunar:'M12 3a9 9 0 1 0 .1 0M7 5a8 8 0 0 1 0 14M2 12h5M5 9h3M5 15h3',
 vr:'M4 5h16q2 0 2 2v10q0 2-2 2h-4l-4-4-4 4H4q-2 0-2-2V7q0-2 2-2M7 10a1 1 0 1 0 .1 0M17 10a1 1 0 1 0 .1 0',
 reset:'M5 7a9 9 0 1 1-1 9M5 2v6h6'
}
function icon(name,x,y,s=22,c=cyan){
 ctx.save();ctx.translate(x-s/2,y-s/2);ctx.scale(s/24,s/24);ctx.strokeStyle=c;ctx.lineWidth=1.65;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(new Path2D(icons[name]));ctx.restore()
}
function rect(x,y,w,h,c,r=12,stroke){
 ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)
 ctx.fillStyle=c;ctx.fill()
 if(stroke){ctx.lineWidth=1;ctx.strokeStyle=stroke;ctx.stroke()}
}
function label(str,x,y,size=18,color=white,align='center',weight=500){
 ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y)
}
// The backdrop contains only world objects. It never samples the interface itself.
// Share a small cyclopean capture between the two eyes and reproject each eye's rays.
const frosted=group(scene),panes=[],glassQuad=new T.PlaneGeometry(1,1)
const envScene=new T.Scene(),envCamera=new T.PerspectiveCamera(48,1,.025,2e9)
envScene.background=scene.background
const backdrop=new T.WebGLRenderTarget(288,180,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const proxies=[sky,starfield,globe,haze,moon,sunBall].map(source=>{
 const copy=source.isPoints?new T.Points(source.geometry,source.material):new T.Mesh(source.geometry,source.material)
 copy.matrixAutoUpdate=false;envScene.add(copy)
 return {source,copy}
})
const lightDir=new V(-1,0,0),panelEye=new V(),invFrame=new T.Quaternion(),invMat=new T.Matrix4()
const glassCommon={
 backgroundMap:{value:backdrop.texture},illumination:{value:lightDir},eyeOffset:{value:panelEye},
 immersive:{value:false},screenSize:{value:new T.Vector2()},screenAspect:{value:1.6}
}
let paneCount=0,lastCapture=-1,dirtyGlass=true
const paneVertex=`
 uniform bool immersive;
 uniform vec4 bounds;
 uniform vec2 screenSize;
 varying vec2 at;
 varying vec2 screenUV;
 varying vec3 eyeRay;
 void main(){
  at=uv;
  screenUV=(bounds.xy+uv*bounds.zw)/screenSize;
  vec4 world=modelMatrix*vec4(position,1.);
  eyeRay=world.xyz-cameraPosition;
  gl_Position=immersive?projectionMatrix*viewMatrix*world:vec4(screenUV*2.-1.,0.,1.);
 }`
const paneFragment=`
 uniform sampler2D backgroundMap;
 uniform vec3 illumination,eyeOffset;
 uniform vec4 bounds;
 uniform vec2 screenSize;
 uniform float curvature,screenAspect;
 uniform bool immersive;
 uniform mat3 inversePanel;
 varying vec2 at,screenUV;
 varying vec3 eyeRay;
 void main(){
  vec2 dim=bounds.zw;
  vec2 p=(at-.5)*dim;
  vec2 b=dim*.5-vec2(curvature+2.);
  vec2 d=abs(p)-b;
  float edge=length(max(d,0.))+min(max(d.x,d.y),0.)-curvature;
  float aa=max(.65,.68*fwidth(edge));
  float alpha=1.-smoothstep(-aa,aa,edge);
  if(alpha<.001)discard;
  vec2 n=normalize(max(d,0.)*sign(p)+vec2(.00001));
  vec2 pUV=screenUV;
  if(immersive){
   vec3 v=inversePanel*eyeRay;
   pUV=.5+v.xy/(vec2(1.6,1.)*max(-v.z,.02));
  }
  // Diffuse, bevel and rim share one light vector in the plane's own basis.
  vec2 center=(bounds.xy+.5*dim)/screenSize-.5;
  vec2 lateral=illumination.xy+min(illumination.z,0.)*center*vec2(screenAspect,1.)*.84;
  lateral+=eyeOffset.xy*.13;
  vec2 L=normalize(lateral+vec2(-.0001,.0002));
  float inc=clamp(.20+.80*length(lateral),.0,1.);
  float grad=clamp(.5+dot(p,L)/max(dot(dim,abs(L)),1.),0.,1.);
  float pool=smoothstep(.04,1.,grad)*inc;
  // A broad reflected streak crosses the face and continues through the rim.
  vec2 across=vec2(-L.y,L.x);
  float glint=exp(-12.*pow(abs(dot(screenUV-.5,across)-.23*illumination.z),2.));
  float beam=glint*pool;
  float facing=clamp(dot(n,L),0.,1.);
  float edgeLift=exp(min(0.,edge)*.12);
  vec2 refractUV=pUV-n*(edgeLift*3.)/screenSize;
  vec2 blur=vec2(11.)/screenSize;
  vec3 skyColor=texture2D(backgroundMap,refractUV).rgb*.2;
  for(int i=0;i<8;i++){
   float a=float(i)*2.399963;
   vec2 q=vec2(cos(a),sin(a))*sqrt(float(i)+1.)*.53;
   skyColor+=texture2D(backgroundMap,refractUV+q*blur).rgb*.10;
  }
  float lum=dot(skyColor,vec3(.2126,.7152,.0722));
  vec3 base=vec3(.065,.077,.096)+mix(skyColor,vec3(lum),.28)*.51/(1.+lum*1.24);
  vec3 tint=vec3(.96,.99,1.);
  base+=tint*(.014+.063*pool+.026*grad)+vec3(1.,.985,.93)*beam*.058;
  base+=vec3(1.,.972,.89)*edgeLift*(.016+.067*pow(facing,3.)*inc);
  float grain=fract(52.982*fract(dot(floor(screenUV*screenSize*1.2),vec2(.06711,.00584))));
  base+=(grain-.5)*.012;
  float line=1.-smoothstep(.29,.69+aa,abs(edge+.76));
  float rim=.095+.17*pool+.32*pow(facing,4.)*inc+.04*grad+.26*beam;
  base=mix(base,tint,clamp(line*rim,0.,.84));
  gl_FragColor=vec4(base,alpha*.982);
 }`
function glass(x,y,w,h,radius=18){
 let o=panes[paneCount]
 if(!o){
  const mat=new T.ShaderMaterial({
   uniforms:{...glassCommon,bounds:{value:new T.Vector4()},curvature:{value:0},inversePanel:{value:new T.Matrix3()}},
   vertexShader:paneVertex,fragmentShader:paneFragment,transparent:true,depthWrite:false,depthTest:false
  })
  o=new T.Mesh(glassQuad,mat);o.frustumCulled=false;o.renderOrder=90
  panes.push(o);frosted.add(o)
 }
 paneCount++
 const u=o.material.uniforms
 u.bounds.value.set(x-2,H-y-h-2,w+4,h+4);u.curvature.value=Math.min(radius,h/2)
 o.position.set(((x+w/2)/W-.5)*2.32,(.5-(y+h/2)/H)*1.45,0)
 o.scale.set((w+4)/W*2.32,(h+4)/H*1.45,1)
 o.visible=true
}
function illuminate(t,xr){
 glassCommon.immersive.value=xr
 glassCommon.screenSize.value.set(W,H);glassCommon.screenAspect.value=W/H
 frosted.position.copy(panel.position);frosted.quaternion.copy(panel.quaternion)
 invFrame.copy(xr?panel.quaternion:cam.quaternion).invert()
 lightDir.copy(U.sun.value)
 if(lunar.visible&&sunBall.visible&&!flight)lightDir.copy(sunBall.position).normalize()
 lightDir.applyQuaternion(invFrame).normalize()
 if(xr){
  panelEye.copy(r.xr.getCamera().position).sub(panel.position).applyQuaternion(invFrame)
 }else panelEye.set(0,0,0)
 invMat.makeRotationFromQuaternion(invFrame)
 for(let i=0;i<paneCount;i++)panes[i].material.uniforms.inversePanel.value.setFromMatrix4(invMat)
 if(!dirtyGlass&&t>=lastCapture&&t-lastCapture<(flight?42:xr?105:72))return
 dirtyGlass=false;lastCapture=t
 if(xr){
  envCamera.position.copy(r.xr.getCamera().position);envCamera.quaternion.copy(panel.quaternion)
  envCamera.fov=53.130102;envCamera.aspect=1.6
 }else{
  envCamera.position.copy(cam.position);envCamera.quaternion.copy(cam.quaternion)
  envCamera.fov=cam.fov;envCamera.aspect=cam.aspect
 }
 envCamera.updateProjectionMatrix()
 for(const {source,copy} of proxies){
  let visible=true
  for(let p=source;p;p=p.parent)if(!p.visible){visible=false;break}
  copy.visible=visible
  if(visible){source.updateWorldMatrix(true,false);copy.matrix.copy(source.matrixWorld);copy.matrixWorldNeedsUpdate=true}
 }
 const wasXR=r.xr.enabled,old=r.getRenderTarget()
 try{
  r.xr.enabled=false;r.setRenderTarget(backdrop);r.render(envScene,envCamera)
 }finally{
  r.setRenderTarget(old);r.xr.enabled=wasXR
 }
}
function zone(id,x,y,w,h,fn){actions.push({id,x,y,w,h,fn})}
function row(items,y,h=44,width=842){
 const w=width/items.length,x=(W-width)/2
 items.forEach(([name,fn,on],i)=>{
  const id='ctrl'+i,l=x+i*w
  pill(id,l+3,y,w-6,h,on)
  label(name,l+w/2,y+h/2,Math.min(18,(w-14)/Math.max(1,name.length)),on?ink:white)
  zone(id,l+2,y,w-4,h,fn)
 })
}
function breadcrumb(){
 const {section}=camera
 const x=38
 ctx.save();ctx.translate(x+20,45);ctx.strokeStyle=cyan;ctx.lineWidth=1.6
 for(const [a,b,t] of [[13,13,0],[21,6,-.56]]){ctx.beginPath();ctx.ellipse(0,0,a,b,t,0,tau);ctx.stroke()}
 ctx.beginPath();ctx.arc(10,-13,2,0,tau);ctx.fillStyle=cyan;ctx.fill();ctx.restore()
 label('星野',x+54,45,21,white,'left',700)
 ctx.save();ctx.font='13px monospace';ctx.fillStyle=muted;ctx.textBaseline='middle'
 Array.from('ORBITAL ATLAS').forEach((ch,i)=>ctx.fillText(ch,x+111+9*i,45));ctx.restore()
 let cursor=x
 levels.slice(0,section+1).forEach((name,i)=>{
  const id='level'+i,w=name.length*18
  label(name,cursor,90,18,i===section||hover===id?cyan:muted,'left')
  zone(id,cursor-6,70,w+14,40,()=>navigate(i))
  cursor+=w+20
  if(i<section){label('›',cursor,90,22,'#ffffff89');cursor+=20}
 })
 if(!r.xr.isPresenting){
  rect(W-146,25,116,40,hover==='vr'?'#e5ffeb':'#f5f4ee',20,'#ffffff9c')
  icon('vr',W-122,45,20,ink);label('进入 VR',W-77,45,16,ink,'center',650)
  zone('vr',W-148,21,120,48,enterVR)
 }
}
const ink='#18231e'
function pill(id,x,y,w,h,on,rounded=h/2){
 const hot=hover===id
 if(!on&&!hot)return
 rect(x,y,w,h,on?(hot?'rgba(244,255,248,.97)':'rgba(223,247,232,.92)'):'rgba(255,255,255,.112)',rounded,on?'#f1fff4a8':'#ffffff3d')
}
function divider(x,y,w){
 const g=ctx.createLinearGradient(x,y,x+w,y)
 g.addColorStop(0,'#ffffff00');g.addColorStop(.48,'#ffffff36');g.addColorStop(1,'#ffffff00')
 rect(x,y,w,1,g,0)
}
function tool(id,x,y,w,h,text,fn,on=false,size=16){
 pill(id,x+1,y+2,w-2,h-4,on)
 label(text,x+w/2,y+h/2,size,on?ink:white,'center',on?580:400)
 zone(id,x,y,w,h,fn)
}
function sidebars(){
 const x=26,y=H/2-119,w=158
 glass(x,y,w,238,23)
 label('视角',x+20,y+23,15,muted,'left',550)
 cams.forEach((name,i)=>{
  const id='camera'+i,top=y+40+i*39,active=i===camera.focus&&!camera.year&&!camera.view&&!camera.nearby
  pill(id,x+9,top+2,w-18,35,active)
  icon(['globe','station','sight'][i],x+30,top+19.5,19,active?ink:muted)
  label(name,x+49,top+19.5,16,active?ink:white,'left',active?580:400)
  zone(id,x+5,top,w-10,39,()=>cameraChoice(i))
 })
 divider(x+8,y+160,w-16)
 if(camera.focus===2){
  tool('pair',x+8,y+165,70,32,'地月',()=>setCamera({view:camera.view===1?0:1}),camera.view===1,15)
  tool('system',x+80,y+165,70,32,'日地',()=>setCamera({view:camera.view===2?0:2}),camera.view===2,15)
  tool('lens',x+8,y+197,142,34,'望远镜   '+camera.lens+'×',()=>setCamera({view:0,lens:camera.lens===1?10:camera.lens===10?50:1}),!camera.view&&camera.lens!==1,15)
 }else{
  tool('yearView',x+9,y+164,140,34,camera.year?'返回近景':'公转全景',()=>setCamera({year:!camera.year,nearby:false}),camera.year,15)
  tool('closeup',x+9,y+198,140,34,camera.nearby?'退出近景':'飞近天宫',()=>setCamera({nearby:!camera.nearby,year:false}),camera.nearby,15)
 }
 const width=144,left=W-26-width,top=H/2-186
 glass(left,top,width,372,24)
 label('图层',left+19,top+23,15,muted,'left',550)
 icon('reset',left+width-26,top+23,16,hover==='clear'?white:muted)
 zone('clear',left+width-49,top+3,43,38,()=>Object.assign(layers,baseLayers))
 layerNames.forEach((name,i)=>{
  const id='layer'+i,on=layers[layerKeys[i]],y=top+43+i*35
  pill(id,left+9,y+2,width-18,31,on)
  icon(['day','temp','sat','axis','field','wind','rays','cloud'][i],left+30,y+17.5,18,on?ink:muted)
  label(name,left+49,y+17.5,16,on?ink:white,'left',on?580:400)
  zone(id,left+5,y,width-10,35,()=>flipLayer(i))
 })
 divider(left+8,top+325,width-16)
 tool('heatKind',left+9,top+331,61,34,layers.heatKind===1?'气温':'光照',()=>{layers.heatKind=3-layers.heatKind},layers.heat,15)
 tool('markers',left+73,top+331,62,34,'标记',()=>layers.markers=!layers.markers,layers.markers,15)
}
function motionBar(){
 const m=motion,{month,date,dec}=calendar(m.day),deg=dec/rad
 const baseX=W/2-347,y=H-78,rate=['慢','标准','快','实时']
 const lunarTags=m.lunarKind===4?phases:m.lunarKind===5?['食前','日偏食','日全食','日偏食','食后']:['食前','月偏食','月全食','月偏食','食后']
 const event=lunarTags[m.lunarKind===4?Math.round(m.phase)%8:m.stage]
 const info=[
  ['自转','spinning','spinSpeed',m.turnLeft?'一天':rate[m.spinSpeed]],
  ['公转','orbiting','orbitSpeed',(month+1)+'月'+date+'日'],
  ['地月','auto','lunarSpeed',event],
  ['卫星','satelliteRunning','satelliteSpeed',rate[m.satelliteSpeed]]
 ]
 glass(baseX,y,694,56,28)
 info.forEach(([name,key,speed,value],i)=>{
  const l=baseX+9+i*169,open=tab===i,id='motion'+i
  if(open||hover===id)rect(l+2,y+7,165,42,open?'#ffffff1f':'#ffffff12',21,'#ffffff25')
  const run=m[key]||i===0&&m.turnLeft>0
  const fg=run?cyan:white
  rect(l+9,y+13,30,30,run?'#bff6d02b':'#ffffff12',15,hover==='run'+i?'#ffffffcc':run?'#bdffd64a':'#ffffff36')
  if(run){for(const off of [19,26])rect(l+off,y+22,3,12,fg,1)}
  else {ctx.fillStyle=fg;ctx.beginPath();ctx.moveTo(l+20,y+22);ctx.lineTo(l+30,y+28);ctx.lineTo(l+20,y+34);ctx.fill()}
  zone('run'+i,l,y+4,46,48,()=>{
   if(i===0&&m.turnLeft&&!m.spinning){m.turnLeft=0;return}
   m[key]=!m[key]
  })
  label(name,l+48,y+28,16,white,'left',550)
  label(value,l+115,y+28,15,open?cyan:muted)
  ctx.beginPath();ctx.moveTo(l+148,y+(open?26:30));ctx.lineTo(l+152,y+(open?30:26));ctx.lineTo(l+156,y+(open?26:30));ctx.lineWidth=1.35;ctx.strokeStyle=muted;ctx.stroke()
  zone(id,l+46,y+4,122,48,()=>tab=open?-1:i)
  if(i<3)rect(l+168.5,y+18,1,20,'#ffffff22',0)
 })
 if(tab<0)return
 const x=W/2-427,[name,key,speed]=info[tab]
 const rates=[['180 秒','60 秒','20 秒','实时'],['120 秒','48 秒','20 秒','实时'],['6 秒','3 秒','1.5 秒'],['180 秒','60 秒','20 秒','实时']][tab]
 const height=tab===1?137:tab===2?(m.lunarKind===4?145:103):64
 const start=y-height-10
 glass(x,start,854,height,24)
 function speeds(l,t,width){
  rates.forEach((v,i)=>tool('rate'+i,l+width*i,t,width-5,36,v,()=>m[speed]=i,m[speed]===i,16))
 }
 if(tab===1){
  const direct=Math.abs(deg)<.05?'赤道':(deg>0?'北纬 ':'南纬 ')+Math.abs(deg).toFixed(1)+'°'
  const hours=24*Math.acos(-Math.tan(40*rad)*Math.tan(dec))/pi
  label('直射 '+direct+'　北纬 40° 昼长 '+hours.toFixed(1)+' h　正午 '+(50+deg).toFixed(1)+'°',x+20,start+25,16,white,'left')
  speeds(x+496,start+7,87)
  slide={x:x+26,w:802,y:start+47}
  rect(slide.x,start+54,802,5,'#ffffff35',3)
  rect(slide.x,start+54,Math.max(1,802*m.day/365),5,cyan,3)
  starts.forEach((d,i)=>{
   const px=slide.x+802*d/365
   rect(px-1,start+50,2,12,'#e2eae4',1)
   if(i<12)label((i+1)+'月',px+33,start+73,14,i===month?'#ffdc91':muted)
  })
  for(const d of terms)rect(slide.x+802*d/365-2,start+50,4,12,'#ffc868',2)
  rect(slide.x+802*m.day/365-9,start+47,18,18,'#ffd679',9)
  seasons.forEach((n,i)=>tool('term'+i,x+16+i*120,start+89,113,38,n,()=>setDay(terms[i]),Math.floor(m.day)===terms[i]))
  tool('oneDay',x+496,start+89,159,38,m.turnLeft?'停止演示':'固定日期转一天',showDay,!!m.turnLeft,16)
  tool('tilt',x+662,start+89,176,38,m.tilt?'地轴倾角 23.44°':'地轴直立 0°',()=>m.tilt=!m.tilt,m.tilt)
 }else if(tab===2){
  ;[4,5,6].forEach((v,i)=>tool('kind'+v,x+15+i*107,start+9,100,36,names[v],()=>{m.lunarKind=v;m.timer=0},m.lunarKind===v))
  label('每步',x+486,start+27,16,muted)
  speeds(x+532,start+9,102)
  if(m.lunarKind===4){
   slide={x:x+164,y:start+50,w:652,moon:true}
   label('月球轨道角 '+Math.round(m.phase*45)+'°',x+82,start+68,16,cyan)
   rect(slide.x,start+65,slide.w,6,'#ffffff35',3)
   rect(slide.x,start+65,Math.max(1,slide.w*m.phase/8),6,cyan,3)
   for(let i=0;i<=8;i++)rect(slide.x+i*slide.w/8-1,start+61,2,14,muted,1)
   rect(slide.x+slide.w*m.phase/8-9,start+59,18,18,'#ffd679',9)
  }
  const n=lunarTags.length,w=824/n
  lunarTags.forEach((tag,i)=>tool('phase'+i,x+16+i*w,start+(m.lunarKind===4?95:55),w-6,38,tag,()=>{
   if(m.lunarKind===4)m.phase=i;else m.stage=i
   m.timer=0
  },i===(m.lunarKind===4?Math.round(m.phase)%8:m.stage),16))
 }else{
  label(tab===0?'地球自转周期':'天宫绕地周期',x+24,start+32,18,white,'left')
  speeds(x+210,start+14,156)
 }
}
function lessonBar(){
 const widths=[86,86,116,86,86,86]
 const w=widths.reduce((sum,n)=>sum+n,0)+14,x=(W-w)/2,y=20
 glass(x,y,w,48,24)
 let l=x+7
 lessons.forEach((i,j)=>{
  const id='lesson'+i,left=l,width=widths[j],active=i===mode
  pill(id,left+1,y+6,width-2,36,active)
  icon(['day','seasons','sat','moon','solar','lunar'][j],left+21,y+24,18,active?ink:muted)
  label(names[i],left+width/2+11,y+24,16,active?ink:white,'center',active?580:430)
  zone(id,left,y-1,width,50,()=>choose(i))
  l+=width
 })
}
function legend(){
 const x=W-170,y=H/2+195
 glass(x,y,144,47,18)
 const g=ctx.createLinearGradient(x+12,0,x+132,0)
 ;['#203766','#267fc2','#72d5eb','#a0e1f9','#67cfa8','#ffc34c','#e2472a'].forEach((c,i)=>g.addColorStop(i/6,c))
 rect(x+12,y+10,120,6,g,3)
 label('−30°',x+11,y+30,14,white,'left');label('0°',x+72,y+30,14);label('30°C',x+132,y+30,14,white,'right')
}
function refresh(){
 paneCount=0;panes.forEach(o=>o.visible=false)
 actions=[];slide=null;displayDay=Math.floor(motion.day)
 ctx.clearRect(0,0,W,H)
 breadcrumb()
 if(camera.section!==2){
  const solar=camera.section===1
  label(solar?'太阳系  ·  地球公转轨道':'银河系  ·  星空全景',W/2,55,20)
  glass(W/2-210,H-96,420,72)
  row([[solar?'返回银河系':'进入太阳系',()=>navigate(solar?0:1)],['返回地球',()=>navigate(2),true]],H-83,46,396)
 }else{
  sidebars();motionBar();lessonBar()
  if(layers.heat&&layers.heatKind===1)legend()
 }
 texture.needsUpdate=true
}
function layout(){
 dirtyGlass=true
 const xr=r.xr.isPresenting
 W=xr?1440:Math.max(1440,Math.round(900*innerWidth/innerHeight))
 H=xr?900:Math.round(W*innerHeight/innerWidth)
 if(texture)texture.dispose()
 const scale=xr?1.25:Math.min(1.6,Math.max(1,devicePixelRatio*innerWidth/W))
 board.width=Math.round(W*scale);board.height=Math.round(H*scale)
 ctx.setTransform(board.width/W,0,0,board.height/H,0,0)
 texture=new T.CanvasTexture(board);texture.colorSpace=T.SRGBColorSpace
 texture.minFilter=T.LinearFilter;texture.generateMipmaps=false
 panel.material.map=texture;panel.material.needsUpdate=true
 refresh()
}
function seek(x){
 if(!slide)return
 if(slide.moon){
  const next=T.MathUtils.clamp((x-slide.x)/slide.w*8,0,7.9999)
  if(Math.round(next*45)!==Math.round(motion.phase*45)){motion.phase=next;motion.timer=0;refresh()}
  return
 }
 setDay((x-slide.x)/slide.w*365)
 if(displayDay!==Math.floor(motion.day))refresh()
}
function target(x,y){return actions.find(a=>x>=a.x&&x<a.x+a.w&&y>=a.y&&y<a.y+a.h)}
function hit(x,y){
 if(slide&&x>=slide.x-20&&x<=slide.x+slide.w+20&&y>=slide.y&&y<=slide.y+38){seek(x);refresh();return 'slide'}
 const a=target(x,y)
 if(a){a.fn();refresh();return 'button'}
 return ''
}
function pixel(e){return [e.clientX*W/innerWidth,e.clientY*H/innerHeight]}
function flipLayer(i){
 const key=layerKeys[i]
 layers[key]=!layers[key]
}
function choose(i){
 const patch=scenes[i]
 if(!patch)return
 transition(()=>applyPatch(patch))
 mode=i
 tab=i===0?0:i===1?1:i===2?3:2
 refresh()
}
function setCamera(changes){
 transition(()=>Object.assign(camera,changes))
}
function cameraChoice(i){setCamera({...earthView,focus:i})}
function navigate(i){setCamera({section:i})}
function pose(){
 return {p:frame.position.clone(),f:frame.quaternion.clone(),a:axis.quaternion.clone(),g:world.quaternion.clone(),s:U.sun.value.clone(),sky:sky.quaternion.clone()}
}
function remote(){return !!(camera.year||camera.view||camera.focus===2&&camera.lens>1||camera.section!==2)}
const veil=mesh(scene,ball,0x02050c)
veil.scale.setScalar(10);veil.renderOrder=80;veil.material.side=T.BackSide
veil.material.transparent=true;veil.material.depthTest=veil.material.depthWrite=false;veil.visible=false
function transition(change){
 const start=pose(),old=camera.focus,was=remote(),wasNear=camera.nearby
 change()
 if(!ready||!start.p.length())return
 const jump=was||remote()
 flight={start,time:0,duration:jump?.76:old!==camera.focus||camera.nearby!==wasNear?2.25:1.08,jump,old}
}
function animateCamera(dt){
 const {focus}=camera
 veil.visible=false
 if(!flight)return
 const f=flight
 f.time+=dt
 const u=Math.min(1,f.time/f.duration),k=u*u*u*(10+u*(-15+6*u))
 if(u>=1){flight=null;return}
 if(f.jump){
  veil.visible=true;veil.material.opacity=1-k
  return
 }
 const a=f.start,p=frame.position,dist=Math.exp(T.MathUtils.lerp(Math.log(a.p.length()),Math.log(p.length()),k))
 // Interpolate the viewing elevation independently of altitude so the eye never crosses the crust.
 const down=T.MathUtils.lerp(Math.atan2(-a.p.y,-a.p.z),Math.atan2(-p.y,-p.z),k)
 p.set(0,-Math.sin(down),-Math.cos(down)).multiplyScalar(dist)
 frame.quaternion.slerpQuaternions(a.f,frame.quaternion.clone(),k)
 axis.quaternion.slerpQuaternions(a.a,axis.quaternion.clone(),k)
 world.quaternion.slerpQuaternions(a.g,world.quaternion.clone(),k)
 sky.quaternion.slerpQuaternions(a.sky,sky.quaternion.clone(),k)
 starfield.quaternion.copy(sky.quaternion)
 const end=U.sun.value.clone().normalize()
 const q=new T.Quaternion().setFromUnitVectors(a.s.clone().normalize(),end)
 U.sun.value.copy(a.s).applyQuaternion(new T.Quaternion().slerp(q,k)).normalize()
 if(focus===2){
  U.horizonLight.value*=k
  const lift=(1-k)*1.55
  lunar.rotation.x=lift
  for(const mark of [mp,sp])mark.position.applyAxisAngle(new V(1,0,0),lift)
  if(u<.35){lunar.visible=false;mp.visible=sp.visible=false}
 }
 if(focus===1&&u<.7)visitor.visible=false
 if(layers.satellites&&focus===0)sp.visible=false
}
// A centred, tilted dipole in the rotating terrestrial frame.
const magnetic=group(world)
magnetic.rotation.x=.16
const fieldPoints=[]
for(const L of [1.28,1.64,2.12]){
 const max=Math.acos(Math.sqrt(1/L))
 for(let i=0;i<10;i++){
  const a=i*tau/10
  for(let j=0;j<56;j++)for(const n of [j,j+1]){
   const lat=(2*n/56-1)*max,radius=L*Math.cos(lat)**2
   fieldPoints.push(radius*Math.cos(lat)*Math.cos(a),radius*Math.sin(lat),radius*Math.cos(lat)*Math.sin(a))
  }
 }
}
const fieldGeo=new T.BufferGeometry()
fieldGeo.setAttribute('position',new T.Float32BufferAttribute(fieldPoints,3))
magnetic.add(new T.LineSegments(fieldGeo,new T.LineBasicMaterial({color:0x65ffe1,transparent:true,opacity:.54})))
const wind=group(frame),windPoints=[],windData=[]
for(let i=0;i<460;i++){
 const a=i*2.39996,radius=.15+1.72*Math.sqrt(i/460)
 windData.push([Math.random(),Math.sin(a),Math.cos(a),radius])
 windPoints.push(0,0,0,0,0,0)
}
const windGeo=new T.BufferGeometry(),windAttr=new T.Float32BufferAttribute(windPoints,3)
windGeo.setAttribute('position',windAttr)
const streams=new T.LineSegments(windGeo,new T.LineBasicMaterial({color:0xffc36e,transparent:true,opacity:.76}))
streams.frustumCulled=false;wind.add(streams)
function syncLayers(dt){
 const {focus,section}=camera
 const surface=frame.visible&&section===2&&!camera.year&&!camera.view
 const {dec,climateMonth}=calendar(motion.day)
 U.closeView.value=+(focus!==0||camera.nearby);U.nightOn.value=+layers.night;U.cloudsOn.value=+layers.clouds
 U.heat.value=layers.heat?layers.heatKind:0;U.climateMonth.value=climateMonth;U.decl.value=dec
 lines.visible=surface&&layers.axis
 directRing.position.y=Math.sin(dec)*1.012;directRing.scale.setScalar(Math.cos(dec)*1.012)
 latBand.visible=surface&&focus===0&&!camera.nearby&&(layers.axis||layers.heat)
 directRing.visible=latBand.children[1].visible=latBand.children[2].visible=layers.heat
 polar.visible=latBand.children[4].visible=latBand.children[5].visible=layers.axis&&focus===0
 seasonArt.children[6].visible=seasonArt.children[7].visible=layers.night&&focus===0
 seasonArt.children[5].visible=focus===0
 seasonArt.visible=surface&&layers.rays
 magnetic.visible=surface&&layers.field;wind.visible=surface&&layers.wind
 orbit.visible=surface&&layers.satellites;locators.visible=orbit.visible&&layers.markers
 if(orbit.visible)updateSatellites()
 // The annotation geometry follows the Sun. Turning on rays never moves the Sun or camera.
 const worldSun=U.sun.value.clone().applyQuaternion(frame.quaternion.clone().invert()).normalize()
 if(focus===0&&!camera.nearby)seasonArt.rotation.set(-.39-camera.pitch,0,0)
 else seasonArt.quaternion.setFromUnitVectors(new V(-1,0,0),worldSun)
 wind.quaternion.copy(seasonArt.quaternion)
 if(wind.visible){
  clock+=dt*.205
  let j=0
  for(const [t,sy,cz,h] of windData){
   const x=((t+clock)%1)*5.4-2.7
   for(const dx of [0,.066]){
    const x1=x+dx
    const r=Math.max(h,(layers.field?1.35:1.04)*Math.exp(-.5*Math.min(0,x1)**2))
    windAttr.setXYZ(j++,x1,sy*r,cz*r)
   }
  }
  windAttr.needsUpdate=true
 }
 if(section===0){
  lunar.visible=frame.visible=northArrow.visible=ep.visible=false
  sky.rotation.set(camera.pitch,camera.yaw,.48);starfield.quaternion.copy(sky.quaternion)
 }
}
// Direction cues remain readable when an entire axis or incoming ray is outside a low orbit camera.
const cueGroup=group(scene)
const poleCue=new T.ArrowHelper(new V(0,1,0),new V(-.31,.105,-1),.085,0x7eeeff,.022,.014)
const sunCue=new T.ArrowHelper(new V(1,0,0),new V(.31,.105,-1),.085,0xffd578,.022,.014)
cueGroup.add(poleCue,sunCue)
function cue(ar,v,enabled){
 ar.visible=enabled
 v.z=0
 if(v.lengthSq()<.0001)v.x=1
 ar.setDirection(v.normalize())
}
function indicators(){
 cueGroup.visible=frame.visible&&camera.section===2&&!camera.year&&!camera.view&&(camera.nearby||camera.focus!==0)
 if(!cueGroup.visible)return
 const n=new V(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion)
 cue(poleCue,n,layers.axis)
 cue(sunCue,U.sun.value.clone().negate(),layers.rays)
}
const glow=mesh(lunar,new T.PlaneGeometry(1,1),0xffffff)
glow.material=new T.ShaderMaterial({uniforms:{mag:{value:1}},vertexShader,depthWrite:false,transparent:true,blending:T.AdditiveBlending,fragmentShader:`
#include <logdepthbuf_pars_fragment>
varying vec2 st;
void main(){
 #include <logdepthbuf_fragment>
 vec2 q=st-.5;
 float r=length(q),a=atan(q.y,q.x);
 float rays=pow(abs(cos(4.*a+.75)),68.)*.53+pow(abs(cos(6.*a)),48.)*.17;
 float f=(exp(-19.*r)*.78+exp(-7.*r)*.28+rays*exp(-8.*r))*(1.-smoothstep(.31,.5,r));
 gl_FragColor=vec4(mix(vec3(1.,.96,.91),vec3(.44,.54,1.),smoothstep(.01,.17,r)),f);
}`})
function horizon(){
 const {lunarKind:mode,phase,stage}=motion
 const down=Math.asin(RE/(RE+650))+.093
 frame.position.set(0,-Math.sin(down),-Math.cos(down)).multiplyScalar(RE+650)
 frame.scale.setScalar(RE);frame.rotation.set(-down+.11,0,0);axis.rotation.z=0
 world.rotation.y=motion.angle+camera.yaw-1.14
 U.sun.value.copy(sunBall.position).sub(frame.position).normalize()
 // Retain the solar declination when changing the direction of observation.
 const noon=U.sun.value,normal=new V(0,1,0)
 normal.addScaledVector(noon,-normal.dot(noon)).normalize()
 const dec=calendar(motion.day).dec
 normal.multiplyScalar(Math.cos(dec)).addScaledVector(noon,Math.sin(dec))
 const pole=new V(0,1,0).applyQuaternion(frame.quaternion)
 frame.quaternion.premultiply(new T.Quaternion().setFromUnitVectors(pole,normal))
 glow.visible=mode!==6&&sunBall.position.z<0
 glow.scale.setScalar(AU*.68);glow.position.copy(sunBall.position).multiplyScalar(.992)
 if(mode===5&&stage===2)glow.visible=false
 if(layers.markers&&mode===4&&Math.cos(phase*pi/4)>.95){mark(sp,sunBall.position);mp.material.color.set(0xd6eeff)}
}


layout()
onresize=()=>{size();layout()}
const pointers=[],dragRays=new Set()
function scrubbing(){return held!==null||dragRays.size>0}
for(let i=0;i<2;i++){
 const grip=r.xr.getControllerGrip(i),ray=r.xr.getController(i)
 scene.add(grip,ray)
 const body=mesh(grip,ball,0xdde7f4,0,-.025,.023);body.scale.set(.024,.029,.074);body.rotation.x=-.7
 const top=mesh(grip,ball,0x263d58,0,.002,-.015);top.scale.set(.029,.012,.036)
 mesh(grip,new T.TorusGeometry(.049,.005,8,40),0xcaeaff,0,-.004,-.022).rotation.x=.7
 mesh(grip,new T.CylinderGeometry(.01,.008,.013,14),0x65dffc,0,.018,-.02)
 box(grip,.019,.018,.019,0x6887a5,0,-.023,-.037)
 const laser=mesh(ray,new T.CylinderGeometry(.00085,.0014,1,6),0x86e6ff)
 laser.rotation.x=pi/2
 const cursor=mesh(ray,new T.SphereGeometry(.008,12,8),0xffdc75)
 for(const o of [laser,cursor]){o.renderOrder=102;o.material.transparent=true;o.material.depthTest=false}
 const rc=new T.Raycaster()
 function point(){
  ray.updateWorldMatrix(true,false);panel.updateWorldMatrix(true,false)
  rc.ray.origin.setFromMatrixPosition(ray.matrixWorld)
  rc.ray.direction.set(0,0,-1).transformDirection(ray.matrixWorld)
  const p=rc.intersectObject(panel,false)[0],d=p?p.distance:1.55
  laser.position.z=-d/2;laser.scale.y=d
  cursor.visible=!!p;cursor.position.z=-d
  if(p)cursor.material.color.set(target(p.uv.x*W,(1-p.uv.y)*H)?0xffc454:0x94d6ff)
  return p?.uv
 }
 let dragging=false
 pointers.push(()=>{
  if(!ray.visible){dragging=false;dragRays.delete(i);return}
  const uv=point()
  if(dragging&&uv&&slide)seek(uv.x*W)
 })
 ray.addEventListener('selectstart',()=>{const uv=point();dragging=!!uv&&hit(uv.x*W,(1-uv.y)*H)==="slide";if(dragging)dragRays.add(i)})
 ray.addEventListener('selectend',()=>{dragging=false;dragRays.delete(i)})
 ray.addEventListener('disconnected',()=>{dragging=false;dragRays.delete(i)})
 ray.addEventListener('squeezestart',()=>{
  const eye=r.xr.getCamera(),dir=new V(0,0,-1).applyQuaternion(eye.quaternion)
  const yaw=Math.atan2(-dir.x,-dir.z)
  panel.rotation.set(0,yaw,0,'YXZ')
  panel.position.set(0,0,-1.45).applyAxisAngle(new V(0,1,0),yaw).add(eye.position)
 })
}
const c=board,pts=new Map();let held=null
const gap=()=>{let [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
c.onpointerdown=e=>{
 const result=hit(...pixel(e))
 c.setPointerCapture(e.pointerId)
 if(result==='slide')held=e.pointerId
 if(!result)pts.set(e.pointerId,e)
}
c.onlostpointercapture=e=>{pts.delete(e.pointerId);if(held===e.pointerId)held=null}
c.onpointermove=e=>{
 const [x,y]=pixel(e)
 if(held===e.pointerId){seek(x);return}
 const prev=pts.get(e.pointerId)
 if(!prev){
  const id=target(x,y)?.id||''
  if(id!==hover){hover=id;board.style.cursor=id?'pointer':'grab';refresh()}
  return
 }
 const dist=pts.size===2?gap():0;pts.set(e.pointerId,e)
 if(dist)camera.zoom*=gap()/dist
 else {camera.yaw+=(e.x-prev.x)*.005/camera.zoom;camera.pitch+=(e.y-prev.y)*.005/camera.zoom}
}
c.onwheel=e=>camera.zoom*=Math.exp(-.001*e.deltaY)
async function enterVR(){
 try{
 const session=await navigator.xr.requestSession('immersive-vr')
 await r.xr.setSession(session)
 session.addEventListener('end',()=>{cam.position.set(0,0,0);cam.rotation.set(0,0,0);size();layout()})
 panel.position.set(0,0,-1.45);panel.rotation.set(0,0,0);hover="";layout()
 }catch(e){$('status').textContent='请在 PICO 浏览器中打开，并允许进入 VR'}
}
const dead=x=>Math.abs(x)>.16?x:0
let last=0
function space(){
 const {pitch,zoom,focus,nearby,yaw}=camera
 const {dec}=calendar(motion.day)
 const z=-RE*4.14/zoom
 frame.position.set(0,-z*.075,z);frame.scale.setScalar(RE)
 // Manual orbit changes the observer's bearing. Spin alone never rotates the light.
 frame.rotation.set(.39+pitch,focus===0&&!nearby?yaw:0,0);axis.rotation.set(0,0,dec)
 world.rotation.y=motion.angle+(focus===1||nearby?yaw:0)
 U.sun.value.set(-1,0,0).applyQuaternion(frame.quaternion)
 if(focus===0&&!nearby&&yaw!==0){
  const orbitQ=new T.Quaternion().setFromEuler(new T.Euler(.39+pitch,yaw,0))
  orbitQ.multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-(.39+pitch)))
  sky.quaternion.premultiply(orbitQ);starfield.quaternion.copy(sky.quaternion)
 }
 haze.visible=true
 const q=motion.orbitTime+pi/2+.38
 station.position.set(R0/RE*Math.cos(q),0,R0/RE*Math.sin(q));station.rotation.y=-q
 if(focus===1||nearby){
  // Express the sunlight and the globe in the orbiting camera's reference frame.
  const down=(nearby?1.55:1.12)+pitch*.46
  frame.position.set(0,-Math.sin(down),-Math.cos(down)).multiplyScalar(R0)
  frame.rotation.set(-down,q-pi/2,0,'XYZ')
  frame.quaternion.multiply(new T.Quaternion().setFromAxisAngle(new V(1,0,0),-track.rotation.x))
  axis.rotation.z=0
  U.sun.value.set(-Math.cos(dec),Math.sin(dec),0).applyQuaternion(frame.quaternion)
  sky.quaternion.copy(frame.quaternion);starfield.quaternion.copy(frame.quaternion)
 }
}
function updateSatellites(){
 const {orbitTime}=motion
 for(const {a,R,offset} of sats){
  const f=offset+orbitTime*Math.pow(R0/RE/R,1.5)
  a.position.set(R*Math.cos(f),0,R*Math.sin(f));a.rotation.y=-f
 }
 rail.visible=layers.markers
 if(!layers.markers)return
 frame.updateMatrixWorld(true)
 if(camera.focus===0&&!camera.nearby)mark(sp,station.getWorldPosition(new V()))
 const p=new V()
 for(let i=0;i<sats.length;i++)sats[i].a.getWorldPosition(p).toArray(coords,i*3)
 locators.geometry.attributes.position.needsUpdate=true
}
function yearView(){
 const {day,tilt}=motion
 const depth=3.95*AU,theta=calendar(day).longitude-pi/2
 sunBall.visible=path.visible=true;moon.visible=false
 sunBall.position.set(0,depth*.075,-depth)
 path.position.copy(sunBall.position);path.scale.setScalar(AU);path.rotation.x=.57
 frame.position.set(AU*Math.cos(theta),0,-AU*Math.sin(theta)).applyQuaternion(path.quaternion).add(sunBall.position)
 frame.scale.setScalar(RE);frame.rotation.x=.57;axis.rotation.z=tilt?23.44*rad:0
 U.sun.value.subVectors(sunBall.position,frame.position).normalize()
 mark(ep,frame.position)
 northArrow.visible=true;northArrow.position.copy(frame.position)
 northArrow.setDirection(new V(0,1,0).applyQuaternion(axis.quaternion).applyQuaternion(frame.quaternion))
 northArrow.setLength(depth*.083,depth*.019,depth*.011)
}
function astronomy(){
 const {lunarKind:mode,phase,stage}=motion,{view,lens}=camera,{markers}=layers
 const dist=mode===5?363000:D,delta=stage-2
 // One unit = 1 km. Observer at the sublunar point, or above the orbital plane.
 const alpha=mode===4?phase*pi/4:mode===5?0:pi
 const beta=mode===4?.089*Math.cos(alpha):0
 const h=mode===4?dist*Math.sin(beta):delta*(mode===5?1820:4600)
 const horizontal=Math.sqrt(dist*dist-h*h)
 const m=new V(horizontal*Math.cos(alpha),horizontal*Math.sin(alpha),h)
 const sunPos=new V(AU,0,0)
 mU.map.value=U.moon.value
 mU.shade.value=mode===6?1:0;mU.offset.value=h/RM
 moon.scale.setScalar(RM);sunBall.scale.setScalar(RS)
 path.visible=view===1;path.scale.setScalar(dist)
 path.rotation.x=pi/2
 axis.rotation.z=0;frame.rotation.set(0,0,0);frame.scale.setScalar(RE)
 world.rotation.y=motion.angle+camera.yaw;U.sun.value.set(1,0,0)
 if(view){
  const depth=view===1?D*3.9:AU*1.65
  frame.position.set(view===1?0:-AU*.5,depth*.075,-depth)
  path.position.copy(frame.position)
  moon.position.copy(frame.position).add(m)
  sunBall.position.copy(frame.position).add(sunPos)
  if(view===2){mark(ep,frame.position);mark(sp,sunBall.position)}
  else {mark(ep,frame.position);mark(mp,moon.position)}
 }else{
  // Point the telescope at the Sun during a solar eclipse, otherwise at the Moon.
  const up=mode===5?new V(1,0,0):m.clone().normalize()
  const right=new V(up.y,-up.x,0).normalize()
  const north=right.clone().cross(up).normalize()
  function local(p){return new V(p.dot(right),p.dot(north),RE-p.dot(up))}
  moon.position.copy(local(m));sunBall.position.copy(local(sunPos))
  if(mode===4&&lens===1){
   const orbitRoll=new V(0,0,1)
   sunBall.position.applyAxisAngle(orbitRoll,1.13*Math.max(0,Math.cos(alpha))**12)
  }
  if(mode===5){moon.position.x=moon.position.y;moon.position.y=0}
  if(mode===6){moon.position.y=0}
  magnify.value=lens
  const a=-Math.atan((lens===1?.187:.073)/lens)
  for(const o of [moon,sunBall])o.position.applyAxisAngle(new V(1,0,0),-a)
  if(lens===1&&markers)mark(mp,mode===5?sunBall.position:moon.position)
 }
 mU.light.value.subVectors(sunBall.position,moon.position).normalize()
}
function renderWorld(dt){
 const {focus,view,nearby,lens,section}=camera
 const year=section===1||camera.year,looking=section===2&&focus===2&&!year
 lunar.rotation.x=0;magnify.value=1;targets.forEach(x=>x.visible=false)
 visitor.visible=nearby&&section===2&&!year
 frame.visible=!looking||!!view||lens===1
 lunar.visible=ready&&(looking||year)
 dot.visible=layers.markers&&layers.night&&frame.visible&&focus===0&&!year
 sky.rotation.set(0,0,.55);starfield.quaternion.copy(sky.rotation)
 northArrow.visible=glow.visible=corona.visible=false;moon.visible=true;haze.visible=true
 U.horizonLight.value=0
 space()
 if(year&&ready)yearView()
 else if(looking&&ready){
  astronomy()
  if(!view&&lens===1){horizon();U.horizonLight.value=+layers.night}
  corona.visible=motion.lunarKind===5&&!view
  if(corona.visible){corona.position.copy(sunBall.position);corona.rotation.x=Math.atan((lens===1?.187:.073)/lens)}
 }
 syncLayers(dt);animateCamera(dt);indicators()
}
r.setAnimationLoop(t=>{
 const dt=last?Math.min(.25,Math.max(0,(t-last)/1000)):0;last=t
 const xr=r.xr.isPresenting
 panel.visible=xr
 if(xr){
  for(const f of pointers)f()
  for(const input of r.xr.getSession().inputSources){
   const a=input.gamepad?.axes;if(!a||a.length<2)continue
   const x=dead(a[a.length-2]),y=dead(a[a.length-1])
   if(input.handedness==='right')camera.zoom*=Math.exp(-y*dt)
   else{camera.yaw+=x*dt*1.4;camera.pitch+=y*dt}
  }
 }
 camera.zoom=T.MathUtils.clamp(camera.zoom,.42,1.75)
 camera.pitch=T.MathUtils.clamp(camera.pitch,-1.35,1.35)
 if(ready)tickMotion(dt)
 renderWorld(dt)
 illuminate(t,xr)
 r.render(scene,cam)
})
if(location.protocol==='http:')setInterval(()=>{if(!document.hidden||r.xr.isPresenting)fetch('ping').catch(()=>{})},45000)

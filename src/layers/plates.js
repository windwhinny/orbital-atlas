import {createPlateGlobe} from '../features/earth/plates/globe.mjs'
import {RE,U,T,r} from '../runtime/setup.js'
import {plateView,plateBox,localLens,globalLens,plateMap,advanceRegion} from '../camera/plates.js'
import {createTerrain} from '../features/earth/plates/terrain.mjs'
import {plateSample} from '../motion/plates.mjs'
import {createFootprint} from '../rendering/footprint.mjs'
import {plateDemo} from '../runtime/plates.js'
import {motion} from '../runtime/state.js'
import {frosted,glassCommon,glassQuad,paneVertex} from '../ui/glass.js'
import {W,H} from '../ui/layout.js'

// Full-window inset on the same HUD as the controls. Store the relief only,
// so the backdrop and HUD can respond to a pointer without rebuilding it.
const backdropShader=`
 varying vec2 at;
 uniform sampler2D terrain;
 uniform vec4 windowBox;
 uniform vec2 screenSize;
 uniform float fade,globeSize;
 float seed(vec2 p){
  return fract(sin(dot(p,vec2(41.37,73.87)))*9432.6);
 }
 void main(){
  vec2 px=at*screenSize;
  vec2 q=(px-windowBox.xy)/windowBox.zw;
  vec2 p=(q-.5)*windowBox.zw/min(windowBox.z,windowBox.w);
  float glow=exp(-1.6*dot(p,p));
  vec3 c=mix(vec3(.015,.033,.067),vec3(.104,.182,.241),glow);
  vec2 u=(px-screenSize*.5)/30.;
  vec2 grid=abs(fract(u+.5)-.5)/fwidth(u);
  c+=vec3(.035,.055,.062)*(1.-smoothstep(.0,.83,min(grid.x,grid.y)))*glow;
  c+=.014*(seed(floor(px))-.5);
  c*=1.-.64*exp(-dot(p*vec2(1.7,6.)-vec2(0.,-1.3),p*vec2(1.7,6.)-vec2(0.,-1.3)));
  if(globeSize>0.){
   float limb=abs(length(p)-globeSize);
   c+=vec3(.05,.32,.64)*exp(-limb*54.);
  }
  if(min(min(q.x,q.y),min(1.-q.x,1.-q.y))>=0.){
   vec4 frame=texture2D(terrain,q);
   vec2 edge=min(q,1.-q);
   float soft=smoothstep(0.,globeSize>.47?.105:.024,min(edge.x,edge.y));
   c=mix(c,c*(1.-frame.a)+frame.rgb,soft);
  }
  gl_FragColor=vec4(c*(1.-fade),1.);
 }`
const bounds=createFootprint(),origin={x:0,y:0,z:-285},sample={}
let plateWindow
function createWindow(w,h){
 const world=new T.Scene()
 const target=new T.WebGLRenderTarget(w,h,{samples:2})
 const uniforms={...glassCommon,fade:{value:0},globeSize:{value:0},bounds:{value:new T.Vector4()},windowBox:{value:new T.Vector4()},terrain:{value:target.texture}}
 const mat=new T.ShaderMaterial({uniforms,vertexShader:paneVertex,fragmentShader:backdropShader,transparent:true,depthTest:false,depthWrite:false})
 const pane=new T.Mesh(glassQuad,mat)
 pane.frustumCulled=false;pane.renderOrder=88
 frosted.add(pane)
 return {pane,uniforms,world,target,saved:new T.Color(),cache:{}}
}
export function drawPlates(dt){
 if(!plateDemo.open||!U.daymap){
  if(plateWindow)plateWindow.pane.visible=false
  return
 }
 advanceRegion(dt)
 const box=plateBox
 if(!box.w||!box.h)return
 const local=plateMap.local,mode=plateDemo.mode,time=motion.plates.elapsed
 const {yaw,pitch,zoom}=local?plateView:plateMap
 const scale=Math.min(r.xr.isPresenting?1.3:r.domElement.width/W,1600/box.w,1100/box.h)
 const width=Math.max(1,Math.round(box.w*scale)),height=Math.max(1,Math.round(box.h*scale))
 const lens=local?localLens(T,mode):globalLens(T)
 bounds.begin(lens,width,height)
 origin.z=local?-285:-4*RE
 if(!bounds.allows(origin,local?76:RE,64,zoom)){
  if(plateWindow)plateWindow.pane.visible=false
  return
 }
 if(!plateWindow)plateWindow=createWindow(width,height)
 const {pane,uniforms,world,target,cache,saved}=plateWindow
 uniforms.fade.value=plateMap.fade
 uniforms.globeSize.value=local?0:.465*zoom
 pane.visible=true
 uniforms.bounds.value.set(0,0,W,H)
 uniforms.windowBox.value.set(box.x,H-box.y-box.h,box.w,box.h)
 if(cache.local===local&&cache.mode===mode&&cache.time===time&&cache.yaw===yaw&&cache.pitch===pitch&&cache.zoom===zoom&&
    cache.aspect===lens.aspect&&target.width===width&&target.height===height)return
 target.setSize(width,height)
 const name=local?'relief':'globe'
 if(!plateWindow[name]){
  plateWindow[name]=local?createTerrain(T):createPlateGlobe(T,U.daymap)
  world.add(plateWindow[name].mesh)
 }
 if(plateWindow.globe)plateWindow.globe.mesh.visible=!local
 if(plateWindow.relief)plateWindow.relief.mesh.visible=local
 plateWindow[name].sample(mode,plateSample(mode,time,sample))
 const previous=r.getRenderTarget(),xr=r.xr.enabled,alpha=r.getClearAlpha()
 r.getClearColor(saved)
 try{
  r.xr.enabled=false;r.setRenderTarget(target);r.setClearColor(0,0)
  r.render(world,lens)
  Object.assign(cache,{local,mode,time,yaw,pitch,zoom,aspect:lens.aspect})
 }finally{
  r.setRenderTarget(previous);r.setClearColor(saved,alpha);r.xr.enabled=xr
 }
}

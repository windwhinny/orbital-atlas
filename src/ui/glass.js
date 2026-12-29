import {plateDemo} from '../runtime/plates.js'
import {sphereShader,arcX,arcY} from './sphere.mjs'
import {flight} from '../camera/flight.js'
import {globe,haze,moon,sunBall} from '../runtime/entities.js'
import {T,V,cam,group,r,scene,sky,starfield} from '../runtime/setup.js'
import {bindings} from '../runtime/teaching.js'
import {panel} from './drawing.js'
import {H,W} from './layout.js'

// The backdrop contains only world objects. It never samples the interface itself.
// Share a small cyclopean capture between the two eyes and reproject each eye's rays.
const frosted=group(scene),panes=[],glassQuad=new T.PlaneGeometry(1,1)
const curvedQuad=new T.PlaneGeometry(1,1,40,24)
const envScene=new T.Scene(),envCamera=new T.PerspectiveCamera(48,1,.025,3e11)
envScene.background=scene.background
const backdrop=new T.WebGLRenderTarget(288,180,{minFilter:T.LinearFilter,magFilter:T.LinearFilter})
const proxies=[]
export function glassProxy(source){
 const copy=source.isPoints?new T.Points(source.geometry,source.material):new T.Mesh(source.geometry,source.material)
 copy.matrixAutoUpdate=false;envScene.add(copy)
 proxies.push({source,copy})
}
for(const source of [sky,starfield,globe,haze,moon,sunBall])glassProxy(source)
const lightDir=new V(-1,0,0),panelEye=new V(),invFrame=new T.Quaternion(),invMat=new T.Matrix4()
const glassCommon={
 localModel:{value:false},backgroundMap:{value:backdrop.texture},illumination:{value:lightDir},eyeOffset:{value:panelEye},
 inversePanel:{value:new T.Matrix3()},immersive:{value:false},screenSize:{value:new T.Vector2()},screenAspect:{value:1.6}
}
let paneCount=0,lastCapture=-1,dirtyGlass=true
const paneVertex=`
 ${sphereShader}
 uniform bool immersive;
 uniform vec4 bounds;
 uniform vec2 screenSize;
 varying vec2 at;
 varying vec2 screenUV;
 varying vec3 eyeRay;
 void main(){
  at=uv;
  screenUV=(bounds.xy+uv*bounds.zw)/screenSize;
  vec4 world=modelMatrix*vec4(hudPosition(screenUV),1.);
  eyeRay=world.xyz-cameraPosition;
  gl_Position=immersive?projectionMatrix*viewMatrix*world:vec4(screenUV*2.-1.,0.,1.);
 }`
const paneFragment=`
 uniform sampler2D backgroundMap;
 uniform bool localModel;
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
   pUV=.5+v.xy/(vec2(3.2,2.6)*max(-v.z,.02));
  }
  // Diffuse, bevel and rim share one light vector in the plane's own basis.
  vec2 center=(bounds.xy+.5*dim)/screenSize-.5;
  vec2 lateral=illumination.xy+min(illumination.z,0.)*center*vec2(screenAspect,1.)*.84;
  if(immersive){
   vec2 a=center*vec2(${arcX},${arcY});
   vec3 right=vec3(cos(a.x),0.,sin(a.x));
   vec3 up=vec3(-sin(a.x)*sin(a.y),cos(a.y),cos(a.x)*sin(a.y));
   lateral=vec2(dot(right,illumination),dot(up,illumination));
  }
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
  if(localModel)skyColor=vec3(.048,.083,.124);
  else for(int i=0;i<8;i++){
   float a=float(i)*2.399963;
   vec2 q=vec2(cos(a),sin(a))*sqrt(float(i)+1.)*.53;
   skyColor+=texture2D(backgroundMap,refractUV+q*blur).rgb*.10;
  }
  float lum=dot(skyColor,vec3(.2126,.7152,.0722));
  vec3 base=vec3(.059,.078,.107)+mix(skyColor,vec3(lum),.28)*.68/(1.+lum*1.52);
  vec3 tint=vec3(.96,.99,1.);
  base+=tint*(.014+.063*pool+.026*grad)+vec3(1.,.985,.93)*beam*.058;
  base+=vec3(1.,.972,.89)*edgeLift*(.016+.067*pow(facing,3.)*inc);
  float grain=fract(52.982*fract(dot(floor(screenUV*screenSize*1.2),vec2(.06711,.00584))));
  base+=(grain-.5)*.012;
  float line=1.-smoothstep(.05,.28+aa*.84,abs(edge+.52));
  float rim=.085+.15*pool+.41*pow(facing,4.)*inc+.04*grad+.26*beam;
  base=mix(base,tint,clamp(line*rim,0.,.84));
  gl_FragColor=vec4(base,alpha*.84);
 }`
function glass(x,y,w,h,radius=18){
 let o=panes[paneCount]
 if(!o){
  const mat=new T.ShaderMaterial({
   uniforms:{...glassCommon,bounds:{value:new T.Vector4()},curvature:{value:0}},
   vertexShader:paneVertex,fragmentShader:paneFragment,transparent:true,depthWrite:false,depthTest:false
  })
  o=new T.Mesh(glassQuad,mat);o.frustumCulled=false;o.renderOrder=90
  panes.push(o);frosted.add(o)
 }
 paneCount++
 const u=o.material.uniforms
 u.bounds.value.set(x-2,H-y-h-2,w+4,h+4);u.curvature.value=Math.min(radius,h/2)
 o.visible=true
}
function illuminate(t,xr){
 // Only XR needs tessellation. New panes can appear while already immersed.
 const quad=xr?curvedQuad:glassQuad
 for(const child of frosted.children)if(child.geometry!==quad)child.geometry=quad
 glassCommon.immersive.value=xr
 glassCommon.screenSize.value.set(W,H);glassCommon.screenAspect.value=W/H
 frosted.position.copy(panel.position);frosted.quaternion.copy(panel.quaternion)
 invFrame.copy(xr?panel.quaternion:cam.quaternion).invert()
 lightDir.copy(bindings.sunlight)
 lightDir.applyQuaternion(invFrame).normalize()
 if(xr){
  panelEye.copy(r.xr.getCamera().position).sub(panel.position).applyQuaternion(invFrame)
 }else panelEye.set(0,0,0)
 invMat.makeRotationFromQuaternion(invFrame)
 glassCommon.inversePanel.value.setFromMatrix4(invMat)
 glassCommon.localModel.value=plateDemo.open
 if(plateDemo.open){dirtyGlass=true;return}
 if(!dirtyGlass&&t>=lastCapture&&t-lastCapture<(flight?42:xr?105:72))return
 dirtyGlass=false;lastCapture=t
 if(xr){
  envCamera.position.copy(panel.position);envCamera.quaternion.copy(panel.quaternion)
  envCamera.fov=2*Math.atan(1.3)*180/Math.PI;envCamera.aspect=1.6/1.3
 }else{
  envCamera.position.copy(cam.position);envCamera.quaternion.copy(cam.quaternion)
  envCamera.fov=cam.fov;envCamera.aspect=cam.aspect
 }
 envCamera.updateProjectionMatrix()
 for(const {source,copy} of proxies){
  let visible=true
  for(let p=source;p;p=p.parent)if(!p.visible){visible=false;break}
  copy.visible=visible&&source.layers.test(cam.layers)
  if(copy.visible){source.updateWorldMatrix(true,false);copy.matrix.copy(source.matrixWorld);copy.matrixWorldNeedsUpdate=true}
 }
 const wasXR=r.xr.enabled,old=r.getRenderTarget()
 try{
  r.xr.enabled=false;r.setRenderTarget(backdrop);r.render(envScene,envCamera)
 }finally{
  r.setRenderTarget(old);r.xr.enabled=wasXR
 }
}

function resetPanes(){paneCount=0;panes.forEach(o=>o.visible=false)}
function invalidateGlass(){dirtyGlass=true}

export {frosted,glass,glassCommon,glassQuad,illuminate,invalidateGlass,paneVertex,resetPanes}

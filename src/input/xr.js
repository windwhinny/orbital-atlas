import {t} from '../i18n/locale.js'
import {arcX,hudCoordinates,hudDistance,hudRadius} from '../ui/sphere.mjs'
import {held} from './desktop.js'
import {dragOrbit} from './orbit-drag.js'
import {stopInertia} from './inertia.js'
import {director} from '../runtime/directors.js'
import {$,T,V,ball,box,cam,mesh,pi,r,scene,size} from '../runtime/setup.js'
import {panel} from '../ui/drawing.js'
import {H,W,hit,layout,seek,target} from '../ui/layout.js'
import {setBodyMenu,setHover,slide} from '../ui/session.js'

const pointers=[]
let owner=-1,gesture='',lastX=0,lastY=0,starting=false,ending=false
function scrubbing(){return held!==null||gesture==='slide'}
function release(i=owner){
 if(owner!==i)return
 owner=-1;gesture=''
}
let alignOnEntry=true
const hudBearing=new V(),secondEye=new V()
function alignHUD(eye){
 hudBearing.set(0,0,-1).applyQuaternion(eye.quaternion)
 panel.rotation.set(0,Math.atan2(-hudBearing.x,-hudBearing.z),0,'YXZ')
}
export function trackHUD(){
 // WebXR has populated each view's local matrix before this frame callback.
 // Camera positions are in local tracking space, before the stereo union pass.
 const eyes=r.xr.getCamera().cameras
 if(!eyes.length)return
 panel.position.setFromMatrixPosition(eyes[0].matrix)
 if(eyes.length>1)panel.position.lerp(secondEye.setFromMatrixPosition(eyes[1].matrix),.5)
 if(alignOnEntry){alignHUD(eyes[0]);alignOnEntry=false}
}
function resetInput(){
 release();stopInertia();setHover('');setBodyMenu(false)
 panel.position.set(0,0,0);panel.rotation.set(0,0,0);alignOnEntry=true
}
function restoreDesktop(){
 ending=false
 resetInput()
 panel.visible=false
 // Three replaces the camera pose and projection with the headset's each frame.
 cam.position.set(0,0,0);cam.quaternion.identity();cam.scale.setScalar(1)
 cam.zoom=1;cam.fov=48
 cam.updateMatrixWorld(true)
 size();layout()
}
function startControllers(){
 layout()
 const resize=()=>{if(!r.xr.isPresenting){size();layout()}}
 window.onresize=resize
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)resize()})
 r.xr.addEventListener('sessionend',restoreDesktop)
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
  for(const o of [laser,cursor]){o.renderOrder=102;o.material.transparent=true;o.material.depthTest=false;o.material.depthWrite=false}
  const local=new T.Matrix4(),point=new V(),dir=new V()
  const grabFrame=new T.Matrix4(),uv={x:0,y:0}
  let x=0,y=0,valid=false
  function sample(){
   ray.updateWorldMatrix(true,false);panel.updateWorldMatrix(true,false)
   const grabbing=owner===i&&gesture!=='slide'
   if(grabbing)local.copy(grabFrame)
   else local.copy(panel.matrixWorld).invert()
   local.multiply(ray.matrixWorld)
   point.setFromMatrixPosition(local)
   dir.set(0,0,-1).transformDirection(local)
   const d=hudDistance(point,dir)
   valid=d>0&&d<5
   if(valid){
    hudCoordinates(uv,point.addScaledVector(dir,d),W,H)
    x=uv.x;y=uv.y
   }
   const inside=valid&&x>=0&&x<=W&&y>=0&&y<=H
   const length=inside||grabbing&&valid?d:hudRadius
   laser.position.z=-length/2;laser.scale.y=length
   cursor.visible=inside||grabbing&&valid;cursor.position.z=-length
   if(cursor.visible)cursor.material.color.set(owner===i||target(x,y)?0xffc454:0x94d6ff)
   return inside
  }
  pointers.push(()=>{
   if(!ray.visible){release(i);return}
   sample()
   if(owner!==i)return
   // Never hand an active drag to a button or rebase from a stale ray.
   if(!valid){release(i);return}
   if(gesture==='slide'){
    if(slide)seek(x)
    else release(i)
   }else{
    const dx=x-lastX,dy=y-lastY
    if(gesture==='armed'){
     if(dx*dx+dy*dy<16)return
     gesture='orbit';director.pause()
    }
    const circle=W*2*pi/arcX
    dragOrbit(dx-circle*Math.round(dx/circle),dy,H)
    lastX=x;lastY=y
   }
  })
  ray.addEventListener('selectstart',()=>{
   if(ending||owner!==-1||!ray.visible)return
   const inside=sample()
   const result=inside?hit(x,y):''
   if(result==='button')return
   if(!valid)return
   grabFrame.copy(panel.matrixWorld).invert()
   if(!inside)stopInertia()
   owner=i;lastX=x;lastY=y
   gesture=result==='slide'?'slide':'armed'
  })
  ray.addEventListener('selectend',()=>{
   if(owner===i)pointers[i]()
   release(i)
  })
  ray.addEventListener('disconnected',()=>release(i))
  ray.addEventListener('squeezestart',()=>{
   release()
   alignHUD(r.xr.getCamera())
  })
 }
}
async function enterVR(){
 if(starting||r.xr.isPresenting)return
 starting=true
 let session
 try{
  session=await navigator.xr.requestSession('immersive-vr')
  await r.xr.setSession(session)
  if(r.xr.getSession()!==session)return
  session.addEventListener('visibilitychange',()=>{
   if(session.visibilityState!=='visible')release()
  })
  $('status').textContent=''
  resetInput();panel.visible=true;layout()
 }catch(e){
  if(session)await session.end().catch(()=>{})
  $('status').textContent=t('请在 PICO 浏览器中打开，并允许进入 VR')
 }finally{starting=false}
}
async function exitVR(){
 const session=r.xr.getSession()
 if(!session||ending)return
 ending=true
 release()
 try{await session.end()}
 catch(e){ending=false;console.warn('VR 退出失败',e)}
}
const dead=x=>Math.abs(x)>.16?x:0

export {dead,enterVR,exitVR,pointers,scrubbing,startControllers}

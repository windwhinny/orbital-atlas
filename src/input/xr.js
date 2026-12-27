import {held} from './desktop.js'
import {$,T,V,ball,box,cam,mesh,pi,r,scene,size} from '../runtime/setup.js'
import {panel} from '../ui/drawing.js'
import {H,W,hit,layout,seek,target} from '../ui/layout.js'
import {setHover,slide} from '../ui/session.js'

const pointers=[],dragRays=new Set()
function scrubbing(){return held!==null||dragRays.size>0}
function startControllers(){
 layout()
 window.onresize=()=>{size();layout()}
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
}
async function enterVR(){
 try{
 const session=await navigator.xr.requestSession('immersive-vr')
 await r.xr.setSession(session)
 session.addEventListener('end',()=>{cam.position.set(0,0,0);cam.rotation.set(0,0,0);size();layout()})
 panel.position.set(0,0,-1.45);panel.rotation.set(0,0,0);setHover('');layout()
 }catch(e){$('status').textContent='请在 PICO 浏览器中打开，并允许进入 VR'}
}
const dead=x=>Math.abs(x)>.16?x:0

export {dead,enterVR,pointers,scrubbing,startControllers}

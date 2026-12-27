import {AU,D,R0,RE,RM,RS,obliquity,pi,rad,tau} from '../motion/constants.mjs'

const $=id=>document.getElementById(id), T=THREE, scene=new T.Scene(), cam=new T.PerspectiveCamera(48,1,.025,3e11)
const r=new T.WebGLRenderer({logarithmicDepthBuffer:true,antialias:true,alpha:false})
document.body.prepend(r.domElement)
r.xr.enabled=true
r.xr.setReferenceSpaceType('local')
scene.background=new T.Color(0x02050c)
const frame=new T.Group(),axis=new T.Group(),world=new T.Group()
scene.add(frame);frame.add(axis);axis.add(world)
// Some headset browsers report a zero viewport while the shell is asleep.
export const viewport={width:1440,height:900,pending:false,compact:false,baseFov:48,vrAvailable:false}
function size(){
 if(r.xr.isPresenting)return
 viewport.pending=!(innerWidth>0&&innerHeight>0)
 if(!viewport.pending){viewport.width=innerWidth;viewport.height=innerHeight}
 r.setPixelRatio(Math.min(devicePixelRatio,1.7));r.setSize(viewport.width,viewport.height,false)
 cam.aspect=viewport.width/viewport.height
 viewport.compact=viewport.width<=1024||cam.aspect<1.12||viewport.height<=540
 // Keep the same orbit and physical sizes. Widen the vertical field on
 // tall screens so the narrower dimension still contains the subject.
 viewport.baseFov=cam.aspect<.79?2*Math.atan(Math.tan(24*rad)*.79/cam.aspect)/rad:48
 cam.fov=viewport.baseFov
 cam.updateProjectionMatrix()
}
size()
const stars=[]
for(let i=0;i<5800;i++)stars.push(...new T.Vector3().randomDirection().multiplyScalar(1.4e9).toArray())
const starfield=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(stars,3)),new T.PointsMaterial({size:1600000,color:0xb2d5ff,opacity:.6,transparent:true}));scene.add(starfield)
const U={toMoon:{value:new T.Vector3()},closeView:{value:0},horizonLight:{value:0},climateMonth:{value:0},sun:{value:new T.Vector3()},heat:{value:0},decl:{value:0},drift:{value:0}}
const magnify={value:1}
function optical(m){
 m.onBeforeCompile=shader=>{
  shader.uniforms.mag=magnify
  shader.vertexShader='uniform float mag;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\ngl_Position.xy=gl_Position.xy*mag+projectionMatrix[2].xy*gl_Position.w*(mag-1.);')
 }
}
const V=T.Vector3
const mesh=(parent,geo,color,x=0,y=0,z=0)=>{
 const m=new T.Mesh(geo,new T.MeshBasicMaterial({color}));parent.add(m);m.position.set(x,y,z);return m
}
function group(parent){const g=new T.Group();parent.add(g);return g}
const ball=new T.SphereGeometry(1,64,40)
const sky=mesh(scene,ball,0x838ca5);sky.scale.setScalar(1.6e9);sky.material.side=T.BackSide;sky.rotation.z=.55
starfield.scale.setScalar(100);sky.scale.multiplyScalar(100);starfield.material.size*=100
function ring(parent,radius,color,opacity=.5){
 const p=Array.from({length:128},(_,i)=>new V(radius*Math.cos(i*pi/64),0,radius*Math.sin(i*pi/64)))
 const o=new T.LineLoop(new T.BufferGeometry().setFromPoints(p),new T.LineBasicMaterial({color,transparent:true,opacity}))
 parent.add(o);return o
}
const box=(p,w,h,d,col,x,y,z)=>mesh(p,new T.BoxGeometry(w,h,d),col,x,y,z)

export {$,AU,D,R0,RE,RM,RS,T,U,V,axis,ball,box,cam,frame,group,magnify,mesh,obliquity,optical,pi,r,rad,ring,scene,size,sky,starfield,tau,world}

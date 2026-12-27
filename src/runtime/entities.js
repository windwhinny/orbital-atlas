import {createEarth} from '../entities/earth.mjs'
import {createLunar} from '../entities/lunar.mjs'
import {createOrbit} from '../entities/orbit.mjs'
import {$,R0,RE,RS,T,U,V,axis,ball,box,cam,group,magnify,mesh,optical,pi,r,rad,ring,scene,sky,starfield,tau,world} from './setup.js'

const {vertexShader,globe,haze}=createEarth({T,U,world,RE})
const {orbit,track,station,visitor,sats,rail}=createOrbit({T,V,axis,scene,group,mesh,ring,box,rad,tau,RE,R0})
const {lunar,sunBall,moon,corona,path,mU}=createLunar({T,V,scene,group,mesh,ring,ball,sky,starfield,optical,magnify,vertexShader,pi,RS})
const loader=new T.TextureLoader()
let reliefRequested=false
function requestRelief(){
 if(reliefRequested)return
 reliefRequested=true
 loader.load('relief.jpg',tex=>{
  tex.wrapS=T.RepeatWrapping;tex.anisotropy=4;mU.relief.value=tex
 },undefined,()=>{reliefRequested=false})
}
Promise.all(['daymap','nightmap','clouds','sea','moon','sky','climate'].map(async name=>{
 const tex=await loader.loadAsync(name+(name==='climate'?'.png':'.jpg'))
 if(name==='climate'){
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.flipY=false;tex.wrapS=T.RepeatWrapping
  U.climate={value:tex};return
 }
 tex.wrapS=T.RepeatWrapping;tex.anisotropy=2;if(U[name])U[name].value=tex;else U[name]={value:tex}
})).then(()=>{sky.material.map=U.sky.value;sky.material.needsUpdate=true;ready=globe.visible=true; r.compile(scene,cam); if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(ok=>document.title=ok?"星野 · 地球 | VR 就绪":"星野 · 地球 | 平面模式");$('status').textContent=''}).catch(()=>{$('status').textContent='影像加载失败，请重新打开应用'})

let ready=false

export {corona,globe,haze,lunar,mU,moon,orbit,path,rail,ready,requestRelief,sats,station,sunBall,track,vertexShader,visitor}

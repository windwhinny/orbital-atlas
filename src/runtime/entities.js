import {pageLanguage,t} from '../i18n/locale.js'
import {createTextureSource} from './textures.js'
import {createEarth} from '../entities/earth.mjs'
import {createLunar} from '../entities/lunar.mjs'
import {createOrbit} from '../entities/orbit.mjs'
import {invalidate} from '../ui/session.js'
import {viewport,$,R0,RE,RS,T,U,V,axis,ball,cam,group,magnify,mesh,optical,pi,r,rad,ring,scene,sky,starfield,tau,world} from './setup.js'

const {vertexShader,globe,haze}=createEarth({T,U,world,RE})
const {orbit,track,station,sats,rail,vehicles}=createOrbit({T,axis,scene,group,ring,rad,tau,RE,R0})
const {lunar,sunBall,moon,corona,path,mU}=createLunar({T,V,scene,group,mesh,ring,ball,sky,starfield,optical,magnify,vertexShader,pi,RS})
const loadTexture=createTextureSource(T)
let reliefRequested=false
function requestRelief(){
 if(reliefRequested)return
 reliefRequested=true
 loadTexture('relief.jpg').then(tex=>{
  tex.wrapS=T.RepeatWrapping;tex.anisotropy=4;mU.relief.value=tex
 }).catch(error=>{reliefRequested=false;console.error(error)})
}
Promise.all(['daymap','nightmap','clouds','sea','moon','sky','climate'].map(async name=>{
 const tex=await loadTexture(name+(name==='climate'?'.png':'.jpg'))
 if(name==='climate'){
  tex.generateMipmaps=false;tex.minFilter=T.LinearFilter;tex.flipY=false;tex.wrapS=T.RepeatWrapping
  U.climate={value:tex};return
 }
 tex.wrapS=T.RepeatWrapping;tex.anisotropy=2;if(U[name])U[name].value=tex;else U[name]={value:tex}
})).then(()=>{
 sky.material.map=U.sky.value
 sky.material.needsUpdate=true
 globe.visible=true
 r.compile(scene,cam)
 ready=true
 $('status').textContent=''
 if(navigator.xr)navigator.xr.isSessionSupported("immersive-vr").then(ok=>{
  viewport.vrAvailable=ok
  if(ok&&viewport.compact)invalidate()
  pageLanguage(ok)
 }).catch(()=>{})
}).catch(error=>{
 console.error(error)
 $('status').textContent=t(error.message||'地球初始化失败')
})

let ready=false

export {loadTexture,corona,globe,haze,lunar,mU,moon,orbit,path,rail,ready,requestRelief,sats,station,sunBall,track,vertexShader,vehicles}

import {en} from '../i18n/locale.js'
// Local file origins cannot supply external image pixels to WebGL in standard Chrome.
// A standalone page already contains the pack. HTTP and the headset use normal URLs.
function loadPack(){
 if(window.atlasImages)return Promise.resolve(window.atlasImages)
 if(location.protocol!=='file:')return Promise.resolve(null)
 return new Promise((resolve,reject)=>{
  const script=document.createElement('script')
  script.src='../offline/textures.js'
  script.onload=()=>window.atlasImages?resolve(window.atlasImages):reject(new Error('离线影像包无效'))
  script.onerror=()=>reject(new Error('缺少离线影像包，请完整解压后打开'))
  document.head.append(script)
 })
}
export function createTextureSource(T){
 const loader=new T.TextureLoader()
 const pack=loadPack()
 return async file=>{
  const images=await pack
  const url=images?images[file]:file
  if(!url)throw new Error((en?'Missing texture: ':'影像包缺少 ')+file)
  // A pair of simultaneous cold starts can fill the loopback accept queue.
  // Retry transient URL failures only. An invalid embedded pack is definitive.
  for(let attempt=0;;attempt++){
   try{return await loader.loadAsync(url)}
   catch{
    if(images||attempt>=2)throw new Error((en?'Texture load failed · ':'影像加载失败 · ')+file)
    await new Promise(resolve=>window.setTimeout(resolve,180*(attempt+1)))
   }
  }
 }
}

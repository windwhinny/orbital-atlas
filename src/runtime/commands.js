function flipLayer(i){
 const key=layerKeys[i]
 layers[key]=!layers[key]
}
function choose(i){
 const patch=scenes[i]
 if(!patch)return
 transition(()=>applyPatch(patch))
 director.show(patch.annotation)
 mode=i
 tab=i===0?0:i===1?1:i===2?3:2
 refresh()
}
function setCamera(changes){
 director.pause()
 transition(()=>Object.assign(camera,changes))
}
function cameraChoice(i){setCamera({...earthView,focus:i})}
let savedEarthCamera
function navigate(i){
 if(i===camera.section)return
 bodyMenu=false
 if(onMoon()){
  if(camera.focus===0)moonBookmark={...camera}
  Object.assign(camera,earthBookmark)
 }
 if(camera.section===2)savedEarthCamera={...camera}
 if(i===2)setCamera(savedEarthCamera??{section:2})
 else setCamera(i===0?{section:i}:{...earthView,section:i,zoom:minZoom})
}

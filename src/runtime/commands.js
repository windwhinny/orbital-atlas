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
function navigate(i){setCamera({section:i})}

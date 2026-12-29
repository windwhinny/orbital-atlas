import {transition} from '../camera/flight.js'
import {zoomTree} from '../camera/ranges.js'
import {earthView} from '../camera/views.mjs'
import {flyToScale} from '../camera/zoom.js'
import {commitPatch} from '../lessons/registry.mjs'
import {director} from './directors.js'
import {registry} from './registry.js'
import {camera,lastScene,layers,state} from './state.js'
import {validateNote} from './teaching.js'
import {refresh} from '../ui/layout.js'
import {selectBody} from './targets.js'
import {setTab} from '../ui/session.js'

export function faceCut(){
 layers.cutYaw=camera.yaw
 layers.cutPitch=camera.pitch
}
function flipLayer(key){
 if(key==='interior'&&!layers.interior)faceCut()
 layers[key]=!layers[key]
}
function choose(id){
 const preset=registry.get(camera.body,id)
 if(!preset)return false
 const note=preset.annotation?validateNote(preset.annotation):null
 transition(()=>commitPatch(state,preset.patch))
 if(note)note.builtin=true
 director.show(note)
 lastScene.set(camera.body,id)
 if(preset.tab!==undefined)setTab(preset.tab)
 refresh()
 return true
}
function setCamera(changes){
 director.pause()
 transition(()=>Object.assign(camera,changes))
}
function cameraChoice(i){setCamera({...earthView,focus:i})}
function navigate(i){
 const id=zoomTree.breadcrumb(camera.body)[i]
 if(id!==camera.body&&zoomTree.isEntity(id))return selectBody(id)
 if(id)flyToScale(id===camera.body?zoomTree.path(id)[0]:id)
}

export {cameraChoice,choose,flipLayer,navigate,setCamera}

import {zoomTree} from '../camera/ranges.js'
import {createDirector} from '../lessons/director.mjs'
import {camera} from './state.js'
import {invalidate} from '../ui/session.js'

const directors=new Map(zoomTree.entities.map(({id})=>[id,createDirector({invalidate})]))
let director=directors.get(camera.body)
function selectDirector(id){
 director.pause()
 director=directors.get(id)
}

export {director,selectDirector}

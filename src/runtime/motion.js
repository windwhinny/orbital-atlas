import {motion} from './state.js'
import {invalidate} from '../ui/session.js'

function setDay(d){motion.day=Math.max(0,Math.min(d,364.9999))}
function setLunarPhase(value){
 motion.lunarKind=4
 motion.phase=Math.max(0,Math.min(7.99999,value))
 motion.timer=0
 invalidate()
}

export {setDay,setLunarPhase}

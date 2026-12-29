import {plateDemo} from './plates.js'
import {stops} from '../camera/ranges.js'
import {camera} from './state.js'
import {scrubbing} from '../input/xr.js'
import {advanceMotion} from '../motion/clock.mjs'
import {r} from './setup.js'
import {lunarSteps,motion,periods,satPeriods,years} from './state.js'
import {onMoon} from './targets.js'
import {displayDay,invalidate,lastHud,slide} from '../ui/session.js'

const rates={periods,years,lunarSteps,satPeriods}
function tickMotion(dt){
 const before=Math.floor(motion.phase*45),stage=motion.stage
 const heldChannel=scrubbing()&&slide?(slide.plates?'plates':slide.rings?'rings':slide.launch?'launch':slide.moon||slide.lunar?'phase':'date'):null
 const moving=motion.plates.playing,running=motion.launch.playing,forming=motion.saturn.playing
 rates.saturnActive=stops[camera.body].system==='saturn'
 advanceMotion(motion,dt,rates,heldChannel)
 if(plateDemo.open){
  if(moving&&(!motion.plates.playing||performance.now()-lastHud>(r.xr.isPresenting?100:60)))invalidate()
  return
 }
 if(stops[camera.body].portrait)return
 if(rates.saturnActive){
  if(forming&&(!motion.saturn.playing||performance.now()-lastHud>55))invalidate()
  return
 }
 if(stops[camera.body].launch){
  if(running&&(!motion.launch.playing||performance.now()-lastHud>70))invalidate()
  return
 }
 if(stops[camera.body].model)return
 if(before!==Math.floor(motion.phase*45)||stage!==motion.stage)invalidate()
 if(!onMoon()&&Math.floor(motion.day)!==displayDay&&(!motion.orbiting||!r.xr.isPresenting||performance.now()-lastHud>=110))invalidate()
}

export {tickMotion}

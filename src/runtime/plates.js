import {centerRegion,plateMap} from '../camera/plates.js'
import {plateDuration,plateModes} from '../motion/plates.mjs'
import {camera,motion,preview} from './state.js'
import {fold,invalidate} from '../ui/session.js'

// A local observation temporarily owns the controls. No preset is replayed.
const demo=document.documentElement.hasAttribute('data-plates')||preview.get('plates')==='1'
export const plateDemo={open:demo,mode:0}
export function showPlates(open){
 if(open&&camera.body!=='earth')return
 if(open)centerRegion(plateDemo.mode)
 plateDemo.open=open
 fold();invalidate()
}
export function chooseBoundary(index){
 if(Number.isInteger(index)&&index>=0&&index<plateModes.length){
  plateDemo.mode=index
  if(!plateMap.local)centerRegion(index)
 }
}
export function seekPlates(fraction){
 if(!Number.isFinite(fraction))return
 motion.plates.elapsed=Math.min(1,Math.max(0,fraction))*plateDuration
 motion.plates.playing=false
 invalidate()
}
export function playPlates(){
 const clock=motion.plates
 if(clock.elapsed>=plateDuration)clock.elapsed=0
 clock.playing=!clock.playing
}

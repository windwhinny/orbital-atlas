import {motion} from '../runtime/state.js'

// Temporary interface state is deliberately outside the three simulation controls.
let tab=motion.orbiting?1:-1,displayDay=-1
export const menuBounds={x:0,y:0,w:0,h:0}
let bodyMenu=false,hover='',slide=null,actions=[]
export let stratum=3
export function selectStratum(i){stratum=i}

export const mobileInset={x:0,y:0,w:0,h:0}
export const mobileArea={x:0,y:0,w:0,h:0}
export let drawer=''
export function setDrawer(name){drawer=name}
export function folded(){return !drawer&&!bodyMenu}
export function fold(){drawer='';setBodyMenu(false)}

let lastHud=0,hudDirty=false
function setTab(value){tab=value}
function setSlider(value){slide=value}
function setHover(value){hover=value}
function setBodyMenu(value){bodyMenu=value}
function invalidate(){hudDirty=true}
function beginHud(){
 lastHud=performance.now();hudDirty=false
 actions.length=0;slide=null;displayDay=Math.floor(motion.day)
}

export {actions,beginHud,bodyMenu,displayDay,hover,hudDirty,invalidate,lastHud,setBodyMenu,setHover,setSlider,setTab,slide,tab}

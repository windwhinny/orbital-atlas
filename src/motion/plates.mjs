import {RE} from './constants.mjs'
// Relative motion in a boundary-fixed frame. Each plate takes half the slip.
// One cm/year over one million years is 10 km.
export const plateDuration=20
export const plateRate=2
export const plateModes=[
 {name:'碰撞',x:-1,z:0,feature:'山脉隆起',note:'两侧大陆相向移动，岩层受到挤压，山脉逐渐隆起。'},
 {name:'张裂',x:1,z:0,feature:'裂谷展宽',note:'两侧向外拉开，中间的地块下陷，裂谷逐渐变宽。'},
 {name:'错动',x:0,z:1,feature:'河谷错开',note:'两侧沿边界反向滑动，原本相连的河谷逐渐错开。'}
]
export function plateSample(index,elapsed,out={}){
 const mode=plateModes[index]
 const fraction=Math.max(0,Math.min(1,elapsed/plateDuration))
 const km=plateRate*10*fraction
 out.fraction=fraction
 out.years=fraction*1e6
 out.km=km
 out.arc=km*.5*motionGain/RE
 out.x=mode.x*km*.5
 out.z=mode.z*km*.5
 return out
}
export function advancePlates(clock,dt,held){
 if(!clock.playing||held)return
 clock.elapsed=Math.min(plateDuration,clock.elapsed+dt*clock.rate)
 if(clock.elapsed>=plateDuration)clock.playing=false
}

// Position in a right-handed frame with the north pole on +Y and
// Greenwich on +X. A and B rotate oppositely about the same axis.
export const motionGain=50
export function geographicPoint(lat,lon,out){
 const a=lon*Math.PI/180,b=lat*Math.PI/180
 return out.set(Math.cos(a)*Math.cos(b),Math.sin(b),-Math.sin(a)*Math.cos(b))
}
export function boundaryAxis({lat,lon,heading},out){
 const az=heading*Math.PI/180,a=lon*Math.PI/180,b=lat*Math.PI/180
 const east=Math.sin(az),north=Math.cos(az)
 return out.set(Math.sin(a)*north-Math.cos(a)*Math.sin(b)*east,
  Math.cos(b)*east,Math.cos(a)*north+Math.sin(a)*Math.sin(b)*east)
}

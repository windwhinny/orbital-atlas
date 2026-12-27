export const earthView=Object.freeze({focus:0,view:0,lens:1,nearby:false})
export const lunarView=Object.freeze({...earthView,focus:2})
export function localMoonView(focus,yaw=0){
 return {...earthView,focus,yaw,pitch:0,zoom:1}
}

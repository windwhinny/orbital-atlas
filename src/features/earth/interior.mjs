import {RE} from '../../motion/constants.mjs'

// Depth below the surface in km. The crust is a continental example.
// See docs/GUIDE.zh-CN.md for the model's sources and approximations.
export const strata=[
 {name:'地壳',depth:0,color:'#e4c29b',material:'固态岩石',note:'这里取大陆地壳的代表厚度，海洋地壳更薄。'},
 {name:'地幔',depth:30,color:'#ed7951',material:'以固态岩石为主',note:'在漫长的地质年代里，地幔岩石可以缓慢流动。'},
 {name:'外核',depth:2890,color:'#ffb52f',material:'液态铁合金',note:'导电的液态金属流动，维持着地球的磁场。'},
 {name:'内核',depth:5150,color:'#fff2ae',material:'固态铁镍合金',note:'地心压力极高，炽热的铁镍合金仍保持固态。'}
].map((s,i,a)=>({...s,radius:(RE-s.depth)/RE,end:a[i+1]?.depth??RE}))
export const cutAngles=[90,120,180]
export function stratumAt(radius){
 for(let i=strata.length-1;i>0;i--)if(radius<=strata[i].radius)return i
 return 0
}

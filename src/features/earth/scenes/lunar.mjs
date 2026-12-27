import {lunarView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-005',id:'earth.lunar',body:'earth',title:'月食',icon:'lunar',order:60,button:'lesson6',tab:2,
 patch:{camera:lunarView,motion:{lunarKind:6,stage:2}},
 annotation:{type:'callout',anchor:'moon.center',content:{
  title:'月球进入地影',value:'月食',description:'地球位于太阳和月球之间。切换下方阶段，观察地影如何扫过月面。'
 }}
}

import {earthView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-010',id:'earth.satellites',body:'earth',title:'卫星轨道',icon:'sat',order:20,button:'lesson2',tab:3,
 patch:{camera:earthView,layers:{satellites:true,markers:true},motion:{satelliteRunning:true}},
 annotation:{type:'callout',anchor:'station.center',content:{
  title:'跟着天宫绕地球',value:'约 400 km',description:'天宫在近地轨道飞行。点选天宫的定位圈或在地球菜单中选择天宫，近看三舱结构。'
 }}
}

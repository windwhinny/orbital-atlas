import {earthView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-003',id:'earth.satellites',body:'earth',title:'卫星轨道',icon:'sat',order:20,button:'lesson2',tab:3,
 patch:{camera:earthView,layers:{satellites:true,markers:true},motion:{satelliteRunning:true}},
 annotation:{type:'callout',anchor:'station.center',content:{
  title:'跟着天宫绕地球',value:'约 400 km',description:'天宫在近地轨道飞行。切到空间站视角，可以从舷窗俯瞰地球。'
 }}
}

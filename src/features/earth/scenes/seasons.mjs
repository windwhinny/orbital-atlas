import {earthView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-002',id:'earth.seasons',body:'earth',title:'四季',icon:'seasons',order:10,button:'lesson1',tab:1,
 patch:{camera:earthView,layers:{heat:true},motion:{orbiting:true}},
 annotation:{type:'callout',anchor:'earth.axis.tilt',content:{
  title:'为什么有四季？',value:'地轴倾角 {{earth.axialTilt}}°',description:'地轴在公转时保持倾斜。拖动日期轴，看看太阳直射点如何南北移动，再比较夏至和冬至的昼长。'
 }}
}

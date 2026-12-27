import {earthView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-001',id:'earth.day',body:'earth',title:'昼夜',icon:'day',order:0,button:'lesson0',tab:0,
 patch:{camera:earthView,motion:{spinning:true}},
 annotation:{type:'callout',anchor:'earth.axis',content:{
  title:'自转带来昼夜',value:'地轴倾角 {{earth.axialTilt}}°',description:'地球绕这条轴自转。一个地方转向太阳就是白天，转到背光面就是黑夜。'
 }}
}

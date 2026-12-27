import {lunarView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-005',id:'earth.solar',body:'earth',title:'日食',icon:'solar',order:50,button:'lesson5',tab:2,
 patch:{camera:lunarView,motion:{lunarKind:5,stage:1}},
 annotation:{type:'callout',anchor:'sun.center',content:{
  title:'月亮挡住太阳',value:'日食',description:'月球运行到地球和太阳之间，影子落在地球上。用望远镜观察遮挡过程。'
 }}
}

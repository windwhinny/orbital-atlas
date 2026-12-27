import {lunarView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-005',id:'earth.phases',body:'earth',title:'月相',icon:'moon',order:40,button:'lesson4',tab:2,
 patch:{camera:lunarView,motion:{lunarKind:4,phasePlayback:'step',phase:1}},
 annotation:{type:'callout',anchor:'moon.center',content:{
  title:'月亮为什么有圆缺？',value:'月相',description:'太阳照亮半个月球。从地球看，能看到的亮面比例随月球位置而变。'
 }}
}

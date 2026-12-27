import {localMoonView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-004',id:'moon.earth',body:'moon',title:'地球盈亏',icon:'globe',order:10,button:'moonScene1',
 patch:{camera:localMoonView(2),motion:{lunarKind:4,phasePlayback:'continuous',auto:true,timer:0}},
 annotation:{type:'callout',anchor:'earth.center',content:{
  title:'地球盈亏',value:'月球视角',description:'从月球看，地球也有盈亏。当地球上看到新月时，月球上看到的地球接近全亮。'
 }}
}

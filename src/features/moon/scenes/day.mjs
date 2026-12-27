import {localMoonView} from '../../../camera/views.mjs'
export default {
 requirement:'SCENE-004',id:'moon.day',body:'moon',title:'月球昼夜',icon:'day',order:0,button:'moonScene0',
 patch:{camera:localMoonView(0),motion:{lunarKind:4,phasePlayback:'continuous',auto:true,timer:0}},
 annotation:{type:'callout',anchor:'moon.illuminatedSide',content:{
  title:'月球昼夜',value:'月球视角',description:'月球也在自转。观察阳光如何扫过月面，背向地球的一侧也会迎来白天。'
 }}
}

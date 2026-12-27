export const preset1=({earthView,lunarView})=>({1:{camera:earthView,layers:{heat:true},motion:{orbiting:true},
 annotation:{type:'callout',anchor:'earth.axis.tilt',content:{
  title:'为什么有四季？',value:'地轴倾角 {{earth.axialTilt}}°',description:'地轴在公转时保持倾斜。拖动日期轴，看看太阳直射点如何南北移动，再比较夏至和冬至的昼长。'
 }}
}})

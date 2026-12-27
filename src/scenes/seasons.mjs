export const preset1=({earthView,lunarView})=>({1:{camera:earthView,layers:{heat:true},motion:{orbiting:true},
 annotation:{type:'callout',anchor:'earth.axis.tilt',content:{
  title:'为什么有四季？',value:'地轴倾角 {{earth.axialTilt}}°',description:'地轴倾斜时，公转会改变各地的太阳高度和昼长。试试在下方切换地轴倾角。'
 }}
}})

export function beijingLesson(){
 const place='earth.locations.beijing'
 const steps=[
  [78,place,'北京为什么夏天更热？','北纬 40°','先找到北京。接下来，我们固定观察地点，比较夏至和冬至的阳光。'],
  [171,'earth.axis.tilt','地轴倾角','{{earth.axialTilt}}°','金色弧线标出地轴与轨道面垂线的夹角。公转时，地轴在太空中的指向基本不变。'],
  [171,place,'夏至的正午','{{beijing.noon}}°','太阳升得高，同一束光照在更小的地面上，单位面积接收的能量更多。'],
  [171,place,'夏至的白昼','{{beijing.hours}} 小时','北半球朝向太阳。北京随地球转一圈，在向阳面停留的时间更长。'],
  [355,place,'冬至再看北京','{{beijing.noon}}°','正午阳光更斜，能量分散到更大面积。白昼也缩短到约 {{beijing.hours}} 小时。'],
  [171,place,'夏天为何更热','夏至与冬至','北京夏至正午太阳更高，白昼也更长。这两个因素共同增加了日照能量。']
 ]
 return steps.map(([day,anchor,title,value,description],i)=>({
  id:'beijing-'+i,type:'callout',anchor,content:{title,value,description},
  highlight:{type:'pulse',target:anchor},comparison:i===5,
  patch:{
   camera:{section:2,focus:0,year:false,nearby:false,view:0,lens:1,pitch:i===1?-.39:.07,yaw:i===1?0:.46,zoom:i===1?.86:.895},
   motion:{day,spinning:false,orbiting:false,turnLeft:0,tilt:true,angle:-3.95,auto:false},
   layers:{heat:i>=2&&i!==3,heatKind:2,axis:i===1,night:true,clouds:true,rays:false,satellites:false,field:false,wind:false}
  }
 }))
}

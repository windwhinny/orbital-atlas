// Radii in km. Meridian selects the initial feature, roll is a camera choice.
// Textures use east-positive longitude, north at the top.
export const portraits=[
 ['mercury','水星',2439.7,2439.7,.03,.69,.09,'撞击坑密布的岩石表面'],
 ['venus','金星',6051.8,6051.8,2.64,.58,-.08,'厚厚的云层遮住了地表'],
 ['mars','火星',3396.2,3376.2,25.19,.30,.17,'铁氧化物让地表呈现红色'],
 ['jupiter','木星',71492,66854,3.13,.386,-.09,'大红斑是持续多年的巨大风暴'],
 ['uranus','天王星',25559,24973,82.23,.52,1.42,'自转轴几乎平躺在轨道面上'],
 ['neptune','海王星',24764,24341,28.32,.55,.25,'高空冰晶云在蓝色大气中格外明亮'],
 ['pluto','冥王星',1188.3,1188.3,57.5,.535,.11,'浅色的心形区域是汤博区']
].map(([id,name,radius,polar,tilt,meridian,roll,feature],index)=>
 Object.freeze({id,name,radius,polar,tilt,meridian,roll,feature,index,file:id+'.jpg'}))

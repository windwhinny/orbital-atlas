export const preset2=({earthView,lunarView})=>({2:{camera:earthView,layers:{satellites:true,markers:true},motion:{satelliteRunning:true},
 annotation:{type:'callout',anchor:'station.center',content:{
  title:'跟着天宫绕地球',value:'约 400 km',description:'天宫在近地轨道飞行。切到空间站视角，可以从舷窗俯瞰地球。'
 }}
}})

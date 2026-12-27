// Pull shared values once after the observer and bodies are positioned.
export function createBindings({T,U,lunar,sunBall,motion,calendar,obliquity}){
 const sunlight=new T.Vector3(),values=Object.create(null)
 const rad=Math.PI/180
 let lastDay=-1
 function sync(){
  sunlight.copy(lunar.visible&&sunBall.visible?sunBall.position:U.sun.value).normalize()
  const day=Math.floor(motion.day)
  if(day===lastDay)return false
  lastDay=day
  const {dec,month,date}=calendar(motion.day)
  values['earth.axialTilt']=String(obliquity)
  values['earth.date']=(month+1)+'月'+date+'日'
  values['beijing.noon']=(50+dec/rad).toFixed(1)
  values['beijing.hours']=(24*Math.acos(-Math.tan(40*rad)*Math.tan(dec))/Math.PI).toFixed(1)
  return true
 }
 function format(str,display=value=>value){return str.replace(/\{\{([.\w]+)\}\}/g,(_,key)=>display(values[key]??'—'))}
 sync(false)
 return {sunlight,values,sync,format}
}

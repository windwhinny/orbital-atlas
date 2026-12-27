// Pull shared values once after the observer and bodies are positioned.
export function createBindings({T,U,lunar,sunBall,motion,calendar}){
 const sunlight=new T.Vector3(),values=Object.create(null)
 const rad=Math.PI/180
 let lastDay=-1,lastTilt
 function sync(flying){
  sunlight.copy(lunar.visible&&sunBall.visible&&!flying?sunBall.position:U.sun.value).normalize()
  const day=Math.floor(motion.day)
  if(day===lastDay&&motion.tilt===lastTilt)return false
  lastDay=day;lastTilt=motion.tilt
  const {dec,month,date}=calendar(day)
  values['earth.axialTilt']=motion.tilt?'23.44':'0'
  values['earth.date']=(month+1)+'月'+date+'日'
  values['beijing.noon']=(50+dec/rad).toFixed(1)
  values['beijing.hours']=(24*Math.acos(-Math.tan(40*rad)*Math.tan(dec))/Math.PI).toFixed(1)
  return true
 }
 function format(str){return str.replace(/\{\{([.\w]+)\}\}/g,(_,key)=>values[key]??'—')}
 sync(false)
 return {sunlight,values,sync,format}
}

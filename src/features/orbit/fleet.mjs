// Physical dimensions in km. These are illustrative orbits, not live tracking data.
export const craftStop=-3.45
const vehicle=(id,name,model,index,altitude,range,limit,number=null)=>Object.freeze({
 kind:'entity',id,name,model,index,altitude,range,radius:index<0?.043:.006,icon:model==='tiangong'?'station':'sat',
 typeLabel:index<0?'空间站':'教学卫星',number,inMenu:index<0,
 parent:'earth',pivot:id,stop:craftStop,maxZoom:Math.exp(-craftStop)*limit
})
export const fleet=Object.freeze([
 vehicle('station','天宫','tiangong',-1,400,.082,2.3),
 ...Array.from({length:35},(_,i)=>{
  const number=String(i+1).padStart(2,'0')
  return vehicle('sat-'+number,'卫星 '+number,'satellite',i,550+325*Math.floor(i/7),.007,2.1,number)
 })
])
export function satelliteClocks(){
 return fleet.slice(1).map(({altitude})=>({
  angle:0,playing:true,speed:1,period:2*Math.PI*Math.sqrt((6371+altitude)**3/398600.44)
 }))
}

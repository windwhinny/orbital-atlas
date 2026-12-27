function setDay(d){motion.day=T.MathUtils.clamp(d,0,364.9999)}
const names=['昼夜','四季','卫星轨道','天宫舷窗','月相','日食','月食']
const seasons=['春分','夏至','秋分','冬至'],phases=['新月','蛾眉月','上弦月','盈凸月','满月','亏凸月','下弦月','残月']
// Day zero is January 1. Equal solar-longitude quarters anchored to typical civil dates.
const starts=[0,31,59,90,120,151,181,212,243,273,304,334,365]
const terms=[78,171,265,355]
const midpoints=starts.slice(0,12).map((d,i)=>(d+starts[i+1])/2)
function longitudeAt(d){
 let index=3;while(index>=0&&terms[index]>d)index--
 const a=index<0?terms[3]-365:terms[index],b=index===3?365+terms[0]:terms[index+1]
 return (index+(d-a)/(b-a))*pi/2
}
let cachedDay,cachedTilt,cachedCalendar
function calendar(d){
 if(d===cachedDay&&motion.tilt===cachedTilt)return cachedCalendar
 cachedDay=d;cachedTilt=motion.tilt
 const month=starts.findLastIndex?starts.findLastIndex(v=>v<=d):starts.filter(v=>v<=d).length-1
 const longitude=longitudeAt(d)
 const dec=motion.tilt?Math.asin(Math.sin(rad*23.44)*Math.sin(longitude)):0
 let m=11;while(m>=0&&midpoints[m]>d)m--
 const start=m<0?midpoints[11]-365:midpoints[m],end=m===11?365+midpoints[0]:midpoints[m+1]
 return cachedCalendar={month,date:Math.floor(d)-starts[month]+1,longitude,dec,climateMonth:m+(d-start)/(end-start)+12}
}

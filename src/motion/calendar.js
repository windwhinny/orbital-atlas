import {obliquity,pi,rad} from './constants.mjs'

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
let cachedDay
const cachedCalendar={}
function calendar(d){
 if(d===cachedDay)return cachedCalendar
 cachedDay=d
 const month=starts.findLastIndex?starts.findLastIndex(v=>v<=d):starts.filter(v=>v<=d).length-1
 const longitude=longitudeAt(d)
 const dec=Math.asin(Math.sin(rad*obliquity)*Math.sin(longitude))
 let m=11;while(m>=0&&midpoints[m]>d)m--
 const start=m<0?midpoints[11]-365:midpoints[m],end=m===11?365+midpoints[0]:midpoints[m+1]
 cachedCalendar.month=month
 cachedCalendar.date=Math.floor(d)-starts[month]+1
 cachedCalendar.longitude=longitude;cachedCalendar.dec=dec
 cachedCalendar.climateMonth=m+(d-start)/(end-start)+12
 return cachedCalendar
}

export {calendar,longitudeAt,midpoints,phases,seasons,starts,terms}

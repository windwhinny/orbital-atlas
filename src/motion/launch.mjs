import {RE,tau} from './constants.mjs'

// Illustrative, time-compressed flight. Hermite knots are [seconds, km, km/s].
// Arc length uses RE as the reference radius. Circular coast is analytic.
const mu=398600.44
export const circular=Math.sqrt(mu/(RE+400)),period=tau*(RE+400)/circular
const rise=[[0,0,0],[10,.26,.055],[60,11,.46],[145,73,.95]]
const climb=[...rise,[300,233,1.12],[510,400,0]]
const east=[[0,0,0],[18,0,0],[60,2,.16],[145,78,1.72]]
const injection=[...east,[310,535,3.96],[510,1630,circular*RE/(RE+400)]]
const lift=[[0,0],[4,9],[13,88],[19,145],[22,154]]
const deploy=[...lift,[33,425],[37,510],[41,522],[46,536],[51,554],[54,560],[82,560+period]]
export const launchDuration=deploy.at(-1)[0]
export function clamp01(n){return Math.max(0,Math.min(n,1))}
export function ramp(n,a,b){const u=clamp01((n-a)/(b-a));return u*u*(3-2*u)}
function sample(keys,t){
 for(let i=1;i<keys.length;i++){
  const [end,b,v]=keys[i]
  if(t>end)continue
  const [start,a,u]=keys[i-1],h=end-start,f=(t-start)/h
  if(u===undefined)return a+(b-a)*f
  return a+(b-a)*f*f*(3-2*f)+h*f*(1-f)*(u*(1-f)-v*f)
 }
 return keys.at(-1)[1]
}
function distance(t){
 if(t>510)return 1630+(t-510)*circular*RE/(RE+400)
 return sample(injection,t)
}
export function launchPose(elapsed,out={}){
 const t=sample(deploy,elapsed)
 const h=sample(climb,t),angle=distance(t)/RE
 const up=(sample(climb,t+.01)-h)*100
 const east=(distance(t+.01)-angle*RE)*100*(RE+h)/RE
 const v=Math.hypot(up,east),cut=510
 const engine=t>0&&t<144?1:t>=151&&t<cut?2:0
 const air=Math.exp(-h/8.2)
 const heat=clamp01(Math.sqrt(air)*v**3*6.9)
 const split=ramp(t,145,161),open=ramp(t,511,523),release=ramp(t,523,543)
 const phase=t===0?'等待点火':t<145?'一级推进':t<151?'一级分离':t<cut?'二级推进':
  t<523?'入轨 · 开舱':t<536?'星箭分离':t<550?'展开太阳翼':'卫星在轨'
 const pitch=t<1?0:Math.atan2(east,up)
 return Object.assign(out,{elapsed,t,h,angle,v,engine,air,heat,split,open,release,phase,pitch,
  fuel1:clamp01(1-t/144),fuel2:clamp01(1-(t-151)/(cut-151)),
  wings:ramp(t,536,549)})
}
export function advanceLaunch(m,dt,held){
 if(!m.playing||held)return
 m.elapsed=Math.min(launchDuration,m.elapsed+dt*m.rate)
 if(m.elapsed>=launchDuration)m.playing=false
}

import {RE,tau} from './constants.mjs'

// Illustrative, time-compressed flight. Hermite knots are [seconds, km, km/s].
// Arc length uses RE as the reference radius. Circular coast is analytic.
const mu=398600.44
export const circular=Math.sqrt(mu/(RE+400)),period=tau*(RE+400)/circular
const rise=[[0,0,0],[10,.26,.055],[60,11,.46],[145,73,.95]]
const climb=[...rise,[300,233,1.12],[510,400,0]]
const returnArc=[...rise,[240,142,.48],[298,156,0],[432,79,-1.14],[500,9,-.48],[550,0,-.06]]
const east=[[0,0,0],[18,0,0],[60,2,.16],[145,78,1.72]]
const injection=[...east,[310,535,3.96],[510,1630,circular*RE/(RE+400)]]
const ballistic=[...east,[220,253,2.98],[432,878,2.94],[500,1025,.48],[550,1032,.012]]
const lift=[[0,0],[4,9],[13,88],[19,145],[22,154]]
const deploy=[...lift,[33,425],[37,510],[41,522],[46,536],[51,554],[54,560],[82,560+period]]
const ocean=[...lift,[28,220],[34,298],[42,469],[48,539],[52,550],[56,554]]
export function duration(orbit){return orbit?82:56}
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
function distance(t,orbit){
 if(orbit&&t>510)return 1630+(t-510)*circular*RE/(RE+400)
 return sample(orbit?injection:ballistic,t)
}
export function launchPose(elapsed,orbit,out={}){
 const t=sample(orbit?deploy:ocean,elapsed)
 const heights=orbit?climb:returnArc
 const h=sample(heights,t),angle=distance(t,orbit)/RE
 const up=(sample(heights,t+.01)-h)*100
 const east=(distance(t+.01,orbit)-angle*RE)*100*(RE+h)/RE
 const v=Math.hypot(up,east),cut=orbit?510:220
 const engine=t>0&&t<144?1:t>=151&&t<cut?2:0
 const air=Math.exp(-h/8.2)
 const heat=clamp01(Math.sqrt(air)*v**3*6.9)
 const split=ramp(t,145,161),open=orbit?ramp(t,511,523):0
 const release=orbit?ramp(t,523,543):0
 const detached=orbit?0:ramp(t,224,246)
 const phase=t===0?'等待点火':t<145?'一级推进':t<151?'一级分离':t<cut?'二级推进':
  orbit?(t<523?'入轨 · 开舱':t<536?'星箭分离':t<550?'展开太阳翼':'卫星在轨'):
  t<245?'试验舱分离':t<298?'关机滑行':t<412?'下降滑行':t<470?'再入大气':t<550?'减速下落':'落入海面'
 const pitch=t<1?0:Math.atan2(east,up)
 return Object.assign(out,{elapsed,orbit,t,h,angle,v,engine,air,heat,split,open,release,detached,phase,pitch,
  tilt:t>=550&&!orbit?3.02:pitch,
  fuel1:clamp01(1-t/144),fuel2:clamp01(1-(t-151)/(cut-151)),
  wings:orbit?ramp(t,536,549):0,splash:orbit?0:ramp(t,550,551.5)})
}
export function advanceLaunch(m,dt,held){
 if(!m.playing||held)return
 const end=duration(m.orbit)
 m.elapsed=Math.min(end,m.elapsed+dt*m.rate)
 if(m.elapsed>=end)m.playing=false
}

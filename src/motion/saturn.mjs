// km, seconds of lesson playback. This is a tidal disruption hypothesis,
// not an ephemeris or an integration of the original satellite's orbit.
export const saturnRadius=60268,polarRadius=54364,ringRadius=128400
export const saturnRange=303000,formationEnd=44,iceRadius=.012
export const stages=[[0,'卫星绕行'],[9,'潮汐拉伸'],[16,'解体'],[27,'剪切成带'],[formationEnd,'星环形成']]
export function ringState(){
 return {elapsed:formationEnd,playing:false,rate:1,spin:true,spinAngle:0,drifting:true,drift:0}
}
export function advanceRings(m,dt,held){
 if(m.spin)m.spinAngle=(m.spinAngle+dt*.093)%(2*Math.PI)
 if(m.playing&&!held){
  m.elapsed=Math.min(formationEnd,m.elapsed+dt*m.rate)
  if(m.elapsed>=formationEnd)m.playing=false
 }else if(!held&&m.drifting&&m.elapsed===formationEnd)m.drift+=dt*.056*m.rate
}
function smooth(v,a,b){const x=Math.max(0,Math.min(1,(v-a)/(b-a)));return x*x*(3-2*x)}
export function sampleRings(m,out={}){
 const t=m.elapsed
 const tearing=smooth(t,8,17),spread=smooth(t,12,30)
 // Different orbital radii shear the stream. Late collisions dissipate
 // vertical motion and distribute debris over many revolutions.
 const settle=smooth(t,26,43),debris=smooth(t,11,18)
 const radius=ringRadius+30000*(1-smooth(t,0,15))
 const phase=-.61+(t-formationEnd)*.215-4.29*(1-smooth(t,0,12))+m.drift
 const focusSize=(805-669*smooth(t,9,17.8))*(iceRadius/136)**smooth(t,18,29)
 out.drift=m.drift;out.radius=radius;out.phase=phase;out.tearing=tearing;out.spread=spread
 out.debris=debris;out.settle=settle;out.focusSize=focusSize
 out.shear=Math.max(0,t-12)*.68*spread+m.drift
 out.phaseIndex=t<9?0:t<16?1:t<27?2:t<43?3:4
 return out
}

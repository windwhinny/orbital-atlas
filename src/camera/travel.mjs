// All distances in km. Progress is a function of the current zoom, so reversing
// the wheel retraces the same path without starting a second animation.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const mix=(a,b,t)=>(1-t)*a+t*b
function smooth(x,a=0,b=1){
 const u=clamp((x-a)/(b-a),0,1)
 return u*u*(3-2*u)
}
export const entry=.56
const centred=1.08
export const entryZoom=Math.exp(entry)

export function mixDistance(start,end,t){
 if(t<=0)return start
 if(t>=1)return end
 return start*Math.pow(end/start,t)
}

export const opticalZoom=Object.freeze({optical:true})
export function stepZoom(value,target,dt,profile){
 const {optical,approach,stop}=profile
 const gap=Math.log(target/value)
 if(Math.abs(gap)<(optical ? .0005 : .00015))return target
 let speed=6
 if(!optical){
  const s=-Math.log(value)
  const pair=smooth(s,.58,.96)*(1-smooth(s,1.36,1.7))
  speed=1.68-.86*pair-.94*smooth(s,2,2.32)*(1-smooth(s,2.95,3.5))
  if(profile.portrait)speed+=2.5*smooth(s,.17,1.5)
  if(approach&&s<0){
   speed-=.88*smooth(-s,1.65,2.35)
   // Logarithmic flight over more than six orders of magnitude. Leave
   // enough time to resolve grains before approaching the selected block.
   if(approach.base/approach.close>1e6)speed*=1-.45*smooth(-s,1.06,1.5)*(1-smooth(-s,2.5,3.32))
   if(target===Math.exp(-stop))speed=Math.min(speed,Math.sqrt(3.2*Math.abs(gap)))
  }
 }
 const step=Math.min(optical ? .04 : .045,dt)*speed
 return value*Math.exp(clamp(gap*(-Math.expm1(-dt*(optical?20:13))),-step,step))
}

export function advancePhase(value,goal,dt,seconds){
 return value+clamp(goal-value,-dt/seconds,dt/seconds)
}
function rangeWeight(phase){
 const u=smooth(phase)
 return u*(.13+.87*u*u)
}

// A target only supplies physical framing and optional preset positions.
// Compute the final distance BEFORE the turn so every preset and manual zoom
// keeps the horizon moving as the selected model becomes large on screen.
export function sampleApproach(out,zoom,stop,base,profile){
 const {close,safe,overviewPhase=0,overviewRange=0,transferPhase=0,transferRange=0,transferWeight=1}=profile
 const s=Math.log(zoom),u=clamp((s-centred)/(-stop-centred),0,1)
 const travel=smooth(u*(2-u))
 let range=base*Math.exp(-s-(Math.log(base/close)+stop)*travel)
 const progress=smooth(u)
 if(transferPhase>0&&transferPhase<1&&transferRange>range){
  const bridge=1-Math.abs(2*transferPhase-1)
  range=mixDistance(range,transferRange,progress*transferWeight*rangeWeight(bridge))
 }
 const overview=rangeWeight(overviewPhase)*progress
 if(overview>0){
  const far=mix(base,overviewRange*Math.exp(-stop-s),progress)
  range=mixDistance(range,far,overview)
 }
 let turn=0
 if(range<=close)turn=1
 else if(range<safe){
  const descent=Math.log(safe/range)/Math.log(safe/close)
  const fill=(close/range-close/safe)/(1-close/safe)
  turn=smooth(.48*descent+.52*fill)
 }
 const t=clamp((s-entry)/(centred-entry),0,1)
 out.join=t*t*t*(t*(6*t-15)+10)
 out.range=range
 out.turn=turn
 out.overview=overview
 return out
}

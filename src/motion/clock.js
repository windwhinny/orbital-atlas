const turnDuration=16
function showDay(){
 if(motion.turnLeft){motion.turnLeft=0;return}
 Object.assign(motion,{spinning:false,orbiting:false,turnLeft:turnDuration})
}
function tickMotion(dt){
 if(motion.turnLeft&&motion.spinning)motion.turnLeft=0
 if(motion.turnLeft>0){
  const d=Math.min(dt,motion.turnLeft)
  motion.angle+=tau*d/turnDuration;motion.turnLeft-=d
  if(!motion.turnLeft)invalidate()
 }else if(motion.spinning)motion.angle+=tau*dt/periods[motion.spinSpeed]
 if(motion.orbiting&&!(tab===1&&scrubbing()))motion.day=(motion.day+dt*365/years[motion.orbitSpeed])%365
 if(motion.satelliteRunning)motion.orbitTime=(motion.orbitTime-tau*dt/satPeriods[motion.satelliteSpeed])%tau
 if(motion.auto&&onMoon()&&motion.lunarKind===4){
  if(!scrubbing()){
   const previous=Math.floor(motion.phase*45)
   motion.phase=(motion.phase+dt/lunarSteps[motion.lunarSpeed])%8
   if(previous!==Math.floor(motion.phase*45))invalidate()
  }
 }else if(motion.auto&&!((onMoon()||tab===2)&&scrubbing())){
  motion.timer+=dt
  if(motion.timer>=lunarSteps[motion.lunarSpeed]){moveMoon(1);invalidate()}
 }
 if(!onMoon()&&Math.floor(motion.day)!==displayDay&&(!motion.orbiting||!r.xr.isPresenting||performance.now()-lastHud>=110))invalidate()
}
function moveMoon(step){
 if(motion.lunarKind===4)motion.phase=(Math.floor(motion.phase)+step+8)%8
 else motion.stage=(motion.stage+step+5)%5
 motion.timer=0
}

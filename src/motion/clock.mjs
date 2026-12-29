import {advancePlates} from './plates.mjs'
import {advanceSpin} from './rotation.mjs'
import {advanceRings} from './saturn.mjs'
import {advanceLaunch} from './launch.mjs'
// Owns elapsed time only. Input may hold one channel while the others keep running.
export function advanceMotion(m,dt,rates,heldChannel){
 const {periods,years,lunarSteps,satPeriods}=rates
 if(m.spins)for(const clock of m.spins)advanceSpin(clock,dt)
 if(m.saturn)advanceSpin(m.saturn,dt)
 if(m.saturn&&(rates.saturnActive||m.saturn.playing))advanceRings(m.saturn,dt,heldChannel==='rings')
 if(m.plates)advancePlates(m.plates,dt,heldChannel==='plates')
 if(m.launch)advanceLaunch(m.launch,dt,heldChannel==='launch')
 if(m.spinning)m.angle+=2*Math.PI*dt/periods[m.spinSpeed]
 if(m.orbiting&&heldChannel!=='date'){
  const day=m.day+dt*365/years[m.orbitSpeed]
  if(day>=365)m.elapsedYears=(m.elapsedYears??0)+Math.floor(day/365)
  m.day=day%365
 }
 if(m.satelliteRunning)m.orbitTime=(m.orbitTime-2*Math.PI*dt/satPeriods[m.satelliteSpeed])%(2*Math.PI)
 if(m.satellites)for(const sat of m.satellites){
  if(!sat.playing)continue
  const seconds=sat.speed===3?sat.period:satPeriods[sat.speed]*sat.period/satPeriods[3]
  sat.angle=(sat.angle-2*Math.PI*dt/seconds)%(2*Math.PI)
 }
 if(!m.auto||heldChannel==='phase')return
 const seconds=lunarSteps[m.lunarSpeed]
 if(m.lunarKind===4&&m.phasePlayback==='continuous'){
  m.phase=(m.phase+dt/seconds)%8
  return
 }
 m.timer+=dt
 const steps=Math.floor(m.timer/seconds)
 if(!steps)return
 m.timer-=steps*seconds
 if(m.lunarKind===4)m.phase=(Math.floor(m.phase)+steps)%8
 else m.stage=(m.stage+steps)%5
}

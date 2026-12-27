// Signed sidereal periods in Earth days, JPL Planetary Physical Parameters.
// North-up texture coordinates. Negative periods encode retrograde rotation once.
export const sidereal=Object.freeze({
 mercury:58.6462,venus:-243.018,earth:.99726968,mars:1.02595676,jupiter:.41354,
 saturn:.44401,uranus:-.71833,neptune:.67125,pluto:-6.3872
})
const demos=[180,60,20]
export function rotationPeriod(id,speed){
 const days=sidereal[id]
 return speed===3?days*86400:Math.sign(days)*demos[speed]
}
export function spinClock(id,spin=false){
 return {id,spin,spinSpeed:1,spinAngle:0}
}
export function advanceSpin(clock,dt){
 if(clock.spin)clock.spinAngle=(clock.spinAngle+2*Math.PI*dt/rotationPeriod(clock.id,clock.spinSpeed))%(2*Math.PI)
}

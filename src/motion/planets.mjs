// Heliocentric distances in AU. Rounded JPL J2000 elements (a,e,I,L,varpi,node).
// The lesson clock is a repeating model year, not a real-time ephemeris.
export const planets=[
  ['太阳','#ffe3a6',0],['地球','#9cdeff',1,0,0,0,0,0],
  ['木星','#efc399',5.20289,.04839,1.3044,34.3964,14.728,100.474],
  ['土星','#ffe5b0',9.53668,.05386,2.486,49.954,92.599,113.662],
  ['天王星','#95e5f4',19.18916,.04726,.773,313.238,170.954,74.017],
  ['海王星','#86b5ff',30.06992,.00859,1.77,-55.12,44.965,131.784],
  ['火星','#ffa68e',1.52371,.09339,1.85,-4.553,-23.944,49.560],
  ['金星','#f8ddbd',.72334,.00678,3.395,181.979,131.602,76.680],
  ['水星','#c9cdd8',.38710,.20564,7.005,252.25,77.458,48.331],
  ['冥王星','#d9bfad',39.48212,.248827,17.14,238.929,224.069,110.304]
 ]

export function eccentricAnomaly(a,e,L,peri,day){
 const m=(L-peri)*Math.PI/180+day*Math.PI*2/(365.25*a**1.5)
 let E=m
 for(let i=0;i<5;i++)E-=(E-e*Math.sin(E)-m)/(1-e*Math.cos(E))
 return E
}

// The distant orbit line and the close-up camera share the same ellipse.
export function createEllipse(T,[,,a,e,inc,L,peri,node]){
 const z=new T.Vector3(0,0,1),x=new T.Vector3(1,0,0),rad=Math.PI/180
 const rot=new T.Quaternion().setFromAxisAngle(z,node*rad)
  .multiply(new T.Quaternion().setFromAxisAngle(x,inc*rad))
  .multiply(new T.Quaternion().setFromAxisAngle(z,(peri-node)*rad))
 const b=a*Math.sqrt(1-e*e)
 const point=(p,E)=>p.set(a*(Math.cos(E)-e),b*Math.sin(E),0).applyQuaternion(rot)
 const anomaly=day=>eccentricAnomaly(a,e,L,peri,day)
 // Columns of a centred conic. At delta=0 both coefficients vanish,
 // so the local arc passes exactly through the body even at Pluto.
 function columns(day,u,v){
  const E=anomaly(day),c=Math.cos(E),s=Math.sin(E)
  u.set(a*c,b*s,0).applyQuaternion(rot)
  v.set(-a*s,b*c,0).applyQuaternion(rot)
 }
 return {point,columns,normal:z.applyQuaternion(rot),a,e,at:(p,day)=>point(p,anomaly(day))}
}
export function orbitalDay(m){return (m.elapsedYears??0)*365+m.day}

// Geocentric coordinates in km. X points to the Sun, Z is ecliptic north.
// This state is independent of the camera. The eclipse controls are sampled
// alignments and the phase control specifies longitude relative to the Sun.
export function createCelestialModel({T,AU,D}){
 const sun=new T.Vector3(AU,0,0),moon=new T.Vector3()
 const orbitTilt=new T.Quaternion(),y=new T.Vector3(0,1,0)
 const inclination=5.145*Math.PI/180
 function sample({lunarKind,phase,stage}){
  const solar=lunarKind===5,phases=lunarKind===4
  const distance=solar?363000:D
  const alpha=phases?phase*Math.PI/4:solar?0:Math.PI
  const height=phases?distance*Math.sin(inclination)*Math.cos(alpha):(stage-2)*(solar?1820:4600)
  const r=Math.sqrt(distance*distance-height*height)
  moon.set(r*Math.cos(alpha),r*Math.sin(alpha),height)
  orbitTilt.setFromAxisAngle(y,phases?-inclination:-Math.atan2(height,solar?r:-r))
 }
 return {sun,moon,orbitTilt,sample}
}

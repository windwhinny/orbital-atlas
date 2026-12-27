// These three records keep their identities for the lifetime of the app.
// The selected lesson and expanded toolbar are UI hints, never simulation inputs.
const camera={focus:0,view:0,lens:1,year:false,nearby:false,section:2,yearYaw:0,yearPitch:.57,yearZoom:1,zoom:1,pitch:-.12,yaw:-2.00}
const baseLayers={night:true,heat:false,satellites:false,axis:false,field:false,wind:false,rays:true,clouds:true,heatKind:1,markers:true}
const layers={...baseLayers}
// A shareable local teaching view. The ordinary startup preset stays unchanged.
const preview=new URLSearchParams(location.search)
if(preview.get('axis')==='1')layers.axis=true
const motion={
 spinning:true,spinSpeed:1,angle:-1.55,orbiting:false,orbitSpeed:1,day:0,tilt:true,
 lunarKind:4,phase:1,stage:1,auto:false,timer:0,lunarSpeed:1,
 satelliteRunning:true,satelliteSpeed:1,orbitTime:0,turnLeft:0
}
if(preview.get('year')==='1'){
 camera.year=true;camera.yearPitch=.76;camera.yearZoom=1.08
 motion.orbiting=preview.get('play')==='1'
}
const state={camera,layers,motion}
const layerKeys=['night','heat','satellites','axis','field','wind','rays','clouds']
const periods=[180,60,20,86400],years=[120,48,20,31556926],lunarSteps=[6,3,1.5],satPeriods=[180,60,20,tau*Math.sqrt(R0**3/398600.44)]
const earthView={focus:0,view:0,lens:1,year:false,nearby:false}
const lunarView={...earthView,focus:2}
function applyPatch(patch){
 for(const key of ['camera','layers','motion']){
  if(patch[key])Object.assign(state[key],patch[key])
 }
}
let mode=-1,tab=camera.year?1:-1,displayDay=-1

import {portraits} from '../features/planets/portraits.mjs'
import {spinClock,rotationPeriod} from '../motion/rotation.mjs'
import {ringState} from '../motion/saturn.mjs'
import {satelliteClocks} from '../features/orbit/fleet.mjs'
import {R0,tau} from '../motion/constants.mjs'

// These three records keep their identities for the lifetime of the app.
// The selected lesson and expanded toolbar are UI hints, never simulation inputs.
const interiorPreview=document.documentElement.hasAttribute('data-interior')
const camera={body:'earth',launchView:0,focus:0,view:0,lens:1,section:2,zoom:interiorPreview?1.1:1,pitch:-.12,yaw:interiorPreview?1.06:-2}
const guides=()=>({axis:false,ecliptic:false,solarOrbit:false})
const planetLayers=Object.fromEntries([...portraits,{id:'saturn'}].map(({id})=>[id,guides()]))
const baseLayers={heat:false,satellites:false,...guides(),field:false,wind:false,rays:false,geography:true,heatKind:1,markers:true,
 plateArrows:true,interior:false,cutAngle:90,cutYaw:camera.yaw,cutPitch:camera.pitch}
const layers={...baseLayers,planetLayers,moonMarkers:true,ringLabels:true,ringGuide:false,launchMode:0,launchPath:true}
// A shareable local teaching view. The ordinary startup preset stays unchanged.
const preview=new URLSearchParams(location.search)
if(interiorPreview||preview.get('interior')==='1')layers.interior=true
if(preview.get('axis')==='1'){
 const id=preview.get('body')
 const flags=Object.hasOwn(planetLayers,id)?planetLayers[id]:layers
 flags.axis=flags.ecliptic=flags.solarOrbit=true
}
const motion={
 plates:{playing:false,elapsed:0,rate:1},
 spins:portraits.map(({id})=>spinClock(id)),
 saturn:ringState(),
 launch:{playing:false,elapsed:0,rate:1},
 spinning:true,spinSpeed:1,angle:interiorPreview?1.3:-1.55,orbiting:false,orbitSpeed:1,day:0,elapsedYears:0,
 lunarKind:4,phasePlayback:'step',phase:1,stage:1,auto:false,timer:0,lunarSpeed:1,
 satelliteRunning:true,satelliteSpeed:1,orbitTime:0,satellites:satelliteClocks()
}
motion.orbiting=preview.get('play')==='1'
const state={camera,layers,motion}
const periods=[0,1,2,3].map(i=>rotationPeriod('earth',i)),years=[120,48,20,31556926],lunarSteps=[6,3,1.5],satPeriods=[180,60,20,tau*Math.sqrt(R0**3/398600.44)]
const lastScene=new Map()

export {baseLayers,camera,lastScene,layers,lunarSteps,motion,periods,preview,satPeriods,state,years}

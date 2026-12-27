import {ringState} from '../motion/saturn.mjs'
import {satelliteClocks} from '../features/orbit/fleet.mjs'
import {R0,tau} from '../motion/constants.mjs'

// These three records keep their identities for the lifetime of the app.
// The selected lesson and expanded toolbar are UI hints, never simulation inputs.
const camera={body:'earth',launchView:0,focus:0,view:0,lens:1,section:2,zoom:1,pitch:-.12,yaw:-2.00}
const baseLayers={heat:false,satellites:false,axis:false,field:false,wind:false,rays:true,geography:true,heatKind:1,markers:true}
const layers={...baseLayers,moonMarkers:true,ringLabels:true,ringGuide:false,launchMode:0,launchPath:true}
// A shareable local teaching view. The ordinary startup preset stays unchanged.
const preview=new URLSearchParams(location.search)
if(preview.get('axis')==='1')layers.axis=true
const motion={
 saturn:ringState(),
 launch:{playing:false,elapsed:0,rate:1},
 spinning:true,spinSpeed:1,angle:-1.55,orbiting:false,orbitSpeed:1,day:0,elapsedYears:0,
 lunarKind:4,phasePlayback:'step',phase:1,stage:1,auto:false,timer:0,lunarSpeed:1,
 satelliteRunning:true,satelliteSpeed:1,orbitTime:0,satellites:satelliteClocks()
}
motion.orbiting=preview.get('play')==='1'
const state={camera,layers,motion}
const periods=[180,60,20,86400],years=[120,48,20,31556926],lunarSteps=[6,3,1.5],satPeriods=[180,60,20,tau*Math.sqrt(R0**3/398600.44)]
const lastScene=new Map()

export {baseLayers,camera,lastScene,layers,lunarSteps,motion,periods,preview,satPeriods,state,years}

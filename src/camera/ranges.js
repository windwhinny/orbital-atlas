import {AU,RE,T} from '../runtime/setup.js'
import {createZoomTree} from '../universe/catalog.mjs'

// One logarithmic travel coordinate. Leave room for fine adjustments near
// Earth, at lunar distance and at the annual orbit, crossing empty space faster.
const baseDistance=4.14*RE,zoomExtra=7.1
const yearZoom=baseDistance*Math.exp(zoomExtra)/(4.35*AU)
const zoomTree=createZoomTree(-Math.log(yearZoom))
const stops=zoomTree.nodes
const outerZoom=zoomTree.zoom('galaxy')
function zoomDistance(zoom){
 const s=-Math.log(zoom)
 if(s>stops.year.stop){
  const t=s-stops.year.stop,width=stops.system.stop-stops.year.stop
  const k=t+(Math.log(90/4.35)-width)*T.MathUtils.smootherstep(t,0,width)
  return 4.35*AU*Math.exp(k)
 }
 const extra=3*T.MathUtils.smootherstep(s,0,stops.pair.stop)+(zoomExtra-3)*T.MathUtils.smootherstep(s,1.37,2.45)
 return baseDistance*Math.exp(s+extra)
}

export {baseDistance,outerZoom,stops,yearZoom,zoomDistance,zoomTree}

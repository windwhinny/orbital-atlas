import {en,t} from '../i18n/locale.js'
import {motion} from '../runtime/state.js'
import {sidereal} from '../motion/rotation.mjs'
import {planetPanel,spinTools} from './planet.js'
import {zoomTree} from '../camera/ranges.js'
import {selectBody} from '../runtime/targets.js'
import {tool} from './controls.js'
import {cyan,white,muted,label,rect} from './drawing.js'
import {glass} from './glass.js'
import {W,H} from './layout.js'

const peers=zoomTree.visibleChildren('system').filter(item=>item.id!=='sun')
export function portraitPanel(item){
 const i=peers.indexOf(item),p=item.portrait
 const left=peers[(i+peers.length-1)%peers.length],right=peers[(i+1)%peers.length]
 planetPanel(item.id)
 const x=W/2,y=H-112
 glass(x-300,y-35,600,124,27)
 tool('previousPlanet',x-294,y-22,112,44,'‹  '+t(left.name),()=>selectBody(left.id))
 tool('nextPlanet',x+182,y-22,112,44,t(right.name)+'  ›',()=>selectBody(right.id))
 for(const at of [x-179,x+179])rect(at,y-15,1,30,'#dbeeff38',0)
 label(item.name,x-54,y-10,18,white,'right',600)
 label((en?'Diameter ≈ ':'赤道直径约 ')+Math.round(2*p.radius).toLocaleString('en-US')+(en?' km':' 千米'),x-40,y-10,14,cyan,'left',500)
 label(p.feature,x,y+13,15,muted)
 rect(x-276,y+34,552,1,'#dbeeff28',0)
 const days=sidereal[item.id],hours=Math.abs(days)*24
 const period=hours>=48?Math.abs(days).toFixed(2)+(en?' d':' 天'):hours.toFixed(2)+(en?' h':' 小时')
 label((en?(days<0?'Retrograde':'Prograde'):(days<0?'逆行':'顺行'))+' · '+period,x-274,y+60,15,cyan,'left',520)
 spinTools(motion.spins[p.index],x-111,y+41,389)
}

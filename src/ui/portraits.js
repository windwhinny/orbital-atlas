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
 const x=W/2,y=H-66
 glass(x-300,y-35,600,70,27)
 tool('previousPlanet',x-294,y-22,112,44,'‹  '+left.name,()=>selectBody(left.id))
 tool('nextPlanet',x+182,y-22,112,44,right.name+'  ›',()=>selectBody(right.id))
 for(const at of [x-179,x+179])rect(at,y-15,1,30,'#dbeeff38',0)
 label(item.name,x-54,y-10,18,white,'right',600)
 label('赤道直径约 '+Math.round(2*p.radius).toLocaleString('zh-CN')+' 千米',x-40,y-10,14,cyan,'left',500)
 label(p.feature,x,y+13,15,muted)
}

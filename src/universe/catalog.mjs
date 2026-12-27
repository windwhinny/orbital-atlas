import {portraits} from '../features/planets/portraits.mjs'
import {planets} from '../motion/planets.mjs'
import {saturnRange,iceRadius} from '../motion/saturn.mjs'
import {fleet,craftStop} from '../features/orbit/fleet.mjs'
// Navigation containment is independent of gravity, scene parenting and framing.
export function catalog(yearStop){
 return [
  {id:'galaxy',kind:'group',name:'银河系',parent:null,crumb:true,stop:6,enter:5.26,pivot:'galacticCenter'},
  {id:'system',kind:'group',name:'太阳系',parent:'galaxy',crumb:true,stop:4.46,enter:3.60,pivot:'sun'},
  {id:'year',kind:'group',name:'地日',parent:'system',stop:yearStop,enter:2.25,pivot:'sun',subjects:['earth','sun']},
  {id:'pair',kind:'group',name:'地月',parent:'year',stop:1.04,enter:.8,pivot:'earth',subjects:['earth','moon']},
  {id:'sun',kind:'entity',name:'太阳',parent:'system',icon:'solar',typeLabel:'恒星'},
  {id:'earth',kind:'entity',name:'地球',parent:'pair',icon:'globe',typeLabel:'行星',enter:-.68,stop:0,pivot:'earth',maxZoom:1.75},
  {id:'moon',kind:'entity',name:'月球',parent:'earth',icon:'moon',typeLabel:'天然卫星',stop:0,pivot:'moon',maxZoom:3.25},
  {id:'saturn',kind:'entity',name:'土星',parent:'system',icon:'saturn',typeLabel:'行星',stop:0,enter:-.68,pivot:'saturn',maxZoom:3.9,system:'saturn'},
  {id:'rings',kind:'entity',name:'星环',parent:'saturn',icon:'rings',typeLabel:'环系',stop:craftStop,pivot:'rings',maxZoom:76,system:'saturn',ringFocus:true},
  ...portraits.map(portrait=>({
   id:portrait.id,kind:'entity',name:portrait.name,parent:'system',icon:'globe',
   typeLabel:portrait.id==='pluto'?'矮行星':'行星',stop:0,enter:-.68,pivot:portrait.id,
   maxZoom:3.13,system:portrait.id,portrait
  })),
  ...fleet,
  {id:'rocket',kind:'entity',name:'火箭',icon:'rocket',typeLabel:'运载火箭',parent:'earth',pivot:'rocket',stop:craftStop,maxZoom:82,launch:true}
 ]
}
export function compileUniverse(entries){
 const nodes=Object.create(null),routes=new Map(),crumbs=new Map(),children=new Map()
 for(const item of entries){
  const {id,kind,subjects=[]}=item
  if(typeof id!=='string'||!id||nodes[id]||!['group','entity'].includes(kind))throw Error('Invalid node '+id)
  // Compile local framing once. A new near-field stop cannot silently
  // inherit planetary zoom without a usable pose and physical range.
  let approach=null
  if(item.ringFocus){
   if(kind!=='entity'||item.parent!=='saturn'||item.system!=='saturn'||item.stop!==craftStop||!Number.isFinite(item.maxZoom)||item.maxZoom<Math.exp(-craftStop))throw Error('Invalid ring camera')
   approach=Object.freeze({kind:'rings',base:saturnRange,close:iceRadius*5.3,safe:80000})
  }else if(item.stop<0||item.model||item.launch){
   if(kind!=='entity'||item.stop!==craftStop||!!item.model===!!item.launch||
      !Number.isFinite(item.maxZoom)||item.maxZoom<Math.exp(-craftStop))throw Error('Invalid local camera '+id)
   if(item.model&&(!Number.isFinite(item.range)||!Number.isFinite(item.altitude)||item.range<=0||item.altitude*.6<=item.range))throw Error('Invalid local range '+id)
   approach=Object.freeze(item.launch?{kind:'launch'}:{kind:'orbit',close:item.range,safe:item.altitude*.6})
  }
  nodes[id]=Object.freeze({...item,approach,subjects:Object.freeze([...subjects])})
 }
 const all=Object.values(nodes)
 if(all.filter(n=>n.parent===null&&n.kind==='group').length!==1)throw Error('Expected one root')
 const isEntity=id=>typeof id==='string'&&nodes[id]?.kind==='entity'
 const entities=Object.freeze(all.filter(n=>isEntity(n.id)))
 for(const n of all){
  if(n.kind==='entity'&&n.parent===null||n.parent!==null&&(!nodes[n.parent]||nodes[n.parent].kind==='entity'&&n.kind!=='entity'))throw Error('Invalid parent '+n.id)
  if(!n.subjects.every(isEntity))throw Error('Unknown subject '+n.id)
  if(n.stop!==undefined&&(!Number.isFinite(n.stop)||!isEntity(n.pivot)&&n.pivot!=='galacticCenter'))throw Error('Invalid stop '+n.id)
  const seen=new Set(),path=[],trail=[]
  for(let x=n;x;x=nodes[x.parent]){
   if(seen.has(x.id))throw Error('Cycle at '+x.id)
   seen.add(x.id)
   if(x.kind==='entity'||x.crumb)trail.push(x.id)
   if(x.stop===undefined)continue
   // A child and its parent may have distinct cameras at the same stop.
   // Keep the focused camera at that scale, but retain both breadcrumbs.
   const nearer=nodes[path.at(-1)]
   if(nearer?.kind==='entity'&&x.kind==='entity'&&nearer.stop===x.stop)continue
   if(nearer&&!(nearer.stop<x.enter&&x.enter<=x.stop))throw Error('Invalid range order '+x.id)
   path.push(x.id)
  }
  if(n.kind==='entity'){
   if(!path.length)throw Error('Empty route '+n.id)
   routes.set(n.id,Object.freeze(path))
   const owner=trail[1]
   if(!children.has(owner))children.set(owner,[])
   children.get(owner).push(n)
   crumbs.set(n.id,Object.freeze(trail.reverse()))
  }
 }
 const empty=Object.freeze([])
 const distance=new Map(planets.map(([name,,a])=>[name,a]))
 children.get('system')?.sort((a,b)=>distance.get(a.name)-distance.get(b.name))
 for(const siblings of children.values())Object.freeze(siblings)
 function at(body,travel){
  const path=routes.get(body)
  if(!path)return
  let i=0
  while(i+1<path.length&&travel>=nodes[path[i+1]].enter)i++
  return path[i]
 }
 return Object.freeze({nodes:Object.freeze(nodes),entities,isEntity,at,
  path:id=>routes.get(id),breadcrumb:id=>crumbs.get(id),
  visibleChildren:id=>children.get(id)??empty,
  allows:(id,stop)=>routes.get(id)?.includes(stop)??false,
  shared:(a,b)=>routes.get(a)?.find(id=>routes.get(b)?.includes(id)),
  zoom:id=>Math.exp(-nodes[id].stop)})
}
export function createZoomTree(yearStop){return compileUniverse(catalog(yearStop))}

import {fleet} from '../features/orbit/fleet.mjs'
// Navigation containment is independent of gravity, scene parenting and framing.
export function catalog(yearStop){
 return [
  {id:'galaxy',kind:'group',name:'银河系',parent:null,crumb:true,stop:6,enter:5.26,pivot:'galacticCenter'},
  {id:'system',kind:'group',name:'太阳系',parent:'galaxy',crumb:true,stop:4.46,enter:3.60,pivot:'sun'},
  {id:'year',kind:'group',name:'地日',parent:'system',stop:yearStop,enter:2.25,pivot:'sun',subjects:['earth','sun']},
  {id:'pair',kind:'group',name:'地月',parent:'year',stop:1.04,enter:.8,pivot:'earth',subjects:['earth','moon']},
  {id:'earth',kind:'entity',name:'地球',parent:'pair',icon:'globe',enter:-.68,stop:0,pivot:'earth',maxZoom:1.75},
  {id:'moon',kind:'entity',name:'月球',parent:'pair',icon:'moon',stop:0,pivot:'moon',maxZoom:3.25},
  {id:'sun',kind:'entity',name:'太阳',parent:'system',icon:'solar'},
  ...fleet
 ]
}
export function compileUniverse(entries){
 const nodes=Object.create(null),routes=new Map(),crumbs=new Map()
 for(const item of entries){
  const {id,kind,subjects=[]}=item
  if(typeof id!=='string'||!id||nodes[id]||!['group','entity'].includes(kind))throw Error('Invalid node '+id)
  nodes[id]=Object.freeze({...item,subjects:Object.freeze([...subjects])})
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
   if(path.length&&!(nodes[path.at(-1)].stop<x.enter&&x.enter<=x.stop))throw Error('Invalid range order '+x.id)
   path.push(x.id)
  }
  if(n.kind==='entity'){
   if(!path.length)throw Error('Empty route '+n.id)
   routes.set(n.id,Object.freeze(path))
   crumbs.set(n.id,Object.freeze(trail.reverse()))
  }
 }
 function at(body,travel){
  const path=routes.get(body)
  if(!path)return
  let i=0
  while(i+1<path.length&&travel>=nodes[path[i+1]].enter)i++
  return path[i]
 }
 return Object.freeze({nodes:Object.freeze(nodes),entities,isEntity,at,
  path:id=>routes.get(id),breadcrumb:id=>crumbs.get(id),
  allows:(id,stop)=>routes.get(id)?.includes(stop)??false,
  shared:(a,b)=>routes.get(a)?.find(id=>routes.get(b)?.includes(id)),
  zoom:id=>Math.exp(-nodes[id].stop)})
}
export function createZoomTree(yearStop){return compileUniverse(catalog(yearStop))}

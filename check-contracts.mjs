import assert from 'node:assert/strict'
import {readFileSync,readdirSync,existsSync} from 'node:fs'
import {parse} from 'acorn'
import {analyze} from 'eslint-scope'
import {catalog,compileUniverse,createZoomTree} from './src/universe/catalog.mjs'
import {stepZoom,sampleApproach,opticalZoom,mixDistance} from './src/camera/travel.mjs'
import {advancePlates,plateSample,plateDuration} from './src/motion/plates.mjs'
import {RE} from './src/motion/constants.mjs'
import {advanceMotion} from './src/motion/clock.mjs'
import {createSceneRegistry,commitPatch} from './src/lessons/registry.mjs'
import {inkMap,typography} from './src/rendering/style.mjs'

const read=file=>readFileSync(file,'utf8')
const all=readdirSync('src',{recursive:true}).map(f=>f.replaceAll('\\','/')).filter(f=>/\.m?js$/.test(f))
const globals=new Set(('Array Boolean Error Float32Array Float64Array Infinity JSON Map Math NaN Number Object Promise Set String Symbol TypeError Uint16Array Uint32Array Uint8Array undefined').split(' '))
const browser=new Set('Path2D THREE console URLSearchParams devicePixelRatio document fetch innerHeight innerWidth location navigator performance requestIdleCallback setInterval window'.split(' '))
for(const file of all){
 const code=read('src/'+file)
 const pure=file==='camera/travel.mjs'||/^(universe|motion)\//.test(file)||file.includes('/scenes/')
 const ast=parse(code,{sourceType:'module',ecmaVersion:2022,ranges:true,locations:true})
 // TECH-008. All continuous scale changes must enter via zoom.js.
 if(file!=='camera/zoom.js')assert(!/\bcamera\.(zoom|lens)\s*(?:[+*/-]?=(?!=)|\+\+|--)/.test(code),file+' writes zoom directly')
 if(['camera/vehicle.js','camera/launch.js'].includes(file)){
  assert(!/\bcamera\.zoom\b|\bframe\.position\.set\(/.test(code),file+' bypasses approachView')
 }
 const scope=analyze(ast,{sourceType:'module',ecmaVersion:2022}).globalScope
 for(const ref of scope.through){
  const id=ref.identifier
  assert(!ref.isWrite()&&(globals.has(id.name)||!pure&&browser.has(id.name)),file+':'+id.loc.start.line+' undeclared '+id.name)
 }
 if(pure)for(const stmt of ast.body)if(stmt.type==='ImportDeclaration'){
  assert(!/(runtime|ui|input|rendering|layers)\//.test(stmt.source.value),file+' imports '+stmt.source.value)
 }
 if(file.startsWith('features/')&&file.endsWith('/places.mjs'))assert(!/CanvasTexture|\.font\s*=|SpriteMaterial|#[0-9a-f]{6}/i.test(code),file+' must contain data only')
}
const tree=createZoomTree(3)
for(const id of ['system','year','pair','galaxy','__proto__','constructor','missing',null,['earth']]){
 assert.equal(tree.isEntity(id),false)
 assert.equal(tree.path(id),undefined)
}
for(const id of ['earth','moon','sun']){
 assert.deepEqual(tree.breadcrumb(id),id==='moon'?['galaxy','system','earth',id]:['galaxy','system',id])
 assert.deepEqual(tree.path(id),id==='sun'?['system','galaxy']:[id,'pair','year','system','galaxy'])
}
assert.deepEqual(tree.visibleChildren('system').map(n=>n.id),['sun','mercury','venus','earth','mars','jupiter','saturn','uranus','neptune','pluto'])
for(const {id,portrait} of tree.entities.filter(n=>n.portrait)){
 assert.deepEqual(tree.path(id),[id,'system','galaxy'])
 assert.deepEqual(tree.breadcrumb(id),['galaxy','system',id])
 assert(existsSync('assets/'+portrait.file)&&portrait.radius>=portrait.polar)
}
assert.deepEqual(tree.breadcrumb('saturn'),['galaxy','system','saturn'])
assert.deepEqual(tree.breadcrumb('rings'),['galaxy','system','saturn','rings'])
assert.deepEqual(tree.visibleChildren('saturn').map(n=>n.id),['rings'])
assert.deepEqual(tree.path('rings'),['rings','saturn','system','galaxy'])
assert.equal(tree.shared('rings','moon'),'system')
assert.equal(tree.at('rings',0),'saturn')
const satellites=tree.visibleChildren('earth')
assert.equal(satellites.length,38)
assert.deepEqual(tree.breadcrumb('rocket'),['galaxy','system','earth','rocket'])
assert.deepEqual(tree.path('rocket'),['rocket','earth','pair','year','system','galaxy'])
assert(satellites.every(n=>n.parent==='earth'&&n.kind==='entity'))
assert.deepEqual(satellites.slice(0,2).map(n=>n.id),['moon','station'])
assert.equal(tree.visibleChildren('moon').length,0)
assert.equal(tree.visibleChildren('pair').length,0)
assert.equal(tree.at('moon',0),'moon')
assert.equal(tree.at('moon',1),'pair')
const vehicles=satellites.filter(n=>n.model)
assert.equal(vehicles.length,36)
for(const {id} of vehicles){
 assert.deepEqual(tree.breadcrumb(id),['galaxy','system','earth',id])
 assert.deepEqual(tree.path(id),[id,'earth','pair','year','system','galaxy'])
 assert.equal(tree.shared(id,'moon'),'pair')
 assert.equal(tree.shared(id,'station')===id,id==='station')
 assert.equal(tree.at(id,0),'earth')
 assert.equal(tree.at(id,-3),id)
}
assert.equal(tree.shared('moon','earth'),'pair')
assert.equal(tree.shared('moon','sun'),'system')
assert.equal(tree.allows('sun','year'),false)
assert.equal(tree.nodes.year.pivot,'sun')
for(const mutate of [
 a=>a.push(a[0]),a=>a[2].parent='pair',a=>a[1].parent='earth',
 a=>a[2].subjects=['missing'],a=>a[3].parent='missing',a=>a[3].stop=4,
 a=>a[1].parent=null,a=>a[1].pivot='system',
 a=>a.find(n=>n.id==='earth').parent='moon'
]){
 const items=catalog(3);mutate(items);assert.throws(()=>compileUniverse(items))
}
// Test every registered local stop, including new models without hand-picked IDs.
for(const node of tree.entities){
 assert.equal(!!node.approach,node.stop<0,node.id)
 if(!node.approach)continue
 const profile=node.launch?{close:.142,safe:750}:node.approach
 const end=tree.zoom(node.id),out={}
 for(const hz of [24,30,60,90]){
  let z=1,previous=0,prevTurn=0,first,last
  for(let i=0;i<hz*6&&z!==end;i++){
   z=stepZoom(z,end,1/hz,node)
   sampleApproach(out,z,node.stop,profile.base??RE*4.14,profile)
   const size=profile.close/out.range
   assert(size>=previous&&size-previous<=1.15/hz,node.id+' discontinuous range')
   assert(out.turn>=prevTurn&&out.turn<=1,node.id+' invalid turn')
   if(size>=.1&&first===undefined)first=i
   if(size>=.9&&last===undefined)last=i
   if(size>.1&&size<.9){
    assert(out.turn>prevTurn,node.id+' prematurely settled')
    assert(stepZoom(z,z*.95,1/hz,node)<z,node.id+' reverse input ignored')
   }
   previous=size;prevTurn=out.turn
  }
  assert.equal(z,end)
  assert((last-first)/hz>=1&&Math.abs(previous-1)<1e-8&&prevTurn===1,node.id+' bad arrival')
 }
}
for(const change of [{launch:false},{model:'invalid'},{stop:0},{maxZoom:1}]){
 const items=catalog(3)
 Object.assign(items.find(n=>n.id==='rocket'),change)
 assert.throws(()=>compileUniverse(items),/local camera/)
}
for(const profile of [opticalZoom,tree.nodes.moon,tree.nodes.earth,tree.nodes.sun]){
 let z=1
 for(let i=0;i<500;i++)z=stepZoom(z,8,1/60,profile)
 assert.equal(z,8);assert(stepZoom(z,1,1/60,profile)<8)
}
assert.equal(mixDistance(1,100,.5),10)
const rates={periods:[60],years:[48],lunarSteps:[3],satPeriods:[60]}
for(const phasePlayback of ['continuous','step']){
 const m={orbiting:true,day:0,orbitSpeed:0,phase:1,timer:0,lunarKind:4,auto:true,lunarSpeed:0,phasePlayback}
 advanceMotion(m,1,rates,'date')
 assert.equal(m.day,0)
 assert.equal(m.phase,phasePlayback==='continuous'?4/3:1)
 const {phase,timer}=m
 advanceMotion(m,2,rates,'phase')
 assert(m.day>0);assert.equal(m.phase,phase);assert.equal(m.timer,timer)
 advanceMotion(m,5.25,rates,null)
 assert.equal(Math.floor(m.phase),3)
}
const obj={camera:{focus:0,body:'earth'},layers:{axis:false},motion:{day:232,orbiting:false}}
const sample={body:'earth',id:'earth.mock',title:'示例',icon:'day',order:20,button:'example',patch:{motion:{orbiting:true}}}
const reg=createSceneRegistry([sample],tree,obj)
assert(!reg.get('moon','earth.mock'))
const same=obj.motion
commitPatch(obj,reg.get('earth',sample.id).patch)
assert.equal(obj.motion,same);assert.equal(obj.motion.day,232);assert(obj.motion.orbiting)
assert.throws(()=>createSceneRegistry([sample,sample],tree,obj))
for(const patch of [{camera:{body:'sun'}},{motion:{day:400}},{layers:{bad:true}},{layers:{moonMarkers:true}},{motion:{orbiting:'yes'}}])
 assert.throws(()=>createSceneRegistry([{...sample,patch}],tree,obj))

for(const file of readdirSync('.').filter(name=>/^check-.*[.]cjs$/.test(name))){
 assert(!/--allow-file-access-from-files|--disable-web-security/.test(read(file)),'Unsafe browser test settings in '+file)
}
// Plate motion uses relative km, with the origin fixed on the boundary.
for(const hz of [24,60,90]){
 const clock={elapsed:0,rate:1,playing:true}
 advancePlates(clock,1,true);assert.equal(clock.elapsed,0)
 for(let k=0;k<10*hz;k++)advancePlates(clock,1/hz,false)
 for(const [i,x,z] of [[0,-5,0],[1,5,0],[2,0,5]]){
  const result=plateSample(i,clock.elapsed)
  assert(Math.abs(result.km-10)<1e-8&&Math.abs(result.years-500000)<1e-6)
  assert(Math.abs(result.x-x)<1e-8&&Math.abs(result.z-z)<1e-8)
 }
 advancePlates(clock,plateDuration,false)
 assert.equal(clock.elapsed,plateDuration);assert.equal(clock.playing,false)
}
{
 const m={plates:{elapsed:0,rate:2,playing:true},spinning:true,angle:0,spinSpeed:0}
 const rates={periods:[40]}
 advanceMotion(m,2,rates,'plates')
 assert.equal(m.plates.elapsed,0);assert(Math.abs(m.angle-Math.PI/10)<1e-9)
 advanceMotion(m,2,rates,null)
 assert.equal(m.plates.elapsed,4);assert(Math.abs(m.angle-Math.PI/5)<1e-9)
}
const docs=['AGENTS.md','README.md','README.zh-CN.md','docs/GUIDE.zh-CN.md','UI.md','DEVELOPMENT.md','docs/PRODUCT.md','docs/ARCHITECTURE.md','docs/REQUIREMENTS.md','docs/PERFORMANCE.md']
for(const file of docs){
 assert(existsSync(file),'Missing '+file)
 const content=read(file)
 for(const [,link] of content.matchAll(/\]\(([^)#]+\.md)\)/g))assert(existsSync(new URL(link,new URL(file,import.meta.url))),file+' links to '+link)
}
const product=read('docs/PRODUCT.md'),ui=read('UI.md')
const ledger=read('docs/REQUIREMENTS.md'),ids=new Set()
for(const row of ledger.split('\n').filter(l=>/^\| [A-Z]+-/.test(l))){
 const cols=row.split('|').slice(1,-1).map(c=>c.trim())
 const [id,,status]=cols
 assert.equal(cols.length,7,row);assert(cols.every(Boolean),row)
 assert(/^(CORE|UI|SCENE|TECH)-\d{3}$/.test(id)&&!ids.has(id),id)
 assert(['生效','已取代','部分生效','计划'].includes(status),id)
 ids.add(id)
}
for(const type of ['CORE','UI','SCENE','TECH'])assert([...ids].some(id=>id.startsWith(type+'-')))
for(const id of ledger.match(/\b(?:CORE|UI|SCENE|TECH)-\d{3}\b/g))assert(ids.has(id),'Unknown requirement '+id)
for(const file of all.filter(f=>f.includes('/scenes/'))){
 const {default:scene}=await import('./src/'+file)
 assert(product.includes('`'+scene.id+'`'),'Document scene '+scene.id)
 assert(ids.has(scene.requirement),file+' needs a requirement ID')
}
for(const value of Object.values(inkMap))if(typeof value==='string')assert(ui.toLowerCase().includes(value),'Missing style '+value)
assert(ui.includes(typography.place),'Missing label font')
console.log(all.length+' modules, '+ids.size+' requirements, universe, motion, scenes, styles and documentation passed')

// TECH-010. Keep the gallery and its language in sync on both landing pages.
for(const [file,suffix] of [['README.md',''],['README.zh-CN.md','-zh']]){
 const images=Array.from(read(file).matchAll(/!\[[^\]]*\]\(([^)]+)\)/g),match=>match[1])
 const expected=['heat','mars','moon','rocket','saturn'].map(name=>'docs/screenshots/'+name+suffix+'.jpg')
 assert.deepEqual(images.sort(),expected,file+' must show all five localized screenshots')
 for(const path of images)assert(readFileSync(path).length>0,path)
}

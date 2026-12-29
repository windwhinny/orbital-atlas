import {en,t} from '../i18n/locale.js'
import {sectionVisible} from '../layers/interior.js'
import {cutTools} from './interior.js'
// Responsive rows describe the same controls as the desktop panels. Commands
// and clocks stay in their original domains. Only the open drawer is local.
import {camera,layers,baseLayers,motion} from '../runtime/state.js'
import {cameraChoice,flipLayer,setCamera} from '../runtime/commands.js'
import {lunarViewpoint,selectBody} from '../runtime/targets.js'
import {setDay,setLunarPhase} from '../runtime/motion.js'
import {frameSun} from '../camera/planet.js'
import {flyToScale,stepLunarLens} from '../camera/zoom.js'
import {calendar,phases,seasons,terms,starts} from '../motion/calendar.js'
import {launchPose,launchDuration} from '../motion/launch.mjs'
import {formationEnd,stages,sampleRings} from '../motion/saturn.mjs'
import {cams,earthLayerRows} from '../features/earth/controls.mjs'
import {references,spinRates} from '../features/planets/controls.mjs'
import {lunarModes} from './drawing.js'
import {views,modes,launchStages} from './launch.js'
import {explanations} from './saturn.js'

const m=motion
const toggle=(key,text,glyph,id=key)=>[id,text,()=>flipLayer(key),layers[key],glyph]
const grid=(items,n)=>Array.from({length:Math.ceil(items.length/n)},(_,i)=>items.slice(i*n,i*n+n))
export function layerRows(item){
 if(item.id==='earth'){
  const keys=earthLayerRows.map(([key,name,glyph,i])=>toggle(key,name,glyph,'layer'+i))
  return [...grid(keys,3),...sectionVisible?[cutTools()]:[],[
   ['heatKind',layers.heatKind===1?'气温':'光照',()=>layers.heatKind=3-layers.heatKind,layers.heat],
   toggle('markers','标记','sight'),['clear','重置',()=>Object.assign(layers,baseLayers),false,'reset']
  ]]
 }
 if(item.id==='moon')return [[toggle('moonMarkers','标记','sight')]]
 if(item.launch){
  const rows=[modes.map(([name],i)=>['launchLayer'+i,name,()=>layers.launchMode=i,layers.launchMode===i]),[toggle('launchPath','飞行轨迹','sat','launchLayer3')]]
  if(layers.launchMode===2){
   const p=launchPose(m.launch.elapsed)
   rows.push((en?'Fuel   S1 ':'燃料余量   一级 ')+Math.round(100*p.fuel1)+(en?'%   ·   S2 ':'%   ·   二级 ')+Math.round(100*p.fuel2)+'%')
  }else if(layers.launchMode===1)rows.push('相对热度    蓝色低温   ·   红色高温')
  return rows
 }
 const flags=layers.planetLayers[item.id]
 const list=flags?references.map(([key,name,glyph])=>[key,name,()=>flags[key]=!flags[key],flags[key],glyph]):[]
 if(item.system==='saturn')list.push(toggle('ringLabels','标记','sight'),toggle('ringGuide','焦点轨道','axis'))
 return grid(list,3)
}
export function viewRows(item){
 const horizon=camera.focus===2
 if(item.id==='moon')return [
  ['默认视角','月球望地'].map((name,i)=>['moonView'+i,name,()=>lunarViewpoint(i*2),i===+horizon,i?'sight':'moon']),
  horizon?[['earthLens','望远镜 '+Number(camera.lens.toFixed(1))+'×',stepLunarLens,camera.lens>1]]:['正面','背面'].map((name,i)=>['face'+i,name,()=>lunarViewpoint(0,i*Math.PI)])]
 if(item.launch)return grid(views.map(([text,icon],i)=>['launchCam'+i,text,()=>{
  Object.assign(camera,{launchView:i,yaw:-2,pitch:-.12});flyToScale('rocket')
 },camera.launchView===i,icon]),2)
 if(item.system==='saturn'){
  const ring=item.id==='rings'
  return [[['planetFocus','土星',()=>{if(!ring)frameSun(true);selectBody('saturn')},!ring],
   ['ringFocus',m.saturn.elapsed<17?'母卫星':'星环',()=>selectBody('rings'),ring],
   ...ring?[]:[['frameSun','看太阳',()=>{selectBody('saturn');frameSun()}]]]]
 }
 const rows=[cams.map(([i,name,icon])=>['camera'+i,name,()=>cameraChoice(i),camera.focus===i&&!camera.view,icon])]
 if(horizon)rows.push([['pair','地月',()=>setCamera({view:camera.view===1?0:1}),camera.view===1],
  ['system','地日',()=>setCamera({view:camera.view===2?0:2}),camera.view===2],
  ['lens','望远镜 '+Number(camera.lens.toFixed(1))+'×',()=>setCamera({view:0,lens:camera.lens<10?10:camera.lens<50?50:1}),camera.lens!==1]])
 return rows
}
function speed(obj,key,names,prefix='rate'){
 return names.map((name,i)=>[prefix+i,name,()=>obj[key]=i,obj[key]===i])
}
function play(id,obj,key,title,fn){
 return [id,en?(obj[key]?'Pause ':'Start ')+t(title):(obj[key]?'暂停':'开启')+title,fn??(()=>obj[key]=!obj[key]),obj[key]]
}
const track=(fraction,options)=>({fraction,options})
const earthSpin=()=>[[play('run0',m,'spinning','地球自转')],speed(m,'spinSpeed',spinRates)]
function orbit(item){
 const sat=item.model&&item.index>=0?m.satellites[item.index]:null
 const obj=sat||m
 return [[play('run3',obj,sat?'playing':'satelliteRunning',en?t(item.model?item.name:'天宫')+' orbit':item.model?item.name+'公转':'天宫公转')],
  speed(obj,sat?'speed':'satelliteSpeed',['慢速','标准','快速','实时'],'speed3-')]
}
function lunar(moon){
 const regular=m.lunarKind===4,phase=regular?m.phase:m.lunarKind===5?0:4
 const toggle=()=>{
  if(moon){const playing=regular&&m.auto;setLunarPhase(phase);m.phasePlayback='continuous';m.auto=!playing}
  else{if(!m.auto)m.phasePlayback='step';m.auto=!m.auto}
 }
 const run=[moon?'lunaRun':'run2',((moon?regular:true)&&m.auto?'暂停':'播放')+(moon?'公转':'演示'),toggle,m.auto&&(!moon||regular)]
 const rows=moon?[]:[[4,5,6].map(i=>['kind'+i,lunarModes[i],()=>{m.lunarKind=i;m.timer=0;m.phasePlayback='step'},m.lunarKind===i])]
 rows.push([run,...speed(m,'lunarSpeed',moon?['慢速','标准','快速']:['6 秒','3 秒','1.5 秒'],moon?'lunaRate':'rate')])
 if(regular||moon){
  rows.push(track(phase/8,moon?{lunar:true}:{moon:true}))
  rows.push(...grid(phases.map((text,i)=>[(moon?'lunaPhase':'phase')+i,text,()=>setLunarPhase(i),Math.round(phase)%8===i]),4))
 }else rows.push(['食前','偏食','全食','偏食','食后'].map((text,i)=>['phase'+i,text,()=>{m.stage=i;m.timer=0},m.stage===i]))
 return rows
}
function sequence(launch){
 const obj=launch?m.launch:m.saturn,end=launch?launchDuration:formationEnd
 const id=launch?'launch':'ring',done=obj.elapsed>=end
 function rewind(){obj.elapsed=0;obj.playing=false;if(!launch)obj.drift=0}
 const rows=[[[id+'Play',obj.playing?'暂停':done?'重新演示':obj.elapsed?'继续':launch?'点火发射':'演示形成',()=>{
  if(done)rewind();obj.playing=!obj.playing
 },true],[id+'Reset','重置',rewind,false,'reset']],
 (launch?[.25,1,2,5]:[.5,1,2,4]).map((v,i)=>[(launch?'launchRate':'formationRate')+i,v+'×',()=>obj.rate=v,obj.rate===v]),
 track(obj.elapsed/end,launch?{launch:true}:{rings:true})]
 rows.push(...grid((launch?launchStages:stages).map(([t,name])=>[id+'Jump'+t,name,()=>{rewind();obj.elapsed=t},t===obj.elapsed]),3))
 return rows
}
export function motionGroups(item){
 const earth=['自转',earthSpin]
 if(item.id==='earth')return [['绕日',()=>{
  const d=calendar(m.day)
  return [[play('run1',m,'orbiting','绕日'),['date',(d.month+1)+'月'+d.date+'日',null,false,'seasons']],
   speed(m,'orbitSpeed',['120 秒','48 秒','20 秒','实时']),{...track(m.day/365,{}),ticks:starts},
   seasons.map((n,i)=>['term'+i,n,()=>setDay(terms[i]),Math.floor(m.day)===terms[i]])]
 }],earth,['地月',()=>lunar(false)],...layers.satellites?[['天宫',()=>orbit(item)]]:[]]
 if(item.id==='moon')return [['月球公转',()=>lunar(true)],['地球自转',earthSpin]]
 if(item.model)return [['绕地公转',()=>orbit(item)],['地球自转',earthSpin]]
 if(item.launch)return [['火箭发射',()=>sequence(true)],['地球自转',earthSpin]]
 const ring=item.system==='saturn',spin=ring?m.saturn:m.spins[item.portrait.index]
 return [...ring?[['星环形成',()=>sequence(false)]]:[],[ring?'土星自转':'自转',()=>[
  [play(ring?'spinSaturn':'run0',spin,'spin','自转')],speed(spin,'spinSpeed',spinRates),
  ...ring&&spin.elapsed>=formationEnd?[[play('driftIce',spin,'drifting','环粒绕行')]]:[]
 ]]]
}
export function detailText(item){
 if(item.launch){
  const p=launchPose(m.launch.elapsed)
  return p.phase+'   ·   '+p.h.toFixed(1)+' km   ·   '+p.v.toFixed(2)+' km/s   ·   T+'+Math.floor(p.t)+' s'
 }
 if(item.system==='saturn')return explanations[sampleRings(m.saturn).phaseIndex]
 if(item.portrait)return (item.id==='pluto'?t('矮行星')+' · ':'')+t(item.portrait.feature)+(en?'   ·   Ø ':'   ·   直径 ')+Math.round(item.portrait.radius*2).toLocaleString()+' km'
 if(item.model)return t(item.name)+(en?'   ·   Altitude ':'   ·   轨道高度 ')+item.altitude+' km'
 return ''
}

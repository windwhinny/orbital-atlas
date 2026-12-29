import {en,t,toggleLanguage} from '../i18n/locale.js'
import {stops,zoomTree} from '../camera/ranges.js'
import {enterVR,exitVR} from '../input/xr.js'
import {navigate} from '../runtime/commands.js'
import {r,tau} from '../runtime/setup.js'
import {camera} from '../runtime/state.js'
import {selectBody} from '../runtime/targets.js'
import {ink,pill,zone} from './controls.js'
import {ctx,cyan,icon,label,muted,rect,white} from './drawing.js'
import {glass} from './glass.js'
import {W} from './layout.js'
import {bodyMenu,hover,menuBounds,setBodyMenu} from './session.js'

export function brand(x,y){
 ctx.save();ctx.translate(x+20,y)
 ctx.strokeStyle=cyan;ctx.lineWidth=1.6
 for(const [a,b,t] of [[13,13,0],[21,6,-.56]]){ctx.beginPath();ctx.ellipse(0,0,a,b,t,0,tau);ctx.stroke()}
 ctx.beginPath();ctx.arc(10,-13,2,0,tau);ctx.fillStyle=cyan;ctx.fill();ctx.restore()
 if(en){label('Orbital Atlas',x+54,y,22,white,'left',650);return}
 label('星野',x+54,y,21,white,'left',700)
 ctx.save();ctx.font='13px monospace';ctx.textBaseline='middle';ctx.textAlign='left';ctx.fillStyle=muted
 Array.from('ORBITAL ATLAS').forEach((ch,i)=>ctx.fillText(ch,x+111+9*i,y));ctx.restore()
}
export function languageButton(right,cy,width,height){
 const x=right-width
 glass(x,cy-height/2,width,height,height/2)
 if(hover==='language')rect(x,cy-height/2,width,height,'#c2dcf426',height/2)
 label(en?'中文':'EN',x+width/2,cy,height>=40?16:14,white,'center',600)
 zone('language',x,cy-Math.max(height,44)/2,width,Math.max(height,44),toggleLanguage)
}
function crumbWidth(name,size){
 ctx.font='570 '+size+'px system-ui,sans-serif'
 return Math.ceil(ctx.measureText(t(name)).width)
}
function breadcrumb(){
 if(camera.body==='rocket'||camera.body==='rings')glass(22,15,en?409:382,96,20)
 ctx.save()
 ctx.shadowColor='#010712ea';ctx.shadowBlur=5;ctx.shadowOffsetY=1
 const trail=zoomTree.breadcrumb(camera.body),section=trail.length-1
 const x=38
 brand(x,45)
 const step=en&&section>2?11:20
 let cursor=x
 trail.forEach((node,i)=>{
  const name=stops[node].name
  if(node===camera.body){bodySelector(cursor,i);return}
  const id='level'+i,w=crumbWidth(name,18)
  label(name,cursor,90,18,i===section||hover===id?cyan:muted,'left')
  zone(id,cursor-6,70,w+14,40,()=>navigate(i))
  cursor+=w+step
  if(i<section){label('›',cursor,90,18,'#ffffff89');cursor+=step}
 })
 ctx.restore()
 sessionButtons()
 return cursor
}
export function sessionButtons(){
 const xr=r.xr.isPresenting,width=xr?144:116,height=xr?50:40
 const left=W-30-width,cy=xr?51:45
 languageButton(left-12,cy,xr?80:64,height)
 rect(left,cy-height/2,width,height,hover==='vr'?'#e0efff':'#d7e8f9',height/2,'#ffffff9c')
 icon('vr',left+(xr?29:24),cy,xr?24:20,ink)
 label(xr?'退出 VR':'进入 VR',left+width/2+12,cy,xr?19:16,ink,'center',650)
 zone('vr',left-3,cy-height/2-5,width+6,height+10,xr?exitVR:enterVR)
}
function bodySelector(x,level){
 const name=stops[camera.body].name,id='level'+level
 const lit=hover===id||bodyMenu,span=crumbWidth(name,18)
 const arrow=x+Math.max(46,span+15)
 if(lit)rect(x-9,73,arrow-x+33,34,'#b2d9ff20',17)
 label(name,x,90,18,cyan,'left',570)
 ctx.beginPath()
 const sign=bodyMenu?-1:1
 ctx.moveTo(arrow,90-2*sign);ctx.lineTo(arrow+5,90+3*sign);ctx.lineTo(arrow+10,90-2*sign)
 ctx.strokeStyle=cyan;ctx.lineWidth=1.6;ctx.stroke()
 zone(id,x-8,69,arrow-x+29,43,()=>setBodyMenu(!bodyMenu))
}

// Cache the visible tree, skipping the same framing groups as the breadcrumb.
// Some entities are picked directly in the scene without a menu row.
const menus=new Map()
export function menuFor(root){
 if(menus.has(root))return menus.get(root)
 const rows=[]
 let height=36
 function visit(parent,depth){
  const children=zoomTree.visibleChildren(parent)
  for(const item of children){
   if(item.inMenu===false)continue
   rows.push({item,depth,top:height})
   height+=36
   visit(item.id,depth+1)
  }
 }
 visit(root,0)
 const menu={rows,height:height+10}
 menus.set(root,menu)
 return menu
}
function drawBodyMenu(cursor){
 const trail=zoomTree.breadcrumb(camera.body)
 const root=trail[trail.findIndex(zoomTree.isEntity)-1]
 const {rows,height}=menuFor(root)
 const x=Math.max(200,cursor-8),y=114,w=356
 Object.assign(menuBounds,{x,y,w,h:height})
 glass(x,y,w,height,20)
 label(stops[root].name,x+20,y+21,14,muted,'left',570)
 for(const {item,depth,top} of rows){
  const l=x+10+depth*28,t=y+top,cy=t+18,span=x+w-10-l
  if(depth){
   const left=l-8
   rect(left,t-1,1,36,'#c7dcf355',0)
   rect(left,cy,12,1,'#c7dcf355',0)
  }
  const {id,name,icon:glyph,typeLabel}=item
  const key='select'+id,on=camera.body===id,c=on?ink:white
  pill(key,l,cy-16,span,32,on,13)
  icon(glyph,l+20,cy,18,c)
  label(name,l+42,cy,16,c,'left',on?580:460)
  label(typeLabel,x+w-46,cy,13,on?ink:muted,'right')
  if(on)label('✓',x+w-27,cy,15,ink)
  zone(key,l,t,span,36,()=>selectBody(id))
 }
}

export {breadcrumb,drawBodyMenu}

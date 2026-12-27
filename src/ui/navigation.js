import {stops,zoomTree} from '../camera/ranges.js'
import {enterVR} from '../input/xr.js'
import {navigate} from '../runtime/commands.js'
import {r,tau} from '../runtime/setup.js'
import {camera} from '../runtime/state.js'
import {selectBody} from '../runtime/targets.js'
import {ink,pill,zone} from './controls.js'
import {ctx,cyan,icon,label,muted,rect,white} from './drawing.js'
import {glass} from './glass.js'
import {W} from './layout.js'
import {bodyMenu,hover,menuBounds,setBodyMenu} from './session.js'

function breadcrumb(){
 if(camera.body==='rocket'||camera.body==='rings')glass(22,15,338,96,20)
 ctx.save()
 ctx.shadowColor='#010712ea';ctx.shadowBlur=5;ctx.shadowOffsetY=1
 const trail=zoomTree.breadcrumb(camera.body),section=trail.length-1
 const x=38
 ctx.save();ctx.translate(x+20,45);ctx.strokeStyle=cyan;ctx.lineWidth=1.6
 for(const [a,b,t] of [[13,13,0],[21,6,-.56]]){ctx.beginPath();ctx.ellipse(0,0,a,b,t,0,tau);ctx.stroke()}
 ctx.beginPath();ctx.arc(10,-13,2,0,tau);ctx.fillStyle=cyan;ctx.fill();ctx.restore()
 label('星野',x+54,45,21,white,'left',700)
 ctx.save();ctx.font='13px monospace';ctx.fillStyle=muted;ctx.textBaseline='middle'
 Array.from('ORBITAL ATLAS').forEach((ch,i)=>ctx.fillText(ch,x+111+9*i,45));ctx.restore()
 let cursor=x
 trail.forEach((node,i)=>{
  const name=stops[node].name
  if(node===camera.body){bodySelector(cursor,i);return}
  const id='level'+i,w=name.length*18
  label(name,cursor,90,18,i===section||hover===id?cyan:muted,'left')
  zone(id,cursor-6,70,w+14,40,()=>navigate(i))
  cursor+=w+20
  if(i<section){label('›',cursor,90,22,'#ffffff89');cursor+=20}
 })
 ctx.restore()
 if(!r.xr.isPresenting){
  rect(W-146,25,116,40,hover==='vr'?'#e0efff':'#d7e8f9',20,'#ffffff9c')
  icon('vr',W-122,45,20,ink);label('进入 VR',W-77,45,16,ink,'center',650)
  zone('vr',W-148,21,120,48,enterVR)
 }
 return cursor
}
function bodySelector(x,level){
 const name=stops[camera.body].name,id='level'+level
 const lit=hover===id||bodyMenu,span=name.length*16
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
// Numbered siblings share a compact grid without adding an intermediate node.
const menus=new Map(),columns=9
function menuFor(root){
 if(menus.has(root))return menus.get(root)
 const rows=[]
 let height=36
 function visit(parent,depth){
  const children=zoomTree.visibleChildren(parent)
  const numbered=[]
  for(const item of children){
   if(item.number){numbered.push(item);continue}
   rows.push({item,depth,top:height})
   height+=36
   visit(item.id,depth+1)
  }
  if(numbered.length){
   rows.push({numbered,depth,top:height})
   height+=34+Math.ceil(numbered.length/columns)*34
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
 for(const {item,numbered,depth,top} of rows){
  const l=x+10+depth*28,t=y+top,cy=t+18,span=x+w-10-l
  if(depth){
   const left=l-8
   rect(left,t-1,1,numbered?20:36,'#c7dcf355',0)
   rect(left,cy,12,1,'#c7dcf355',0)
  }
  if(numbered){
   label(numbered[0].typeLabel,l+12,cy,15,white,'left',550)
   label('编号',x+w-24,cy,13,muted,'right')
   const dx=span/columns
   numbered.forEach(({id,number},i)=>{
    const key='select'+id,on=camera.body===id,px=l+i%columns*dx,py=t+34+Math.floor(i/columns)*34
    pill(key,px+2,py+2,dx-4,30,on,10)
    label(number,px+dx/2,py+17,15,on?ink:white)
    zone(key,px,py,dx,34,()=>selectBody(id))
   })
   continue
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

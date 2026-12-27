const pts=new Map()
let pendingBody=null
let held=null,vx=0,vy=0,lastDrag=0
function rotateCamera(dx,dy){
 camera.yaw+=dx;camera.pitch+=dy
}
function stopInertia(){vx=vy=0}
function glide(dt){
 if(pts.size||held!==null||(!vx&&!vy))return
 const decay=Math.exp(-6*dt)
 rotateCamera(vx*(1-decay)/6,vy*(1-decay)/6)
 vx*=decay;vy*=decay
 if(Math.abs(vx)+Math.abs(vy)<.015)stopInertia()
}
if(['sun','moon'].includes(preview.get('body')))selectBody(preview.get('body'))
const gap=()=>{let [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
board.onpointerdown=e=>{
 if(e.button!==0)return
 stopInertia()
 pendingBody=null
 const result=pts.size?'':hit(...pixel(e))
 if(result==='button')return
 if(result==='body')pendingBody={id:e.pointerId,x:e.clientX,y:e.clientY,body:bodyTarget(...pixel(e))}
 board.setPointerCapture(e.pointerId)
 if(result==='slide')held=e.pointerId
 else if(held===null){
  director.pause();pts.set(e.pointerId,e);board.style.cursor='grabbing'
 }
}
board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
 if(pendingBody?.id===e.pointerId){
  const {x,y,body}=pendingBody
  pendingBody=null
  if(e.type==='pointerup'&&Math.hypot(e.clientX-x,e.clientY-y)<6&&body===bodyTarget(...pixel(e))){body.fn();refresh()}
 }
 if(pts.delete(e.pointerId)){
  if(e.timeStamp-lastDrag>90||e.type!=='pointerup')stopInertia()
  board.style.cursor='grab'
 }
 if(held===e.pointerId)held=null
}
board.onpointermove=e=>{
 const [x,y]=pixel(e)
 if(held===e.pointerId){seek(x);return}
 const prev=pts.get(e.pointerId)
 if(!prev){
  const id=target(x,y)?.id||''
  if(id!==hover){hover=id;board.style.cursor=id?'pointer':'grab';invalidate()}
  return
 }
 if(pendingBody){
  if(Math.hypot(e.clientX-pendingBody.x,e.clientY-pendingBody.y)<6)return
  pendingBody=null
 }
 const dist=pts.size===2?gap():0;pts.set(e.pointerId,e)
 if(dist){zoomBy(gap()/dist);stopInertia();return}
 const scale=4.5/innerHeight/(onMoon()&&camera.focus===2?5*camera.lens:Math.max(.9,camera.zoom)),dx=(e.x-prev.x)*scale,dy=(e.y-prev.y)*scale
 rotateCamera(dx,dy)
 const dt=Math.max(10,e.timeStamp-prev.timeStamp)/1000
 vx=T.MathUtils.clamp(dx/dt,-3,3);vy=T.MathUtils.clamp(dy/dt,-2,2);lastDrag=e.timeStamp
}
board.onwheel=e=>{
 e.preventDefault();director.pause()
 const unit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1
 zoomBy(Math.exp(-.0012*e.deltaY*unit))
}

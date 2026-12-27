const pts=new Map()
let held=null,vx=0,vy=0,lastDrag=0
function isOverview(){return camera.section===1||camera.year}
function rotateCamera(dx,dy){
 if(isOverview()){
  camera.yearYaw+=dx
  camera.yearPitch=T.MathUtils.clamp(camera.yearPitch+dy,-1.49,1.49)
 }else{
  camera.yaw+=dx;camera.pitch+=dy
 }
}
function zoomBy(factor){
 if(isOverview()){
  camera.yearZoom=T.MathUtils.clamp(camera.yearZoom*factor,.62,1.38)
  return
 }
 if(camera.focus===2&&!camera.view&&!camera.year){
  camera.lens=T.MathUtils.clamp(camera.lens*factor,1,50)
  invalidate()
 }else camera.zoom=T.MathUtils.clamp(camera.zoom*factor,.42,1.75)
}
function stopInertia(){vx=vy=0}
function glide(dt){
 if(pts.size||held!==null||(!vx&&!vy))return
 const decay=Math.exp(-6*dt)
 rotateCamera(vx*(1-decay)/6,vy*(1-decay)/6)
 vx*=decay;vy*=decay
 if(Math.abs(vx)+Math.abs(vy)<.015)stopInertia()
}
const gap=()=>{let [a,b]=pts.values();return Math.hypot(a.x-b.x,a.y-b.y)}
board.onpointerdown=e=>{
 if(e.button!==0)return
 stopInertia()
 const result=pts.size?'':hit(...pixel(e))
 if(result==='button')return
 board.setPointerCapture(e.pointerId)
 if(result==='slide')held=e.pointerId
 else if(held===null){
  director.pause();pts.set(e.pointerId,e);board.style.cursor='grabbing'
 }
}
board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>{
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
 const dist=pts.size===2?gap():0;pts.set(e.pointerId,e)
 if(dist){zoomBy(gap()/dist);stopInertia();return}
 const scale=4.5/innerHeight/(isOverview()?camera.yearZoom:camera.zoom),dx=(e.x-prev.x)*scale,dy=(e.y-prev.y)*scale
 rotateCamera(dx,dy)
 const dt=Math.max(10,e.timeStamp-prev.timeStamp)/1000
 vx=T.MathUtils.clamp(dx/dt,-3,3);vy=T.MathUtils.clamp(dy/dt,-2,2);lastDrag=e.timeStamp
}
board.onwheel=e=>{
 e.preventDefault();director.pause()
 const unit=e.deltaMode===1?16:e.deltaMode===2?innerHeight:1
 zoomBy(Math.exp(-.0012*e.deltaY*unit))
}

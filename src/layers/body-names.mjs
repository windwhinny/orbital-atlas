// Angular-size labels are optional. The textured lunar sphere and solar disk
// retain their physical sizes and remain visible when labels are switched off.
export function createBodyNames({T,scene}){
 function label(text,tint,locate=false){
  const canvas=document.createElement('canvas')
  canvas.width=256;canvas.height=192
  const g=canvas.getContext('2d')
  g.scale(2,2)
  g.shadowColor='#030711';g.shadowBlur=6
  g.strokeStyle=tint;g.lineWidth=1.2
  if(text!=='地球'||locate)for(let i=0;i<4;i++){
   const a=i*Math.PI/2
   g.beginPath();g.arc(64,48,14,a-.43,a+.43);g.stroke()
  }
  if(locate){
   const light=g.createRadialGradient(64,48,1.6,64,48,12)
   light.addColorStop(0,tint);light.addColorStop(1,tint+'00')
   g.fillStyle=light;g.fillRect(52,36,24,24)
  }
  g.textAlign='center';g.textBaseline='middle'
  g.font='500 16px system-ui,sans-serif';g.fillStyle=tint
  g.fillText(text,64,text==='地球'&&!locate?48:81)
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace
  const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}))
  sprite.renderOrder=5;scene.add(sprite)
  return sprite
 }
 const moonTag=label('月球','#d3e5ff'),sunTag=label('太阳','#fff0c6')
 const earthTag=label('地球','#c3e6ff'),earthMark=label('地球','#96d7ff',true),moonMark=label('月球','#e0ebfc',true)
 function update(tag,position,visible){
  tag.visible=visible
  if(!visible)return
  const scale=position.length()*.00098
  tag.position.copy(position).multiplyScalar(.98)
  tag.scale.set(128*scale,96*scale,1)
 }
 return {sunTag,moonTag,earthTag,earthMark,moonMark,update}
}

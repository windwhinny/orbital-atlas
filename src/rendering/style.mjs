// Semantic palette. Use CSS colors with Canvas and Three.js alike.
export const inkMap=Object.freeze({
 text:'#f1f5fa',secondary:'#bdc9d7',accent:'#bad9f6',water:'#b7dcf7',
 axis:'#b5e7ff',orbit:'#96c8f5',normal:'#b2e3da',grid:'#aecce4',angle:'#ffd695',
 gridOpacity:.48,axisOpacity:.90,normalDash:.043,normalGap:.024,
 outline:'#081524bb',shadow:'#020b19'
})
export const typography=Object.freeze({
 place:'600 17px system-ui,sans-serif',label:'550 16px system-ui,sans-serif',
 minor:'500 15px system-ui,sans-serif',spacing:21,outline:3,blur:9
})
export function mapText(g,text,x,y,color=inkMap.text,font=typography.label,spacing=0){
 g.save()
 g.font=font;g.textAlign='center';g.textBaseline='middle'
 g.lineJoin='round';g.lineWidth=typography.outline;g.strokeStyle=inkMap.outline
 g.shadowColor=inkMap.shadow;g.shadowBlur=typography.blur;g.fillStyle=color
 const glyphs=spacing?Array.from(text):[text]
 glyphs.forEach((ch,j)=>{
  const cx=x+(j-(glyphs.length-1)/2)*spacing
  g.strokeText(ch,cx,y);g.fillText(ch,cx,y)
 })
 g.restore()
}
export function guideMaterial(T,role,{depthTest=true,opacity,scale=1}={}){
 if(!['axis','normal','grid','orbit','angle'].includes(role))throw Error('Invalid guide '+role)
 const opts={color:inkMap[role],transparent:true,depthTest,depthWrite:false,
  opacity:opacity??(role==='grid'?inkMap.gridOpacity:inkMap.axisOpacity)}
 return role==='normal'?new T.LineDashedMaterial({...opts,dashSize:inkMap.normalDash*scale,gapSize:inkMap.normalGap*scale}):new T.LineBasicMaterial(opts)
}

// Small-body locators share the original Moon silhouette at every scale.
export const locatorStyle=Object.freeze({radius:14,halfArc:.43,stroke:1.2,caption:33})
export function paintLocator(g){
 const {radius,halfArc,stroke}=locatorStyle
 g.save()
 g.shadowColor=inkMap.shadow;g.shadowBlur=6
 g.beginPath()
 for(let i=0;i<4;i++){
  const a=i*Math.PI/2
  g.moveTo(radius*Math.cos(a-halfArc),radius*Math.sin(a-halfArc))
  g.arc(0,0,radius,a-halfArc,a+halfArc)
 }
 // The fine dark keyline keeps the white dashes visible over the solar halo.
 g.strokeStyle=inkMap.outline;g.lineWidth=stroke+1.6;g.stroke()
 g.strokeStyle=inkMap.text;g.lineWidth=stroke;g.stroke()
 g.restore()
}

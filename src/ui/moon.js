function bodySelector(x){
 const name=onMoon()?'月球':'地球'
 const lit=hover==='level2'||bodyMenu
 if(lit)rect(x-9,73,78,34,'#b2d9ff20',17)
 label(name,x,90,18,cyan,'left',570)
 ctx.beginPath()
 const sign=bodyMenu?-1:1
 ctx.moveTo(x+46,90-2*sign);ctx.lineTo(x+51,90+3*sign);ctx.lineTo(x+56,90-2*sign)
 ctx.strokeStyle=cyan;ctx.lineWidth=1.6;ctx.stroke()
 zone('level2',x-10,69,82,43,()=>bodyMenu=!bodyMenu)
}
function drawBodyMenu(){
 const x=156,y=114,w=140
 glass(x,y,w,96,19)
 for(const [i,id,name] of [[0,'earth','地球'],[1,'moon','月球']]){
  const key='select'+id,cy=y+27+i*42,on=camera.body===id,c=on?ink:white
  pill(key,x+7,cy-18,w-14,36,on)
  icon(i?'moon':'globe',x+27,cy,18,c)
  label(name,x+47,cy,16,c,'left')
  if(on)label('✓',x+w-27,cy,15,ink)
  zone(key,x+6,cy-20,w-12,40,()=>selectBody(id))
 }
}
function moonPanels(){
 const horizon=camera.focus===2,x=26,y=H/2-83,w=158
 glass(x,y,w,166,22)
 label('视角',x+19,y+22,17,white,'left',600)
 ;['默认视角','月球望地'].forEach((name,i)=>{
  const selected=i===+horizon,top=y+40+i*38,id='moonView'+i
  pill(id,x+9,top,w-18,35,selected)
  icon(i?'sight':'moon',x+30,top+17,18,selected?ink:muted)
  label(name,x+49,top+17,16,selected?ink:white,'left')
  zone(id,x+7,top,w-14,36,()=>lunarViewpoint(i*2))
 })
 divider(x+7,y+119,w-14)
 if(horizon)tool('earthLens',x+8,y+124,w-16,35,'望远镜   '+Number(camera.lens.toFixed(1))+'×',()=>{
  lunarZoomGoal=camera.lens<1.9?2:camera.lens<3.9?4:camera.lens<7.9?8:1
 },camera.lens>1,15)
 else for(let i=0;i<2;i++)
  tool('face'+i,x+9+71*i,y+124,69,35,i?'背面':'正面',()=>lunarViewpoint(0,i*pi),false,15)
 const right=W-170,top=H/2-101
 glass(right,top,144,202,22)
 label('图层',right+19,top+23,17,white,'left',600)
 icon('reset',right+118,top+23,16,muted)
 zone('resetMoon',right+95,top+3,43,38,()=>Object.assign(layers,moonLayers))
 const options=[['moonShadow','阴影','day'],['terminator','晨昏线','lunar'],['relief','地形起伏','seasons'],['moonMarkers','标记','sight']]
 options.forEach(([key,name,symbol],i)=>{
  const on=layers[key],row=top+44+i*37,id='moonLayer'+i
  pill(id,right+9,row,126,33,on)
  icon(symbol,right+30,row+16,18,on?ink:muted)
  label(name,right+49,row+16,16,on?ink:white,'left')
  zone(id,right+6,row,132,35,()=>layers[key]=!layers[key])
 })
 const bar=W/2-136
 glass(bar,20,272,48,24)
 for(let i=0;i<2;i++){
  const id='moonScene'+i,l=bar+7+130*i
  const active=motion.auto&&motion.lunarKind===4&&i===+horizon
  pill(id,l,26,128,36,active)
  icon(i?'globe':'day',l+22,44,18,active?ink:cyan)
  label(i?'地球盈亏':'月球昼夜',l+76,44,17,active?ink:white)
  zone(id,l,23,128,42,()=>moonScene(!!i))
 }
 moonMotion()
}
function moonMotion(){
 const x=W/2-336,y=H-128
 const phase=motion.lunarKind===4?motion.phase:motion.lunarKind===5?0:4
 const angle=Math.floor(phase*45)
 const playing=motion.auto&&motion.lunarKind===4
 glass(x,y,672,105,24)
 rect(x+14,y+11,36,36,hover==='lunaRun'?'#c2dcf456':'#c2dcf429',18,'#d5edff50')
 if(playing){for(const dx of [27,34])rect(x+dx,y+22,3,14,cyan,1)}
 else{ctx.fillStyle=cyan;ctx.beginPath();ctx.moveTo(x+28,y+21);ctx.lineTo(x+40,y+29);ctx.lineTo(x+28,y+37);ctx.fill()}
 zone('lunaRun',x+9,y+6,46,44,()=>{setLunarPhase(phase);motion.auto=!playing})
 label('绕地公转',x+62,y+29,17,white,'left',570)
 label(angle+'°',x+145,y+29,16,cyan,'left')
 const fraction=earthLitPercent()
 const caption=motion.lunarKind!==4?names[motion.lunarKind]+'演示':camera.focus===2?'地球亮面  '+fraction+'%':'地球所见 · '+phases[Math.round(phase)%8]
 label(caption,x+212,y+29,15,muted,'left')
 ;['慢速','标准','快速'].forEach((name,i)=>tool('lunaRate'+i,x+431+i*75,y+11,71,36,name,()=>motion.lunarSpeed=i,motion.lunarSpeed===i,15))
 slide={x:x+30,y:y+47,w:612,lunar:true}
 rect(slide.x,y+57,slide.w,4,'#ffffff35',2)
 rect(slide.x,y+57,phase/8*slide.w,4,cyan,2)
 for(let i=0;i<=8;i++){
  const px=slide.x+slide.w*i/8
  rect(px-.8,y+54,1.6,10,muted,1)
  if(i%2===0){
   label(phases[i%8],px,y+81,14,white)
   zone('lunaPhase'+i,px-25,y+69,50,26,()=>setLunarPhase(i%8))
  }
 }
 rect(slide.x+slide.w*phase/8-8,y+51,16,16,'#d7ecff',8)
}

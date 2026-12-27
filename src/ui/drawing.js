const board=$('board'),ctx=board.getContext('2d')
let texture,W=1440,H=900,actions=[],slide=null,hover=''
const panel=mesh(scene,new T.PlaneGeometry(2.32,1.45),0xffffff)
panel.material.transparent=true;panel.material.depthTest=false;panel.material.depthWrite=false;panel.renderOrder=100
panel.visible=false;panel.position.set(0,0,-1.45)
const cyan='#bad9f6',white='#f1f5fa',muted='#bdc9d7'
let flight=null,clock=0
const levels=['银河系','太阳系','地球']
const cams=['默认视角','空间站视角','地球望月']
const earthLayerRows=[
 ['heat','热力图','temp'],['satellites','卫星','sat'],['axis','地轴','axis'],
 ['field','地磁场','field'],['wind','太阳风','wind'],['rays','太阳光线','rays'],
 ['geography','大洲大洋','globe']
]
const lessons=[0,1,2,4,5,6]
const icons={
 globe:'M12 2a10 10 0 1 0 0 20a10 10 0 1 0 0-20M2 12h20M12 2c-7 6-7 14 0 20c7-6 7-14 0-20',
 station:'M1 7h6v10H1zM17 7h6v10h-6zM7 12h10M10 5h4v14h-4zM1 12h6M17 12h6',
 sight:'M2 19Q12 13 22 19M4 22Q12 17 20 22M15 2a6 6 0 1 0 6 8a6 6 0 0 1-6-8',
 day:'M12 2a10 10 0 1 0 0 20a10 10 0 0 0 0-20M12 2v20M12 6h4M12 10h6M12 14h6M12 18h4',
 temp:'M9 14V5a3 3 0 0 1 6 0v9a5 5 0 1 1-6 0M12 10v8M18 6h3M18 10h2',
 sat:'M3 14c6 11 19 4 18-3S8 1 4 6S2 19 10 20M5 18L19 5M11 10l3 3M5 14l5 5M14 5l5 5',
 axis:'M16 1L8 23M4 9l16 6M12 4a8 8 0 1 0 .1 0',
 field:'M12 7c-12-14-14 23 0 10C26 30 24-7 12 7zM12 7v10M12 8c-7-6-7 14 0 8c7 6 7-14 0-8',
 wind:'M2 8h12a3 3 0 1 0-3-3M2 12h18a2 2 0 1 0-2-2M3 16h11a3 3 0 1 1-3 3',
 rays:'M2 5h18l-3-3M2 12h20l-3-3M2 19h18l-3-3',
 seasons:'M12 2v20M2 12h20M5 5l14 14M19 5L5 19M12 7a5 5 0 1 0 .1 0',
 moon:'M14 2a10 10 0 1 0 8 13A10 10 0 0 1 14 2z',
 solar:'M12 5a7 7 0 1 0 .1 0M12 1v2M12 21v2M1 12h2M21 12h2M4 4l1.5 1.5M18 18l2 2M20 4l-2 2M6 18l-2 2',
 lunar:'M12 3a9 9 0 1 0 .1 0M7 5a8 8 0 0 1 0 14M2 12h5M5 9h3M5 15h3',
 vr:'M4 5h16q2 0 2 2v10q0 2-2 2h-4l-4-4-4 4H4q-2 0-2-2V7q0-2 2-2M7 10a1 1 0 1 0 .1 0M17 10a1 1 0 1 0 .1 0',
 reset:'M5 7a9 9 0 1 1-1 9M5 2v6h6'
}
function icon(name,x,y,s=22,c=cyan){
 ctx.save();ctx.translate(x-s/2,y-s/2);ctx.scale(s/24,s/24);ctx.strokeStyle=c;ctx.lineWidth=1.65;ctx.lineCap=ctx.lineJoin='round';ctx.stroke(new Path2D(icons[name]));ctx.restore()
}
function rect(x,y,w,h,c,r=12,stroke){
 ctx.beginPath();if(ctx.roundRect)ctx.roundRect(x,y,w,h,r);else ctx.rect(x,y,w,h)
 ctx.fillStyle=c;ctx.fill()
 if(stroke){ctx.lineWidth=.6;ctx.strokeStyle=stroke;ctx.stroke()}
}
function label(str,x,y,size=18,color=white,align='center',weight=500){
 ctx.fillStyle=color;ctx.font=weight+' '+size+'px system-ui,sans-serif';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(str,x,y)
}

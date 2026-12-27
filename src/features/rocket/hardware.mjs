import {kit,assembly,attach} from './geometry.mjs'
import {ramp} from '../../motion/launch.mjs'

// The two cylinders share their radius but not their height. Match the
// unwrapped surface in metres so glyphs stay square on either stage.
function paint(T,r,h){
 const c=document.createElement('canvas')
 c.width=768;c.height=Math.round(c.width*h/(2*Math.PI*r))
 const g=c.getContext('2d')
 // Keep the existing panel and band layout in its original UV coordinates.
 g.save();g.scale(c.width/512,c.height/2048)
 g.fillStyle='#f0efe9';g.fillRect(0,0,512,2048)
 for(let i=0;i<2048;i+=64){
  g.fillStyle='#bfc5cb';g.fillRect(0,i,512,2)
  for(let j=0;j<512;j+=7)g.fillRect(j,i+4,2,2)
 }
 for(const y of [15,119,1930,2002]){
  g.fillStyle='#233447';g.fillRect(0,y,512,17)
  g.fillStyle='#8191a0';g.fillRect(0,y+18,512,5)
 }
 for(let x=0;x<512;x+=256){
  g.fillStyle='#263c59';g.fillRect(x,1690,256,160)
  g.fillStyle='#dc5935';g.fillRect(x,1621,256,45)
  g.fillStyle='#20344e'
  for(let j=0;j<8;j++)g.fillRect(x+j*32,260,16,46)
 }
 g.restore()
 const ppm=c.width/(2*Math.PI*r)
 const title=Math.min(1.66,h*.095)*ppm
 const mark=Math.min(.86,h*.039)*ppm
 const label='ATLAS  01'
 g.textAlign='center'
 function print(text,x,y){
  const m=g.measureText(text)
  g.fillText(text,x,y+(m.actualBoundingBoxAscent-m.actualBoundingBoxDescent)/2)
 }
 for(const x of [c.width*.25,c.width*.75]){
  g.fillStyle='#e36d37';g.beginPath();g.arc(x,c.height*.205,mark,0,Math.PI*2);g.fill()
  g.fillStyle='#20344e';g.font='bold '+title+'px sans-serif'
  print('星',x,c.height*.37-title*.64)
  print('野',x,c.height*.37+title*.64)
  // The structural ring is at 57% and the orange band starts at 79%.
  // Fit the entire line between them by scaling both axes together.
  g.save();g.translate(x,c.height*.68);g.rotate(-Math.PI/2)
  g.font='bold '+ppm+'px sans-serif'
  const fit=Math.min(1,c.height*.185/g.measureText(label).width)
  g.scale(fit,fit);print(label,0,0);g.restore()
 }
 const tex=new T.CanvasTexture(c);tex.anisotropy=4;return tex
}
function shell(T,shared,tex){
 return new T.ShaderMaterial({uniforms:{...shared,skin:{value:tex},hot:{value:0},tail:{value:0},cap:{value:0}},
  side:T.DoubleSide,vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec2 st;varying vec3 N,V;
   void main(){st=uv;N=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);
    V=-p.xyz;gl_Position=projectionMatrix*p;
    #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec2 st;varying vec3 N,V;
   uniform sampler2D skin;
   uniform float hot,tail,mode,cap;
   void main(){
    #include <logdepthbuf_fragment>
    vec3 n=normalize(N),v=normalize(V),l=normalize(vec3(-.68,.55,.71));
    float front=dot(n,v);
    if(mode>1.5&&front>.48)discard;
    float light=max(dot(l,n),0.);
    vec3 base=texture2D(skin,st).rgb;
    if(cap>.5)base=mix(vec3(.93,.94,.95),vec3(.9,.29,.12),smoothstep(.88,.89,st.y));
    vec3 c=base*(vec3(.45,.51,.61)+vec3(.59,.56,.49)*light)+.28*pow(max(dot(reflect(-l,n),v),0.),38.);
    if(mode>.5&&mode<1.5){
     float top=mix(st.y,smoothstep(.1,.78,st.y),cap);
     float a=.135+tail*exp(-st.y*6.5)+hot*pow(top,2.)+.09*light;
     c=mix(vec3(.035,.18,.62),vec3(.05,.83,.95),smoothstep(.05,.37,a));
     c=mix(c,vec3(1.,.83,.21),smoothstep(.35,.65,a));
     c=mix(c,vec3(1.,.17,.045),smoothstep(.62,.91,a));
     c*=.74+.26*light;
    }
    gl_FragColor=vec4(c,1.);
   }`})
}
function exhaust(T,root){
 const uniforms={time:{value:0},power:{value:1}}
 const plume=attach(T,root,new T.CylinderGeometry(1,.04,1,32,36,true),new T.ShaderMaterial({
  uniforms,depthWrite:false,transparent:true,side:T.FrontSide,
  vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 q;varying vec3 N;uniform float time;
  void main(){q=uv;N=normalMatrix*normal;vec3 p=position;
   p.xz*=1.+.12*sin(uv.y*38.+time*27.)+.12*sin(uv.y*66.-time*18.+uv.x*31.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   #include <logdepthbuf_vertex>
  }`,
  fragmentShader:`
  #include <logdepthbuf_pars_fragment>
  varying vec2 q;varying vec3 N;uniform float time,power;
  void main(){
   #include <logdepthbuf_fragment>
   float f=q.y+.09*sin(40.*q.x+time*19.)+.04*sin(80.*q.y+time*44.);
   vec3 c=mix(vec3(1.,.24,.025),vec3(1.,.89,.39),smoothstep(.28,.88,f));
   c=mix(c,vec3(.7,.9,1.),smoothstep(.71,.96,f));
   gl_FragColor=vec4(c,smoothstep(.0,.52,f)*power*(.49+.55*abs(normalize(N).z)));
  }`}),0,-.5,0)
 plume.renderOrder=5
 return plume
}
function stage(T,root,y,h,r,first,shared){
 const skin=paint(T,r,h)
 const group=assembly(T,root,0,y),k=kit(T,group),mat=shell(T,shared,skin)
 attach(T,group,new T.CylinderGeometry(r,r,h,64,1,true).rotateY(-Math.PI/2),mat,0,h/2+2)
 for(const t of [2,2.32,h*.43+2,h+1.7,h+2])k.cyl(0x647384,0,t,0,r+.055,.14)
 for(const a of [-1,1]){
  k.box(0xbac9cf,a*r,2+h*.5,0,.21,h,.44)
  for(let i=0;i<9;i++)k.box(0x4a5965,a*r,3+i*h/9,0,.27,.14,.49)
 }
 if(first){
  const sleeve=new T.MeshPhongMaterial({color:0x343f4d,side:T.DoubleSide})
  attach(T,group,new T.CylinderGeometry(2.64,2.64,2,48,1,true),sleeve,0,38)
 }
 const engine=assembly(T,group)
 const nozzle=new T.MeshPhongMaterial({color:0x4a4a50,side:T.DoubleSide,shininess:70})
 for(let i=0;i<(first?7:1);i++){
  const a=i*Math.PI/3,d=i?1.52:0,x=d*Math.cos(a),z=d*Math.sin(a)
  const size=first?.73:1.44
  attach(T,engine,new T.CylinderGeometry(.32,size,1.85,28,1,true),nozzle,x,1,z)
  k.cyl(0x232631,x,.12,z,size,.15)
  k.cyl(0x99999c,x,1.72,z,.49,.42)
 }
 k.finish()
 const tanks=assembly(T,group),liquid=[]
 for(let i=0;i<2;i++){
  const low=2.5+i*h*.5,len=h*.5-.85
  const fluid=attach(T,tanks,new T.CylinderGeometry(r*.88,r*.88,1,40),
   new T.MeshBasicMaterial({color:i?0x5adcf6:0xffa338}))
  liquid.push({low,len,fluid})
  for(const end of [low,low+len]){
   const dome=attach(T,tanks,new T.SphereGeometry(r*.89,24,12),new T.MeshPhongMaterial({color:0x47627b}),0,end)
   dome.scale.y=.12
  }
 }
 const jet=exhaust(T,group)
 const lamp=attach(T,group,new T.SphereGeometry(1,28,14),new T.MeshBasicMaterial({color:0xff5614,transparent:true,depthWrite:false,opacity:.33,blending:T.AdditiveBlending}))
 lamp.scale.set(r*1.16,1.55,r*1.16);lamp.position.y=1.1
 function update(p,mode){
  const fuel=first?p.fuel1:p.fuel2,on=p.engine===(first?1:2)
  const cutoff=first?144:p.orbit?510:220
  mat.uniforms.tail.value=on?.96:p.t>cutoff?.68*(1-ramp(p.t,cutoff,cutoff+32)):.08*fuel
  mat.uniforms.hot.value=p.heat*(first?.25:.55)
  tanks.visible=mode===2
  for(const {low,len,fluid} of liquid){
   fluid.visible=fuel>.001;fluid.scale.y=len*fuel;fluid.position.y=low+len*fuel/2
  }
  jet.visible=on;lamp.visible=on
  if(on){
   const width=first?2.66:1.82,length=(first?31:20)*(1+.09*Math.sin(p.elapsed*75))
   jet.scale.set(width,length,width);jet.position.y=-length*.5
   jet.material.uniforms.time.value=p.elapsed
  }
 }
 return {group,update,skin}
}
function payload(T,parent){
 const root=assembly(T,parent,0,58),k=kit(T,root)
 k.box(0xe6a338,0,0,0,2.72,3,2.46)
 k.box(0x474d56,0,1.45,0,2.85,.35,2.6)
 k.cyl(0x98acb5,0,1.9,0,.58,.66)
 k.cyl(0x173452,0,2.27,0,.48,.15)
 for(let i=-2;i<3;i++)k.box(0xffdf90,i*.55,0,1.25,.054,2.7,.07)
 const wings=[]
 for(const sign of [-1,1]){
  const wing=assembly(T,root,sign*1.36),a=kit(T,wing)
  a.box(0xcad4db,sign*3.5,0,0,7,.14,.16)
  for(let j=0;j<3;j++){
   const x=sign*(1.84+2.21*j)
   a.box(0xd8dee5,x,0,0,2.18,2.62,.1)
   for(let l=-2;l<=2;l++)for(let i=-2;i<=2;i++)
    a.box((l+i)%2?0x1854a8:0x163f87,x+l*.42,i*.51,0,.396,.48,.14)
  }
  a.finish();wings.push(wing)
 }
 k.finish();return {root,wings}
}
export function buildRocket(T,parent){
 const root=assembly(T,parent),shared={mode:{value:0}}
 const lower=stage(T,root,0,35,2.65,true,shared),upper=stage(T,root,37,15,2.65,false,shared)
 const cap=shell(T,shared,upper.skin);cap.uniforms.cap.value=1
 const profile=[[2.65,0],[3,1.4],[3,6],[2.87,7.7],[2.47,9.3],[1.82,10.8],[.94,12.2],[.22,12.95],[0,13]].map(([r,h])=>new T.Vector2(r,h))
 const halves=[0,Math.PI].map(angle=>attach(T,root,new T.LatheGeometry(profile,36,angle,Math.PI),cap,0,54))
 const sat=payload(T,root)
 const shock=attach(T,root,new T.SphereGeometry(1,32,20),new T.MeshBasicMaterial({color:0xff6d21,transparent:true,depthWrite:false,opacity:0,blending:T.AdditiveBlending}),0,61)
 shock.scale.set(4.25,7.7,4.25)
 function update(p,mode){
  shared.mode.value=mode
  lower.update(p,mode);upper.update(p,mode)
  const fall=Math.max(0,p.t-145),eject=Math.max(0,p.t-523)
  lower.group.visible=fall<30
  lower.group.position.set(-fall*.38,-fall*1.3-.24*fall*fall,0)
  lower.group.rotation.z=fall*.012
  cap.uniforms.hot.value=.13+.94*p.heat
  const spread=p.open*8+eject*1.2
  halves.forEach((o,i)=>{
   const sign=i?-1:1
   o.visible=eject<25;o.position.set(sign*spread,54-spread*.4,0)
   o.rotation.z=-sign*p.open*.69
  })
  upper.group.position.y=37-48*p.detached
  upper.group.rotation.z=.23*p.detached
  sat.root.visible=p.orbit
  sat.root.position.y=58+p.release*16+Math.min(60,Math.max(0,eject-20))*1.2
  sat.root.rotation.z=1.2*p.release
  sat.wings.forEach(o=>{o.visible=p.wings>.01;o.scale.x=Math.max(.01,p.wings)})
  upper.group.visible=eject<70&&p.detached<1
  shock.visible=mode===1&&p.h<95&&p.heat>.01
  shock.material.opacity=.32*p.heat*(1-ramp(p.h,55,95))
 }
 return {root,update,lower,upper,shock,sat,halves}
}

import {kit,assembly,attach} from './geometry.mjs'

export function buildSite(T,parent){
 const root=assembly(T,parent),{box,beam,cyl,finish}=kit(T,root)
 const steel=0x647384,dark=0x313f4c,light=0xc5cfd4,red=0xc44935,rail=0xf8ac4a
 // Service gantry, access galleries, cable trays and retractable umbilicals.
 const mast=-14
 for(const x of [-5,5])for(const z of [-6,4])box(steel,mast+x,39,z,.82,78,.82)
 for(let i=0;i<12;i++){
  const y=i*6.3+1
  box(dark,mast,y,-1,11.6,.6,11.6)
  box(light,mast,y+.39,-1,11.8,.17,11.8)
  box(i%3?steel:red,mast-2,y+3,-1,5,5.45,8)
  for(const z of [-6,4]){
   beam(steel,[mast-5,y,z],[mast+5,y+6.3,z],.38)
   beam(steel,[mast+5,y,z],[mast-5,y+6.3,z],.38)
   for(const h of [.9,1.52])box(rail,mast,y+h,z+.7,11.7,.09,.09)
   for(let n=-5;n<6;n++)box(rail,mast+n,y+1,z+.7,.075,1.14,.075)
  }
  for(const x of [-5,5]){
   beam(light,[mast+x,y,4],[mast+x,y+6.3,-6],.26)
   beam(light,[mast+x,y,-6],[mast+x,y+6.3,4],.26)
  }
 }
 for(let i=0;i<5;i++)cyl([red,light,dark,light,red][i],mast-6,37,1-i, .27,74)
 box(red,-14,77,-1,12,2.2,12);box(light,-14,78.4,-1,11,.6,11)
 const arms=assembly(T,root,-8.5),arm=kit(T,arms)
 for(const y of [16,37,51,62]){
  arm.box(steel,3,y,0,6,1.2,3)
  arm.beam(red,[0,y-3,0],[6,y,0],.5)
  arm.box(rail,3,y+1.5,1.4,6,.12,.12)
  for(let i=0;i<7;i++)arm.box(light,i,y+1,1.4,.09,1,.09)
 }
 arm.finish()
 // Flame trench, apron, gantry rails and striped safety markings.
 box(0x7c878d,0,-.46,0,290,.9,255)
 box(dark,0,0,-24,9,.18,61)
 for(const sign of [-1,1]){
  box(steel,sign*5.25,3,0,4.6,6,15)
  box(light,sign*5.25,6,0,5,.36,15.6)
  box(rail,sign*5.25,5.62,7.55,4.6,.33,.1)
  for(let j=-3;j<4;j++)box(dark,sign*5.25,3,j*2,4.7,4,.42)
  for(let i=0;i<36;i++)box(i%4===0?rail:light,sign*8,.02,10+i*3,.26,.05,1.85)
  box(0x5c686f,sign*11,.02,55,1,.06,110)
  for(let j=0;j<4;j++)box(j%2?light:red,sign*9,1,10+j*5,.35,2,.35)
 }
 for(let i=-12;i<13;i++){
  box(0x505c65,i*9,.018,0,.045,.03,220)
  box(0x505c65,0,.018,i*9,220,.03,.055)
 }
 // Lightning protection towers and floodlights.
 for(const [x,z,h] of [[44,-24,88],[-67,-53,96],[98,-135,80],[-135,-190,102]]){
  for(let j=0;j<12;j++){
   const y=j*h/12,b=h/12,w=3-.18*j,u=w-.18,c=j>8&&j%2?red:light
   for(const a of [-1,1])for(const k of [-1,1]){
    const q=[x+w*a,y,z+w*k]
    beam(c,q,[x+u*a,y+b,z+u*k],.3)
    beam(c,q,[x-u*a,y+b,z+u*k],.17)
    beam(c,q,[x+u*a,y+b,z-u*k],.17)
   }
  }
  cyl(dark,x,h+4,z,.15,9);cyl(red,x,h+8.5,z,.43,.65)
  box(steel,x,h*.66,z,5,1,5)
 }
 for(const s of [-1,1]){
  for(let i=0;i<6;i++){
   const x=s*(34+i*18),z=-75-14*(i%3)
   cyl(light,x,7,z,6,14);cyl(steel,x,13,z,6.2,.4)
   cyl(red,x,9,z,6.06,.65);cyl(steel,x,14.2,z,2,.5)
   for(const y of [2,3])beam(light,[x,y,z],[x,y,-44],.7)
  }
  for(let i=0;i<11;i++){
   const x=s*(65+i*35),h=7+5*Math.sin(i*4.7)
   box(0xabb6bf,x,h/2,-160,30,h,45)
   box(0x33567d,x,h,-160,31,1.2,46)
   box(0x344457,x,h*.58,-137,28,1.5,1)
  }
 }
 finish()
 return {root,arms}
}

// A continuous local skydome with multi-scale noise. Ground detail changes
// to open sea downrange, then the real terrestrial sphere takes over.
export function buildSky(T,parent){
 let seed=1234
 const data=new Uint8Array(256*256)
 for(let i=0;i<data.length;i++){seed=(1664525*seed+1013904223)>>>0;data[i]=seed>>>24}
 const noise=new T.DataTexture(data,256,256,T.RedFormat)
 noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.magFilter=noise.minFilter=T.LinearFilter;noise.needsUpdate=true
 const uniforms={field:{value:noise},height:{value:0},sea:{value:0},clock:{value:0},fade:{value:1}}
 const sky=attach(T,parent,new T.SphereGeometry(1,32,20),new T.ShaderMaterial({
  // Composite the atmosphere after the planet and before local hardware.
  // A background must never depth-occlude the pad on the way down.
  uniforms,side:T.BackSide,depthTest:false,depthWrite:false,
  blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,
  vertexShader:`
   #include <common>
   #include <logdepthbuf_pars_vertex>
   varying vec3 ray;
   void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   #include <logdepthbuf_vertex>
   }`,
  fragmentShader:`
   #include <logdepthbuf_pars_fragment>
   varying vec3 ray;
   uniform sampler2D field;
   uniform float height,sea,clock,fade;
   float noiseAt(vec2 p){return texture2D(field,(p+.5)/256.).r;}
   float fbm(vec2 p){
    float v=0.,a=.53;
    for(int i=0;i<7;i++){v+=a*noiseAt(p);p=mat2(1.68,-1.32,1.32,1.68)*p;a*=.49;}
    return v;
   }
   void main(){
    #include <logdepthbuf_fragment>
    vec3 d=normalize(ray);float y=d.y;
    float k=clamp(y+.01,0.,1.);
    vec3 c=mix(vec3(.88,.933,.97),vec3(.105,.36,.67),pow(k,.46));
    vec2 uv=d.xz/(abs(y)+.07);
    vec2 p=uv*2.4+vec2(12.+clock*.019,4.);
    float n=fbm(p+fbm(p*.53)*1.7);
    float l=smoothstep(.445,.63,n);
    vec3 cloud=mix(vec3(.62,.704,.805),vec3(1.,.99,.965),smoothstep(.41,.67,n+(.48-noiseAt(p+vec2(-.27,.26)))*.27));
    c=mix(c,cloud,l*smoothstep(.006,.12,k));
    c+=vec3(1.,.9,.7)*.18*pow(max(0.,dot(normalize(vec3(-.72,.52,-.5)),d)),4.);
    float thin=smoothstep(450.,5800.,height);
    c=mix(c,vec3(.16,.45,.79)+vec3(.33,.29,.18)*exp(-k*9.),thin);
    float m=(fbm(d.xz*10.)*.10-.019)*(1.-thin);
    if(y<m*(1.-sea))c=mix(c,vec3(.37,.53,.62),smoothstep(.0,.004,m-y)*(1.-sea)*(1.-thin));
    vec3 above=c;
    if(y<0.){
     vec2 q=d.xz*(min(120.,height)+4.)/max(.0001,-y);
     float wave=fbm(q*vec2(.028,.16)+clock*.45);
     vec3 water=mix(vec3(.025,.23,.34),vec3(.25,.59,.69),wave);
     water+=vec3(.85,.87,.8)*smoothstep(.61,.83,wave)*(.4+.6*pow(abs(d.x),3.));
     vec3 land=mix(vec3(.12,.24,.15),vec3(.43,.49,.30),fbm(q*.023));
     vec3 ground=mix(land,water,max(sea,smoothstep(300.,340.,-q.y+80.*fbm(q*.01))));
     c=mix(ground,vec3(.73,.84,.9),1.-smoothstep(0.,.19,-y));
     c=mix(c,mix(vec3(.46,.66,.87),vec3(.92,.96,1.),smoothstep(.43,.81,fbm(uv*3.))),thin*smoothstep(5800.,19000.,height));
     c=mix(c,vec3(.62,.8,.95),thin*(1.-smoothstep(0.,.12,-y)));
    }
    c=mix(c,above,thin*(1.-smoothstep(.0,.16,abs(y))));
    gl_FragColor=vec4(c,fade);
   }`}))
 sky.frustumCulled=false;sky.renderOrder=1
 return {sky,uniforms}
}

// Depth-writing sea at the impact site clips the capsule at the waterline.
export function buildSea(T,parent){
 const geo=new T.PlaneGeometry(3,3)
 geo.rotateX(-Math.PI/2)
 const mat=new T.ShaderMaterial({uniforms:{age:{value:0}},vertexShader:`
  #include <common>
  #include <logdepthbuf_pars_vertex>
  varying vec2 local;
  void main(){
   local=position.xz*1000.;
   gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   #include <logdepthbuf_vertex>
  }`,fragmentShader:`
  #include <logdepthbuf_pars_fragment>
  uniform float age;
  varying vec2 local;
  void main(){
   #include <logdepthbuf_fragment>
   vec2 p=local;
   float waves=sin(p.y*1.5+cos(p.x*.85)+sin(p.y*.52)+age)*.4+.6*sin(p.y*.45+sin(p.x*.46)+age*.8);
   float r=length(p)+waves*1.2;
   float foam=smoothstep(-.2,.2,age)*(1.-smoothstep(1.,3.,abs(r-6.*age)))+.3*smoothstep(.78,1.,waves);
   vec3 sea=mix(vec3(.04,.28,.4),vec3(.24,.56,.67),.5+.5*waves);
   sea=mix(sea,vec3(.85,.93,.98),foam);
   gl_FragColor=vec4(mix(sea,vec3(.68,.8,.87),smoothstep(70.,330.,r)),1.);
  }`})
 return attach(T,parent,geo,mat)
}

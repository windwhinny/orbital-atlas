import {outlines} from './outlines.mjs'
import {regions} from './regions.mjs'
import {boundaryAxis} from '../../../motion/plates.mjs'
import {RE} from '../../../motion/constants.mjs'

// One texture for all plates. Red and blue are the two moving plates,
// green is the reference boundary network. Never stroke date-line cuts.
function atlas(T){
 const canvas=document.createElement('canvas')
 canvas.width=2048;canvas.height=1024
 const g=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
 texture.wrapS=T.RepeatWrapping
 const borders=new Path2D(),areas=new Map()
 for(const [code,coords] of outlines){
  const path=areas.get(code)||new Path2D()
  areas.set(code,path)
  for(let i=0;i<coords.length;i+=2){
   const x=coords[i],y=coords[i+1]
   if(i)path.lineTo(x,y)
   else path.moveTo(x,y)
   if(!i||Math.abs(x)===18000&&Math.abs(coords[i-2])===18000||Math.abs(y)===9000)borders.moveTo(x,y)
   else borders.lineTo(x,y)
  }
  path.closePath()
 }
 return {texture,select(region){
  g.setTransform(1,0,0,1,0,0)
  g.globalCompositeOperation='source-over'
  g.fillStyle='#000';g.fillRect(0,0,2048,1024)
  g.setTransform(2048/36000,0,0,-1024/18000,1024,512)
  g.fillStyle='#f00';g.fill(areas.get(region.codes[0]))
  g.fillStyle='#00f';g.fill(areas.get(region.codes[1]))
  g.globalCompositeOperation='lighter'
  g.lineJoin=g.lineCap='round';g.lineWidth=25;g.strokeStyle='#0f0'
  g.stroke(borders)
  texture.needsUpdate=true
 }}
}
const vertexShader=`
 varying vec3 N;
 varying vec3 view;
 void main(){
  N=normal;
  view=cameraPosition-position;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
 }`
const fragmentShader=`
 varying vec3 N,view;
 uniform sampler2D daymap,plates;
 uniform vec3 axis;
 uniform float angle;
 vec2 uvAt(vec3 p){
  return vec2(.5+atan(-p.z,p.x)/6.283185307,.5+asin(clamp(p.y,-1.,1.))/3.14159265);
 }
 // Inverse rotation on the sphere. Smooth the displacement field at
 // boundaries to maintain a continuous illustrative surface.
 vec3 carry(vec3 p,float d){
  return p*cos(d)+cross(axis,p)*sin(d)+axis*dot(axis,p)*(1.-cos(d));
 }
 void main(){
  vec3 n=normalize(N),v=normalize(view);
  vec2 ref=uvAt(n);
  vec3 mask=textureLod(plates,ref,5.5).rgb;
  float displacement=angle*(mask.b-mask.r);
  vec3 src=carry(n,displacement);
  vec2 st=uvAt(src);
  // The longitude seam is one texel away, not an entire mip level.
  vec2 dx=dFdx(st),dy=dFdy(st);
  dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
  vec3 region=textureGrad(plates,st,dx,dy).rgb;
  vec3 c=textureGrad(daymap,st,dx,dy).rgb;
  vec3 light=normalize(v+vec3(-.25,.45,.06));
  float sun=max(dot(n,light),.0);
  c*=.5+.65*sqrt(sun);
  float rim=pow(1.-max(.0,dot(n,v)),2.5);
  vec3 a=vec3(.16,.67,1.),b=vec3(1.,.6,.21);
  float highlight=region.r+region.b;
  c=mix(c,c*vec3(.76,.91,1.14)+a*.17,region.r);
  c=mix(c,c*vec3(1.12,.92,.74)+b*.16,region.b);
  c*=.81+.19*min(1.,highlight);
  vec3 nearPlate=textureLod(plates,st,2.9).rgb;
  vec3 edge=mix(vec3(.67,.87,.91),a,clamp(nearPlate.r*2.,0.,1.));
  edge=mix(edge,b,clamp(nearPlate.b*2.,0.,1.));
  float k=clamp((nearPlate.r+nearPlate.b)*3.,.0,1.);
  c=mix(c,edge,min(1.,region.g*1.18)*(.47+.53*k));
  c+=rim*vec3(.17,.48,.79);
  gl_FragColor=vec4(c,1.);
 }`
export function createPlateGlobe(T,daymap){
 const map=atlas(T),axis=new T.Vector3()
 const uniforms={daymap,plates:{value:map.texture},axis:{value:axis},angle:{value:0}}
 const mesh=new T.Mesh(new T.SphereGeometry(RE,156,96),new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}))
 let last
 return {mesh,sample(mode,p){
  if(last!==mode){
   map.select(regions[mode])
   boundaryAxis(regions[mode],axis)
   last=mode
  }
  uniforms.angle.value=p.arc
 }}
}

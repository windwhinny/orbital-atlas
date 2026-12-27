// One physical bounding sphere per independently culled renderable.
// Radius and centre use the same units. The result is a screen diameter in px.
export function createFootprint(){
 let focal=1,width=1,height=1,near=0,xr=false
 function begin(camera,w,h,immersive=false){
  width=w;height=h;near=camera.near;xr=immersive
  focal=h*.5/Math.tan(camera.fov*Math.PI/360)
 }
 function pixels(p,r,mag=1){
  const d=Math.sqrt(p.x*p.x+p.y*p.y+p.z*p.z)
  if(d<=r)return Infinity
  return 2*r*focal*mag/Math.sqrt((d-r)*(d+r))
 }
 function allows(p,r,threshold=1,mag=1){
  if(!xr){
   const z=-p.z,fx=width/(2*focal*mag),fy=height/(2*focal*mag)
   if(z+r<near||Math.abs(p.x)>fx*z+r*Math.hypot(1,fx)||Math.abs(p.y)>fy*z+r*Math.hypot(1,fy))return false
  }
  return pixels(p,r,mag)>=threshold
 }
 function gate(object,p,r,threshold=1,mag=1){
  // Retain the logical entity for picking, occultations and labels.
  const visible=allows(p,r,threshold,mag)
  if(visible)object.layers.enable(0)
  else object.layers.disable(0)
  return visible
 }
 return {begin,pixels,allows,gate,get focalLength(){return focal}}
}
export const footprint=createFootprint()

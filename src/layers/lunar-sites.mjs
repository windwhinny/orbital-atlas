// Selenographic coordinates, north and east positive. Keep labels upright
// and check the limb from the eye, not just the sign of the surface normal.
export function createLunarSites({T,scene,RM}){
 const entries=[
  ['危海',16.18,59.1],['雨海',34.72,-14.91],['静海',8.35,30.83],
  ['莫斯科海',27.28,148.12],['云海',-20.59,-17.29],['东方海',-19.87,-94.67],
  ['南海',-47.77,91.99],['智海',-33.25,164.83],['湿海',-24.48,-38.57]
 ]
 const root=new T.Group(),normal=new T.Vector3(),pos=new T.Vector3()
 scene.add(root)
 const sites=entries.map(([name,lat,lon])=>{
  const dir=new T.Vector3().setFromSphericalCoords(1,(90-lat)*Math.PI/180,(90+lon)*Math.PI/180)
  const canvas=document.createElement('canvas'),w=20+name.length*15,h=50
  canvas.width=w*3;canvas.height=h*3
  const g=canvas.getContext('2d')
  g.scale(3,3);g.strokeStyle='#c6e8ff';g.lineWidth=1
  g.beginPath();g.moveTo(w/2,27);g.lineTo(w/2,43);g.stroke()
  g.fillStyle='#152134ba';g.beginPath();g.roundRect(1,1,w-2,25,12);g.fill()
  g.font='500 14px system-ui,sans-serif';g.textAlign='center';g.textBaseline='middle'
  g.fillStyle='#f3f9ff';g.fillText(name,w/2,14)
  g.beginPath();g.arc(w/2,44,3,0,Math.PI*2);g.fill();g.strokeStyle='#152134';g.stroke()
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
  const tag=new T.Sprite(new T.SpriteMaterial({map,depthTest:false,depthWrite:false,transparent:true}))
  tag.center.set(.5,6/h);tag.renderOrder=13;root.add(tag)
  return {dir,tag,w,h,x:0,y:0}
 })
 function update(enabled,moon,W,H,fov){
  root.visible=enabled
  if(!enabled)return
  const focal=.5*H/Math.tan(fov*Math.PI/360)
  for(const site of sites){
   const {dir,tag,w,h}=site
   tag.visible=false
   normal.copy(dir).applyQuaternion(moon.quaternion)
   pos.copy(moon.position).addScaledVector(normal,RM)
   if(pos.z>=0||normal.dot(pos)>-.19*pos.length())continue
   const pixel=-pos.z/focal,x=pos.x/pixel+W*.5,y=H*.5-pos.y/pixel
   if(y<130||y>H-145||x<225||x>W-210)continue
   let overlap=false
   for(const other of sites){
    if(other===site)break
    if(other.tag.visible&&Math.abs(x-other.x)<(w+other.w)/2+8&&Math.abs(y-other.y)<50){overlap=true;break}
   }
   if(overlap)continue
   site.x=x;site.y=y;tag.position.copy(pos);tag.scale.set(w*pixel,h*pixel,1);tag.visible=true
  }
 }
 return {root,sites,update}
}

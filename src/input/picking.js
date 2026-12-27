// Project the same sphere as the shader (including the optical zoom).
// The enlarged pointer target is in HUD pixels and never changes body scale.
const pickRay=new V(),pickMiss=new V()
function otherBodyVisible(p,radius,blocker,blockRadius){
 const range=p.length()
 pickRay.copy(p).divideScalar(range)
 const d=blocker.dot(pickRay)
 return d<=0||d>=range||pickMiss.copy(blocker).addScaledVector(pickRay,-d).length()+radius*d/range>blockRadius
}
const moonTarget={id:'goMoon',fn:()=>selectBody('moon')}
const earthTarget={id:'goEarth',fn:()=>selectBody('earth')}
function bodyTarget(x,y){
 if(!ready||flight||camera.section===0||r.xr.isPresenting)return
 const here=onMoon(),obj=here?frame:moon,block=here?moon:frame
 const pos=obj.position,R=here?RE:RM
 if(!obj.visible||!lunar.visible||pos.z>=0)return
 if(block.visible&&!otherBodyVisible(pos,R,block.position,here?RM:RE))return
 const focal=H*.5/Math.tan(cam.fov*rad*.5),scale=focal*(here?1:magnify.value)/-pos.z
 const cx=W*.5+pos.x*scale,cy=H*.5-pos.y*scale
 const radius=Math.max(18,R*scale)
 if(cx+radius<0||cx-radius>W||cy+radius<0||cy-radius>H)return
 const tag=here?bodyNames.earthTag.visible:bodyNames.moonTag.visible||bodyNames.moonMark.visible
 if(Math.hypot(x-cx,y-cy)<=radius||tag&&Math.abs(x-cx)<26&&Math.abs(y-cy-(here?R*scale+19:33))<16)
  return here?earthTarget:moonTarget
}

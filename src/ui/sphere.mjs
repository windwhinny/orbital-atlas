// Logical HUD pixels cover longitude and latitude, measured from straight ahead.
// The canvas, shader overlays, tracked rays and teaching anchors share this map.
export const hudRadius=1.65,arcX=112*Math.PI/180,arcY=70*Math.PI/180
export function hudPoint(out,u,v){
 const a=(u-.5)*arcX,b=(.5-v)*arcY,r=hudRadius*Math.cos(b)
 return out.set(r*Math.sin(a),hudRadius*Math.sin(b),-r*Math.cos(a))
}
export function hudCoordinates(out,p,width,height){
 out.x=width*(.5+Math.atan2(p.x,-p.z)/arcX)
 out.y=height*(.5-Math.atan2(p.y,Math.hypot(p.x,p.z))/arcY)
 return out
}
export function hudDistance(origin,direction){
 const b=origin.dot(direction),c=origin.lengthSq()-hudRadius*hudRadius
 const disc=b*b-c
 if(disc<0)return -1
 const root=Math.sqrt(disc)
 return -b+root
}
export function hudSurface(T){
 const g=new T.PlaneGeometry(1,1,112,70)
 const {position,uv}=g.attributes,p=new T.Vector3()
 for(let i=0;i<position.count;i++){
  hudPoint(p,uv.getX(i),1-uv.getY(i))
  position.setXYZ(i,p.x,p.y,p.z)
 }
 g.computeVertexNormals()
 return g
}
export const sphereShader=`
 vec3 hudPosition(vec2 coord){
  vec2 a=(coord-.5)*vec2(${arcX},${arcY});
  return ${hudRadius}*vec3(sin(a.x)*cos(a.y),sin(a.y),-cos(a.x)*cos(a.y));
 }`

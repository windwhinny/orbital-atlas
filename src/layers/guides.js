const lines=new T.Group();axis.add(lines)
const line=points=>lines.add(new T.Line(new T.BufferGeometry().setFromPoints(points),new T.LineBasicMaterial({color:0x73edff})))
line([new T.Vector3(0,-1.19,0),new T.Vector3(0,1.19,0)])
line(Array.from({length:181},(_,i)=>new T.Vector3(Math.cos(i*Math.PI/90)*1.004,0,Math.sin(i*Math.PI/90)*1.004)))
const targets=[]
function pin(color){
 const o=mesh(scene,new T.RingGeometry(.84,1,36),color)
 o.material.transparent=true;o.material.depthTest=false;o.renderOrder=5
 targets.push(o);return o
}
const ep=pin(0x77eaff),mp=pin(0xfff4b7),sp=pin(0xffbf46)
const northArrow=new T.ArrowHelper(new V(0,1,0),new V(),1,0x87ebff);scene.add(northArrow)
const marks=new T.BufferGeometry(),coords=new Float32Array(35*3)
marks.setAttribute('position',new T.BufferAttribute(coords,3))
const locators=new T.Points(marks,new T.PointsMaterial({color:0x7ee7ff,size:5,sizeAttenuation:false}))
locators.frustumCulled=false;scene.add(locators)
function mark(o,v){
 o.visible=layers.markers&&v.z<0;o.position.copy(v);o.scale.setScalar(-v.z*.013)
}
const dot=mesh(world,new T.SphereGeometry(.022,12,8),0xffc977)
dot.position.setFromSphericalCoords(1.012,50*rad,pi/2+116*rad)
// The close view keeps sunlight horizontal. The axial projection changes in this frame only.
const seasonArt=group(frame)
const latBand=group(axis)
const directRing=mesh(latBand,new T.TorusGeometry(1,.008,8,160),0xffcc4d)
directRing.rotation.x=pi/2
for(const sign of [-1,1]){
 const tropic=ring(latBand,1.005*Math.cos(rad*23.44),0xfff3d4,.52)
 tropic.position.y=sign*Math.sin(rad*23.44)
}
const polar=mesh(latBand,new T.CylinderGeometry(.008,.008,2.3,10),0xb5f8ff)
polar.material.transparent=true;polar.material.opacity=.77;polar.material.depthTest=false;polar.renderOrder=3
mesh(latBand,new T.ConeGeometry(.038,.09,16),0x94f4ff,0,1.18,0)
for(let i=-2;i<=2;i++){
 const y=i*.298, end=-Math.sqrt(1-y*y)-.07
 const arrow=new T.ArrowHelper(new V(1,0,0),new V(-1.87,y,0),end+1.87,0xffdc87,.078,.049)
 seasonArt.add(arrow)
}
function caption(parent,str,w,x,y,col){
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=112
 const g=canvas.getContext('2d');g.font='bold 70px system-ui';g.textAlign='center';g.textBaseline='middle';g.fillStyle=col;g.fillText(str,256,56)
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
 const sprite=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false}))
 sprite.position.set(x,y,0);sprite.scale.set(w,w*112/512,1);sprite.renderOrder=6;parent.add(sprite)
}
caption(seasonArt,'太阳光',.93,-1.54,.792,'#ffda87')
caption(seasonArt,'白昼',.92,-1.25,-.82,'#ffdf97')
caption(seasonArt,'黑夜',.92,1.25,-.82,'#a8caff')
caption(latBand,'北',.84,.145,1.14,'#a6f3ff')

// A second, explicitly magnified observation of the same physical meshes.
// It never changes world scale, simulation time or the user's camera.
export function createDetail({T,renderer,parent,quad,paneVertex,glassCommon}){
 const rt=new T.WebGLRenderTarget(440,214)
 const lens=new T.PerspectiveCamera(19,440/214,1,28000)
 const offset=new T.Vector3(),up=new T.Vector3()
 const rect=new T.Vector4()
 const mat=new T.ShaderMaterial({
  uniforms:{...glassCommon,bounds:{value:rect},image:{value:rt.texture}},
  vertexShader:paneVertex,transparent:true,depthTest:false,depthWrite:false,
  fragmentShader:`
   varying vec2 at;
   uniform sampler2D image;
   void main(){
    vec2 edge=min(at,1.-at);
    float fade=smoothstep(.0,.12,min(edge.x,edge.y));
    vec3 light=texture2D(image,at).rgb;
    gl_FragColor=vec4(light,fade*smoothstep(.0,.035,length(light)));
   }`
 })
 const inset=new T.Mesh(quad,mat)
 inset.frustumCulled=false;inset.renderOrder=92;parent.add(inset)
 const savedColor=new T.Color()
 let last=-1
 return {inset,draw(ice,p,time,w,h){
  inset.visible=true
  rect.set(w/2+388,47,220,107)
  inset.position.set(((rect.x+110)/w-.5)*2.32,((rect.y+53.5)/h-.5)*1.45,0)
  inset.scale.set(220/w*2.32,107/h*1.45,1)
  if(last===time)return
  last=time
  const d=7300+T.MathUtils.smoothstep(time,9,18)*4900
  offset.set(1,.64,.24).setLength(d).applyAxisAngle(up.set(0,1,0),p.state.phase).applyQuaternion(p.rotation)
  lens.position.copy(p.anchor).add(offset)
  lens.up.copy(up.set(0,1,0).applyQuaternion(p.rotation))
  lens.lookAt(p.anchor)
  ice.local.updateWorldMatrix(true,true)
  const old=renderer.getRenderTarget(),xr=renderer.xr.enabled,alpha=renderer.getClearAlpha()
  renderer.getClearColor(savedColor)
  try{
   renderer.xr.enabled=false
   renderer.setClearColor(0,0);renderer.setRenderTarget(rt)
   renderer.render(ice.local,lens)
  }finally{
   renderer.setRenderTarget(old);renderer.setClearColor(savedColor,alpha);renderer.xr.enabled=xr
  }
 }}
}

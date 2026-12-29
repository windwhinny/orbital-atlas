import {RE,T,U,V,frame,scene} from '../runtime/setup.js'
import {createSectionLabels} from '../rendering/section-labels.mjs'
import {layers} from '../runtime/state.js'
import {earthRotation} from '../camera/astronomy.js'
import {createSection} from '../features/earth/section.mjs'
import {strata,stratumAt} from '../features/earth/interior.mjs'
import {glassProxy} from '../ui/glass.js'
import {invalidate,selectStratum,stratum} from '../ui/session.js'

// Save the orientation at the time the user aims the cut. The shell spins
// through this plane, while manual orbiting can reveal the uncut back.
const start=new T.Euler(),roll=new T.Quaternion().setFromAxisAngle(new V(0,0,1),-.19)
const view=new T.Quaternion()
let sectionModel
export let sectionVisible=false
export function syncSection(visible){
 if(visible!==sectionVisible){
  sectionVisible=visible
  invalidate()
  if(!visible){
   U.cutA.value.setScalar(0);U.cutB.value.setScalar(0)
   sectionModel.root.visible=false
  }
 }
 if(!visible)return
 if(!sectionModel){
  sectionModel=createSection(T)
  frame.add(sectionModel.root)
  for(const mesh of sectionModel.root.children)glassProxy(mesh)
 }
 const {root,right,left,display}=sectionModel
 root.visible=true
 display(layers.cutAngle,stratum)
 root.quaternion.setFromEuler(earthRotation(start,layers.cutPitch,layers.cutYaw)).invert().multiply(roll)
 view.copy(frame.quaternion).multiply(root.quaternion)
 U.cutA.value.set(0,0,1).applyQuaternion(right.quaternion).applyQuaternion(view)
 U.cutB.value.set(0,0,1).applyQuaternion(left.quaternion).applyQuaternion(view)
}

const picks=strata.map((s,i)=>({id:'pickStratum'+i,section:true,fn:()=>selectStratum(i)}))
const ray=new T.Ray(),sphere=new T.Sphere(),point=new V(),offset=new V()
// A ray must first enter the removed wedge through the near surface.
// The first radial plane it leaves through, or the solid core, is visible.
export function pickSection(x,y,focal){
 if(!sectionVisible)return
 ray.direction.set(x,y,-focal).normalize()
 const a=U.cutA.value,b=U.cutB.value
 sphere.set(frame.position,RE)
 if(!ray.intersectSphere(sphere,point))return
 offset.subVectors(point,frame.position)
 if(offset.dot(a)<=0||offset.dot(b)<=0)return
 const da=ray.direction.dot(a),db=ray.direction.dot(b)
 const d=Math.min(da<0?frame.position.dot(a)/da:Infinity,db<0?frame.position.dot(b)/db:Infinity)
 sphere.radius=RE*strata[3].radius
 if(ray.intersectSphere(sphere,point)&&point.length()<=d)return picks[3]
 if(!Number.isFinite(d))return
 const radius=ray.at(d,point).distanceTo(frame.position)/RE
 if(radius<=1)return picks[stratumAt(radius)]
}

// Choose a visible point on one of the two faces. Aim higher on the outer
// bands so that leaders fan out without crossing. Confirm the nearest hit
// with the same ray as pointer selection, including the thin crust.
const anchor=new V()
let sectionLabels
function locateLayer(label,index,focal,elbow,cy,radius,small){
 const r=label.radius*RE
 const goalY=cy+radius*label.radius*(small?1-index*.29:.58-index*.22)
 const goalX=Math.min(elbow-13,radius*label.radius)
 let best=Infinity
 for(const face of sectionModel.faces){
  for(let k=-16;k<=16;k++){
   const angle=k*Math.PI/32
   anchor.set(r*Math.cos(angle),r*Math.sin(angle),0)
    .applyQuaternion(face.quaternion).applyQuaternion(view).add(frame.position)
   const x=-anchor.x*focal/anchor.z,y=-anchor.y*focal/anchor.z
   const score=(x-goalX)**2+2*(y-goalY)**2
   if(score>=best||pickSection(x,y,focal)!==picks[index])continue
   best=score;label.x=x;label.y=y
  }
 }
 return Number.isFinite(best)
}
export function syncSectionLabels(enabled,W,H,fov,small,avoid){
 if(!enabled||!sectionVisible){sectionLabels?.hide();return}
 if(!sectionLabels)sectionLabels=createSectionLabels(T,scene,strata,RE)
 sectionLabels.update(W,H,H*.5/Math.tan(fov*Math.PI/360),frame.position,small,avoid,U.cutA.value,U.cutB.value,locateLayer)
}

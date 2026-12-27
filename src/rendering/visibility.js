import {V} from '../runtime/setup.js'

const pickRay=new V(),pickMiss=new V()
export function otherBodyVisible(p,radius,blocker,blockRadius){
 const range=p.length()
 pickRay.copy(p).divideScalar(range)
 const d=blocker.dot(pickRay)
 return d<=0||d>=range||pickMiss.copy(blocker).addScaledVector(pickRay,-d).length()+radius*d/range>blockRadius
}

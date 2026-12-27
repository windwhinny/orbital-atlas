// The selected leaf persists while the observer travels through its ancestors.
// Stops use logarithmic wheel travel, not distances in world units.
export function createZoomTree(yearStop){
 const nodes={
  galaxy:{name:'银河系',stop:6,enter:5.26},
  system:{name:'太阳系',stop:4.46,enter:3.60,parent:'galaxy'},
  year:{name:'地日',stop:yearStop,enter:2.25,parent:'system'},
  pair:{name:'地月',stop:1.04,enter:.80,parent:'year'},
  earth:{name:'地球',stop:0,parent:'pair'},
  moon:{name:'月球',stop:0,parent:'pair'}
 }
 const routes={}
 for(const [body,leaf] of Object.entries({earth:'earth',moon:'moon',sun:'system'})){
  const path=[]
  for(let id=leaf;id;id=nodes[id].parent)path.push(id)
  routes[body]=Object.freeze(path)
 }
 function at(body,travel){
  const path=routes[body]
  let index=0
  while(index+1<path.length&&travel>=nodes[path[index+1]].enter)index++
  return path[index]
 }
 return {nodes,path:body=>routes[body],at,zoom:id=>Math.exp(-nodes[id].stop)}
}

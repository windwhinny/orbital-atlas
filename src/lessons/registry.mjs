// Scene metadata and patches are validated before anything is selectable.
export function createSceneRegistry(definitions,universe,state){
 const byId=new Map(),menus=new Map(),buttons=new Set()
 const componentIds=['camera','layers','motion']
 for(const preset of definitions){
  const {id,body,button,title,icon,order,patch}=preset
  if(!universe.isEntity(body)||!id?.startsWith(body+'.')||byId.has(id)||!button||buttons.has(button)||
     !title||!icon||!Number.isFinite(order)||!patch)throw Error('Invalid or duplicate scene '+id)
  if(preset.tab!==undefined&&(!Number.isInteger(preset.tab)||preset.tab<0||preset.tab>3))throw Error('Invalid tab '+id)
  for(const [key,changes] of Object.entries(patch)){
   if(!componentIds.includes(key)||!changes||Array.isArray(changes)||typeof changes!=='object')throw Error('Invalid patch '+key)
   for(const [name,value] of Object.entries(changes)){
    if(!Object.hasOwn(state[key],name)||['body','section'].includes(name)||typeof value!==typeof state[key][name]||
      typeof value==='number'&&!Number.isFinite(value)||name==='phasePlayback'&&!['continuous','step'].includes(value))
     throw Error('Invalid field '+key+'.'+name)
   }
   if(key==='layers'&&Object.keys(changes).some(k=>(body==='moon')!==(k==='moonMarkers')))throw Error('Wrong layer owner '+id)
   if(key==='motion')for(const [name,v] of Object.entries(changes)){
    const lengths={spinSpeed:4,orbitSpeed:4,satelliteSpeed:4,lunarSpeed:3,stage:5}
    if(Object.hasOwn(lengths,name)&&(!Number.isInteger(v)||v<0||v>=lengths[name])||
       name==='phase'&&(v<0||v>=8)||name==='day'&&(v<0||v>=365)||name==='lunarKind'&&![4,5,6].includes(v))
     throw Error('Invalid motion '+name)
   }
   Object.freeze(changes)
  }
  Object.freeze(patch)
  byId.set(id,Object.freeze(preset));buttons.add(button)
  if(!menus.has(body))menus.set(body,[])
  menus.get(body).push(preset)
 }
 for(const list of menus.values())Object.freeze(list.sort((a,b)=>a.order-b.order||a.id.localeCompare(b.id)))
 return {list:body=>menus.get(body)??[],get:(body,id)=>byId.get(id)?.body===body?byId.get(id):undefined}
}
export function commitPatch(state,patch){
 for(const key of ['camera','layers','motion'])if(patch[key])Object.assign(state[key],patch[key])
}

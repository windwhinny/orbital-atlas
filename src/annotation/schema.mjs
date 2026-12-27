// Accept data only. Text is painted on a canvas; bindings use a fixed key table.
export function createValidator(keys,values){
 const kinds=['callout','label','caption','measurement','arrow','highlight','marker','region']
 function text(s,max){
  if(typeof s!=='string'||[...s].length>max)throw TypeError('文案长度超过 '+max)
  for(const match of s.matchAll(/\{\{(.*?)\}\}/g))if(!Object.prototype.hasOwnProperty.call(values,match[1]))throw TypeError('未知数据字段')
  return s
 }
 return input=>{
  const {anchor,type='callout',content={},id='agent',placement='auto',highlight}=input
  if(!keys.includes(anchor)||!kinds.includes(type)||!['left','right','auto'].includes(placement))throw TypeError('未知锚点、标注类型或位置')
  if(highlight&&(!keys.includes(highlight.target)||highlight.type!=='pulse'))throw TypeError('未知高亮目标')
  const radius=input.radius??8
  if(type==='region'&&(!Number.isFinite(radius)||radius<1||radius>80||!/^earth\.(locations\.|northPole|southPole|subsolarPoint)/.test(anchor)))throw TypeError('区域需要地表锚点和 1 到 80 度半径')
  const title=text(content.title??'',24),value=text(content.value??'',40),description=text(content.description??'',72)
  if(!title&&!['marker','region','highlight','arrow'].includes(type))throw TypeError('请填写标题')
  return {id:text(id,64),anchor,type,placement,radius,content:{title,value,description},
   highlight:highlight?{target:highlight.target,type:'pulse'}:undefined}
 }
}

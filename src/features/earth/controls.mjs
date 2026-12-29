import {references} from '../planets/controls.mjs'
export const cams=[[0,'默认视角','globe'],[2,'地球望月','sight']]
// Keep existing control identifiers stable for lesson shortcuts.
const guideIds={axis:3,ecliptic:8,solarOrbit:9}
export const earthLayerRows=[
 ['heat','热力图','temp',1],['satellites','卫星','sat',2],
 ...references.map(row=>[...row,guideIds[row[0]]]),
 ['field','地磁场','field',4],['wind','太阳风','wind',5],['rays','太阳光线','rays',6],
 ['geography','标注','globe',7],['interior','内部剖面','cutaway',10]
]

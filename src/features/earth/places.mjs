// Geographic anchors in degrees, north and east positive. The points are
// label placements within broad regions, not political or geographic centres.
 const land=[
  ['亚洲',43,94],['欧洲',53,23],['非洲',5,20],['北美洲',48,-106],
  ['南美洲',-13,-57],['大洋洲',-24,136],['南极洲',-82,30]
 ]
 const oceans=[
  ['太平洋',7,-158],['大西洋',15,-36],['印度洋',-16,77],['北冰洋',84,-25],['南大洋',-62,-15]
 ]
export const earthPlaces=[...land,...oceans.map(row=>[...row,'water'])]

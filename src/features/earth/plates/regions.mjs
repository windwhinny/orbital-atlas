// The anchor is a point on a PB2002 boundary. The two arrows show
// relative motion in a local boundary frame, not absolute GNSS velocities.
// Azimuth of A toward its direction of travel, clockwise from north.
export const regions=[
 {title:'喜马拉雅山脉',lat:27.31,lon:84.65,heading:12,
  codes:['IN','EU'],names:['印度板块','欧亚板块'],anchors:[[10,79],[49,89]],
  note:'印度板块向北挤压欧亚板块，碰撞带沿喜马拉雅山脉延伸。'},
 {title:'东非大裂谷',lat:5.96,lon:36.91,heading:270,
  codes:['AF','SO'],names:['努比亚板块','索马里板块'],anchors:[[6,11],[4,57]],
  note:'东非的两侧逐渐分离，地表沿裂谷带伸展。'},
 {title:'圣安德烈斯断层',lat:35.91,lon:-120.44,heading:322,
  codes:['PA','NA'],names:['太平洋板块','北美板块'],anchors:[[25,-139],[45,-95]],
  note:'太平洋板块相对北美板块向西北滑动，沿断层发生错位。'}
]

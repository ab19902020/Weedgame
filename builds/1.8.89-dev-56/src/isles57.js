// (dev-57) which island a map tile is on: [name, west, north, east, south] in tiles
const ISL57=[['london',-34,-52,24,-24],['bristol',-62,-32,-40,-12],['liverpool',-52,-59,-35,-32],['manchester',-24,-71,7,-49]];
const isle57=(ix,iz)=>{for(const q of ISL57)if(ix>=q[1]&&ix<=q[3]&&iz>=q[2]&&iz<=q[4])return q[0];return''};

// (dev-57) which island a map tile is on: [name, west, north, east, south] in tiles
const ISL57=[['london',-34,-49,24,-24],['london',-22,-50,-13,-50],['bristol',-61,-31,-40,-10],['liverpool',-52,-59,-35,-32],['manchester',-24,-71,8,-51],['manchester',-12,-50,8,-50]];
const isle57=(ix,iz)=>{if(iz>-24&&ix>-40||iz>-10)return'';for(const q of ISL57)if(ix>=q[1]&&ix<=q[3]&&iz>=q[2]&&iz<=q[4])return q[0];return''};

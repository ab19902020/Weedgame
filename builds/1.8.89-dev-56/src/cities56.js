// The city islands (1.8.89): real cities, each on its own island in the sea north of the county. Their ground, shore,
// sea bed, streets and buildings are ordinary map tiles (tools/pipeline, CITY=...); this joins them to the county's
// island, so everything that asks "is this land, sea or shore?" gets the right answer on all of them.
function cityIslands56(man,edges){
 const n=man.countyTiles??man.tiles.length,I=new PF({...man,tiles:man.tiles.slice(0,n)},edges),L=I.cities=man.cities||[];
 if(!L.length)return I;
 let zTop=-1e9;const key=(i,j)=>(i+512)*1024+j+512,own=new Map,cty=new Set(man.tiles.slice(0,n).map(k=>key(...k.split('_').map(Number))));
 for(const c of L){
  c.drySet=new Set(c.dry);c.tileSet=new Set(c.tiles);let a=1e9,b=1e9,p=-1e9,q=-1e9;
  for(const k of c.tiles){const[x,z]=k.split('_').map(Number);x<a&&(a=x);x>p&&(p=x);z<b&&(b=z);z>q&&(q=z)}
  c.box=[a*256,b*256,(p+1)*256,(q+1)*256];zTop=Math.max(zTop,c.box[3]);for(const k of c.tiles)own.set(key(...k.split('_').map(Number)),c);
  const s=atob(c.mask.bits),m=c.maskBits=new Uint8Array(s.length);for(let i=0;i<s.length;i++)m[i]=s.charCodeAt(i);
 }
 I.zTop=zTop;I.cityAt=(x,z)=>z>=zTop?null:own.get(key(Math.floor(x/256),Math.floor(z/256)))||null;I.countyTile=(x,z)=>cty.has(key(Math.floor(x/256),Math.floor(z/256)));
 // the coarse outline (32 m), for places whose tile isn't loaded
 I.cityLand=(c,x,z)=>{const k=c.mask,i=Math.floor((x-k.x0)/k.cell),j=Math.floor((z-k.z0)/k.cell);if(i<0||j<0||i>=k.w||j>=k.h)return false;const b=j*k.w+i;return(c.maskBits[b>>3]>>(7-(b&7))&1)===1};
 const land=I.hasLand.bind(I),sea=I.isSea.bind(I),coast=I.sampleCoast.bind(I),ground=(x,z)=>I.tiles56?.terrain(x,z)??null;
 I.countyLand=land;
 I.hasLand=(tx,tz)=>{if(tz*256<zTop){const c=I.cityAt(tx*256+128,tz*256+128);if(c)return c.drySet.has(tx+'_'+tz)}return land(tx,tz)};
 I.isSea=(x,z)=>{if(z<zTop){const c=I.cityAt(x,z);if(c){const h=ground(x,z);return h!=null?h<I.seaY-.3:!I.cityLand(c,x,z)}}return sea(x,z)};
 I.sampleCoast=(x,z,a,b)=>{if(z<zTop){const c=I.cityAt(x,z);if(c){const dry=I.cityLand(c,x,z),y=ground(x,z)??(dry?I.seaY+8:I.seaY-8);return{y,lc:y<I.seaY-.15?4:0,sandy:1,rocky:0,shoreDist:dry?60:-60,resortBlend:0,padY:y,edgeY:y,u:dry?.5:1.5,riverWaterY:null,riverCh:0}}}return coast(x,z,a,b)};
 return I;
}
// Which points of the road network stay: the county's mapped land as before, and all of the cities' own roads
// (they were cut cleanly at the shore when the city was built).
function roadLand56(I){if(!I.cities?.length)return I;const county=oWt({hasLand:I.countyLand},6);return(x,z)=>I.cityAt(x,z)?true:county(x,z)}
// The cities' own pieces of the map picture.
const cityPics56=new Map;
function cityMap56(ctx,man,x0,z0,x1,z1,s){
 let all=true;
 for(const c of man.cities||[]){
  const m=c.map,b=m.tile*m.mpx;if(x1<m.x0||z1<m.z0||x0>m.x0+m.w*m.mpx||z0>m.z0+m.h*m.mpx)continue;
  const i0=Math.max(0,Math.floor((x0-m.x0)/b)),i1=Math.min(m.w/m.tile-1,Math.floor((x1-m.x0)/b)),j0=Math.max(0,Math.floor((z0-m.z0)/b)),j1=Math.min(m.h/m.tile-1,Math.floor((z1-m.z0)/b));
  for(let i=i0;i<=i1;i++)for(let j=j0;j<=j1;j++){
   const k=c.key+'/map/'+i+'_'+j;let p=cityPics56.get(k);if(!p){p=new Image;p.src='world/city/'+k+'.png';cityPics56.set(k,p)}
   if(!p.complete||!p.naturalWidth){p.complete||(all=false);continue}
   ctx.drawImage(p,m.x0+i*b,m.z0+j*b,b+1/s,b+1/s);
  }
 }
 return all;
}

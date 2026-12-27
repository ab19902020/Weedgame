import fs from 'node:fs';import path from 'node:path';
const {decode,inflate}=await import('/home/user/Weedgame/src/data.js');const {Network,F_DRIVE,F_BRIDGE,F_TUNNEL}=await import('/home/user/Weedgame/src/network.js');
const W='/tmp/claude-0/s/402911906921/scratchpad/game57/assets/www/world/';
const load=async f=>{const r=fs.readFileSync(f),b=r.buffer.slice(r.byteOffset,r.byteOffset+r.byteLength);try{return decode(b)}catch{return decode(await inflate(b))}};
export const net=new Network(await load(W+'network.bin'));
export const ISL=[['london',-34,-49,24,-24],['london',-22,-50,-13,-50],['bristol',-61,-31,-40,-10],['liverpool',-52,-59,-35,-32],['manchester',-24,-71,8,-51],['manchester',-12,-50,8,-50]];
export const T=new Map();
for(const [k,x0,z0,x1,z1] of ISL)for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){const f=W+`tiles/${x}_${z}.bin`;if(!fs.existsSync(f))continue;const c=await load(f);T.set(x+'_'+z,{k,lc:c.arrays.lc,h:c.arrays.h,hmin:c.header.hmin,c})}
export const lc=(x,z)=>{const tx=Math.floor(x/256),tz=Math.floor(z/256),t=T.get(tx+'_'+tz);return t?t.lc[Math.min(127,(z-tz*256)>>1)*128+Math.min(127,(x-tx*256)>>1)]:4};
export const H=(x,z)=>{const tx=Math.floor(x/256),tz=Math.floor(z/256),t=T.get(tx+'_'+tz);if(!t)return NaN;const gx=Math.min(63.999,(x-tx*256)/4),gz=Math.min(63.999,(z-tz*256)/4),i=gx|0,j=gz|0,u=gx-i,v=gz-j,h=(a,b)=>t.hmin+t.h[b*65+a]/100;const a=h(i,j),b=h(i+1,j),c=h(i,j+1),d=h(i+1,j+1);return u>=v?a+u*(b-a)+v*(d-b):a+v*(c-a)+u*(d-c)};
export {F_DRIVE,F_BRIDGE,F_TUNNEL};

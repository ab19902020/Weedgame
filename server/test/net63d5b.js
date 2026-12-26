const g=GC,R=g.royale,N=g.net63,c=N.play.cur,K=c.K,m=g.brothers.me,o={};const Z=R.bots.find(b=>b.n63===2);
// two enemies next to Zed, run by this phone
const E=R.bots.filter(b=>!b.n63&&!b.ally&&b.alive&&K.mine(b)).slice(0,2);E.forEach((b,i)=>{b.x=Z.x+14+i*5;b.z=Z.z+6;b.y=Z.y;b.air=false;b.hp=100;b.armour=0;b.tier=3;b.goal=null});m.x=Z.x-6;m.z=Z.z;o.en=E.map(b=>b.id63);K.share0=K.share;K.share=()=>[];E.forEach(b=>K.own(b,1));const t0=performance.now();o.s=[];
while(performance.now()-t0<20000&&E.some(b=>b.alive)){await W8(2000);o.s.push(E.map(b=>[b.alive?1:0,b.hp|0,!!b.body,b.target?.name||(b.target===R._P?'me':0),b.own63].join('/')).join(' ')+' z'+(Z.hp|0)+' me'+(m.hp|0))}
K.share=K.share0;o.kills=[Z.kills,R.me.kills];o.zed=[Z.alive,Z.name];o.me=[R.me.alive,m.hp|0];o.score=R.feed.slice(0,5).map(f=>f.t);return o

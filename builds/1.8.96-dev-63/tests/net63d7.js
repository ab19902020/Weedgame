const g=GC,R=g.royale,N=g.net63,c=N.play.cur,K=c.K,m=g.brothers.me,o={};const Z=R.bots.find(b=>b.n63===2);o.f=[Z.name,Z.ally,Z.id63,Z.alive,Z.y|0,g.tiles.ground?.(Z.x,Z.z,Z.y+3)|0];
const s0=K.share;K.share=()=>[];const E=R.bots.filter(b=>!b.n63&&b.alive&&!b.air).slice(0,1);E.forEach((b,i)=>{K.own(b,1);b.x=Z.x+15;b.z=Z.z+4;b.y=Z.y;b.hp=900;b.armour=0;b.tier=4;b.goal=null});m.x=Z.x-90;m.z=Z.z;o.s=[];
for(let i=0;i<6;i++){await W8(2000);o.s.push(E.map(b=>[b.alive?1:0,b.hp|0,!!b.body,b.target?.name||(b.target===R._P?'me':0)].join('/'))+' z'+(Z.hp|0)+Z.alive+' me'+(m.hp|0))}
K.share=s0;
// I shoot at the friend
if(Z.alive){let hits=0;const v=GC.camera.position.constructor;for(let i=0;i<3;i++){const a=new v(Z.x-6,Z.y+1,Z.z),d=new v(1,0,0);const h=R.rayHit(a,d,40,(o1,d1,A,B,r)=>{const t=(A.x-o1.x);return Math.hypot(o1.z-A.z)<r+.5?t:null});if(h?.s===Z){hits++;R.shotByPlayer(Z,{damage:30},false,{x:Z.x,y:Z.y+1,z:Z.z},{x:1,y:0,z:0})}await W8(400)}o.hits=hits;o.z=Z.hp}
return o

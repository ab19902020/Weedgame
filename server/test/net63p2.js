const S=GC.shipment,N=GC.net63,c=N.play.cur,o={},m=GC.brothers.me,z=S.bots.find(b=>b.n63===2);const[x,q]=S.toWorld(z.u-6,z.v);o.zed=[z.id63,z.team,z.name];
// stand near Zed and shoot
S.me.spawnT=0;let sh=0;for(let i=0;i<14&&!z.dead;i++){S.shotByPlayer(z,{key:'carbine',dmg:30,falloff:[20,60]},false,{x:z.x,y:z.y+1,z:z.z},{x:1,y:0,z:0});sh++;await W8(200)}await W8(600);o.kill=[z.dead,S.me.kills,S.score.slice(),sh];
let hp=[];for(let i=0;i<50&&S.me.alive;i++){await W8(300);if(i%5===0)hp.push(m.hp|0)}o.hp=hp;o.died=[S.me.alive,S.me.deaths,S.score.slice(),z.kills,document.querySelector('#shipHud .msg')?.textContent];for(let i=0;i<60&&!S.me.alive;i++)await W8(200);o.back=[S.me.alive,m.hp];return o

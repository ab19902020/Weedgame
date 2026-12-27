// open-world outbreak: two officers stand near you and are killed; do people take their guns?
const g=GC,m=g.brothers.me,O=g.outbreak,F=n=>__ev(n);await PF.go(-2857,-2194,0);
g.phone.toggle(true);g.phone.go('outbreak');await W66.wait(200);const B=g.phone.body.querySelector('[data-act="open59"]')||[...g.phone.body.querySelectorAll('[data-act]')].find(b=>/open/i.test(b.dataset.act+b.dataset.arg));if(!B)return 'no button '+[...g.phone.body.querySelectorAll('[data-act]')].map(b=>b.dataset.act+':'+b.dataset.arg).join();B.click();await W66.wait(300);
const L=[],pop=g.hud.popFeed;let n=0,killed=0;const D=F('ARM66');
const ev=[];const tk=new Set;let civ0=0;
const o=await W66.go(110,t=>{const ps=g.peds.list,cops=ps.filter(p=>p.officer&&!p.dead&&!p.infected);
 if(t>8+killed*16&&killed<4){let c=cops.sort((a,b)=>Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z))[0];if(!c){const q=ps.filter(p=>!p.officer&&!p.dead&&!p.infected&&!p.driverOf&&p.mode!=='inCar').sort((a,b)=>Math.hypot(a.x-m.x,a.z-m.z)-Math.hypot(b.x-m.x,b.z-m.z))[2];if(q){c=q;q.officer=true;F('arm66')(q,'pistol')}}if(c){killed++;ev.push(t.toFixed(0)+'s officer down at '+Math.hypot(c.x-m.x,c.z-m.z).toFixed(0)+'m, people within 15 m: '+ps.filter(p=>p!==c&&!p.officer&&!p.dead&&!p.infected&&Math.hypot(p.x-c.x,p.z-c.z)<15).length);F('down59')(O,c,0)}}
 for(const p of D.set)if(!p.officer&&!p.infected&&!tk.has(p.id)){tk.add(p.id);ev.push(t.toFixed(1)+'s '+p.id+' armed with '+p.arm66.key+' '+p.arm66.mag+'+'+p.arm66.res)}
 n=Math.max(n,ps.filter(p=>p.infected).length)});
o.active=O.active;o.time=O.time;o.ev=ev;o.maxZed=n;o.drops=D.drops.map(d=>[d.key,d.mag,d.res,!!d.taken]);o.alive=g.peds.list.filter(p=>!p.infected&&!p.dead).length;return JSON.stringify(o)

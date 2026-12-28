// ---- medals, records and three challenges a day for every mini-game (dev-69) ----
// [name, how to win it, [bronze, silver, gold], unit, lower is better, how to get there, gritty]
const GAMES92={
 skate:["Street skating","Points in one 90 second session at Sonning Bay",[600,1800,4000],"pts",0,"launch84:skate_radical"],
 surf:["Surfing","Seconds on one wave",[5,10,18],"s",0,"launch84:surf_short"],
 chute:["Bullseye landing","Metres from the middle of the target",[15,6,2],"m",1,"fn:dive"],
 km:["Rolling kilometre","Seconds for one kilometre on any bike",[130,95,65],"s",1,"launch84:bicycle"],
 mx:["Motocross","Points for one jump",[500,1200,2500],"pts",0,"app:races"],
 race:["Car racing","Races won",[1,5,20],"wins",0,"app:races"],
 kart:["Go-karts","Kart races won",[1,5,15],"wins",0,"app:races"],
 drone:["Drone racing","Drone races won",[1,4,10],"wins",0,"app:drone"],
 boxing:["Brawl card","Different fighters beaten",[3,6,9],"beaten",0,"app:fight28"],
 pitch:["Stadium football","Goals for your side in one match",[1,3,5],"goals",0,"launch84:football"],
 yard:["Garden football","Goals in a row",[3,6,12],"in a row",0,"launch84:garden"],
 darts:["Pub darts","Score with three darts",[60,100,140],"pts",0,"fn:darts"],
 pool:["Pub pool","Balls potted in one visit",[2,4,7],"balls",0,"fn:pool"],
 casino:["Casino","Ahead when you leave a table",[200,1000,5000],"\xA3",0],
 fish:["Fishing","Weight of one fish",[4,12,25],"lb",0,"app:angler"],
 jobs:["Local jobs","Jobs finished",[3,10,25],"jobs",0,"app:local"],
 patrol:["Police patrol","Arrests in one shift",[1,3,6],"arrests",0,"patrol32:"],
 heist:["Robbery","Cash you got clean away with",[2000,15000,60000],"\xA3",0],
 drop:["Drop Zone","Your place at the end",[10,4,1],"place",1,"app:royale"],
 ship:["Shipment","Kills in one match",[8,18,30],"kills",0,"fn:ship"],
 bus:["Night Bus","Rounds survived",[4,8,15],"rounds",0,"app:outbreak",1],
 watch:["Night Watch","Points in one watch",[800,1700,2600],"pts",0,"app:outbreak",1],
 swarm:["Outbreak","Infected put down in one run",[40,120,300],"down",0,"app:outbreak",1]};
const PAY92=[0,150,400,1200],COL92=["#7f8b98","#c98a52","#cdd5df","#f2c14b"],NM92=["","Bronze","Silver","Gold"];
const medal92=(m,s=44)=>{const c=COL92[m],d=["#4d5863","#7d4a22","#838e9c","#a86f14"][m],l=["#a9b4c0","#f0bd8d","#ffffff","#ffeeb0"][m];return'<svg class="md92" width="'+s+'" height="'+s+'" viewBox="0 0 48 48" aria-hidden="true"><path d="M14 2h8l4 14h-8zM34 2h-8l-4 14h8z" fill="'+(m?"#b1ff00":"#5b6672")+'"/><path d="M14 2h4l4 14h-4zM30 2h4l-4 14h-4z" fill="#0005"/><circle cx="24" cy="30" r="15.5" fill="'+d+'"/><circle cx="24" cy="29.4" r="14.4" fill="'+c+'"/><path d="M12 24a14.4 14.4 0 0 1 24 0 18 18 0 0 0-24 0z" fill="'+l+'" opacity=".75"/><circle cx="24" cy="29.4" r="10.6" fill="none" stroke="'+d+'" stroke-width="1.4"/><path d="M24 21.4l2.4 5 5.5.7-4 3.8 1 5.4-4.9-2.6-4.900 2.600 1-5.400-4-3.800 5.500-.700z" fill="'+(m?d:"#5b6672")+'"/></svg>'};
const val92=(g,v)=>{const u=GAMES92[g][3];return u==="\xA3"?"\xA3"+Math.round(v).toLocaleString("en-GB"):u==="place"?"#"+v:(u==="s"||u==="m"||u==="lb"?(+v).toFixed(1):Math.round(v).toLocaleString("en-GB"))+(u==="pts"?" points":" "+u)};
const rank92=(g,v)=>{const[,,t,,low]=GAMES92[g];let m=0;for(let i=0;i<3;i++)if(low?v<=t[i]:v>=t[i])m=i+1;return m};
const shelf92=()=>book28.medals92||={};
// three a day, the same three all day long
const day92=()=>{const d=new Date;return d.getFullYear()*1e4+(d.getMonth()+1)*100+d.getDate()};
const DAY92=[["skate",900],["skate",2200],["surf",7],["surf",12],["chute",10],["chute",4],["km",110],["mx",900],["mx",1600],["race",0],["kart",0],["drone",0],["yard",4],["yard",8],["darts",80],["darts",100],["pool",3],["casino",400],["fish",6],["fish",15],["jobs",0],["patrol",2],["heist",5000],["drop",6],["ship",12],["bus",5],["watch",1200],["swarm",80],["boxing",0],["pitch",2]];
function daily92(){const k=day92();let d=book28.daily92;if(!d||d.k!==k){let s=k*7919%2147483647;const r=()=>(s=s*16807%2147483647)/2147483647,L=[];r();r();while(L.length<3){const c=DAY92[Math.floor(r()*DAY92.length)];if(!L.some(q=>q[0]===c[0])&&!(L.length===2&&L.every(q=>GAMES92[q[0]][6])&&GAMES92[c[0]][6]))L.push(c)}d=book28.daily92={k,L:L.map(([g,v])=>({g,v,ok:0})),run:d&&d.all&&d.k>=k-1-(new Date().getDate()===1?72:0)?d.run||0:0,all:0};save28()}return d}
const dtext92=q=>{const[n,,,u,low]=GAMES92[q.g];return q.v?n+": "+(u==="place"?"finish in the top "+q.v:val92(q.g,q.v).replace(".0 "," ")+(low?" or less":" or more")):{race:"Win a car race",kart:"Win a kart race",drone:"Win a drone race",jobs:"Finish a local job",boxing:"Win a fight on the Brawl card"}[q.g]};
// the card that slides in: one at a time
const CARD92={q:[],on:null};
function card92(html,grit,ms=4200){CARD92.q.push([html,grit,ms]);if(!CARD92.on)nextCard92()}
function nextCard92(){const c=CARD92.q.shift();if(!c||typeof document==="undefined"){CARD92.on=null;return}const e=CARD92.on=document.createElement("div");e.className="g92"+(c[1]?" grit":"");e.setAttribute("role","status");e.innerHTML=c[0];document.body.append(e);setTimeout(()=>e.classList.add("out"),c[2]);setTimeout(()=>{e.remove();nextCard92()},c[2]+380)}
const owe92=n=>{book28.owed92=(book28.owed92||0)+n};
// a mini-game reports what came out of it. o.count: v is not a score but one more win; o.quiet: only speak up for a medal
function game92(id,v=1,o={}){try{const G=GAMES92[id];if(!G)return;const S=shelf92(),r=S[id]||={b:null,m:0,n:0},low=G[4],was=r.b;r.n++;if(o.count)v=(r.b||0)+1;if(!Number.isFinite(v))return;const rec=was==null||(low?v<was:v>was);if(rec)r.b=v;const m=rank92(id,v),up=m>r.m;let pay=0;if(up){for(let i=r.m+1;i<=m;i++)pay+=PAY92[i];r.m=m;owe92(pay)}
  const nx=r.m<3?G[2][r.m]:null,next=nx==null?"All medals won":NM92[r.m+1]+": "+val92(id,nx).replace(".0 "," ")+(low&&G[3]!=="place"?" or less":"");
  if(up||rec&&was!=null&&!o.quiet&&!o.count||o.show)card92(medal92(up?m:r.m)+'<div><small>'+G[0]+'</small><b>'+(up?NM92[m]+" medal":rec&&was!=null?"New record":val92(id,v))+'</b><span>'+val92(id,v)+(pay?" \xB7 <i>+\xA3"+pay.toLocaleString("en-GB")+"</i>":"")+'</span><em>'+next+"</em></div>",G[6]);
  if(up&&GC?.audio)chime28(GC,m);if(up)GC?.haptics?.rumble?.(.35,.6,260);
  const D=daily92();for(const q of D.L)if(q.g===id&&!q.ok&&(!q.v||(low?v<=q.v:v>=q.v))){q.ok=1;owe92(500);card92('<b class="tick92">\u2713</b><div><small>Today\u2019s challenge</small><b>'+dtext92(q)+'</b><span><i>+\xA3500</i> \xB7 '+D.L.filter(x=>x.ok).length+" of 3 done</span></div>",G[6]);if(D.L.every(x=>x.ok)&&!D.all){D.all=1;D.run=(D.run||0)+1;const b=1500+Math.min(6,D.run-1)*250;owe92(b);card92('<b class="tick92">3/3</b><div><small>All of today\u2019s challenges</small><b>Bonus \xA3'+b.toLocaleString("en-GB")+'</b><span>'+(D.run>1?D.run+" days in a row":"Come back tomorrow for three new ones")+"</span></div>")}}
  save28()}catch(e){console.warn("game92",e)}}
// the phone page
function games92(){const S=shelf92(),D=daily92(),ids=Object.keys(GAMES92),c=[1,2,3].map(m=>ids.filter(i=>(S[i]?.m||0)>=m).length),go=(i)=>{const t=GAMES92[i][5];return t?'<button data-act="go92" data-arg="'+i+'" aria-label="Play '+GAMES92[i][0]+'">Play</button>':""};
 return'<div class="gm92"><div class="top"><span>'+medal92(3,34)+"<b>"+c[2]+"</b></span><span>"+medal92(2,34)+"<b>"+(c[1]-c[2])+"</b></span><span>"+medal92(1,34)+"<b>"+(c[0]-c[1])+"</b></span></div><h3>Today"+(D.run>1?" \xB7 "+D.run+" days in a row":"")+"</h3>"+D.L.map(q=>'<div class="row day'+(q.ok?" ok":"")+'"><b class="tick92">'+(q.ok?"\u2713":"\xA3500")+"</b><div><b>"+dtext92(q)+"</b></div>"+(q.ok?"":go(q.g))+"</div>").join("")+"<h3>Medals</h3>"+ids.map(i=>{const G=GAMES92[i],r=S[i],m=r?.m||0;return'<div class="row">'+medal92(m,38)+"<div><b>"+G[0]+"</b><span>"+G[1]+"</span><em>"+(r&&r.b!=null?"Best "+val92(i,r.b)+" \xB7 ":"")+(m<3?NM92[m+1]+" "+val92(i,G[2][m]).replace(".0 "," "):"All medals won")+"</em></div>"+go(i)+"</div>"}).join("")+'<button class="phRow" data-act="app" data-arg="club28">County Club stamps</button></div>'}
function go92(ph,id){const[k,v]=(GAMES92[id]?.[5]||"").split(":");if(k==="launch84"){ph.toggle(false);return launch84(ph.G,v)}
 if(k==="fn"){const g=ph.G,m=g.brothers.me,no=g.royale?.canStart?.()||(g.localJobs?.job||m.inside||m.swimming||g.parachute?.state||g.racing?.race?"Finish what you are doing and go outside first":"");if(no)return g.hud.toast(no,3);ph.toggle(false);if(v==="ship")return g.shipment.openMenu();if(v!=="dive")return g.interiors.games.start(v,{name:"The Crown"});if(g.brothers.vehicleOf(m))return g.hud.toast("Get out first",2);const h=m.heading||0;return g.parachute.start({x:m.x,y:(g.tiles.terrain(m.x,m.z)??m.y)+650,z:m.z},new G(Math.cos(h)*14,-4,Math.sin(h)*14),h,"jet")}if(k)return ph.act(k,v||undefined)}
// ---- skating: ninety seconds, six letters ----
const LET92="COUNTY";
class Skate92{
 constructor(B){this.B=B;this.G=B.G;this.t=0;this.on=false}
 spots(){if(this.S)return this.S;const p=this.G.skatepark,L=p.lines.filter(l=>l.len>2.4),o=[],far=(x,z)=>o.every(q=>Math.hypot(q.x-x,q.z-z)>5.5);for(const l of L){const x=(l.x0+l.x1)/2,z=(l.z0+l.z1)/2;if(o.length<3&&far(x,z))o.push({x,z,h:l.y0+1})}let s=9;const r=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<400&&o.length<6;i++){const[x,z]=p.world((r()-.5)*(p.P.W-5),(r()-.5)*(p.P.D-5)),y=p.heightAt(x,z);if(y==null||!far(x,z))continue;const e=Math.abs((p.heightAt(x+.7,z)??y)-y)+Math.abs((p.heightAt(x,z+.7)??y)-y);if(e>.5)continue;o.push({x,z,h:y-p.y+(o.length%2?1.75:1.05)})}return this.S=o}
 mesh(i){return(this.M||=[])[i]||=(()=>{const c=document.createElement("canvas");c.width=c.height=128;const x=c.getContext("2d");x.fillStyle="#0b0f14";x.beginPath();x.arc(64,64,60,0,7);x.fill();x.strokeStyle="#b1ff00";x.lineWidth=8;x.beginPath();x.arc(64,64,54,0,7);x.stroke();x.fillStyle="#b1ff00";x.font="italic 900 74px GCDisplay,RG,sans-serif";x.textAlign="center";x.textBaseline="middle";x.fillText(LET92[i],62,69);const t=new Ae(c);t.colorSpace=ie;const m=new at(new Yi(.42,28),new ps({map:t,side:Ot}));m.frustumCulled=true;this.G.scene.add(m);return m})()}
 begin(){this.on=true;this.t=90;this.s0=this.B.score;this.got=new Set;this.done=false;for(const[i,q]of this.spots().entries()){const m=this.mesh(i);m.visible=true;m.position.set(q.x,this.G.skatepark.y+q.h,q.z)}if(!this.el){const e=this.el=document.createElement("div");e.className="sk92";document.body.append(e)}this.el.hidden=false;this.G.hud.toast("90 seconds. Chain tricks and collect the six letters",3)}
 stop(end){if(!this.on)return;this.on=false;for(const m of this.M||[])m.visible=false;this.el.hidden=true;const s=this.B.score-this.s0;if(end||s>=600)game92("skate",s,{show:end})}
 update(dt){const B=this.B,k=B.k,p=this.G.skatepark,ride=B.mode==="skate"&&k,in9=ride&&p?.built&&p.near(k.x,k.z,4);if(!this.on){if(in9&&B.score>(this.last??0)&&(this.wait||0)<=0)this.begin();this.last=B.score;this.wait=(this.wait||0)-dt;return}
  this.last=B.score;this.t-=dt;if(!ride)this.off=(this.off||0)+dt;else this.off=0;if(this.t<=0){this.wait=6;return this.stop(true)}if(this.off>9||ride&&!p.near(k.x,k.z,40)){this.wait=2;return this.stop(false)}
  const cam=this.G.camera;for(const[i,m]of(this.M||[]).entries()){if(!m.visible)continue;m.quaternion.copy(cam.quaternion);const q=this.S[i];m.position.y=p.y+q.h+Math.sin(this.G.time*2.4+i)*.06;if(ride&&Math.hypot(k.x-m.position.x,k.z-m.position.z)<.95&&Math.abs(k.y+.95-m.position.y)<1.05){m.visible=false;this.got.add(i);chime28(this.G,i);this.G.haptics?.tick?.();B.award("Letter "+LET92[i],150);if(this.got.size===6){B.award("COUNTY complete",1000);owe92(150);chime28(this.G,4)}}}
  const s=Math.ceil(this.t),h=s+"|"+(B.score-this.s0)+"|"+this.got.size;if(h!==this.h9){this.h9=h;this.el.innerHTML="<b"+(s<=10?' class="low"':"")+">"+Math.floor(s/60)+":"+String(s%60).padStart(2,"0")+"</b><strong>"+(B.score-this.s0).toLocaleString("en-GB")+"</strong><span>"+[...LET92].map((c,i)=>"<i"+(this.got.has(i)?' class="on"':"")+">"+c+"</i>").join("")+"</span>"}}
}
// ---- parachute: a target to land on ----
class Bull92{
 constructor(G){this.G=G}
 make(){if(this.g)return this.g;const g=this.g=new Gt,geo=new wa(.001,12,40,8);geo.rotateX(-Math.PI/2);const m=new Qt({transparent:true,depthWrite:false,side:Ot}),r=fe(Qs.xz),b=V(.5,Dt(r.div(6)));m.colorNode=Q(H(1,1,1),H(.95,.09,.05),b).mul(ge(r.lessThan(1.4),z(1.4),z(1)));m.opacityNode=z(.82).mul(z(1).sub(K(11.6,12,r)));m.polygonOffset=true;m.polygonOffsetFactor=-4;m.polygonOffsetUnits=-4;const d=this.d=new at(geo,m);d.renderOrder=3;d.frustumCulled=false;g.add(d);const bg=new Xt(1.6,1.6,90,20,1,true);bg.translate(0,45,0);const bm=new Qt({transparent:true,depthWrite:false,side:Ot,blending:ts,fog:false});bm.colorNode=H(1,.35,.1);bm.opacityNode=z(1).sub(Qs.y.div(90)).mul(.34).mul(kt(Z.t.mul(3)).mul(.2).add(.8));const k=this.b=new at(bg,bm);k.frustumCulled=false;k.renderOrder=4;g.add(k);this.G.scene.add(g);return g}
 set(){const G=this.G,m=G.brothers.me,T=G.tiles,p=G.parachute;this.at=null;if(G.royale?.active||G.shipment?.active||G.outbreak?.active||G.net63?.match)return;const gy=T.terrain(m.x,m.z);if(gy==null)return;const hh=m.y-gy;if(hh<45)return;const D=Math.min(420,Math.max(40,hh*1.5));for(let i=0;i<40;i++){const a=p.h+(Math.random()-.5)*(1+i*.08),d=D*(.55+Math.random()*.5),x=m.x+Math.cos(a)*d,z9=m.z+Math.sin(a)*d,y=T.terrain(x,z9);if(y==null||(T.waterLevel?.(x,z9)??-99)>y-.1)continue;let ok=true;for(let k=0;k<13&&ok;k++){const q=k/12*6.283,r=k?9.5:0,u=x+Math.cos(q)*r,v=z9+Math.sin(q)*r,t=T.terrain(u,v),g=T.ground?.(u,v,y+60);if(t==null||Math.abs(t-y)>2.4||g!=null&&Math.abs(g-t)>.5||T.blocked?.(u,v))ok=false}if(!ok)continue;const g=this.make(),P9=this.d.geometry.attributes.position;for(let k=0;k<P9.count;k++)P9.setY(k,(T.terrain(x+P9.getX(k),z9+P9.getZ(k))??y)-y+.12);P9.needsUpdate=true;g.position.set(x,y,z9);g.visible=true;this.at={x,z:z9};G.hud.toast("Land on the target",2.6);return}}
 landed(wet){if(!this.at)return;const m=this.G.brothers.me,d=Math.hypot(m.x-this.at.x,m.z-this.at.z);this.off=6;const at9=this.at;this.at=null;if(!wet&&d<60)game92("chute",Math.round(d*10)/10,{show:true});return at9}
 update(dt){if(this.off>0&&(this.off-=dt)<=0&&this.g)this.g.visible=false;if(this.at&&!this.G.parachute?.state){this.at=null;this.off=.1}}
}
// ---- the loop: medal money is paid out in free roam; a robbery counts once the police have lost you ----
function tick92(g,dt){const m=g.brothers?.me;if(!m)return;(g.skate92||=new Skate92(g.boards)).update(dt);(g.bull92||=new Bull92(g)).update(dt);const T=tick92;if(!T.on){T.on=true;T.take=0;g.events?.on?.("robbery",e=>{if(e?.take>0){T.take+=e.take;T.calm=0}})}if((T.t=(T.t||0)-dt)>0)return;T.t=1;
 if(T.take>0){if(m.hp<=0||g.wanted?.holding?.())T.take=0;else if((g.wanted?.level||0)<1){if(++T.calm>=8){game92("heist",T.take,{show:T.take>=2000});T.take=0}}else T.calm=0}
 if(book28.owed92>0&&!g._needGround&&!g.royale?.active&&!g.outbreak?.active&&!g.shipment?.active&&!g.stadium?.active&&!m.inside?.casino){const n=Math.round(book28.owed92);book28.owed92=0;save28();m.cash=Math.round((He(m)+n)*100)/100;g.hud.toast("Prize money +\xA3"+n.toLocaleString("en-GB"),2.6);if(g.save)g.save.dirty=true}}
